import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from './serve.mjs';
const server=await startServer(); const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:'pt-BR',reducedMotion:'reduce'});
 const session=await page.context().newCDPSession(page);
 await session.send('Network.enable');
 await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});
 await session.send('Emulation.setCPUThrottlingRate',{rate:4});
 await page.addInitScript(()=>{window.shifts=[];new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.shifts.push({value:e.value,time:e.startTime,sources:e.sources.map(s=>({node:s.node?.id||s.node?.className||s.node?.nodeName,prev:[s.previousRect.x,s.previousRect.y,s.previousRect.width,s.previousRect.height],now:[s.currentRect.x,s.currentRect.y,s.currentRect.width,s.currentRect.height]}))})}).observe({type:'layout-shift',buffered:true})});
 for(const theme of ['dark','light']){
  await page.goto('http://127.0.0.1:'+server.address().port+'/?lang=pt-BR&theme='+theme);
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='1');
  await page.waitForTimeout(500);
  const result=await page.evaluate(()=>({sum:window.shifts.reduce((n,e)=>n+e.value,0),entries:window.shifts}));
  console.log(theme,JSON.stringify(result));
  // Sum all observed startup shifts (conservative relative to the CLS session window).
  assert.ok(result.sum<=.1,theme+' startup layout shifts exceed 0.1');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
