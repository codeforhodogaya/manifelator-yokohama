// Phase1 ships an explicitly precomputed fallback. Worker A integration/decision remains phase2.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {Parser} from 'n3';import {queryRegistry} from '../worker/sparql-source.mjs';
const dir='dist/sparql-demo';fs.mkdirSync(dir,{recursive:true});
const ttl=fs.readFileSync('dist/open-data/sample.ttl','utf8'),quads=new Parser().parse(ttl);
if(quads.length!==32)throw Error('Expected 32 sample triples');
const convert=t=>t.termType==='NamedNode'?{type:'uri',value:t.value}:{type:'literal',value:t.value,datatype:t.datatype.value};
const triples=quads.map(q=>[q.subject,q.predicate,q.object].map(convert));
const query='PREFIX schema: <https://schema.org/>\nPREFIX mf: <https://codeforhodogaya.github.io/manifelator-yokohama/open-data/vocab/#>\nSELECT ?proposal ?title ?year1 ?year2 WHERE { ?proposal schema:name ?title ; mf:year1Jpy ?year1 ; mf:year2Jpy ?year2 . } ORDER BY ?proposal LIMIT 20';
const count='SELECT (COUNT(*) AS ?count) WHERE { ?s ?p ?o }';
const results=[await queryRegistry(query,triples),await queryRegistry(count,triples)];
if(results[0].results.bindings.length!==2||results[1].results.bindings[0].count.value!=='32')throw Error('Demo expected results mismatch');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const [file,bytes]of [['sample.ttl',ttl],['compare.rq',query],['count.rq',count],['compare-results.json',JSON.stringify(results[0],null,2)],['count-results.json',JSON.stringify(results[1],null,2)]])fs.writeFileSync(path.join(dir,file),bytes);
const artifacts=Object.fromEntries(fs.readdirSync(dir).filter(n=>!['index.html','metadata.json'].includes(n)).map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,n))).digest('hex')]));
fs.writeFileSync(path.join(dir,'metadata.json'),JSON.stringify({version:'0.35.1-static.1',mode:'B-precomputed-provisional',decisionDue:'2026-12-09',generatedOn:'2026-12-01',tripleCount:32,engine:'@comunica/query-sparql-rdfjs@5.4.1',artifacts},null,2));
fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>固定SPARQL例｜Manifelator YOKOHAMA-SHIGI</title><link rel="stylesheet" href="../styles.css"><header class="topbar"><a href="../#open-data">データ出力・再利用へ</a></header><main style="max-width:60rem;margin:auto;padding:1rem"><h1>固定サンプルのSPARQL例</h1><p class="note">架空サンプル32三つ組の事前計算結果です。この画面でクエリを実行していません。共通台帳や利用者の未公開政策を検索しません。案Aの実機検証・採否は12月9日までの後続工程です。</p>'+[query,count].map((q,i)=>'<section class="page-panel"><h2>'+(i?'三つ組の数':'原案と試算案の年度額')+'</h2><pre style="white-space:pre-wrap">'+escape(q)+'</pre><pre style="white-space:pre-wrap">'+escape(JSON.stringify(results[i],null,2))+'</pre></section>').join('')+'<a href="sample.ttl">入力RDF</a> / <a href="compare.rq">比較クエリ</a> / <a href="count.rq">件数クエリ</a> / <a href="compare-results.json">事前結果JSON</a> / <a href="metadata.json">版・ハッシュ</a><p><a href="../sparql-notices.txt">検索ライブラリの第三者表示</a></p></main></html>');
console.log(JSON.stringify({mode:'B-precomputed-provisional',triples:32,rows:2,count:32}));
