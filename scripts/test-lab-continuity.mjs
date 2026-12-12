import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
import {startServer} from './serve.mjs';
const server=await startServer();
const base=`http://127.0.0.1:${server.address().port}`;
const out=new URL('../docs/screenshots/redesign/',import.meta.url);
const evidence=Object.fromEntries(await Promise.all(['formal','implementation'].map(async kind=>[kind,JSON.parse(await readFile(new URL('../site/evidence/'+kind+'.json',import.meta.url),'utf8'))])));
const axePath=process.env.AXE_MODULE;
const axe=axePath?createRequire(import.meta.url)(axePath):null;
let browser;
try{
  await mkdir(out,{recursive:true});
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({locale:'en-US',colorScheme:'light',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const lang of ['en','pt-BR'])for(const theme of ['light','dark'])for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(base+`/investigation.html?lang=${lang}&theme=${theme}&test-width=${width}`);
    await page.locator('#formal-summary .raw-summary').waitFor();
    await page.locator('#implementation-summary .raw-summary').waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),theme);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${lang}/${theme}/${width} overflow`);
    for(const kind of ['formal','implementation']){
      const details=page.locator('#'+kind+'-summary .raw-summary');
      const pre=details.locator('pre');
      assert.equal(await details.evaluate(el=>el.open),false);
      assert.equal(await pre.isVisible(),false);
      assert.deepEqual(JSON.parse(await pre.textContent()),evidence[kind].summary);
      await details.locator('summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await details.evaluate(el=>el.open),true);
      assert.ok(await pre.evaluate(el=>el.getBoundingClientRect().height<=360.5));
      await page.keyboard.press('Enter');
      assert.equal(await details.evaluate(el=>el.open),false);
    }
    if(axe){
      await page.evaluate(axe.source);
      const result=await page.evaluate(async()=>await window.axe.run());
      assert.deepEqual(result.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),[],`${lang}/${theme}/${width} axe`);
    }
    if(process.argv.includes('--capture')&&width!==320){
      await page.locator('#counterexample').screenshot({path:new URL(`juice-evidence-summary-${lang}-${theme}-${width}.png`,out).pathname});
      await page.locator('#lab').screenshot({path:new URL(`juice-lab-continuity-${lang}-${theme}-${width}.png`,out).pathname});
    }
  }
  await page.goto(base+'/investigation.html?lang=en&theme=dark');
  const disclosure=page.locator('#formal-summary .raw-summary');
  await disclosure.locator('summary').click();
  await page.locator('#site-language').selectOption('pt-BR');
  assert.equal(await disclosure.evaluate(el=>el.open),true);
  assert.deepEqual(JSON.parse(await disclosure.locator('pre').textContent()),evidence.formal.summary);
  const noJs=await browser.newPage({javaScriptEnabled:false,colorScheme:'dark'});
  await noJs.goto(base+'/investigation.html');
  assert.equal(await noJs.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(10, 13, 16)');
  assert.deepEqual(errors,[]);
  console.log('Lab continuity: 12 locale/theme/width combinations, original summaries intact, keyboard disclosure, preserved language state, no-JS dark fallback'+(axe?', axe zero violations':' (axe not requested)')+' passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
