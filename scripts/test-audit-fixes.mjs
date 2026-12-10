import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {chromium} from 'playwright';
import {startServer} from './serve.mjs';

// Use the isolated jury cache (or an explicitly supplied axe-core browser bundle).
const axePath=process.env.AXE_CORE_PATH || homedir()+'/.cache/jury/node_modules/axe-core/axe.min.js';
const root=new URL('../',import.meta.url);
const site=new URL('site/',root);
const server=await startServer();
const base='http://127.0.0.1:'+server.address().port;
const publicRoot='https://spackigabriel.github.io/verified-workflows/';
let browser;
const names={
  en:{play:'Play experiment',pause:'Pause experiment',replay:'Replay experiment'},
  'pt-BR':{play:'Reproduzir experimento',pause:'Pausar experimento',replay:'Repetir experimento'}
};
async function audit(page,label){
  if(!await page.evaluate(()=>Boolean(window.axe)))await page.addScriptTag({path:axePath});
  const issues=await page.evaluate(async()=>(await window.axe.run()).violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})));
  assert.deepEqual(issues,[],label);
  console.log(label+': 0 axe violations');
}
async function skip(page,selector){
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.className),'skip-link');
  await page.keyboard.press('Enter');
  assert.ok(await page.locator(selector).evaluate(el=>document.activeElement===el),'skip link did not focus main');
}
try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'en-US'});
  for(const lang of ['en','pt-BR'])for(const theme of ['light','dark']){
    await page.goto(base+'/?direction=bench&lang='+lang+'&theme='+theme);
    await page.locator('#story-play:enabled').waitFor();
    await skip(page,'#main-content');
    const button=page.locator('#story-play');
    assert.equal(await button.getAttribute('aria-label'),names[lang].play);
    await page.mouse.move(0,0);
    const idleBackground=await button.evaluate(el=>getComputedStyle(el).backgroundColor);
    await button.hover();
    assert.notEqual(await button.evaluate(el=>getComputedStyle(el).backgroundColor),idleBackground,'primary action must visibly respond to hover');
    await page.mouse.move(0,0);
    await audit(page,lang+'/'+theme+'/play');
    await button.click();
    assert.equal(await button.getAttribute('aria-label'),names[lang].pause);
    await audit(page,lang+'/'+theme+'/pause');
    await button.click();
    await page.locator('#story-scrub').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await button.getAttribute('aria-label'),names[lang].replay);
    await audit(page,lang+'/'+theme+'/replay');
  }
  for(const lang of ['en','pt-BR']){
    await page.goto(base+'/investigation.html?lang='+lang);
    await page.locator('#next:enabled').waitFor();
    await skip(page,'#top');
    await audit(page,'investigation/'+lang);
  }
  await page.goto(base+'/evidence/source-index.html');
  await audit(page,'source index');
  assert.equal(await page.locator('h1').count(),1);
  assert.ok(await page.locator('meta[name=description]').getAttribute('content'));
  for(const route of ['', 'investigation.html','evidence/source-index.html']){
    await page.goto(base+'/'+route);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),publicRoot+route);
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'),publicRoot+route);
    assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'),'summary_large_image');
    const favicon=await page.locator('link[rel=icon]').evaluate(el=>el.href);
    assert.equal((await page.request.get(favicon)).status(),200);
  }
  // Generate a social image from the real recorded duplicate state, not a mock.
  if(process.argv.includes('--capture-social')){
    await page.setViewportSize({width:1200,height:630});
    await page.goto(base+'/?direction=bench&lang=en&theme=dark');
    await page.locator('#story-play:enabled').waitFor();
    const data=JSON.parse(await readFile(new URL('evidence/implementation.json',site),'utf8'));
    const run=data.runs.find(r=>r.scenario==='race'&&r.protocol==='vulnerable');
    const index=run.steps.findIndex(step=>step.invariants.singleEffect===false);
    assert.ok(index>=0);
    await page.locator('#story-scrub').evaluate((el,index)=>{el.value=index;el.dispatchEvent(new Event('input',{bubbles:true}));},index);
    assert.equal(await page.locator('#paid').textContent(),'$200');
    // Scale the real rendered opening into the social canvas without cutting a caption.
    await page.addStyleTag({content:'html { zoom: .82; }'});
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await mkdir(new URL('assets/',site),{recursive:true});
    await page.screenshot({path:new URL('assets/social-preview.png',site).pathname});
  }
  const preview=await page.request.get(base+'/assets/social-preview.png');
  assert.equal(preview.status(),200);
  const png=await preview.body();
  assert.equal(png.readUInt32BE(16),1200);
  assert.equal(png.readUInt32BE(20),630);
  const sitemap=await page.request.get(base+'/sitemap.xml');
  assert.equal(sitemap.status(),200);
  for(const path of ['', 'investigation.html','evidence/source-index.html'])assert.ok((await sitemap.text()).includes('<loc>'+publicRoot+path+'</loc>'));
  for(const [route,status] of [['/verified-workflows/404.html',200],['/verified-workflows/missing/page',404]]){
    const response=await page.goto(base+route);
    assert.equal(response.status(),status);
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('h1').count(),1);
    assert.match(await page.title(),/Page not found/);
    await audit(page,'404/'+status);
    await page.locator('main a').click();
    assert.equal(new URL(page.url()).pathname,'/verified-workflows/');
    await page.locator('#story-play:enabled').waitFor();
  }
  console.log('Audit regression passed: localized names, states, keyboard bypass, semantic index, metadata, sitemap and real preview.');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
