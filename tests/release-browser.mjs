import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const sourceRoot=resolve('rock-paper-scissor');
const root=process.env.PUBLIC_BUILD==='1'?resolve(sourceRoot,'dist'):sourceRoot;
const config=JSON.parse(await readFile(resolve(sourceRoot,'vercel.json'),'utf8'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const appHeaders=Object.fromEntries(config.headers.slice(0,2).flatMap(x=>x.headers).map(({key,value})=>[key,value]));
const swHeaders=Object.fromEntries(config.headers.filter(x=>x.source==='/(.*)'||x.source==='/sw.js').flatMap(x=>x.headers).map(({key,value})=>[key,value]));
assert.match(appHeaders['Content-Security-Policy'],/connect-src 'none'/);
assert.match(swHeaders['Content-Security-Policy'],/connect-src 'self'/);
const manifest=JSON.parse(await readFile(resolve(root,'manifest.webmanifest'),'utf8'));
assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.display,'standalone');
for (const icon of manifest.icons) {
 const size=Number(icon.sizes.split('x')[0]); const png=await readFile(resolve(root,icon.src));
 assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
}
let offlineNetwork=false, revisedPolicy=false;
const server=createServer(async(req,res)=>{
 if(offlineNetwork){res.destroy();return;}
 const path=new URL(req.url,'http://localhost').pathname;
 const file=resolve(root,path==='/'?'index.html':path.slice(1));
 if(!file.startsWith(root+'/')) {res.writeHead(404).end();return;}
 try {
  let data=await readFile(file);
  if(revisedPolicy && path==='/privacy.html') data=Buffer.from(data.toString().replace('</main>','<p>Updated policy version test</p></main>'));
  const headers=path==='/sw.js'?swHeaders:appHeaders;
  for(const [key,value] of Object.entries(headers))res.setHeader(key,value);
  res.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream');res.end(data);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();page.setDefaultTimeout(20000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const response=await page.goto(base);
 assert.match(response.headers()['content-security-policy'],/worker-src 'self'/);
 await page.getByText('Ready offline',{exact:true}).waitFor();
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 const installed=await page.evaluate(async()=>{
   const names=await caches.keys();
   const cache=await caches.open(names.find(n=>n.includes('-app-shell-')));
   return (await cache.keys()).map(r=>new URL(r.url).pathname);
 });
 for(const route of ['/','/privacy.html','/terms.html','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png']) assert(installed.includes(route));
 assert(installed.every(route=>!route.includes('?')&&!route.includes('/api/')&&!route.includes('/admin')));
 const blocked=await page.evaluate(async()=>{try{await fetch('/index.html');return false;}catch{return true;}});
 assert.equal(blocked,true);
 await page.locator('[data-move=rock]').click();assert.equal(await page.locator('#total-rounds').textContent(),'1');
 offlineNetwork=true;
 await context.setOffline(true);
 await page.reload();
 await page.locator('[data-move=paper]').click();assert.equal(await page.locator('#total-rounds').textContent(),'2');
 await page.getByRole('link',{name:'Privacy policy',exact:true}).click();
 await page.getByRole('heading',{name:'Privacy policy',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await page.getByRole('link',{name:'Terms & conditions',exact:true}).click();
 await page.getByRole('heading',{name:'Terms & conditions',exact:true}).waitFor();
 await page.getByRole('link',{name:'Return to RPS',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('#total-rounds')?.textContent==='2');
 assert.equal(await page.locator('#total-rounds').textContent(),'2');
 offlineNetwork=false;
 await context.setOffline(false);
 revisedPolicy=true;
 await page.getByRole('link',{name:'Privacy policy',exact:true}).click();
 await page.getByText('Updated policy version test',{exact:true}).waitFor();
 offlineNetwork=true;
 await context.setOffline(true);
 await page.reload();
 await page.getByText('Updated policy version test',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Manifest/icon, same-origin shell cache, offline interaction, policy navigation and CSP tests passed.');
}finally{if(browser)await browser.close();server.close();}
