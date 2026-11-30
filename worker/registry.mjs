import '../dist/municipality.js';
import '../dist/geography.js';
import '../dist/registry-model.js';
import {mapSubmissions} from './map-submissions.mjs';
import {queryRegistry} from './sparql-bundle.mjs';
const M=globalThis.ManifelatorRegistryModel;
// Site owner is the sole registry administrator; viewer access never grants write permission.
const ADMIN_EMAIL='side.beach.city@gmail.com';
const json=(body,status=200,type='application/json')=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':type+';charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error=(status,message)=>{throw Object.assign(Error(message),{status});};
async function input(request){if(!request.headers.get('Content-Type')?.startsWith('application/json'))error(415,'JSON形式で送信してください。');const reader=request.body?.getReader();if(!reader)error(400,'入力がありません。');let size=0,chunks=[];while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>1800000){await reader.cancel();error(413,'台帳データは1.8MB以内です。');}chunks.push(r.value);}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}try{return JSON.parse(new TextDecoder().decode(bytes));}catch{error(400,'JSON形式を確認してください。');}}
export async function registry(request,env){
 const u=new URL(request.url),user=request.headers.get('oai-authenticated-user-id');
 if(!user||user.length>200)return json({error:'このサイトへのログインが必要です。'},401);
 if(!env.DB)return json({error:'公約台帳の保存サービスを利用できません。'},503);
 try{
 const admin=request.headers.get('oai-authenticated-user-email')?.toLowerCase()===ADMIN_EMAIL,db=env.DB;
 if(u.pathname==='/api/manifestos/submissions')return json(await mapSubmissions(request,db,user,admin,input,M));
 const withdrawals=await db.prepare('SELECT id FROM manifesto_map_submissions WHERE withdrawn = 1').all();
 const withdrawn=new Set((withdrawals.results||[]).map(r=>r.id));
 const row=await db.prepare('SELECT data, revision, updated_at FROM manifesto_registry WHERE id = ?').bind('main').first();
 const data=row?M.clean(JSON.parse(row.data)):{records:[]},revision=row?.revision||0;
 const available=data.records.filter(r=>r.approved&&!r.sample&&!withdrawn.has(r.id));
 if(u.pathname==='/api/manifestos/sparql'){
 let query=u.searchParams.get('query');if(request.method==='POST'){if(request.headers.get('Origin')!==u.origin)error(403,'同じサイトから操作してください。');query=(await input(request)).query;}else if(request.method!=='GET')error(405,'SELECT検索のみです。');
 let result;try{result=await queryRegistry(query,M.triples(available,u.origin+'/manifestos'));}catch(e){error(400,e.message);}return json(result,200,'application/sparql-results+json');
 }
 if(request.method==='GET'){
 if(u.pathname.startsWith('/manifestos/id/')){
 let source=available;const historical=u.pathname.match(/^\/manifestos\/id\/policy\/([a-zA-Z0-9_-]+)\/version\/(.+)$/);
 if(historical&&available.some(r=>r.id===historical[1])){const past=await db.prepare('SELECT data FROM manifesto_registry_history WHERE record_id = ? AND created_at = ? LIMIT 1').bind(historical[1],decodeURIComponent(historical[2])).first();if(past){const record=JSON.parse(past.data);if(record.approved&&record.rightsChecked&&!record.sample)source=[record];}}
 const graph=M.jsonld(source,u.origin+'/manifestos');let node=graph['@graph'].find(n=>n['@id']===u.origin+u.pathname);
 if(!node)error(404,'掲載中の識別子が見つかりません。');
 if(request.headers.get('Accept')?.includes('application/ld+json'))return json({'@context':graph['@context'],'@graph':[node]},200,'application/ld+json');
 const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const raw=JSON.stringify({'@context':graph['@context'],'@graph':[node]}).replace(/</g,'\\u003c');
 return new Response('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Manifelator '+escape(globalThis.ManifelatorMunicipality.current.editionCode)+' 公約の識別情報</title><h1>公約の識別情報</h1><p>'+escape(globalThis.ManifelatorMunicipality.current.editionLabel+'｜'+globalThis.ManifelatorMunicipality.current.editionCode)+'</p><p>現在は限定公開です。</p><a href="/citizens/">公約を閲覧・比較する</a><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+escape(JSON.stringify(node,null,2))+'</pre><script type="application/ld+json">'+raw+'</script></html>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Vary':'Accept'}});
 }
 const format=u.searchParams.get('format');if(format==='jsonld')return json(M.jsonld(available,u.origin+'/manifestos'),200,'application/ld+json');
 if(format==='turtle')return new Response(M.turtle(available,u.origin+'/manifestos'),{headers:{'Content-Type':'text/turtle;charset=utf-8','Cache-Control':'no-store'}});
 const historyId=u.searchParams.get('history');if(historyId){if(!admin)error(403,'管理者のみ利用できます。');const r=await db.prepare('SELECT record_id, data, actor, created_at FROM manifesto_registry_history WHERE record_id = ? ORDER BY created_at DESC LIMIT 100').bind(historyId).all();return json({history:r.results||[]});}
 if(u.searchParams.get('map')==='1'){const f={district:u.searchParams.get('district')||'',tag:u.searchParams.get('tag')||'',candidate:u.searchParams.get('candidate')||'',election:u.searchParams.get('election')||'',year:u.searchParams.get('year')||'',includeCitywide:u.searchParams.get('citywide')==='1'};const raw=u.searchParams.get('bounds');if(raw){f.bounds=raw.split(',').map(Number);if(f.bounds.length!==4||f.bounds.some(n=>!Number.isFinite(n))||f.bounds[0]>f.bounds[2]||f.bounds[1]>f.bounds[3])error(400,'検索範囲を確認してください。');}const records=globalThis.ManifelatorGeography.filter(M.search(available.filter(r=>r.mapShared),u.searchParams.get('q')||''),f);return json({records,storage:'service',access:'limited',query:globalThis.ManifelatorGeography.query(records,u.origin+'/manifestos')});}
 const q=u.searchParams.get('q')||'';const visible=admin&&u.searchParams.get('admin')==='1'?data.records:available;
 const comments=admin?await db.prepare('SELECT id, record_id, body, status, created_at FROM manifesto_citizen_comments ORDER BY created_at DESC LIMIT 500').all():await db.prepare("SELECT id, record_id, body, status, created_at FROM manifesto_citizen_comments WHERE status = 'approved' OR user_id = ? ORDER BY created_at DESC LIMIT 500").bind(user).all();
 let matches=M.search(visible,q);for(const key of ['candidate','party','tag']){const value=u.searchParams.get(key);if(value)matches=matches.filter(r=>key==='tag'?r.tags.includes(value):r[key]===value);}const chosen=u.searchParams.get('ids');if(chosen){const ids=chosen.split(',');if(ids.length>20)error(400,'比較する公約は20件以内です。');matches=matches.filter(r=>ids.includes(r.id));}
 const ids=new Set(visible.map(r=>r.id));return json({admin,revision,records:matches,comments:(comments.results||[]).filter(c=>ids.has(c.record_id)),storage:'service',access:'limited',search:{mode:'structured-keyword',generative:false}});
 }
 if(request.method!=='POST')error(405,'利用できない操作です。');
 if(request.headers.get('Origin')!==u.origin)error(403,'同じサイトから操作してください。');
 const previousTime=row?.updated_at?Date.parse(row.updated_at.split('#')[0]):0;
 const body=await input(request),at=new Date(Math.max(Date.now(),Number.isFinite(previousTime)?previousTime+1:0)).toISOString();
 if(body.action==='comment'){
 if(!available.some(r=>r.id===body.recordId))error(404,'掲載中の公約が見つかりません。');
 const message=typeof body.body==='string'?body.body.trim():'';if(!message||message.length>3000)error(400,'コメントは1〜3000文字です。');
 const count=await db.prepare('SELECT COUNT(*) AS n FROM manifesto_citizen_comments WHERE user_id = ? AND created_at >= ?').bind(user,at.slice(0,10)).first();if((count?.n||0)>=20)error(429,'本日の投稿は20件までです。');
 const id=crypto.randomUUID();await db.prepare('INSERT INTO manifesto_citizen_comments (id, record_id, user_id, body, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id,body.recordId,user,message,'pending',at,at).run();return json({ok:true,id,status:'pending'});
 }
 if(!admin)error(403,'公約台帳の編集・コメント審査は管理者のみです。');
 if(body.action==='moderate'){
 if(!['approved','rejected','pending'].includes(body.status)||typeof body.id!=='string')error(400,'審査結果を確認してください。');
 await db.prepare('UPDATE manifesto_citizen_comments SET status = ?, updated_at = ? WHERE id = ?').bind(body.status,at,body.id).run();return json({ok:true});
 }
 if(body.action!=='save')error(400,'操作を確認してください。');
 if(!Number.isSafeInteger(body.revision)||body.revision!==revision)error(409,'別の画面で更新されました。入力を控えて再読み込みしてください。');
 let next;try{next=M.clean(body.data);}catch(e){error(400,e.message);}const changed=next.records.filter(r=>JSON.stringify(r)!==JSON.stringify(data.records.find(p=>p.id===r.id)));
 // No deletion through normal editing: withdraw approval to hide a record and keep its source history.
 if(data.records.some(r=>!next.records.some(p=>p.id===r.id)))error(400,'記録は削除せず、掲載チェックを外して履歴を残してください。');
 for(const r of changed)r.updatedAt=at;
 const statements=[],token=at+'#'+crypto.randomUUID();
 statements.push(revision===0?db.prepare('INSERT INTO manifesto_registry (id, data, revision, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind('main',JSON.stringify(next),1,token):db.prepare('UPDATE manifesto_registry SET data = ?, revision = ?, updated_at = ? WHERE id = ? AND revision = ?').bind(JSON.stringify(next),revision+1,token,'main',revision));
 // INSERT ... SELECT is conditional on the same successful revision write within the D1 transaction.
 for(const r of changed)statements.push(db.prepare('INSERT INTO manifesto_registry_history (id, record_id, data, actor, created_at) SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM manifesto_registry WHERE id = ? AND revision = ? AND updated_at = ?)').bind(crypto.randomUUID(),r.id,JSON.stringify(r),user,at,'main',revision+1,token));
 const submissions=await db.prepare("SELECT id FROM manifesto_map_submissions WHERE status = 'pending'").all();
 for(const r of changed.filter(r=>r.approved&&r.mapShared&&(submissions.results||[]).some(p=>p.id===r.id)))statements.push(db.prepare("UPDATE manifesto_map_submissions SET status = 'published', withdrawn = 0 WHERE id = ? AND EXISTS (SELECT 1 FROM manifesto_registry WHERE id = ? AND revision = ? AND updated_at = ?)").bind(r.id,'main',revision+1,token));
 const result=await db.batch(statements);if(result[0].meta?.changes!==1)error(409,'別の画面で更新されました。上書きしていません。');return json({ok:true,revision:revision+1,records:next.records});
 }catch(e){return json({error:e.status?e.message:'公約台帳の読み込み・保存に失敗しました。入力内容を控えて再度お試しください。'},e.status||503);}
}
