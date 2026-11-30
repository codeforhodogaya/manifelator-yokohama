import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import worker from '../worker/index.mjs';
const A=globalThis.ManifelatorActivity;
function env(){
 const db=new DatabaseSync(':memory:');
 db.exec(fs.readFileSync(new URL('../drizzle/0000_striped_miss_america.sql',import.meta.url),'utf8'));
 const DB={prepare(sql){return {bind(...args){return {
  async first(){return db.prepare(sql).get(...args);},
  async run(){const r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}};}
 };}};}};
 return {DB,ASSETS:{fetch:async()=>new Response('static assets')},db};
}
const request=(method='GET',user='user-a',body,origin='https://site.test')=>new Request('https://site.test/api/activity',{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),'Content-Type':'application/json','Origin':origin},...(body?{body:JSON.stringify(body)}:{})});
test('SQL migration・利用者隔離・競合検知・継続保存を検証',async()=>{const e=env();try{assert.equal((await worker.fetch(request('GET',''),e)).status,401);let initial=await (await worker.fetch(request(),e)).json();assert.equal(initial.revision,0);const d=A.fresh();d.history=[{date:'2026-10-05',message:'本人だけの記録'}];let r=await worker.fetch(request('PUT','user-a',{revision:0,data:d}),e);assert.equal(r.status,200);assert.equal((await r.json()).revision,1);r=await worker.fetch(request('PUT','user-a',{revision:0,data:d}),e);assert.equal(r.status,409);assert.equal((await (await worker.fetch(request('GET','user-b'),e)).json()).data.history.length,0);const read=await (await worker.fetch(request(),e)).json();assert.equal(read.data.history[0].message,'本人だけの記録');assert.equal((await worker.fetch(request('PUT','user-a',{revision:1,data:d}),e)).status,200);}finally{e.db.close();}});
test('外部Origin・不正入力を拒否し、静的ページは維持',async()=>{const e=env();try{assert.equal((await worker.fetch(request('PUT','user-a',{revision:0,data:A.fresh()},'https://evil.test'),e)).status,403);assert.equal((await worker.fetch(request('PUT','user-a',{revision:0,data:{}}),e)).status,400);assert.equal((await worker.fetch(request('POST'),e)).status,405);assert.equal(await (await worker.fetch(new Request('https://site.test/'),e)).text(),'static assets');}finally{e.db.close();}});

test('公開データだけにCORSと正しい形式を付け、活動APIは匿名拒否・非共有を保持',async()=>{const e=env();try{for(const [name,mime] of [['catalog.jsonld','application/ld+json'],['catalog.ttl','text/turtle'],['projects.csv','text/csv']]){const r=await worker.fetch(new Request('https://site.test/open-data/'+name),e);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'*');assert.match(r.headers.get('Content-Type'),new RegExp(mime.replace('+','\\+')));}const r=await worker.fetch(new Request('https://site.test/api/activity'),e);assert.equal(r.status,401);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);assert.equal((await worker.fetch(new Request('https://site.test/'),e)).headers.get('Access-Control-Allow-Origin'),null);}finally{e.db.close();}});
