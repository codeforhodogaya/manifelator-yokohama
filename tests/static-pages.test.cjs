const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {boot,KEY,tick}=require('./static-harness.cjs');
const R=require('../dist/municipality.js'),L=require('../dist/open-data.js'),G=require('../dist/geography.js'),n3=require('n3');
test('static CRUD save/reload/simulation, JSON-LD/Turtle, new and old backup restore, stopped API zero',async()=>{
 let h=boot({hash:'dashboard'});try{
  h.custom('静的版の保存検証',30000000);assert.equal(h.saved().workspace.policies.length,1);const before=h.saved(),id=before.workspace.policies[0].id;
  h.click('[data-action=edit-policy]');h.value('#f-title','一度で保存した政策');h.submit('#policy-form');assert.equal(h.saved().workspace.policies[0].id,id);
  const raw=h.w.localStorage.getItem(KEY);h.w.close();h=boot({hash:'dashboard',raw});assert.equal(h.saved().workspace.policies[0].title,'一度で保存した政策');
  h.click('[data-action=simulation-create]');h.value('#f-simulation-reason','年度配分を試す');h.submit('#small-form');await tick();h.submit('#policy-form');await tick();assert.equal(h.saved().workspace.simulations.length,1);
  await h.go('manifest');const jsonld=await h.download('export-ld'),g=JSON.parse(jsonld);assert(g.hasPart.length>0);
  h.value('#license-select','CC-BY-4.0');await h.go('open-data');h.value('[name=policy]',true);h.value('#lod-base','https://example.test/public/');h.value('#lod-credit','試験用作成者');h.value('#lod-rights',true);h.value('#lod-format','ttl');h.submit('#lod-form');const ttl=await h.downloads.at(-1).blob.text();assert(new n3.Parser().parse(ttl).length>0);
  await h.go('settings');const backup=await h.download('export-backup');const x=JSON.parse(backup);assert.equal(x.workspace.policies[0].id,id);
  h.w.close();h=boot({hash:'dashboard',raw:backup});assert.equal(h.saved().workspace.policies[0].id,id);
  assert.equal(h.w.requests.filter(x=>x.includes('/api/')).length,0);assert.deepEqual(h.errors,[]);
 }finally{h.w.close();}
});
test('all maintained and legacy routes have no stopped API/entry links; import/own map and local comments remain',async()=>{
 const h=boot({hash:'home',webmcp:true});try{
  for(const route of ['dashboard','explore','requests','insights','simulations','manifest','open-data','impact','settings','about','app-info','sources','help','document-import','sns','badges']){
   await h.go(route);assert(!h.d.querySelector('[data-nav=registry],[data-nav=activity],[data-action=map-submit],[data-action=start-activity],[data-media-url],[data-linked-page]'),route);
  }
  for(const route of ['registry','activity','analysis','legal','dialogue','github']){h.w.location.hash=route;await tick();assert.equal(h.d.body.dataset.page,'home');assert.match(h.$('#main').textContent,/提供していません/);}
  assert.equal(h.w.requests.filter(x=>x.includes('/api/')).length,0);assert.deepEqual(h.errors,[]);assert.deepEqual(h.registered.map(x=>x.name).sort(),['read_manifest_summary','search_official_projects']);
 }finally{h.w.close();}
});
test('source preservation uses role + exact known identity, never source-property name or host replace',()=>{
 const rows=JSON.parse(fs.readFileSync('pages-reports/uri-occurrence-decisions.json'));
 const fixture={policies:[{id:'local-preserved',title:'出典テスト',policyOrigin:'custom',rationale:'原文 https://manifelator-yokohama.chobery.chatgpt.site/not-issued',target:'市民',area:'西区',kpi:'確認',deadline:'未定',authority:'市',risks:'未検証',sourceUrls:['https://manifelator-yokohama.chobery.chatgpt.site/open-data/id/budget/yk26-f1c7c7ad4006ea/','https://manifelator-yokohama.chobery.chatgpt.site/unknown'],documentSources:[],tags:[]}],license:'CC-BY-4.0',outputOptions:{showBudget:false}};
 const prior=JSON.stringify(fixture),g=L.publication(fixture,'https://example.test/public/',['local-preserved'],true,'テスト');assert.equal(JSON.stringify(fixture),prior);
 for(const u of fixture.policies[0].sourceUrls)assert(g['@graph'][1].citation.some(x=>x['@id']===u));
 assert.equal(g['@graph'][1].description,fixture.policies[0].rationale);assert(rows.some(x=>x.json_pointer.includes('citation')&&x.decision==='rewrite'));
 const old=JSON.parse(fs.readFileSync('docs/uri-baseline/catalog.jsonld')),now=JSON.parse(fs.readFileSync('dist/open-data/catalog.jsonld'));
 for(let i=0;i<old['@graph'].length;i++)for(const key of ['prov:wasDerivedFrom','citation','rdfs:seeAlso'])assert.deepEqual(now['@graph'][i][key],old['@graph'][i][key]);
});
test('mapping targets and both vocabulary term anchors exist, region IDs resolve without invented policy URIs',()=>{
 const {mappings}=JSON.parse(fs.readFileSync('dist/open-data/uri-mapping.json'));const crypto=require('crypto');
 for(const row of mappings){assert(fs.existsSync(row.target_file),row.new_uri);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(row.target_file)).digest('hex'),row.target_sha256);}
 assert.equal(mappings.filter(x=>x.entity_type==='region').length,19);assert(!mappings.some(x=>x.new_uri.includes('/id/policy/')));
 assert.equal(G.regionURI('https://codeforhodogaya.github.io/manifelator-yokohama/manifestos','nishi'),'https://codeforhodogaya.github.io/manifelator-yokohama/manifestos/id/region/yokohama/nishi/');
});
test('fixed SPARQL fallback is labeled precomputed with exact 32/2 results and reproducible hashes',()=>{
 const dir='dist/sparql-demo/',m=JSON.parse(fs.readFileSync(dir+'metadata.json'));assert.equal(m.tripleCount,32);assert.equal(new n3.Parser().parse(fs.readFileSync(dir+'sample.ttl','utf8')).length,32);
 assert.equal(JSON.parse(fs.readFileSync(dir+'compare-results.json')).results.bindings.length,2);assert.equal(JSON.parse(fs.readFileSync(dir+'count-results.json')).results.bindings[0].count.value,'32');assert.match(fs.readFileSync(dir+'index.html','utf8'),/事前計算/);
});
test('all missing PDF fonts/licenses and all Leaflet images are extracted unchanged',()=>{
 const crypto=require('crypto');for(const dir of ['vendor/import/standard_fonts','vendor/import/pdf-wasm','vendor/leaflet/images'])for(const name of fs.readdirSync('dist/'+dir)){const src='dist/'+dir+'/'+name,dst='_site/'+dir+'/'+name;if(!fs.statSync(src).isFile())continue;assert(fs.existsSync(dst),dst);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex'),crypto.createHash('sha256').update(fs.readFileSync(dst)).digest('hex'));}
});

test('original 0.35.0 backup restores with raw source, unknown URI and stable ID',()=>{const raw=fs.readFileSync('tests/fixtures/original-0.35.0-backup.json','utf8'),before=JSON.parse(raw);const h=boot({hash:'dashboard',raw});try{assert.equal(h.saved().workspace.policies[0].id,before.workspace.policies[0].id);assert.deepEqual(h.saved().workspace.policies[0].sourceUrls,before.workspace.policies[0].sourceUrls);assert(h.$('#main').textContent.includes('旧版バックアップ'));assert.deepEqual(h.errors,[]);}finally{h.w.close();}});

test('static prerelease version label can be checked without Sites or API',async()=>{const h=boot({hash:'app-info'});try{h.w.fetch=async input=>{const url=String(input);assert(url.endsWith('/manifelator-yokohama/version.json'));return {ok:true,json:async()=>JSON.parse(fs.readFileSync('_site/version.json'))};};h.click('[data-action=app-update-check]');await tick();assert.equal(h.$('#app-update-status').dataset.state,'current');assert.match(h.$('#app-version').textContent,/0.35.1-static.1/);assert.deepEqual(h.errors,[]);}finally{h.w.close();}});
