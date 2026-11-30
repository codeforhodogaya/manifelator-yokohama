import '../dist/activity.js';
import {dialogue} from './dialogue.mjs';
import {github} from './github.mjs';
import {registry} from './registry.mjs';
import {importSource} from './import-source.mjs';
const A=globalThis.ManifelatorActivity;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {
 async fetch(request,env){
 const u=new URL(request.url);
 if(u.pathname==='/api/import-source')return importSource(request,env);
 if(u.pathname==='/manifestos/vocab')return env.ASSETS.fetch(new Request(new URL('/manifestos/vocab.html',request.url),request));
 if(u.pathname==='/api/manifestos'||u.pathname==='/api/manifestos/sparql'||u.pathname==='/api/manifestos/submissions'||u.pathname.startsWith('/manifestos/id/'))return registry(request,env);
 if(u.pathname==='/api/github')return github(request,env);
 if(u.pathname==='/api/dialogue')return dialogue(request,env);
 if(u.pathname!=='/api/activity'){
   if(!env.ASSETS)return new Response('Asset service unavailable',{status:503});
   const response=await env.ASSETS.fetch(request);
   if(u.pathname.startsWith('/open-data/') && ['GET','HEAD'].includes(request.method)){
     const headers=new Headers(response.headers);
     headers.set('Access-Control-Allow-Origin','*');
     headers.set('X-Content-Type-Options','nosniff');
     if(u.pathname.endsWith('.jsonld'))headers.set('Content-Type','application/ld+json; charset=utf-8');
     if(u.pathname.endsWith('.ttl'))headers.set('Content-Type','text/turtle; charset=utf-8');
     if(u.pathname.endsWith('.csv'))headers.set('Content-Type','text/csv; charset=utf-8');
     return new Response(response.body,{status:response.status,headers});
   }
   return response;
 }
 const userId=request.headers.get('oai-authenticated-user-id');
 if(!userId)return json({error:'ログインが必要です。サイトへログインしてから、もう一度開いてください。'},401);
 if(userId.length>200)return json({error:'ログイン情報を確認してください。'},401);
 if(!env.DB)return json({error:'活動データの保存サービスが利用できません。しばらくしてからお試しください。'},503);
 try{
 if(request.method==='GET'){
 const row=await env.DB.prepare('SELECT data, revision FROM activity_workspaces WHERE user_id = ?').bind(userId).first();
 return json(row?{data:A.clean(JSON.parse(row.data)),revision:row.revision}:{data:A.fresh(),revision:0});
 }
 if(request.method!=='PUT')return json({error:'この操作は利用できません。'},405);
 if(request.headers.get('Origin')!==u.origin)return json({error:'同じサイトから操作してください。'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON形式で送信してください。'},415);
 if(Number(request.headers.get('Content-Length')||0)>2000000)return json({error:'活動データは2MB以内です。'},413);
 let input;try{let size=0;const reader=request.body?.getReader(),chunks=[];if(!reader)return json({error:'JSONの形式が不正です。'},400);while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>2000000){await reader.cancel();return json({error:'活動データは2MB以内です。'},413);}chunks.push(chunk.value);}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}input=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({error:'JSONの形式が不正です。'},400);}
 if(!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>=1000000)return json({error:'保存版の番号が不正です。'},400);
 let data;try{data=A.clean(input.data);}catch(e){return json({error:e.message},400);}
 const revision=input.revision+1,raw=JSON.stringify(data),at=new Date().toISOString();
 const result=input.revision===0?
 await env.DB.prepare('INSERT INTO activity_workspaces (user_id, data, revision, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO NOTHING').bind(userId,raw,revision,at).run():
 await env.DB.prepare('UPDATE activity_workspaces SET data = ?, revision = ?, updated_at = ? WHERE user_id = ? AND revision = ?').bind(raw,revision,at,userId,input.revision).run();
 if(result.meta?.changes!==1)return json({error:'別のタブで更新されています。入力内容を控えてから、画面を再読み込みしてください。上書きはしていません。'},409);
 return json({data,revision});
 }catch(e){console.error('Activity storage operation failed');return json({error:'活動データの読み込み・保存に失敗しました。入力内容を控えて、もう一度お試しください。'},503);}
 }
};
