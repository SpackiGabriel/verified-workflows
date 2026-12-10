import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {startServer} from './serve.mjs';
const server=await startServer();
const base=`http://127.0.0.1:${server.address().port}`;
const out=new URL('../docs/screenshots/',import.meta.url);
const evidence=JSON.parse(await readFile(new URL('../site/evidence/implementation.json',import.meta.url),'utf8'));
let browser;
try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:320,height:720},locale:'en-US',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const lang of ['en','pt-BR'])for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(base+'/investigation.html?lang='+lang+'&test-width='+width+'#lab');
    await page.locator('#next:enabled').waitFor();
    await page.click('#compare');
    await page.locator('#scrub').evaluate(input=>{input.value=input.max;input.dispatchEvent(new Event('input',{bubbles:true}));});
    const expected=evidence.runs.filter(r=>r.scenario==='race').sort((a,b)=>b.protocol.localeCompare(a.protocol)).map(r=>r.steps.at(-1).state.transfers*100);
    const actual=await page.locator('.comparison-reading strong').allTextContents();
    assert.deepEqual(actual.map(s=>Number(s.replace(/\D/g,''))),expected);
    assert.equal(await page.locator('.comparison-reading.is-violated').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang} ${width} overflow`);
    assert.equal(await page.locator('.run').first().evaluate(e=>e.querySelector('.step-action').compareDocumentPosition(e.querySelector('.timeline-wrap'))&Node.DOCUMENT_POSITION_FOLLOWING),4);
    if(process.argv.includes('--capture'))await page.locator('#lab').screenshot({path:new URL(`juice-lab-${lang}-${width}.png`,out).pathname});
  }
  assert.deepEqual(errors,[]);
  console.log('Lab comparison: observed amounts, order, invariant, EN/PT-BR, and 320/390/1440 overflow passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
