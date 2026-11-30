const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../dist/municipality.js'),L=require('../dist/open-data.js'),M=require('../dist/model.js'),data=require('../dist/data/catalog.json');
test('edition codes distinguish council types, keep old identities and label download names',()=>{assert.equal(R.edition().code,'YOKOHAMA-SHIGI');assert.equal(R.edition().councilType,'city_council');assert.equal(R.current.id,'yokohama');const p=R.createProfile({...R.current,id:'tokyo',level:'prefecture',name:'東京都',workspaceKey:'manifelator.tokyo.workspace.v1',editionCode:'TOKYO-TOGI',editionLabel:'東京都議会版',councilName:'東京都議会',councilType:'prefectural_assembly'});assert.equal(R.edition(p).councilType,'prefectural_assembly');assert.equal(R.fileName('manifelator-backup.json',p),'manifelator-tokyo-togi-backup.json');assert.equal(R.fileName('data.jsonld'),'data.jsonld');assert.equal(R.fileName(R.fileName('manifelator-manifest.json')),'manifelator-yokohama-shigi-manifest.json');assert.throws(()=>R.createProfile({...R.current,editionCode:'YOKOHAMA<script>'}),/council/);});
test('old unlabelled backups remain readable and other council editions are rejected',()=>{const workspace=M.fresh(),x={format:'manifelator-backup',schemaVersion:2,datasetHash:data.metadata.sha256,workspace};assert.equal(M.validateImport(x,data.projects,data.metadata.sha256).id,workspace.id);assert.equal(M.validateImport({...x,applicationEdition:R.edition()},data.projects,data.metadata.sha256).id,workspace.id);assert.throws(()=>M.validateImport({...x,applicationEdition:{code:'TOKYO-TOGI'}},data.projects,data.metadata.sha256),/対象議会/);});
test('横浜の保存先・政策初期値・公開URIとデータ版を維持する',()=>{
 assert.equal(R.current.workspaceKey,'manifelator.yokohama.workspace.v1');
 assert.equal(M.newPolicy().area,'横浜市全域');assert.equal(M.fresh().profile.startYear,2027);
 const g=L.officialGraph(data);assert.equal(g['@graph'][0]['@id'],L.BASE);
 assert.equal(g['@graph'][0].name,'横浜市2026年度主要事業・Manifelator正規化データ');
 assert(Object.isFrozen(R.current));
});
test('架空の自治体設定で出典・年度・識別子を分離し、共通語彙を維持できる',()=>{
 const p=R.createProfile({...R.current,id:'example-city',name:'試験市',editionLabel:'試験市議会版',brandLabel:'EXAMPLE-SHIGI',editionCode:'EXAMPLE-SHIGI',councilName:'試験市議会',defaultArea:'試験市全域',workspaceKey:'manifelator.example-city.workspace.v1',projectIdPrefix:'ex30-',officialURL:'https://example.org/',catalogBase:'https://example.org/open-data/',sourceURL:'https://example.org/source.csv',termsURL:'https://example.org/terms/',fiscalYear:2030,defaultStartYear:2031,datasetHash:'a'.repeat(64)});
 const d={metadata:{...data.metadata,url:p.sourceURL,fiscalYear:2030,sha256:p.datasetHash},projects:[{...data.projects[0],id:'ex30-one'}]},before=JSON.stringify(d);
 const g=L.officialGraph(d,undefined,p),n=g['@graph'].find(n=>n.identifier==='ex30-one');
 assert.equal(n['@id'],'https://example.org/open-data/id/budget/ex30-one/');assert.equal(n.spatialCoverage['@id'],p.officialURL);
 assert.equal(n['prov:wasDerivedFrom']['@id'],p.sourceURL);assert.equal(n['mf:fiscalYear'],2030);
 assert.match(g['@graph'][0].name,/試験市2030/);assert.equal(g['@context'].mf,L.context.mf);
 assert.equal(JSON.stringify(d),before);assert.equal(R.current.id,'yokohama');
 assert.throws(()=>L.officialGraph(d),/一致しません/);assert.throws(()=>L.officialGraph(data,undefined,p),/一致しません/);
});
test('別自治体の保存先共有と出典・年度・事業識別子の混在を拒否する',()=>{
 assert.throws(()=>R.createProfile({...R.current,id:'other'}),/isolated/);
 for(const metadata of [{...data.metadata,sha256:'a'.repeat(64)},{...data.metadata,fiscalYear:2025},{...data.metadata,url:'https://example.org/source.csv'}])assert.throws(()=>R.assertDataset({...data,metadata}),/一致しません/);
 assert.throws(()=>R.assertDataset({...data,projects:[{id:'other-one'}]}),/一致しません/);
});
