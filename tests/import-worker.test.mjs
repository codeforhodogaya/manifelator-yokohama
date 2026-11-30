import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {Miniflare,createFetchMock} from 'miniflare';
test('実WorkerエンジンでURLインポートが成功し、Node専用のredirect値を使わない',async()=>{
 const mock=createFetchMock();mock.disableNetConnect();
 mock.get('https://cloudflare-dns.com').intercept({method:'GET',path:/dns-query/}).reply(200,JSON.stringify({Answer:[{type:1,data:'93.184.216.34'}]})).persist();
 mock.get('https://candidate.org').intercept({method:'GET',path:'/ideas/'}).reply(200,'<main><h1>政策</h1><p>原文と条件を保持して政策を整備します。</p></main>',{headers:{'content-type':'text/html; charset=utf-8'}});
 const code=fs.readFileSync(new URL('../worker/import-source.mjs',import.meta.url),'utf8');const mf=new Miniflare({modules:true,script:code+'\nexport default {fetch(request){return importSource(request);}}',fetchMock:mock,cf:false,compatibilityDate:'2026-07-01'});
 try{const response=await mf.dispatchFetch('https://app.example/api/import-source',{method:'POST',headers:{Origin:'https://app.example','Content-Type':'application/json','oai-authenticated-user-id':'runtime-test-fixture'},body:JSON.stringify({url:'https://candidate.org/ideas/'})});const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));assert.equal(body.url,'https://candidate.org/ideas/');assert(body.text.includes('原文と条件を保持'));mock.assertNoPendingInterceptors();}finally{await mf.dispose();}
});
