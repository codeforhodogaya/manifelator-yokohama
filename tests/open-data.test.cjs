const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=require('../dist/open-data.js'),data=require('../dist/data/catalog.json');
test('取り込みの公開出典URLはLODへ引き継ぎ、引用・ファイル情報は除外する',()=>{const g=L.publication({license:'CC-BY-4.0',outputOptions:{showBudget:false},profile:{},policies:[{id:'imported',title:'防災',rationale:'整備する',documentSources:[{url:'https://candidate.org/policy',excerpt:'PRIVATE_QUOTE',fileName:'PRIVATE_FILE',sha256:'a'.repeat(64)},{url:'javascript:alert(1)'}]}]},'https://public.org/manifest/',['imported'],true,'公開名');assert.deepEqual(g['@graph'][1].citation,[{'@id':'https://candidate.org/policy'}]);assert(!/PRIVATE_|javascript:|sha256/.test(JSON.stringify(g)));});
test('公開予算は全393件を別々のHTTP URLで識別し、出典・年度・円単位を保持',()=>{
 const g=L.officialGraph(data),nodes=g['@graph'].filter(n=>n['mf:budgetJpy']!==undefined);
 assert.equal(nodes.length,393);assert.equal(new Set(nodes.map(n=>n['@id'])).size,393);
 for(const n of nodes){const p=data.projects.find(p=>p.id===n.identifier);assert.equal(n['mf:budgetJpy'],p.budget);assert.equal(n['mf:fiscalYear'],2026);assert.equal(n['prov:wasDerivedFrom']['@id'],data.metadata.url);assert.equal(n.license['@id'],L.CC);assert(n['@id'].startsWith('https://'));}
 assert.match(L.rdf(g),/<http:\/\/www.w3.org\/1999\/02\/22-rdf-syntax-ns#type>/);
});
test('公開用セットは選択政策だけを含み、私的データと未採用試算を除外。予算非表示を優先',()=>{
 const p={id:'safe',title:'案',rationale:'目的',area:'市内',target:'対象',kpi:'指標',risks:'未確認',sourceUrls:['https://example.org/source','javascript:alert(1)'],officialId:data.projects[0].id,yearlyProposedJpy:[100000000,200000000],budget:999,comments:[{body:'PRIVATE_COMMENT'}],snsSource:{statement:'PRIVATE_SNS'},documentSources:[{quote:'PRIVATE_QUOTE'}]};
 const x={license:'CC-BY-4.0',outputOptions:{showBudget:false},profile:{name:'PRIVATE_NAME',startYear:2027},policies:[p,{...p,id:'excluded',title:'NOT_SELECTED'}],simulations:[{draft:{title:'PRIVATE_TRIAL'}}],responses:{secret:'PRIVATE_RESPONSE'}};
 const before=JSON.stringify(x),g=L.publication(x,'https://example.org/policy/',['safe'],true,'公開用名'),json=JSON.stringify(g);
 assert.equal(g['@graph'].length,2);assert(!/PRIVATE_|NOT_SELECTED|100000000|200000000|999/.test(json));assert(!json.includes('javascript:'));assert.equal(g['@graph'][0]['mf:publicCreator'],'公開用名');assert.equal(JSON.stringify(x),before);
 x.outputOptions.showBudget=true;const financial=L.publication(x,'https://example.org/policy/',['safe'],true,'公開用名');assert.equal(financial['@graph'][1]['mf:year1Jpy'],100000000);
});
test('公開同意・再利用可能な条件・公開先・表示名を必須とし危険なURLを拒否',()=>{
 const x={license:'private',profile:{},outputOptions:{showBudget:false},policies:[{id:'a',title:'案'}]};
 assert.throws(()=>L.publication(x,'https://example.org/',['a'],true,'名前'),/利用条件/);x.license='CC-BY-4.0';
 for(const u of ['javascript:alert(1)','https://user:pass@example.org/','https://example.org/?private=1','https://example.org/#id'])assert.throws(()=>L.publication(x,u,['a'],true,'名前'));
 assert.throws(()=>L.publication(x,'https://example.org/',['a'],false,'名前'),/確認/);assert.throws(()=>L.publication(x,'https://example.org/',[],true,'名前'),/選んで/);assert.throws(()=>L.publication(x,'https://example.org/',['a'],true,''),/作成者/);
});
test('HTMLには本文を安全に表示しJSON-LDのscript終了をエスケープ',()=>{
 const g=L.publication({license:'CC-BY-4.0',profile:{},outputOptions:{showBudget:false},policies:[{id:'a',title:'<img src=x onerror=alert(1)>',rationale:'</script><script>alert(1)</script>'}]},'https://example.org/policy/',['a'],true,'作成者');
 const html=L.documentHTML(g);assert(!html.includes('<img src=x'));assert(!html.includes('<script>alert(1)'));assert(html.includes('\\u003c/script>'));assert.match(html,/作成者/);
});
test('架空サンプルは原案との修正関係・独立した公式参照・二年間同額を保持',()=>{
 const g=L.sampleGraph(data),a=g['@graph'][1],b=g['@graph'][2];assert.equal(b['prov:wasRevisionOf']['@id'],a['@id']);assert.equal(a['mf:year1Jpy']+a['mf:year2Jpy'],b['mf:year1Jpy']+b['mf:year2Jpy']);assert.equal(a['mf:status'],'fictional_sample');assert(a.citation['@id'].includes('id/budget/'));assert.match(g['@graph'][0].description,/架空/);
});
test('生成済みの内部参照先・JSON-LD・個別HTMLは実在し一致する',()=>{
 const graph=JSON.parse(fs.readFileSync('dist/open-data/catalog.jsonld'));for(const n of graph['@graph']){if(n['@id']===L.BASE)continue;const relative=n['@id'].slice(L.BASE.length);assert(fs.existsSync('dist/open-data/'+relative+'index.html'));const own=JSON.parse(fs.readFileSync('dist/open-data/'+relative+'data.jsonld'));assert.equal(own['@graph'][0]['@id'],n['@id']);}
});
test('外部URIを意味別にRDFへ出力し、CSVと政策URI・利用条件を一致させる',()=>{
 const x={license:'CC-BY-4.0',profile:{startYear:2027},outputOptions:{showBudget:false},policies:[{id:'a/b',title:'=危険なCSV数式',area:'地域名',rationale:'目的',sourceUrls:['https://example.org/evidence']},{id:'excluded',title:'除外'}]};
 const links={'a/b':{region:'https://example.org/id/region',theme:'https://example.org/id/theme'},excluded:{region:'javascript:alert(1)'}};
 const g=L.publication(x,'https://example.org/manifest/',['a/b'],true,'公開名',links),n=g['@graph'][1];
 assert.equal(n['@id'],'https://example.org/manifest/#policy-a%2Fb');assert.equal(n.spatialCoverage['@id'],links['a/b'].region);assert.equal(n.about['@id'],links['a/b'].theme);
 const ttl=L.rdf(g);assert.match(ttl,/<https:\/\/schema.org\/spatialCoverage> <https:\/\/example.org\/id\/region>/);assert(!ttl.includes('sameAs'));
 const csv=L.publicationCSV(g);assert(csv.includes(n['@id']));assert(csv.includes(L.CC));assert(csv.includes("'=危険なCSV数式"));assert(!csv.includes('除外'));
 const report=L.readiness(g);assert.equal(report.checks[3].linkedPolicies,1);assert.equal(report.checks[4].status,'unverified');assert.equal(report.externalLinks.length,2);
 assert.throws(()=>L.publication(x,'https://example.org/',['a/b'],true,'公開名',{'a/b':{theme:'javascript:alert(1)'}}),/外部URI/);
 assert.equal(L.readiness(L.publication(x,'https://example.org/',['a/b'],true,'公開名')).checks[3].status,'missing');
});
