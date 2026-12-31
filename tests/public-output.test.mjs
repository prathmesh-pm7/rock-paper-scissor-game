import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {test} from 'node:test';
const root=resolve('rock-paper-scissor');
const dist=resolve(root,'dist');
function files(directory) {
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>
    entry.isDirectory()?files(join(directory,entry.name)):[join(directory,entry.name)]);
}
test('static public build includes only explicit runtime files and exact asset bytes',()=>{
 const listed=JSON.parse(execFileSync(process.execPath,[resolve(root,'build-public.mjs'),'--list'],{encoding:'utf8'}));
 execFileSync(process.execPath,[resolve(root,'build-public.mjs')],{stdio:'inherit'});
 const actual=files(dist).map(p=>relative(dist,p).split(sep).join('/')).sort();
 assert.deepEqual(actual,[...listed].sort());
 for (const file of listed) assert.deepEqual(readFileSync(resolve(dist,file)),readFileSync(resolve(root,file)));
 for (const forbidden of ['tests/mobile-browser.mjs','README.md','build-public.mjs','package.json','package-lock.json','.git/config','vercel.json']) {
   assert.equal(actual.includes(forbidden),false,forbidden);
 }
 const config=JSON.parse(readFileSync(resolve(root,'vercel.json'),'utf8'));
 assert.equal(config.framework,null); assert.equal(config.outputDirectory,'dist');
 assert.equal(config.buildCommand,'node build-public.mjs');assert.equal(config.installCommand,'');
 assert(config.headers.some(rule=>rule.headers.some(h=>h.key==='Content-Security-Policy'&&h.value.includes("frame-ancestors 'none'"))));
 if (listed.includes('sw.js')) {
   const worker=readFileSync(resolve(dist,'sw.js'),'utf8');
   const paths=JSON.parse(worker.match(/const PATHS = (\[[^;]+\]);/)[1]);
   for(const path of paths) assert(listed.includes(path==='./'?'index.html':path),path+' worker resource');
   assert(config.headers.some(rule=>rule.source==='/sw.js'&&rule.headers.some(h=>h.key==='Content-Security-Policy'&&h.value.includes("connect-src 'self'"))));
 }
});
