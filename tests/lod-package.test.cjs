const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../dist/open-data.js');
test('LOD公開パッケージは政策URI・配布・作成者・出典を標準語彙で接続し、元データを変更しない',()=>{
 const raw=L.publication({license:'CC-BY-4.0',profile:{startYear:2027},outputOptions:{showBudget:true},policies:[{id:'a',title:'安全',rationale:'目的',sourceUrls:['https://example.org/source'],yearlyProposedJpy:[100000000]},{id:'b',title:'地域'}]},'https://example.org/manifest/',['a','b'],true,'公開名',{a:{region:'http://www.wikidata.org/entity/Q38283'}});
 const before=JSON.stringify(raw),g=L.linkedPublication(raw),n=g['@graph'][1],root=g['@graph'][0];
 assert.equal(JSON.stringify(raw),before);assert.deepEqual(L.linkedPublication(g),g);assert(root['@type'].includes('dcat:Dataset'));assert.equal(n['@id'],raw['@graph'][1]['@id']);assert.equal(n['dct:isPartOf']['@id'],root['@id']);assert.deepEqual(n['dct:references'],n.citation);assert.deepEqual(n['dct:spatial'],n.spatialCoverage);
 const distributions=g['@graph'].filter(n=>n['@type']==='dcat:Distribution');assert.equal(distributions.length,3);for(const d of distributions){assert.equal(d['dct:license']['@id'],L.CC);assert(d['dcat:downloadURL']['@id'].startsWith(root['@id']));assert(L.documentHTML(g).includes('id="'+d['@id'].split('#')[1]+'"'));}
 const ttl=L.rdf(g);assert(ttl.includes('"100000000"^^<http://www.w3.org/2001/XMLSchema#integer>'));assert(!ttl.includes('undefined'));assert(!ttl.includes('sameAs'));assert(!ttl.includes('wasDerivedFrom'));assert.equal(L.publicationCSV(g).split('\r\n').length,3);
 const report=L.readiness(g);assert.equal(report.policyCoverage.length,2);assert.equal(report.policyCoverage[1].needsExternalDataLink,true);assert(report.starRequirements.every(s=>s.publicStatus==='unverified'));assert.match(L.readme(g),/dcat:Dataset/);
});
