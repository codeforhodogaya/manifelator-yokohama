const test=require('node:test'),assert=require('node:assert/strict'),C=require('../dist/workspace-care.js'),M=require('../dist/model.js');
test('書き出し履歴は7日境界・変更・別作業・未作成・不正な履歴を区別する',()=>{
 const now=Date.parse('2026-11-05T12:00:00Z'),r={at:new Date(now-6*86400000).toISOString(),digest:'a'.repeat(64),workspaceId:'a'};
 assert.deepEqual(C.status(r,r.digest,'a',now),{at:r.at,days:6,changed:false,due:false});
 assert.equal(C.status({...r,at:new Date(now-7*86400000).toISOString()},r.digest,'a',now).due,true);
 assert.equal(C.status(r,'b'.repeat(64),'a',now).changed,true);assert.equal(C.status(r,r.digest,'other',now).days,null);
 for(const invalid of [null,{}, {...r,at:'bad'}, {...r,at:new Date(now+86400000).toISOString()},{...r,digest:'bad'}]){const s=C.status(invalid,r.digest,'a',now);assert(s.changed);assert(s.due);assert.equal(s.days,null);}
});
test('作業内容の照合はキーの並びに依存せず、政策・プロフィール・保存版の変更を検知する',async()=>{
 assert.equal(await C.digest(C.serialize({b:2,a:{x:1,y:2}})),await C.digest(C.serialize({a:{y:2,x:1},b:2})));
 const s=M.fresh(),before=await C.digest(C.serialize(s));for(const edit of [s=>s.profile.name='別名',s=>s.policies.push(M.newPolicy()),s=>s.snapshots.push({id:'v1'})]){const copy=structuredClone(s);edit(copy);assert.notEqual(await C.digest(C.serialize(copy)),before);}
});
test('全15分野のひな形は独立した未積算の下書きで、元データを変更しない',()=>{
 assert.equal(Object.keys(C.templates).length,15);const state=M.fresh(),raw=JSON.stringify(state);
 for(const category of Object.keys(C.templates)){const a=C.templateDraft(category,M),b=C.templateDraft(category,M);assert.notEqual(a.id,b.id);assert.equal(a.category,Number(category));assert(a.title&&a.rationale&&a.target);assert.equal(a.budget,null);assert.equal(a.officialId,null);assert.equal(a.authority,'未確認');assert.equal(M.validatePolicy(a,state,[]),'');a.title='changed';assert.notEqual(b.title,a.title);}
 assert.equal(JSON.stringify(state),raw);assert.match(C.templateDraft(1,M,true).title,/通学路/);assert.throws(()=>C.templateDraft('bad',M));
});
