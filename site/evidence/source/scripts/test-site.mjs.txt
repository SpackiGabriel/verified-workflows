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
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:'reduce',locale:'en-US',colorScheme:'dark'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url+'/investigation.html');
  await page.locator('h1').waitFor();
  assert.equal(await page.locator('article > section:not(.lab)').count(),6);
  assert.equal(await page.locator('.contents a').count(),6);
  await page.screenshot({path:new URL('desktop-investigation.png',out).pathname});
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
      await page.screenshot({path:new URL('mobile-investigation.png',out).pathname});
      await page.locator('#lab').screenshot({path:new URL('mobile-lab.png',out).pathname});
    }
  }
  assert.deepEqual(errors,[]);
  const evidence=JSON.parse(await readFile(new URL('../site/evidence/implementation.json',import.meta.url),'utf8'));
  const story=['vulnerable','corrected'].flatMap(protocol=>evidence.runs.find(run=>run.scenario==='race'&&run.protocol===protocol).steps);
  for(const direction of ['bench','film','ledger']){
    await page.setViewportSize({width:1440,height:900});
    await page.goto(url+'/?direction='+direction);
    await page.locator('#story-play:enabled').waitFor();
    assert.equal(await page.locator('html').getAttribute('data-direction'),direction);
    assert.equal(await page.locator('#paid').textContent(),'$'+story[0].state.transfers*100);
    await page.screenshot({path:new URL('direction-'+direction+'-desktop.png',out).pathname});
    if(direction==='bench')await page.screenshot({path:new URL('desktop-hero.png',out).pathname});
    await page.click('#story-next');
    assert.equal(await page.locator('#event-text').textContent(),story[1].action);
    await page.click('#story-back');
    assert.equal(await page.locator('#event-text').textContent(),story[0].action);
    const firstFailure=story.findIndex(step=>step.invariants.singleEffect===false);
    for(const index of [firstFailure,story.length-1]){
      await page.locator('#story-scrub').evaluate((input,index)=>{input.value=index;input.dispatchEvent(new Event('input',{bubbles:true}))},index);
      assert.equal(await page.locator('#event-text').textContent(),story[index].action);
      assert.equal(await page.locator('#paid').textContent(),'$'+story[index].state.transfers*100);
      assert.equal(await page.locator('#ledger-count').textContent(),story[index].state.ledger+' entr'+(story[index].state.ledger===1?'y':'ies'));
      await page.screenshot({path:new URL('direction-'+direction+(index===firstFailure?'-failure':'-corrected')+'.png',out).pathname});
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'story page overflow: '+direction);
    await page.screenshot({path:new URL('direction-'+direction+'-mobile.png',out).pathname});
    if(direction==='bench'){
      await page.locator('#story-scrub').evaluate(input=>{input.value=0;input.dispatchEvent(new Event('input',{bubbles:true}))});
      await page.screenshot({path:new URL('mobile-hero.png',out).pathname});
    }
  }
  await page.goto(url);
  await page.locator('#story-play:enabled').waitFor();
  await page.click('#story-play');
  await page.waitForFunction(()=>document.querySelector('#event-count').textContent.startsWith('2 /'));
  await page.click('#story-play');
  assert.equal(await page.locator('#story-play').getAttribute('aria-label'),'Play experiment');
  assert.equal(await page.locator('.coin-one').evaluate(node=>getComputedStyle(node).transitionDuration),'0s');
  // Check actual animated transitions in normal motion mode, not only the reduced-motion screenshots.
  await page.emulateMedia({reducedMotion:'no-preference'});
  const firstTransfer=story.findIndex(step=>step.state.transfers===1);
  for(const direction of ['bench','film','ledger']){
    await page.setViewportSize({width:1440,height:900});
    await page.goto(url+'/?direction='+direction);
    await page.locator('#story-play:enabled').waitFor();
    await page.locator('#story-scrub').evaluate((input,index)=>{input.value=index;input.dispatchEvent(new Event('input',{bubbles:true}))},firstTransfer-1);
    await page.click('#story-next');
    if(direction==='ledger'){
      assert.ok(await page.locator('#register-first').evaluate(el=>el.getAnimations().some(animation=>animation.playState==='running')));
    }else{
      assert.equal(await page.locator('.pulse-api').evaluate(el=>el.classList.contains('active')),true);
      const position=await page.locator('.pulse-api').evaluate(el=>el.getCTM().e);
      await page.waitForFunction(initial=>Math.abs(document.querySelector('.pulse-api').getCTM().e-initial)>1,position);
    }
    await page.screenshot({path:new URL('direction-'+direction+'-motion.png',out).pathname});
  }
  assert.deepEqual(errors,[]);
  console.log(smoke?'Browser smoke passed':'Browser passed: six chapters, 12 traces, step navigation, scrubbing, reset, comparison, playback, three animated directions, reduced motion, desktop and mobile layout.');
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
