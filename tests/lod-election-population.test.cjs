const test=require('node:test');const assert=require('node:assert');
const L=require('../dist/open-data.js');
const P=require('../dist/population.js');
test('公開用グラフに選挙情報が任意で入る',()=>{
  const x={license:'CC-BY-4.0',profile:{startYear:2027},outputOptions:{showBudget:false},policies:[{id:'a',title:'安全',rationale:'目的'}]};
  const g=L.publication(x,'https://example.org/m/',['a'],true,'公開名',{},{electionName:'横浜市議会議員選挙',electoralDistrict:'保土ケ谷区',affiliation:'無所属'});
  assert.equal(g['@graph'][0]['mf:electionName'],'横浜市議会議員選挙');
  assert.equal(g['@graph'][0]['mf:electoralDistrict'],'保土ケ谷区');
  assert.equal(g['@graph'][0]['mf:affiliation'],'無所属');
  const ttl=L.rdf(g);assert.match(ttl,/electionName/);assert.match(ttl,/横浜市議会議員選挙/);
});
test('選挙情報を渡さなければ出力に含まれない',()=>{
  const x={license:'CC-BY-4.0',profile:{startYear:2027},outputOptions:{showBudget:false},policies:[{id:'a',title:'安全',rationale:'目的'}]};
  const g=L.publication(x,'https://example.org/m/',['a'],true,'公開名');
  assert(!('mf:electionName' in g['@graph'][0]));
});
test('人口サマリ：保土ケ谷区と市全域',()=>{
  const h=P.summary({citywide:false,districts:['hodogaya']});
  assert.equal(h.total,205266);assert.equal(h.age0_14,20509);assert.equal(h.age65plus,53853);
  const c=P.summary({citywide:true,districts:[]});
  assert.equal(c.total,3769584);assert.equal(c.age65plus,934895);
  assert.equal(P.summary({citywide:false,districts:[]}),null);
  const two=P.summary({citywide:false,districts:['hodogaya','asahi']});
  assert.equal(two.total,205266+P.data['旭区'].total);
});
