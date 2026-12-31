import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const sourceRoot=resolve('rock-paper-scissor');
const root=process.env.PUBLIC_BUILD==='1'?resolve(sourceRoot,'dist'):sourceRoot;
const config=JSON.parse(await readFile(resolve(sourceRoot,'vercel.json'),'utf8'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.vcf':'text/vcard'};
const common=Object.fromEntries(config.headers.filter(x=>x.source!=='/sw.js').flatMap(x=>x.headers).map(({key,value})=>[key,value]));
const worker=Object.fromEntries(config.headers.filter(x=>x.source==='/(.*)'||x.source==='/sw.js').flatMap(x=>x.headers).map(({key,value})=>[key,value]));
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=resolve(root,pathname==='/'?'index.html':decodeURIComponent(pathname.slice(1)));
 if(!file.startsWith(root+'/')){res.writeHead(404).end();return;}
 try{
  const headers=pathname==='/sw.js'?worker:common;
  for(const [key,value] of Object.entries(headers))res.setHeader(key,value);
  res.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1366,height:900}]){
  const mobile=viewport.width<=390;
  const context=await browser.newContext({viewport,hasTouch:mobile,acceptDownloads:true});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&/Content Security Policy|violates the following/i.test(message.text()))errors.push(message.text())});
  await page.addInitScript(()=>{Math.random=()=>.99;});
  const response=await page.goto(base);
  assert.equal(response.status(),200);
  assert.match(response.headers()['content-security-policy'],/connect-src 'none'/);
  const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  const target=async(locator,label)=>{const box=await locator.boundingBox();assert(box, label+' invisible');assert(box.height>=44&&box.width>=44,label+' touch target '+JSON.stringify(box));return box;};
  assert(await noOverflow(),viewport.width+' overflow at initial load');
  await page.getByText('Ready offline',{exact:true}).waitFor();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  const moves=page.getByRole('group',{name:'Choose your move'});
  for(const name of ['Play Rock','Play Paper','Play Scissors']){
   const control=page.getByRole('button',{name});
   const box=await target(control,name);
   if(mobile||viewport.width===1366)assert(box.y+box.height<=viewport.height+2,'Move must be reachable without scroll '+JSON.stringify(box));
  }
  await page.getByRole('button',{name:'Best of 3',exact:true}).click();
  await page.getByRole('button',{name:'Play Rock'}).click();
  await page.getByRole('button',{name:'Play Rock'}).click();
  await page.getByText('You won the match!',{exact:true}).waitFor();
  assert.equal(await page.locator('#completed-matches').textContent(),'1 W / 0 L');
  assert.equal(await page.locator('#decisive-win-rate').textContent(),'100%');
  assert.equal(await moves.isVisible(),false);
  const replay=page.getByRole('button',{name:'Play again ↻'});
  await target(replay,'Play again');
  if(mobile)assert((await replay.boundingBox()).y+(await replay.boundingBox()).height<=viewport.height+2);
  await replay.click();
  assert.equal(await page.locator('#round-number').textContent(),'0');
  assert.equal(await page.locator('#total-rounds').textContent(),'2');
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button',{name:'Play Rock'}).click();
  assert.equal(await page.locator('#total-rounds').textContent(),'3');
  assert.equal(await page.locator('#completed-matches').textContent(),'1 W / 0 L');
  // Cancelling a mode change must not discard an unfinished match.
  page.once('dialog',dialog=>dialog.dismiss());
  await page.getByRole('button',{name:'Best of 5',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Best of 3',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#round-number').textContent(),'1');
  const saved=await page.evaluate(()=>localStorage.getItem('rps-game-v2'));
  await page.getByRole('button',{name:'Two players',exact:true}).click();
  await page.getByText('Player 1: choose secretly',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Play Rock'}).click();
  await page.getByText('Pass to Player 2',{exact:true}).waitFor();
  assert.equal(await page.locator('#player-image').isVisible(),false);
  assert.equal(await page.locator('#player-image').getAttribute('src'),null);
  assert.equal(await page.locator('#player-label').textContent(),'Choice concealed');
  assert.equal(await page.getByRole('group',{name:'Choose your move'}).isVisible(),false);
  await page.getByRole('button',{name:'Player 2 is ready →'}).click();
  await page.getByText('Player 2: choose secretly',{exact:true}).waitFor();
  assert.equal(await page.locator('#player-image').isVisible(),false);
  await page.getByRole('button',{name:'Play Scissors'}).click();
  await page.getByText('Player 1 wins!',{exact:true}).waitFor();
  assert.equal(await page.locator('#player-label').textContent(),'Rock');
  assert.equal(await page.locator('#computer-label').textContent(),'Scissors');
  await page.getByRole('button',{name:'Next round →'}).click();
  await page.getByRole('button',{name:'Play Paper'}).click();
  await page.getByRole('button',{name:'Player 2 is ready →'}).click();
  await page.getByRole('button',{name:'Play Rock'}).click();
  await page.getByText('Player 1 wins the match!',{exact:true}).waitFor();
  assert.equal(await page.locator('#match-score-you').textContent(),'2');
  await page.getByRole('button',{name:'Play again ↻'}).click();
  assert.equal(await page.locator('#match-score-you').textContent(),'0');
  await page.getByRole('button',{name:'Play Paper'}).click();
  await page.getByRole('button',{name:'vs Computer',exact:true}).click();
  assert.equal(await page.locator('#total-rounds').textContent(),'3');
  assert.equal(await page.locator('#completed-matches').textContent(),'1 W / 0 L');
  assert.equal(await page.evaluate(()=>localStorage.getItem('rps-game-v2')),saved);
  await page.getByRole('button',{name:'Two players',exact:true}).click();
  await page.getByText('Player 1: choose secretly',{exact:true}).waitFor();
  assert.equal(await page.locator('#player-image').getAttribute('src'),null);
  await page.getByRole('button',{name:'vs Computer',exact:true}).click();

  await page.getByRole('button',{name:'Strategy',exact:true}).click();
  await page.getByText('Strategy record',{exact:true}).waitFor();
  assert.equal(await page.locator('#total-rounds').textContent(),'0');
  await page.getByRole('button',{name:'Play Rock'}).click();
  assert.equal(await page.locator('#total-rounds').textContent(),'1');
  assert.equal(await page.evaluate(()=>localStorage.getItem('rps-game-v2')),saved);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rps-strategy-v1')).stats.wins+JSON.parse(localStorage.getItem('rps-strategy-v1')).stats.losses+JSON.parse(localStorage.getItem('rps-strategy-v1')).stats.ties),1);
  await page.reload();
  await page.getByRole('button',{name:'Strategy',exact:true}).click();
  assert.equal(await page.locator('#total-rounds').textContent(),'1');
  await page.getByRole('button',{name:'vs Computer',exact:true}).click();
  assert.equal(await page.locator('#total-rounds').textContent(),'3');
  if(mobile){
   await page.getByRole('link',{name:'Your record ↓'}).click();
   assert.equal(new URL(page.url()).hash,'#stats-title');
   await page.getByRole('link',{name:'Back to play ↑'}).click();
   assert.equal(new URL(page.url()).hash,'#game-title');
  }
  assert(await noOverflow(),viewport.width+' overflow after actions');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Verified '+viewport.width+'px '+'RPS quick match, replay and offline scores');
 }
}finally{if(browser)await browser.close();server.close();}
