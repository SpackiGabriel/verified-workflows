import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './serve.mjs';

// Isolated component test: inject integration tags if not yet present on this branch.
const server=await startServer();
const base=`http://127.0.0.1:${server.address().port}`;
const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
let browser;
try {
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/index.html?*',async route=>{
    if(!html.includes('case-study-context.js')){
      await route.fulfill({contentType:'text/html',body:html.replace('</head>','<link rel="stylesheet" href="case-study-context.css"><script type="module" src="case-study-context.js"></script></head>')});
    }else await route.continue();
  });
  await page.goto(base+'/index.html?direction=bench&theme=dark&lang=en');
  const section=page.locator('#why-built-this');
  await section.waitFor();
  assert.equal(await section.locator('h2').textContent(),'Why I built this');
  assert.equal(await section.locator('li').count(),3);
  const links=await section.locator('li a').evaluateAll(nodes=>nodes.map(n=>n.href));
  assert.deepEqual(links,['https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/','https://codeleap.co.uk/portfolio/crm-sales-automation-events/','https://soleira.app/']);
  assert.ok(await section.locator('a').last().getAttribute('href').then(s=>s.endsWith('investigation.html?direction=bench&theme=dark&lang=en#evidence')));
  await section.locator('li a').first().focus();
  await page.evaluate(()=>document.documentElement.lang='pt-BR');
  await page.getByRole('heading',{name:'Por que fiz isso?'}).waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement.href),links[0]);
  assert.match(await section.textContent(),/Do contrato assinado à fatura/);
  await page.setViewportSize({width:390,height:844});
  await section.scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await section.locator('li').count(),3);
  assert.deepEqual(errors,[]);
  console.log('Editorial component: EN/PT-BR, public links, preserved URL, focus and mobile overflow passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
