import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {startServer} from './serve.mjs';

// Test the actual integrated site served by the deployment workflow.
const server=await startServer();
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];
  const out=new URL('../docs/screenshots/redesign/',import.meta.url);
  await mkdir(out,{recursive:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/index.html?theme=dark&lang=en');
  const section=page.locator('#why-built-this');
  await section.waitFor();
  assert.equal(await section.locator('h2').textContent(),'Why I built this');
  assert.equal(await section.locator('li').count(),3);
  const links=await section.locator('li a').evaluateAll(nodes=>nodes.map(n=>n.href));
  assert.deepEqual(links,['https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/','https://codeleap.co.uk/portfolio/crm-sales-automation-events/','https://soleira.app/']);
  assert.ok(await section.locator('a').last().getAttribute('href').then(s=>s.endsWith('investigation.html?theme=dark&lang=en#evidence')));
  await page.locator('#site-language').focus();
  await page.locator('#site-language').selectOption('pt-BR');
  await page.getByRole('heading',{name:'Por que fiz isso?'}).waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'site-language');
  assert.match(await section.textContent(),/Do contrato assinado à fatura/);
  await page.setViewportSize({width:390,height:844});
  await section.scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await section.locator('li').count(),3);
  await page.locator('.menu-btn').click();
  await page.locator('.theme-toggle').click();
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
  assert.equal(await section.locator('a').last().evaluate(a=>new URL(a.href).searchParams.get('theme')),'light');
  assert.equal(await section.locator('a').last().evaluate(a=>new URL(a.href).searchParams.get('lang')),'pt-BR');
  for(const lang of ['en','pt-BR'])for(const theme of ['light','dark'])for(const width of [390,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(base+`/index.html?theme=${theme}&lang=${lang}`);
    await section.waitFor();
    await page.locator('h1').waitFor({state:'attached'});
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
    assert.equal(await section.locator('h2').textContent(),lang==='en'?'Why I built this':'Por que fiz isso?');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang}/${theme}/${width} overflow`);
    assert.equal(await section.locator('.case-context-flow').count(),3);
    assert.equal(await section.locator('.case-context-flow[aria-hidden=true]').count(),3);
    if(process.argv.includes('--capture'))await section.screenshot({path:new URL(`juice-context-${lang}-${theme}-${width}.png`,out).pathname});
  }
  assert.deepEqual(errors,[]);
  console.log('Editorial component: EN/PT-BR, public links, preserved URL, focus and mobile overflow passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
