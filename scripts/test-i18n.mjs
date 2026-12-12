import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { copy } from '../site/i18n-pt.js';
import { evidenceCopy } from '../site/i18n-evidence.js';

const server = await startServer();
const base = 'http://127.0.0.1:'+server.address().port;
const out = new URL('../docs/screenshots/redesign/',import.meta.url);
const evidence = Object.fromEntries(await Promise.all(['formal','implementation'].map(async kind =>
  [kind,JSON.parse(await readFile(new URL('../site/evidence/'+kind+'.json',import.meta.url),'utf8'))])));
const story = ['vulnerable','corrected'].flatMap(protocol=>evidence.implementation.runs.find(run=>run.scenario==='race'&&run.protocol===protocol).steps);
let browser;
try {
  await mkdir(out,{recursive:true});
  browser = await chromium.launch({headless:true});
  const errors=[];
  const newPage = async options => {
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',...options});
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    return page;
  };
  const pt = await newPage({locale:'pt-PT'});
  const en = await newPage({locale:'en-US'});
  const ready=p=>p.waitForFunction(()=>document.documentElement.dataset.ready==='1');
  await pt.goto(base+'/'); await ready(pt);
  assert.equal(await pt.locator('html').getAttribute('lang'),'pt-BR');
  assert.match(await pt.locator('h1').textContent(),/Um pagamento/);
  await en.goto(base+'/?theme=light&x=one&x=two#race'); await ready(en);
  assert.equal(await en.locator('html').getAttribute('lang'),'en');
  await en.locator('#site-language').focus();
  await en.locator('#site-language').selectOption('pt-BR');
  assert.equal(await en.locator('#site-language').evaluate(el=>document.activeElement===el),true);
  assert.equal(await en.locator('#site-language').getAttribute('aria-label'),'Idioma');
  assert.equal(await en.locator('html').getAttribute('lang'),'pt-BR');
  let url=new URL(en.url());
  assert.equal(url.hash,'#race');
  assert.equal(url.searchParams.get('theme'),'light');
  assert.deepEqual(url.searchParams.getAll('x'),['one','two']);
  assert.equal(url.searchParams.get('lang'),'pt-BR');
  const nav = new URL(await en.locator('.topnav a').first().getAttribute('href'));
  assert.match(nav.pathname,/investigation\.html$/);
  assert.deepEqual(nav.searchParams.getAll('x'),['one','two']);
  assert.equal(nav.searchParams.get('theme'),'light');
  assert.equal(nav.searchParams.get('lang'),'pt-BR');
  assert.equal(await en.locator('a[href^="https://github.com/SpackiGabriel"]').first().getAttribute('href'),'https://github.com/SpackiGabriel/verified-workflows');
  await en.goto(base+'/?lang=en'); await ready(en);
  assert.equal(await en.locator('html').getAttribute('lang'),'en','explicit preference wins');
  await en.goto(base+'/?lang=invalid'); await ready(en);
  assert.equal(await en.locator('html').getAttribute('lang'),'pt-BR','invalid URL falls back to saved preference');
  await en.goto(base+'/'); await ready(en);
  assert.equal(await en.locator('html').getAttribute('lang'),'pt-BR','saved preference wins browser');
  await en.locator('#site-language').selectOption('en');
  // every authored home string has a Portuguese counterpart of the same shape (beats are arrays)
  const parity=await en.evaluate(async()=>{const {DICT}=await import('/home/i18n.js');const miss=[];for(const [k,v] of Object.entries(DICT.en)){const o=DICT['pt-BR'][k];if(o===undefined)miss.push(k);else if(Array.isArray(v)&&(!Array.isArray(o)||o.length!==v.length))miss.push(k+' length');}for(const k of Object.keys(DICT['pt-BR']))if(!(k in DICT.en))miss.push('extra '+k);return miss;});
  assert.deepEqual(parity,[]);
  // recorded actions shown on the home use the reviewed translation in PT-BR and the original in EN
  for(const lang of ['en','pt-BR']){
    await en.goto(base+'/?lang='+lang+'&theme=dark'); await ready(en);
    await en.evaluate(()=>window.__vw.chapters[0].setK(2,false));
    const want=lang==='en'?'Worker also reads pending before API completes':evidenceCopy['Worker also reads pending before API completes'];
    assert.match(await en.locator('#race .ev').textContent(),new RegExp(want.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    await en.screenshot({path:new URL('i18n-'+lang+'-home.png',out).pathname});
  }
  await en.goto(base+'/'); await ready(en);

  // Static English is the canonical fallback. Every visible source phrase must have
  // a translation unless it is a proper name, explicitly original code or a symbol.
  const raw = await newPage({javaScriptEnabled:false});
  const allowed = new Set(['Once, Maybe','Once, Maybe.','Once, Maybe — Gabriel Spacki','Gabriel Spacki','GitHub','GitHub ↗','API','Worker','Once, Maybe · Gabriel Spacki','VERIFIED WORKFLOWS / 001','Light','Dark']);
  for(const name of ['investigation.html']){
    await raw.goto(base+'/'+name);
    const words=await raw.evaluate(()=>{
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      const keys=[];
      for(let node; (node=walker.nextNode());){
        if(node.parentElement.closest('script,style,code,pre,noscript,[lang]:not(html),[data-i18n-ignore]'))continue;
        const value=node.data.trim();
        if(/[a-z]{2,}/i.test(value))keys.push(value);
      }
      for(const node of document.querySelectorAll('[aria-label], [title], meta[name="description"]')){
        for(const attr of ['aria-label','title','content']){
          const value=node.getAttribute(attr);
          if(value)keys.push(value);
        }
      }
      keys.push(document.title);
      return [...new Set(keys)];
    });
    assert.deepEqual(words.filter(key=>!Object.hasOwn(copy,key)&&!allowed.has(key)),[],name+' missing static translations');
  }
  await raw.context().close();

  // Every action/outcome in the generated runs has a reviewed display translation.
  for(const {runs} of Object.values(evidence))for(const run of runs){
    assert.ok(Object.hasOwn(evidenceCopy,run.outcome),run.outcome);
    for(const step of run.steps)assert.ok(Object.hasOwn(evidenceCopy,step.action),step.action);
  }
  for(const lang of ['en','pt-BR']){
    const page=lang==='en'?en:pt;
    await page.setViewportSize({width:1440,height:900});
    await page.goto(base+'/investigation.html?lang='+lang+'&direction=bench&theme=dark');
    await page.locator('#next:enabled').waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('#source').evaluate(el=>el.options[0].textContent),lang==='en'?'Formal checker':'Verificador formal');
    await page.waitForFunction(()=>document.querySelector('#evidence-summary').textContent.includes('12'));
    const result=await page.evaluate(({evidence,evidenceCopy,lang})=>{
      const $=id=>document.getElementById(id);
      const choose=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change',{bubbles:true}));};
      const errors=[];
      for(const [kind,item] of Object.entries(evidence)){
        choose('source',kind);
        for(const run of item.runs){
          choose('scenario',run.scenario);
          $(run.protocol).click();
          run.steps.forEach((step,index)=>{
            const scrub=$('scrub');scrub.value=index;scrub.dispatchEvent(new Event('input',{bubbles:true}));
            const expected=lang==='en'?step.action:evidenceCopy[step.action];
            if(document.querySelector('.step-action span')?.textContent!==expected)errors.push(kind+' '+run.scenario+' '+run.protocol+' '+index+' action');
            if(document.querySelector('.event-dot.current')?.title!==expected)errors.push(kind+' '+run.scenario+' '+run.protocol+' '+index+' title');
            if(document.querySelectorAll('.inv.fail').length!==Object.values(step.invariants).filter(v=>v===false).length)errors.push('invariants '+index);
            if(!document.querySelector('.event-dot.current')?.getAttribute('aria-label').startsWith(lang==='en'?'Step ':'Passo '))errors.push('event aria '+index);
          });
          if(document.querySelector('.run > .lab-caption')?.textContent!==(lang==='en'?run.outcome:evidenceCopy[run.outcome]))errors.push('outcome '+run.scenario);
        }
      }
      return errors;
    },{evidence,evidenceCopy,lang});
    assert.deepEqual(result,[]);
    await page.selectOption('#source','implementation');
    await page.selectOption('#scenario','race');
    await page.click('#compare');
    await page.locator('#scrub').evaluate(input=>{input.value=input.max;input.dispatchEvent(new Event('input',{bubbles:true}));});
    const cursor=await page.locator('#step-label').textContent();
    await page.locator('#site-language').selectOption(lang==='en'?'pt-BR':'en');
    assert.equal(await page.locator('#step-label').textContent(),cursor);
    assert.equal(await page.locator('#compare').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#scenario').inputValue(),'race');
    await page.locator('#site-language').selectOption(lang);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await page.screenshot({path:new URL('i18n-'+lang+'-investigation-desktop.png',out).pathname});
    await page.locator('#lab').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await page.locator('#lab').screenshot({path:new URL('i18n-'+lang+'-lab-desktop.png',out).pathname});
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'investigation overflow '+lang);
    await page.screenshot({path:new URL('i18n-'+lang+'-investigation-mobile.png',out).pathname});
    await page.locator('#lab').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await page.locator('#lab').screenshot({path:new URL('i18n-'+lang+'-lab-mobile.png',out).pathname});

  }
  // Deliberately fail the evidence request. Missing evidence is never shown as a result; the message follows the language.
  await pt.setViewportSize({width:1440,height:900});
  await pt.route('**/evidence/implementation.json',route=>route.abort());
  await pt.goto(base+'/?lang=pt-BR');
  await pt.locator('#evidence-error').waitFor();
  assert.match(await pt.locator('#evidence-error').textContent(),/Não foi possível carregar/);
  await pt.locator('#site-language').selectOption('en');
  assert.match(await pt.locator('#evidence-error').textContent(),/could not be loaded/);
  await pt.goto(base+'/investigation.html?lang=pt-BR');
  await pt.waitForFunction(()=>document.querySelector('#implementation-summary').textContent.includes('indisponível'));
  assert.match(await pt.locator('#trace').textContent(),/Nenhum trace gerado/);
  await pt.locator('#site-language').selectOption('en');
  assert.match(await pt.locator('#trace').textContent(),/No generated trace/);
  assert.deepEqual(errors,[]);
  console.log('i18n passed: locale precedence, storage, URL and fragment preservation on the home and the investigation, home dictionary parity, reviewed evidence translations, static coverage, 12 traces in both languages, raw values, missing evidence, desktop/mobile screenshots.');
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
