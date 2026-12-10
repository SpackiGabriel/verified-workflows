import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { evidenceCopy } from '../site/i18n-evidence.js';

const root=new URL('../',import.meta.url);
const shots=new URL('docs/screenshots/',root);
await mkdir(shots,{recursive:true});
const evidence=JSON.parse(await readFile(new URL('site/evidence/implementation.json',root),'utf8'));
const frames=['vulnerable','corrected'].flatMap(protocol=>evidence.runs.find(run=>run.scenario==='race'&&run.protocol===protocol).steps.map((step,index)=>({protocol,step,index})));
const firstFailure=frames.findIndex(({step})=>step.invariants.singleEffect===false);
const firstCorrected=frames.findIndex(frame=>frame.protocol==='corrected');
const firstTransfer=frames.findIndex(({step})=>step.state.transfers===1);
const server=await startServer();
const base='http://127.0.0.1:'+server.address().port;
let browser;
const errors=[];
const dimensions=[['desktop',1440,900],['mobile',390,844],['small',320,720]];
const currency=(lang,value)=>new Intl.NumberFormat(lang==='en'?'en-US':'pt-BR',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(value);
async function capture(p,name){
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await p.screenshot({path:new URL('juice-'+name+'.png',shots).pathname});
}
async function open(p,query){
  await p.goto(base+'/?'+query);
  await p.locator('#story-play:enabled').waitFor();
}
async function scrub(p,i){
  await p.locator('#story-scrub').evaluate((input,i)=>{input.value=i;input.dispatchEvent(new Event('input',{bubbles:true}));},i);
}
async function validateFrame(p,index,lang){
  const {step,protocol}=frames[index];
  assert.equal(await p.locator('#event-text').textContent(),lang==='en'?step.action:evidenceCopy[step.action]);
  assert.equal(await p.locator('#paid').textContent(),currency(lang,100*step.state.transfers));
  assert.equal(await p.locator('#bench-invariant-value').textContent(),step.state.transfers+' / 1');
  assert.equal(await p.locator('#scene').getAttribute('data-protocol'),protocol);
  assert.equal(await p.locator('#scene').getAttribute('data-bad'),String(step.invariants.singleEffect===false));
  assert.equal(await p.locator('#event-count').textContent(),(index+1)+' / '+frames.length);
  assert.equal(await p.locator(protocol==='vulnerable'?'#run-unsafe':'#run-safe').getAttribute('aria-current'),'step');
  assert.equal(await p.locator(protocol==='vulnerable'?'#run-safe':'#run-unsafe').getAttribute('aria-current'),null);
}
async function layout(p,w,h){
  const result=await p.evaluate(()=>{
    const box=selector=>{const el=document.querySelector(selector),r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,scroll:el.scrollWidth,client:el.clientWidth}};
    return {doc:document.documentElement.scrollWidth,header:box('.topbar'),stage:box('.scene'),play:box('#story-play'),slider:box('#story-scrub'),transport:box('.transport'),runUnsafe:box('#run-unsafe'),runSafe:box('#run-safe'),ledger:box('.ledger-indicator'),invariant:box('.bench-invariant')};
  });
  assert.ok(result.doc<=w,'horizontal overflow '+JSON.stringify(result));
  assert.ok(result.play.bottom<=h,'play must be in first viewport '+JSON.stringify(result));
  assert.ok(result.stage.bottom<=h,'mechanism must be in first viewport '+JSON.stringify(result));
  assert.ok(result.play.scroll<=result.play.client+1,'play text overflow '+JSON.stringify(result));
  assert.ok(result.transport.scroll<=result.transport.client+1,'transport overflow '+JSON.stringify(result));
  assert.ok(result.slider.width>=25,'scrubber is unusably narrow');
  assert.ok(result.runUnsafe.right<=result.runSafe.left+1,'run results overlap');
  assert.ok(result.ledger.right<=result.invariant.left+1,'instrument readouts overlap');
  return {header:Math.round(result.header.height),scene:Math.round(result.stage.bottom),play:Math.round(result.play.bottom)};
}
async function fullReplay(p,reduced){
  await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await open(p,'direction=bench&theme='+ (reduced?'light':'dark')+'&lang=en');
  await p.evaluate(()=>{
    window.juiceReplay={events:[document.querySelector('#event-count').textContent],raf:[],longTasks:[],shifts:[]};
    const stats=window.juiceReplay;
    new MutationObserver(()=>stats.events.push(document.querySelector('#event-count').textContent)).observe(document.querySelector('#event-count'),{childList:true,characterData:true,subtree:true});
    if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>stats.longTasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask',buffered:true});
    if(PerformanceObserver.supportedEntryTypes.includes('layout-shift'))new PerformanceObserver(list=>stats.shifts.push(...list.getEntries().filter(e=>!e.hadRecentInput).map(e=>e.value))).observe({type:'layout-shift',buffered:true});
    let last;
    const tick=now=>{if(last!==undefined)stats.raf.push(now-last);last=now;requestAnimationFrame(tick)};
    requestAnimationFrame(tick);
  });
  const begin=Date.now();
  await p.locator('#story-play').click();
  await p.waitForFunction(total=>document.querySelector('#event-count').textContent===total+' / '+total,frames.length,{timeout:23000});
  const elapsed=Date.now()-begin;
  assert.ok(elapsed>=18000&&elapsed<=22000,'duration '+elapsed);
  await validateFrame(p,frames.length-1,'en');
  const data=await p.evaluate(()=>window.juiceReplay);
  const visited=[...new Set(data.events)];
  assert.deepEqual(visited,frames.map((_,index)=>(index+1)+' / '+frames.length),'playback skipped a recorded state');
  const fps=data.raf.length*1000/data.raf.reduce((a,b)=>a+b,0);
  const cls=data.shifts.reduce((a,b)=>a+b,0);
  console.log('Playback '+(reduced?'reduced':'normal')+': '+elapsed+'ms, '+fps.toFixed(1)+' avg rAF/s, '+data.longTasks.length+' long tasks, observed CLS '+cls.toFixed(4));
}
try{
  browser=await chromium.launch({headless:true});
  const p=await browser.newPage({locale:'en-US',viewport:{width:1440,height:900},reducedMotion:'reduce'});
  p.on('pageerror',error=>errors.push(error.message));
  p.on('console',message=>{if(message.type()==='error'&&!message.text().includes('Failed to load resource'))errors.push(message.text())});
  for(const theme of ['dark','light'])for(const lang of ['en','pt-BR'])for(const [size,w,h] of dimensions){
    await p.setViewportSize({width:w,height:h});
    await open(p,'direction=bench&theme='+theme+'&lang='+lang);
    assert.equal(await p.locator('html').getAttribute('data-theme'),theme);
    assert.equal(await p.locator('html').getAttribute('lang'),lang);
    assert.ok(await p.locator('#hero-play').isHidden(),'duplicate CTA');
    assert.ok(await p.locator('.bench-context-link').isVisible());
    const metrics=await layout(p,w,h);
    console.log(theme+' '+lang+' '+size+' '+JSON.stringify(metrics));
    assert.equal(await p.locator('#run-unsafe .run-amount').textContent(),currency(lang,100*frames[firstCorrected-1].step.state.transfers));
    assert.equal(await p.locator('#run-safe .run-amount').textContent(),currency(lang,100*frames.at(-1).step.state.transfers));
    for(let index=0;index<frames.length;index++){
      await scrub(p,index);
      await validateFrame(p,index,lang);
      if([0,firstFailure,frames.length-1].includes(index)){
        await layout(p,w,h);
        if((size==='desktop'&&lang==='en')||(size==='mobile'&&lang==='pt-BR')||(size==='small'&&lang==='pt-BR')){
          await capture(p,theme+'-'+lang+'-'+size+'-'+(index===0?'ready':index===firstFailure?'duplicate':'corrected'));
        }
      }
    }
    await p.locator('#run-unsafe').click();
    await validateFrame(p,0,lang);
    await p.locator('#run-safe').click();
    await validateFrame(p,firstCorrected,lang);
  }
  await p.setViewportSize({width:1440,height:900});
  await open(p,'direction=bench&theme=dark&lang=en&benchView=scope');
  await p.locator('#run-safe').click();
  await validateFrame(p,firstCorrected,'en');
  await scrub(p,frames.length-1);
  await capture(p,'scope-corrected');
  await open(p,'direction=bench&theme=dark&lang=en&x=one&x=two#theatre');
  await scrub(p,firstFailure);
  await p.locator('.theme-toggle').focus();
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
  assert.ok(await p.locator('.theme-toggle').evaluate(el=>el===document.activeElement));
  await validateFrame(p,firstFailure,'en');
  await p.locator('#site-language').selectOption('pt-BR');
  await validateFrame(p,firstFailure,'pt-BR');
  const url=new URL(p.url());
  assert.equal(url.hash,'#theatre');
  assert.equal(url.searchParams.get('direction'),'bench');
  assert.equal(url.searchParams.get('theme'),'light');
  assert.deepEqual(url.searchParams.getAll('x'),['one','two']);
  assert.equal(url.searchParams.get('lang'),'pt-BR');
  await p.locator('#run-safe').focus();
  await p.keyboard.press('Enter');
  await validateFrame(p,firstCorrected,'pt-BR');
  assert.ok(await p.locator('#run-safe').evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')));
  await capture(p,'keyboard-focus');
  for(const direction of ['film','ledger']){
    await open(p,'direction='+direction+'&theme=light&lang=en');
    assert.equal(await p.locator('html').getAttribute('data-direction'),direction);
    assert.ok(await p.locator('.bench-runway').isHidden());
    await scrub(p,firstFailure);
    await validateFrame(p,firstFailure,'en');
  }
  await p.emulateMedia({reducedMotion:'no-preference'});
  await open(p,'direction=bench&theme=light&lang=en');
  await p.locator('#story-next').click();
  assert.ok(await p.locator('.pulse-intent-api').evaluate(el=>el.classList.contains('active')));
  await scrub(p,firstTransfer-1);
  await p.locator('#story-next').click();
  const x=await p.locator('.pulse-api').evaluate(el=>el.getCTM().e);
  await p.waitForFunction(x=>Math.abs(document.querySelector('.pulse-api').getCTM().e-x)>1,x);
  await capture(p,'light-motion');
  await scrub(p,firstFailure-1);
  await p.locator('#story-next').click();
  assert.ok(await p.locator('.pulse-worker').evaluate(el=>el.classList.contains('active')));
  await capture(p,'failure-motion');
  await p.emulateMedia({reducedMotion:'reduce'});
  await open(p,'direction=bench&theme=dark&lang=en');
  await p.locator('#story-next').click();
  assert.equal(await p.locator('.pulse-intent-api').evaluate(el=>getComputedStyle(el).display),'none');
  assert.equal(await p.locator('.coin-one').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
  await fullReplay(p,false);
  await fullReplay(p,true);
  assert.deepEqual(errors,[]);
  console.log('Final Bench validation passed: 12 viewport/locale/theme combinations, all 16 recorded states, independent run selection, keyboard, URL, alternate directions, normal and reduced playback.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
