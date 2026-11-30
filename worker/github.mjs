import '../dist/municipality.js';
import '../dist/open-data.js';
const L=globalThis.ManifelatorOpenData;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(v);
function publicURL(value){try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||/[\s<>"\\]/.test(value))throw Error();return u.href;}catch{fail(400,'公開用URIの形式を確認してください。');}}
export function configuration(env){
 const repo=env.GITHUB_REPOSITORY,base=env.GITHUB_PAGES_BASE_URL;
 if(!repo&&!base)return null;
 if(typeof repo!=='string'||!/^[-A-Za-z0-9_]+\/[-A-Za-z0-9_.]+$/.test(repo)||!base)return null;
 try{const u=new URL(base);if(u.protocol!=='https:'||u.search||u.hash||u.username||u.password)return null;
 if(!/^\d+$/.test(env.GITHUB_APP_ID||'')||!/^\d+$/.test(env.GITHUB_INSTALLATION_ID||'')||!env.GITHUB_APP_PRIVATE_KEY)return null;
 return {repo,base:u.href.replace(/\/?$/,'/')};}catch{return null;}
}
export function cleanGraph(input,base){
 const p=globalThis.ManifelatorMunicipality.current,edition={'mf:editionCode':p.editionCode,'mf:municipalityId':p.id,'mf:targetCouncilName':p.councilName,'mf:targetCouncilType':p.councilType};
 if(!input||Object.keys(input).some(k=>!['@context','@graph'].includes(k))||JSON.stringify(input['@context'])!==JSON.stringify(L.context)||!Array.isArray(input['@graph'])||input['@graph'].length<2||input['@graph'].length>101)fail(400,'公開用データの形式・政策数を確認してください。');
 const nodes=input['@graph'],first=nodes[0],licenses=[L.CC,'https://creativecommons.org/licenses/by-sa/4.0/','https://creativecommons.org/publicdomain/zero/1.0/'];
 if(!first||first['@id']!==base||!licenses.includes(first.license?.['@id']))fail(400,'公開先・利用条件を確認してください。');
 const credit=first['mf:publicCreator'];if(typeof credit!=='string'||!credit.trim()||credit.length>200)fail(400,'公開する作成者名を確認してください。');
 for(const n of nodes){if(!n||typeof n!=='object')fail(400,'政策の形式を確認してください。');for(const [k,v]of Object.entries(edition))if(n[k]!==undefined&&n[k]!==v)fail(400,'対象議会の版が一致しません。');}
 const rootKeys=['@id','@type','name','creativeWorkStatus','license','mf:publicCreator','hasPart','description',...Object.keys(edition)];
 if(Object.keys(first).some(k=>!rootKeys.includes(k)))fail(400,'公開用データに私的な作業情報を含めないでください。');
 const fields={name:200,description:10000,'mf:target':2000,'mf:area':2000,'mf:indicator':3000,'mf:deadline':2000,'mf:authority':4000,'mf:risks':4000,'mf:origin':100,'mf:costStatus':30};
 const keys=['@id','@type','creativeWorkStatus','license','mf:publicCreator','keywords','citation','spatialCoverage','about','rdfs:seeAlso','mf:startYear',...Object.keys(fields),...Object.keys(edition),...Array.from({length:4},(_,i)=>'mf:year'+(i+1)+'Jpy')];
 const ids=new Set();
 for(const n of nodes.slice(1)){
  if(!n||typeof n['@id']!=='string'||!n['@id'].startsWith(base+'#policy-')||!/^([A-Za-z0-9._~-]|%[0-9A-Fa-f]{2}){1,300}$/.test(n['@id'].slice((base+'#policy-').length))||ids.has(n['@id']))fail(400,'政策の識別URIを確認してください。');ids.add(n['@id']);
 }
 const ref=v=>{if(!v||Object.keys(v).length!==1||typeof v['@id']!=='string'||v['@id'].length>2000)fail(400,'リンクの形式を確認してください。');return {'@id':publicURL(v['@id'])};};
 const clean=nodes.slice(1).map(n=>{
  if(Object.keys(n).some(k=>!keys.includes(k)))fail(400,'公開用データに私的な作業情報を含めないでください。');
  if(n.license?.['@id']!==first.license['@id']||n['mf:publicCreator']!==credit)fail(400,'作成者・利用条件をそろえてください。');
  const out={'@id':n['@id'],'@type':['CreativeWork','mf:PolicyProposal'],creativeWorkStatus:'Draft',license:{'@id':first.license['@id']},'mf:publicCreator':credit.trim()};
  for(const [key,max] of Object.entries(fields))if(n[key]!==undefined){if(typeof n[key]!=='string'||n[key].length>max)fail(400,'政策の文章が長すぎるか、形式が異なります。');out[key]=n[key];}
  if(!out.name?.trim())fail(400,'政策名を入力してください。');
  for(const key of ['spatialCoverage','about'])if(n[key])out[key]=ref(n[key]);
  for(const key of ['citation','rdfs:seeAlso'])if(n[key]!==undefined){if(!Array.isArray(n[key])||n[key].length>100)fail(400,'出典・関連政策が多すぎます。');out[key]=n[key].map(ref);if(key==='rdfs:seeAlso'&&out[key].some(r=>!ids.has(r['@id'])))fail(400,'関連政策は今回選んだ政策に限定してください。');}
  if(n.keywords!==undefined){if(!Array.isArray(n.keywords)||n.keywords.length>12||n.keywords.some(v=>typeof v!=='string'||v.length>40))fail(400,'タグを確認してください。');out.keywords=n.keywords;}
  if(n['mf:startYear']!==undefined){if(!Number.isInteger(n['mf:startYear'])||n['mf:startYear']<2000||n['mf:startYear']>2100)fail(400,'開始年度を確認してください。');out['mf:startYear']=n['mf:startYear'];}
  for(let i=1;i<=4;i++){const k='mf:year'+i+'Jpy';if(n[k]!==undefined){if(!Number.isSafeInteger(n[k])||n[k]<0)fail(400,'提案額を確認してください。');out[k]=n[k];}}
  return {...out,...edition};
 });
 return {'@context':L.context,'@graph':[{...edition,'@id':base,'@type':'CreativeWork',name:credit.trim()+'のマニフェスト',creativeWorkStatus:'Draft; identity not verified',license:{'@id':first.license['@id']},'mf:publicCreator':credit.trim(),hasPart:clean.map(n=>({'@id':n['@id']})),description:'作成者が選んだ政策案。本人確認・行政採用・実現性は未認証。私的な作業記録と未採用試算は含みません。'},...clean]};
}
export function publicationFiles(input){const graph=L.linkedPublication(input);return [
 {path:'index.html',content:L.documentHTML(graph)}, {path:'data.jsonld',content:JSON.stringify(graph,null,2)}, {path:'data.ttl',content:L.rdf(graph)}, {path:'policies.csv',content:L.publicationCSV(graph)}, {path:'readiness.json',content:JSON.stringify(L.readiness(graph),null,2)}, {path:'README.md',content:L.readme(graph)}
 ];}
const b64=bytes=>{let s='';for(const n of bytes)s+=String.fromCharCode(n);return btoa(s).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');};
const der=(tag,bytes)=>{const length=bytes.length,parts=[];let n=length;do{parts.unshift(n&255);n>>>=8;}while(n);return new Uint8Array([tag,...(length<128?[length]:[128+parts.length,...parts]),...bytes]);};
export async function appJWT(env){
 const pem=env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g,'\n'),raw=Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g,'').replace(/\s/g,'')),c=>c.charCodeAt(0));
 const pkcs8=pem.includes('BEGIN RSA PRIVATE KEY')?der(48,new Uint8Array([2,1,0,48,13,6,9,42,134,72,134,247,13,1,1,1,5,0,...der(4,raw)])):raw;
 const key=await crypto.subtle.importKey('pkcs8',pkcs8,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const now=Math.floor(Date.now()/1000),enc=s=>b64(new TextEncoder().encode(JSON.stringify(s))),data=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iat:now-60,exp:now+540,iss:env.GITHUB_APP_ID});
 return data+'.'+b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(data))));
}
async function githubAPI(path,token,method='GET',body){
 let r;try{r=await fetch('https://api.github.com'+path,{method,redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10','User-Agent':'Manifelator','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}catch{fail(502,'GitHubとの通信を確認できません。状況を更新してから再確認してください。');}
 if(!r.ok)fail(502,'GitHub接続・権限・公開設定を確認してください。運営者による対応が必要です。');return r.json();
}
async function apiFor(env,cfg){
 const t=await githubAPI('/app/installations/'+env.GITHUB_INSTALLATION_ID+'/access_tokens',await appJWT(env),'POST',{repository_names:[cfg.repo.split('/')[1]],permissions:{contents:'write',pull_requests:'write',pages:'read'}});
 if(typeof t.token!=='string'||!t.token)fail(502,'GitHubの接続を確認してください。');
 return (path,method,body)=>githubAPI('/repos/'+cfg.repo+path,t.token,method,body);
}
function record(row,cfg){
 if(row.repository!==cfg.repo||row.pages_base!==cfg.base)fail(409,'公開先設定が変更されています。政策URIを維持するため、運営者へ確認してください。');
 return {configured:true,repositoryURL:'https://github.com/'+cfg.repo,publicationURL:cfg.base+'manifests/'+row.namespace+'/',namespace:row.namespace,prURL:row.pending_pr?'https://github.com/'+cfg.repo+'/pull/'+row.pending_pr:null,state:row.active_request?'processing':row.pending_pr?'pending':'ready'};
}
async function publicationStatus(row,cfg,env,db,user){
 let info=record(row,cfg);
 if(row.active_request){
  const attempt=await db.prepare('SELECT * FROM github_requests WHERE id = ? AND user_id = ?').bind(row.active_request,user).first();
  if(attempt&&(attempt.status==='uncertain'||row.last_attempt<Date.now()-600000)){
   const api=await apiFor(env,cfg),found=attempt.pr_number?{number:attempt.pr_number}:(await api('/pulls?state=all&head='+encodeURIComponent(cfg.repo.split('/')[0]+':'+attempt.branch)))[0];
   if(found?.number){
    await db.prepare("UPDATE github_requests SET status = 'pending', pr_number = ? WHERE id = ? AND user_id = ?").bind(found.number,attempt.id,user).run();
    await db.prepare('UPDATE github_publications SET pending_pr = ?, active_request = NULL WHERE user_id = ? AND active_request = ?').bind(found.number,user,attempt.id).run();row={...row,pending_pr:found.number,active_request:null};info=record(row,cfg);
   }else return {...info,state:'needs_review',recoveryURL:'https://github.com/'+cfg.repo+'/tree/'+attempt.branch};
  }else return info;
 }
 if(row.pending_pr){const api=await apiFor(env,cfg),pr=await api('/pulls/'+row.pending_pr);info.state=pr.merged?'accepted':pr.state==='closed'?'closed':'pending';}
 return info;
}
async function readInput(request){const reader=request.body?.getReader();if(!reader)fail(400,'入力がありません。');const chunks=[];let size=0;while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>600000){await reader.cancel();fail(413,'公開する政策・文章を少なくしてください。');}chunks.push(r.value);}const bytes=new Uint8Array(size);let i=0;for(const b of chunks){bytes.set(b,i);i+=b.length;}try{return JSON.parse(new TextDecoder().decode(bytes));}catch{fail(400,'送信形式を確認してください。');}}
export async function github(request,env){
 const u=new URL(request.url),cfg=configuration(env),user=request.headers.get('oai-authenticated-user-id');
 if(request.method==='GET'&&!cfg)return json({configured:false,message:'GitHubの公開先は未設定です。送信はまだできません。通常の保存・出力は利用できます。'});
 if(!user||user.length>200)return json({error:'公開申請には、このサイトへのログインが必要です。'},401);
 if(!['GET','POST'].includes(request.method))return json({error:'利用できない操作です。'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==u.origin)return json({error:'同じサイトから操作してください。'},403);
 if(!cfg)return json({error:'GitHubの公開先・接続情報が未設定です。送信は行っていません。'},503);
 if(!env.DB)return json({error:'公開申請の保存サービスを利用できません。'},503);
 const db=env.DB;let lock=null,branchCreated=false;
 try{
 let row=await db.prepare('SELECT * FROM github_publications WHERE user_id = ?').bind(user).first();
 if(request.method==='GET'){
  if(!row)return json({configured:true,repositoryURL:'https://github.com/'+cfg.repo,state:'ready'});
  return json(await publicationStatus(row,cfg,env,db,user));
 }
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'JSON形式で送信してください。');
 const input=await readInput(request);
 if(!input||Array.isArray(input)||!['prepare','publish'].includes(input.action))fail(400,'操作を確認してください。');
 if(!row){await db.prepare('INSERT INTO github_publications (user_id, namespace, repository, pages_base, last_attempt) VALUES (?, ?, ?, ?, 0) ON CONFLICT(user_id) DO NOTHING').bind(user,crypto.randomUUID(),cfg.repo,cfg.base).run();row=await db.prepare('SELECT * FROM github_publications WHERE user_id = ?').bind(user).first();}
 const info=record(row,cfg);
 if(input.action==='prepare')return json(await publicationStatus(row,cfg,env,db,user));
 if(Object.keys(input).some(k=>!['action','graph','rights','requestId'].includes(k))||input.rights!==true||!uuid(input.requestId))fail(400,'公開内容とGitHub上での公開に同意してください。');
 const graph=cleanGraph(input.graph,info.publicationURL),files=publicationFiles(graph);
 const prior=await db.prepare('SELECT * FROM github_requests WHERE id = ? AND user_id = ?').bind(input.requestId,user).first();
 if(prior?.pr_number)return json({...info,prURL:'https://github.com/'+cfg.repo+'/pull/'+prior.pr_number,state:'pending'});
 if(prior)fail(409,'同じ申請の送信状況を確認してください。重複送信は行いません。');
 const now=Date.now(),result=await db.prepare('UPDATE github_publications SET active_request = ?, last_attempt = ? WHERE user_id = ? AND active_request IS NULL AND last_attempt < ?').bind(input.requestId,now,user,now-60000).run();
 if(result.meta?.changes!==1)fail(429,'送信処理中、または直前に申請しています。少し待って状況を更新してください。');lock=input.requestId;
 const branch='manifelator/'+row.namespace+'/'+lock;
 await db.prepare("INSERT INTO github_requests (id, user_id, branch, status) VALUES (?, ?, ?, 'processing')").bind(lock,user,branch).run();
 const api=await apiFor(env,cfg);
 if(row.pending_pr){const pr=await api('/pulls/'+row.pending_pr);if(pr.state==='open')fail(409,'前の公開申請を確認中です。承認または終了後に更新できます。');}
 const repository=await api('');if(repository.private)fail(409,'公開用のGitHubリポジトリを設定してください。');
 const pages=await api('/pages');
 if(pages.source?.branch!==repository.default_branch||pages.source?.path!=='/docs'||String(pages.html_url||'').replace(/^http:/,'https:').replace(/\/?$/,'/')!==cfg.base)fail(409,'GitHub Pagesの公開元を既定ブランチのdocsに設定し、公開URLを運営設定とそろえてください。');
 const head=await api('/git/ref/heads/'+encodeURIComponent(repository.default_branch)),commit=await api('/git/commits/'+head.object.sha);
 const tree=await api('/git/trees','POST',{base_tree:commit.tree.sha,tree:files.map(f=>({path:'docs/manifests/'+row.namespace+'/'+f.path,mode:'100644',type:'blob',content:f.content}))});
 const next=await api('/git/commits','POST',{message:'Update Manifelator public manifesto',tree:tree.sha,parents:[head.object.sha]});
 await api('/git/refs','POST',{ref:'refs/heads/'+branch,sha:next.sha});branchCreated=true;
 let pr;try{pr=await api('/pulls','POST',{title:'Manifelator マニフェスト公開申請',head:branch,base:repository.default_branch,body:'利用者が選択・確認した政策 '+(graph['@graph'].length-1)+'件です。\n公開予定URL：'+info.publicationURL+'\n\n本文・権利・個人情報・外部URIの意味を確認してから承認してください。GitHubへの申請時点でファイルは公開されています。本人確認・行政採用・政策の効果を保証しません。'});}catch(e){const found=await api('/pulls?state=all&head='+encodeURIComponent(cfg.repo.split('/')[0]+':'+branch));pr=found[0];if(!pr)throw e;}
 if(!Number.isSafeInteger(pr.number))fail(502,'公開申請の結果を確認できません。');
 await db.prepare("UPDATE github_requests SET status = 'pending', pr_number = ? WHERE id = ? AND user_id = ?").bind(pr.number,lock,user).run();
 await db.prepare('UPDATE github_publications SET pending_pr = ?, active_request = NULL WHERE user_id = ? AND active_request = ?').bind(pr.number,user,lock).run();lock=null;
 return json({...info,state:'pending',prURL:'https://github.com/'+cfg.repo+'/pull/'+pr.number});
 }catch(e){
  if(lock)try{await db.prepare("UPDATE github_requests SET status = ? WHERE id = ? AND user_id = ?").bind(branchCreated?'uncertain':'failed',lock,user).run();if(!branchCreated)await db.prepare('UPDATE github_publications SET active_request = NULL WHERE user_id = ? AND active_request = ?').bind(user,lock).run();}catch{}
  if(!e.status)console.error('GitHub publication operation failed');
  return json({error:e.status?e.message:'公開申請に失敗しました。入力内容は保持しています。運営者へ確認してください。'},e.status||503);
 }
}
