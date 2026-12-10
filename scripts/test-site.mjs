import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const smoke=process.argv.includes('--smoke');
const server=await startServer();
const url='http://127.0.0.1:'+server.address().port;
let browser;
const out=new URL('../docs/screenshots/',import.meta.url);
try {
  await mkdir(out,{recursive:true});
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);
  await page.locator('h1').waitFor();
  assert.equal(await page.locator('article > section:not(.lab)').count(),6);
  assert.equal(await page.locator('.contents a').count(),6);
  await page.screenshot({path:new URL('desktop-hero.png',out).pathname});
  if(!smoke){
    for(const kind of ['formal','implementation']){
      const evidence=JSON.parse(await readFile(new URL('../site/evidence/'+kind+'.json',import.meta.url),'utf8'));
      await page.selectOption('#source',kind);
      for(const scenario of ['race','lost-response','crash']){
        await page.selectOption('#scenario',scenario);
        for(const protocol of ['vulnerable','corrected']){
          await page.click('#'+protocol);
          const run=evidence.runs.find(r=>r.scenario===scenario&&r.protocol===protocol);
          await page.locator('.step-action').waitFor();
          assert.equal(await page.locator('.run-title strong').textContent(),protocol);
          assert.equal(await page.locator('#step-label').textContent(),'1 / '+run.steps.length);
          await page.click('#next');
          assert.equal(await page.locator('#step-label').textContent(),'2 / '+run.steps.length);
          await page.click('#prev');
          await page.locator('#scrub').evaluate(input=>{input.value=input.max;input.dispatchEvent(new Event('input',{bubbles:true}));});
          assert.equal(await page.locator('#step-label').textContent(),run.steps.length+' / '+run.steps.length);
          const expected=run.steps.at(-1).invariants;
          assert.equal(await page.locator('.inv.fail').count(),Object.values(expected).filter(v=>v===false).length);
          await page.click('#reset');
          assert.equal(await page.locator('#step-label').textContent(),'1 / '+run.steps.length);
        }
        await page.click('#compare');
        assert.equal(await page.locator('.runs.comparing .run').count(),2);
      }
    }
    await page.selectOption('#source','formal');
    await page.selectOption('#scenario','race');
    await page.click('#vulnerable');
    await page.getByRole('button',{name:/^Step 3:/}).click();
    assert.equal(await page.locator('#step-label').textContent(), '3 / '+await page.locator('.event-dot').count());
    await page.click('#reset');
    await page.click('#play');
    await page.waitForFunction(()=>document.querySelector('#step-label').textContent.startsWith('2 /'));
    await page.click('#play');
    assert.equal(await page.locator('#play').getAttribute('aria-label'),'Play trace');
    await page.locator('#scrub').evaluate(input=>{input.value=input.max;input.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#lab').screenshot({path:new URL('desktop-trace.png',out).pathname});
    await page.click('#compare');
    await page.locator('#scrub').evaluate(input=>{input.value=input.max;input.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#lab').screenshot({path:new URL('desktop-comparison.png',out).pathname});
  }
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:844});
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'horizontal page overflow at '+width);
    if(width===390){
      await page.screenshot({path:new URL('mobile-hero.png',out).pathname});
      await page.locator('#lab').screenshot({path:new URL('mobile-lab.png',out).pathname});
    }
  }
  assert.deepEqual(errors,[]);
  console.log(smoke?'Browser smoke passed (no evidence assertions)':'Browser passed: six chapters, 12 traces, step navigation, scrubbing, reset, comparison, autoplay, desktop and mobile layout.');
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
