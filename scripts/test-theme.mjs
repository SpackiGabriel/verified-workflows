import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const server=await startServer();
const base='http://127.0.0.1:'+server.address().port;
const root=new URL('../',import.meta.url);
const out=new URL('docs/screenshots/',root);
const original=await readFile(new URL('site/index.html',root),'utf8');
const docs=await readFile(new URL('docs/theme-design.md',root),'utf8');
const bootstrap=docs.match(/<!-- THEME_BOOTSTRAP_START -->\s*```html\s*([\s\S]*?)\s*```\s*<!-- THEME_BOOTSTRAP_END -->/)[1];
let html=original;
if(!html.includes('src="theme.js"')){
  html=html.replace(/<meta charset="utf-8">/i, match=>match+'\n'+bootstrap);
  html=html.replace(/<link rel="stylesheet" href="story.css">/i, match=>match+'\n<link rel="stylesheet" href="theme.css">\n<script type="module" src="theme.js"></script>');
}
assert.ok(html.includes('src="theme.js"')&&html.includes('href="theme.css"'));
const evidence=JSON.parse(await readFile(new URL('site/evidence/implementation.json',root),'utf8'));
const frames=['vulnerable','corrected'].flatMap(protocol=>evidence.runs.find(run=>run.scenario==='race'&&run.protocol===protocol).steps);
const failAt=frames.findIndex(step=>step.invariants.singleEffect===false);
const firstTransfer=frames.findIndex(step=>step.state.transfers===1);
const errors=[];
let browser;
const key='once-maybe-theme';
const expected={
  light:{bg:'rgb(245, 247, 248)',panel:'rgb(255, 255, 255)',danger:'rgb(170, 40, 59)',success:'rgb(23, 96, 68)'},
  dark:{bg:'rgb(16, 23, 27)',panel:'rgb(27, 40, 46)',danger:'rgb(255, 140, 128)',success:'rgb(168, 230, 179)'}
};
async function context(options={}){
  const c=await browser.newContext({viewport:{width:1440,height:900},locale:'en-US',...options});
  await c.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===base&&(url.pathname==='/'||url.pathname==='/index.html')){
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    }
    return route.continue();
  });
  return c;
}
async function pageIn(c){
  const p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  return p;
}
async function open(p,params=''){
  await p.goto(base+'/'+params);
  await p.locator('#story-play:enabled').waitFor();
}
async function resolved(p,theme){
  await p.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
  assert.equal(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),theme);
  assert.equal(await p.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),expected[theme].bg);
  assert.equal(await p.locator('.node.intent').evaluate(el=>getComputedStyle(el).backgroundColor),expected[theme].panel);
  assert.equal(await p.locator('meta[name="color-scheme"]').getAttribute('content'),theme);
}
function rgb(value){
  if(value.startsWith('#')){
    const hex=value.slice(1);
    return (hex.length===3?hex.split('').map(x=>x+x).join(''):hex).match(/../g).slice(0,3).map(x=>parseInt(x,16));
  }
  return value.match(/[\d.]+/g).slice(0,3).map(Number);
}
function luminance(value){
  const c=rgb(value).map(n=>{const v=n/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
  return c[0]*.2126+c[1]*.7152+c[2]*.0722;
}
function ratio(a,b){
  const v=[luminance(a),luminance(b)].sort((a,b)=>b-a);
  return (v[0]+.05)/(v[1]+.05);
}
async function contrast(p,theme){
  const pairs=await p.evaluate(()=>{
    const style=s=>getComputedStyle(document.querySelector(s));
    const tokens=getComputedStyle(document.documentElement);
    const token=n=>tokens.getPropertyValue(n).trim();
    const bg=style('body').backgroundColor,panel=style('.theatre').backgroundColor;
    const checks=[
      ['headline',style('h1').color,bg,4.5],
      ['body copy',style('.intro>p').color,bg,4.5],
      ['author',style('.byline').color,bg,4.5],
      ['duplicate amount',style('.bad strong').color,bg,4.5],
      ['corrected amount',style('.good strong').color,bg,4.5],
      ['main action',style('.primary').color,style('.primary').backgroundColor,4.5],
      ['event caption',style('.stage-caption>span').color,panel,4.5],
      ['node label',style('.node span').color,style('.node').backgroundColor,4.5],
      ['node value',style('.node strong').color,style('.node').backgroundColor,4.5],
      ['raw evidence',style('.stage-foot a').color,panel,4.5],
      ['toggle text',style('.theme-toggle').color,style('.theme-toggle').backgroundColor,4.5],
      ['toggle boundary',style('.theme-toggle').borderTopColor,bg,3],
      ['play boundary',style('#story-play').borderTopColor,panel,3],
      ['focus',token('--theme-focus'),bg,3],
      ['inactive wire',token('--theme-wire'),token('--floor'),3],
      ['active wire',token('--accent'),token('--floor'),3],
      ['duplicate receipt',token('--theme-danger-text'),token('--danger'),4.5],
      ['normal receipt',token('--black'),token('--accent'),4.5]
    ];
    return checks;
  });
  const report=pairs.map(([label,a,b,min])=>{
    const value=ratio(a,b);
    assert.ok(value>=min,theme+' '+label+' '+value.toFixed(2)+' < '+min);
    return [label,Number(value.toFixed(2))];
  });
  console.log(theme+' contrast '+JSON.stringify(Object.fromEntries(report)));
}
async function scrub(p,i){
  await p.locator('#story-scrub').evaluate((input,index)=>{
    input.value=index;
    input.dispatchEvent(new Event('input',{bubbles:true}));
  },i);
  assert.equal(await p.locator('#event-text').textContent(),frames[i].action);
  assert.equal(await p.locator('#paid').textContent(),'$'+frames[i].state.transfers*100);
}
async function shot(p,name){
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await p.screenshot({path:new URL('theme-'+name+'.png',out).pathname,fullPage:true});
}
async function noOverflow(p){
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
}
try{
  await mkdir(out,{recursive:true});
  browser=await chromium.launch({headless:true});
  // Explicit query wins over both stored and system preferences without writing storage.
  const c=await context({colorScheme:'dark',reducedMotion:'reduce'});
  await c.addInitScript(({key})=>{if(!sessionStorage.getItem('theme-test-init')){localStorage.setItem(key,'dark');sessionStorage.setItem('theme-test-init','1')}},{key});
  const p=await pageIn(c);
  await open(p,'?direction=bench&theme=light&lang=pt-BR&view=detail&multi=one&multi=two#theatre');
  await resolved(p,'light');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),'dark');
  await p.evaluate(()=>document.documentElement.lang='pt-BR');
  await p.getByRole('button',{name:'Alternar para tema escuro'}).waitFor();
  const button=p.locator('.theme-toggle');
  // Native keyboard activation, and focus is retained.
  await p.keyboard.press('Tab');
  for(let i=0;i<40&&!(await button.evaluate(el=>el===document.activeElement));i++)await p.keyboard.press('Tab');
  assert.ok(await button.evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')));
  const focus=await button.evaluate(el=>({style:getComputedStyle(el).outlineStyle,width:getComputedStyle(el).outlineWidth}));
  assert.deepEqual(focus,{style:'solid',width:'3px'});
  await p.keyboard.press('Enter');
  await resolved(p,'dark');
  assert.ok(await button.evaluate(el=>el===document.activeElement));
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),'dark');
  const url=new URL(p.url());
  assert.equal(url.searchParams.get('theme'),'dark');
  assert.equal(url.searchParams.get('direction'),'bench');
  assert.equal(url.searchParams.get('lang'),'pt-BR');
  assert.equal(url.searchParams.get('view'),'detail');
  assert.deepEqual(url.searchParams.getAll('multi'),['one','two']);
  assert.equal(url.hash,'#theatre');
  await p.getByRole('button',{name:'Alternar para tema claro'}).waitFor();
  await p.evaluate(()=>document.documentElement.lang='en');
  await p.getByRole('button',{name:'Switch to light theme'}).waitFor();
  await p.keyboard.press('Space');
  await resolved(p,'light');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),'light');
  await open(p,'?direction=bench');
  await resolved(p,'light');
  await p.emulateMedia({colorScheme:'dark'});
  await resolved(p,'light');
  const second=await pageIn(c);
  await open(second,'?direction=bench');
  await second.evaluate(key=>localStorage.setItem(key,'dark'),key);
  await resolved(p,'dark');
  await open(p,'?direction=bench&theme=light');
  await second.evaluate(key=>localStorage.setItem(key,'light'),key);
  await second.evaluate(key=>localStorage.setItem(key,'dark'),key);
  await resolved(p,'light');
  await c.close();

  // Missing/invalid values and live system changes; no override persists on reading.
  const sys=await context({colorScheme:'light'});
  const sp=await pageIn(sys);
  await open(sp,'?theme=invalid');
  await resolved(sp,'light');
  await sp.emulateMedia({colorScheme:'dark'});
  await resolved(sp,'dark');
  assert.equal(await sp.evaluate(key=>localStorage.getItem(key),key),null);
  await open(sp,'?direction=film&theme=light');
  assert.equal(await sp.locator('html').getAttribute('data-direction'),'film');
  assert.equal(await sp.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(8, 11, 16)');
  assert.equal(await sp.locator('.theme-toggle').count(),0);
  await open(sp,'?direction=ledger&theme=dark');
  assert.equal(await sp.locator('html').getAttribute('data-direction'),'ledger');
  assert.equal(await sp.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(244, 247, 250)');
  assert.equal(await sp.locator('.theme-toggle').count(),0);
  await sys.close();

  // The bootstrap independently resolves an explicit theme before module execution.
  const early=await context({colorScheme:'dark'});
  await early.route('**/theme.js',route=>route.abort());
  const ep=await pageIn(early);
  await open(ep,'?theme=light');
  await resolved(ep,'light');
  assert.equal(await ep.locator('.theme-toggle').count(),0);
  await early.close();

  // With scripts disabled, the light palette follows the OS and content remains.
  const noJS=await context({colorScheme:'light',javaScriptEnabled:false});
  const np=await pageIn(noJS);
  await np.goto(base+'/');
  assert.equal(await np.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),expected.light.bg);
  assert.equal(await np.locator('h1').isVisible(),true);
  assert.equal(await np.locator('.theme-toggle').count(),0);
  await noJS.close();

  // Storage can be denied without preventing rendering or a manual change.
  const blocked=await context({colorScheme:'dark'});
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}}));
  const bp=await pageIn(blocked);
  await open(bp);
  await resolved(bp,'dark');
  await bp.getByRole('button',{name:'Switch to light theme'}).click();
  await resolved(bp,'light');
  await blocked.close();

  // Visual evidence for both palettes, both layouts and all important states.
  for(const theme of ['light','dark']){
    const visual=await context({colorScheme:theme==='light'?'dark':'light',reducedMotion:'reduce'});
    const vp=await pageIn(visual);
    for(const [size,width,height] of [['desktop',1440,900],['mobile',390,844]]){
      await vp.setViewportSize({width,height});
      await open(vp,'?direction=bench&theme='+theme);
      await resolved(vp,theme);
      await contrast(vp,theme);
      if(size==='desktop'){
        await vp.locator('.theme-toggle').focus();
        await vp.keyboard.press('Tab');
        await vp.keyboard.press('Shift+Tab');
        assert.ok(await vp.locator('.theme-toggle').evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')));
        await shot(vp,theme+'-focus');
        await vp.locator('.theme-toggle').blur();
      }
      for(const [state,index] of [['ready',0],['duplicate',failAt],['corrected',frames.length-1]]){
        await scrub(vp,index);
        await noOverflow(vp);
        if(state!=='ready'){
          assert.equal(await vp.locator('#paid').evaluate(el=>getComputedStyle(el).color),expected[theme][state==='duplicate'?'danger':'success']);
          assert.equal(await vp.locator('.stage-caption>span').evaluate(el=>getComputedStyle(el).color),expected[theme][state==='duplicate'?'danger':'success']);
          const amount=await vp.locator('#paid').evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el.parentElement).backgroundColor]);
          assert.ok(ratio(...amount)>=4.5);
        }
        await shot(vp,theme+'-'+size+'-'+state);
      }
      assert.equal(await vp.locator('.coin-one').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
      await scrub(vp,firstTransfer-1);
      await vp.click('#story-next');
      assert.equal(await vp.locator('.pulse-api').evaluate(el=>getComputedStyle(el).display),'none');
      if(size==='mobile'){
        await vp.setViewportSize({width:320,height:720});
        await noOverflow(vp);
      }
    }
    await vp.setViewportSize({width:1440,height:900});
    await vp.emulateMedia({reducedMotion:'no-preference'});
    await open(vp,'?direction=bench&theme='+theme);
    await scrub(vp,firstTransfer-1);
    await vp.click('#story-next');
    assert.ok(await vp.locator('.pulse-api').evaluate(el=>el.classList.contains('active')));
    const x=await vp.locator('.pulse-api').evaluate(el=>el.getCTM().e);
    await vp.waitForFunction(x=>Math.abs(document.querySelector('.pulse-api').getCTM().e-x)>1,x);
    await shot(vp,theme+'-motion');
    const event=await vp.locator('#event-count').textContent();
    await vp.locator('.theme-toggle').click();
    await resolved(vp,theme==='light'?'dark':'light');
    assert.equal(await vp.locator('#event-count').textContent(),event);
    await visual.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Theme tests passed: precedence, bootstrap, storage, system, EN/PT-BR, keyboard, URL, other directions, contrast, focus, motion, reduced motion and responsive layout.');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
