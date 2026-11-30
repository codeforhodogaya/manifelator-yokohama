const test=require('node:test'),assert=require('node:assert/strict'),K=require('../dist/knowledge.js');
const policies=[{id:'a',title:'通学路',rationale:'安全',target:'小学生',officialId:'official',tags:['安全'],area:'横浜市',sourceUrls:['https://example.org/source','javascript:alert(1)'],comments:[{body:'PRIVATE_COMMENT'}]},{id:'b',title:'公園',tags:['安全','緑'],area:'横浜市'},{id:'c',title:'福祉',tags:['支援'],area:'別地域'}];
test('政策・根拠・共通テーマを関係名で接続し、私的記録と危険なURLを除外する',()=>{
 const state={policies,activity:{body:'PRIVATE_ACTIVITY'},requests:[{body:'PRIVATE_REQUEST'}]},before=JSON.stringify(state),g=K.build(state,[{id:'official',title:'公式事業'}],p=>p.id==='a'?[{url:'https://example.org/pdf#page=3',kind:'author_selected'}]:[]);
 assert.equal(JSON.stringify(state),before);assert(!/PRIVATE_|javascript:/.test(JSON.stringify(g)));assert.equal(g.nodes.filter(n=>n.kind==='theme'&&n.label==='安全').length,1);assert.equal(g.edges.filter(e=>e.relation==='theme'&&e.to===g.nodes.find(n=>n.label==='安全').id).length,2);assert.match(g.edges.find(e=>e.note).note,/未検証/);assert.equal(g.nodes.filter(n=>n.kind==='source').length,2);assert.equal(new Set(g.nodes.map(n=>n.id)).size,g.nodes.length);
});
test('検索・地域・テーマを交差して絞り込み、参照先以外の情報を混ぜない',()=>{
 const g=K.build({policies}),theme=g.nodes.find(n=>n.kind==='theme'&&n.label==='安全').id,region=g.nodes.find(n=>n.kind==='region'&&n.label==='横浜市').id;
 const f=K.filtered(g,{query:'小学生',theme,region});assert.deepEqual(f.policies.map(n=>n.policyId),['a']);assert(!f.nodes.some(n=>n.label==='福祉'));assert.equal(K.filtered(g,{query:'存在しない'}).nodes.length,0);assert.equal(K.filtered(g,{theme,region}).policies.length,2);
});
test('試算開始時の控えを現在政策から区別し、削除後も原案と修正案の関係を保持',()=>{
 const simulations=[{id:'s',policyId:'a',label:'段階導入',baseline:{title:'旧原案',rationale:'控え'},draft:{title:'修正案',rationale:'試す'},status:'trial',reason:'費用'}];
 const g=K.build({policies,simulations});assert.equal(g.nodes.find(n=>n.kind==='baseline').label,'旧原案（試算開始時）');assert.equal(g.edges.filter(e=>e.relation==='snapshot').length,1);assert.equal(g.edges.filter(e=>e.relation==='revision').length,1);
 const orphan=K.filtered(K.build({policies:[],simulations}));assert.equal(orphan.nodes.length,2);assert.equal(orphan.edges.length,1);assert.equal(orphan.policies.length,0);
});
