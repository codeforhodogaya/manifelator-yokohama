const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(s,m)=>{throw Object.assign(Error(m),{status:s});};
const str=(v,n)=>{if(typeof v!=='string'||v.trim().length>n)fail(400,'入力の長さ・形式を確認してください。');return v.trim();};
const list=async(stmt)=>{const r=await stmt.all();return r.results||[];};
export async function dialogue(request,env){
 const u=new URL(request.url),user=request.headers.get('oai-authenticated-user-id');
 if(!user||user.length>200)return json({error:'このサイトへのログインが必要です。'},401);
 if(!env.DB)return json({error:'連絡サービスを利用できません。'},503);
 try{
 const db=env.DB,at=new Date().toISOString();let input={};
 if(request.method==='POST'){
 if(request.headers.get('Origin')!==u.origin)fail(403,'同じサイトから操作してください。');
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'JSON形式で送信してください。');
 const reader=request.body?.getReader();if(!reader)fail(400,'入力がありません。');let size=0,chunks=[];while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>24000){await reader.cancel();fail(413,'文章を短くしてください。');}chunks.push(r.value);}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}try{input=JSON.parse(new TextDecoder().decode(bytes));}catch{fail(400,'入力形式を確認してください。');}
 if(!input||typeof input!=='object'||Array.isArray(input))fail(400,'入力形式を確認してください。');
 }else if(request.method!=='GET')fail(405,'利用できない操作です。');
 const own=await db.prepare('SELECT * FROM dialogue_offices WHERE owner_id = ?').bind(user).first();
 if(request.method==='POST'&&input.action==='setup'){
 const name=str(input.name,100),guidance=str(input.guidance,1000);if(!name)fail(400,'連絡ページの名称を入力してください。');
 const saved=await db.prepare('SELECT data FROM activity_workspaces WHERE user_id = ?').bind(user).first();
 const workspace=saved?JSON.parse(saved.data):{themes:[]};
 if(input.themeIds!==undefined&&(!Array.isArray(input.themeIds)||input.themeIds.length>50||input.themeIds.some(id=>typeof id!=='string'||!workspace.themes.some(t=>t.id===id))))fail(400,'掲載テーマを確認してください。');
 const themes=workspace.themes.filter(t=>input.themeIds===undefined?t.public:input.themeIds.includes(t.id)).map(t=>({id:t.id,title:t.title,goal:t.goal,policyTitle:t.policyTitle}));
 if(own)await db.prepare('UPDATE dialogue_offices SET name = ?, guidance = ?, themes = ?, updated_at = ? WHERE owner_id = ?').bind(name,guidance,JSON.stringify(themes),at,user).run();
 else await db.prepare('INSERT INTO dialogue_offices (code, owner_id, name, guidance, themes, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(),user,name,guidance,JSON.stringify(themes),at).run();
 return json({ok:true});
 }
 const activity=await db.prepare('SELECT data FROM activity_workspaces WHERE user_id = ?').bind(user).first();
 const availableThemes=activity?JSON.parse(activity.data).themes.map(t=>({id:t.id,title:t.title,goal:t.goal,policyTitle:t.policyTitle})):[];
 const code=request.method==='GET'?u.searchParams.get('office')||own?.code:input.office;
 if(!code&&request.method==='GET'){const visits=await list(db.prepare('SELECT o.code, o.name, m.status FROM dialogue_members m JOIN dialogue_offices o ON o.code = m.office_code WHERE m.user_id = ?').bind(user));return json({office:null,owner:false,members:[],threads:[],visits,availableThemes});}
 if(typeof code!=='string'||code.length>90)fail(404,'連絡ページが見つかりません。');
 const office=await db.prepare('SELECT * FROM dialogue_offices WHERE code = ?').bind(code).first();if(!office)fail(404,'連絡ページが見つかりません。');
 const owner=office.owner_id===user;
 const membership=await db.prepare('SELECT * FROM dialogue_members WHERE office_code = ? AND user_id = ?').bind(code,user).first();
 if(request.method==='GET'){
 const visits=await list(db.prepare('SELECT o.code, o.name, m.status FROM dialogue_members m JOIN dialogue_offices o ON o.code = m.office_code WHERE m.user_id = ?').bind(user));
 const publicOffice={code:office.code,name:office.name,guidance:office.guidance,themes:JSON.parse(office.themes)};
 const members=owner?await list(db.prepare('SELECT user_id, name, note, status, updated_at FROM dialogue_members WHERE office_code = ? ORDER BY updated_at DESC').bind(code)):[];
 let threads=[];if(owner)threads=await list(db.prepare('SELECT t.*, m.name AS participant, (SELECT COUNT(*) FROM dialogue_messages dm WHERE dm.thread_id = t.id AND dm.role = \'citizen\' AND dm.created_at > t.owner_seen) AS unread FROM dialogue_threads t JOIN dialogue_members m ON m.office_code = t.office_code AND m.user_id = t.user_id WHERE t.office_code = ? ORDER BY t.updated_at DESC LIMIT 100').bind(code));
 else if(membership?.status==='approved')threads=await list(db.prepare('SELECT t.*, m.name AS participant, (SELECT COUNT(*) FROM dialogue_messages dm WHERE dm.thread_id = t.id AND dm.role = \'office\' AND dm.created_at > t.citizen_seen) AS unread FROM dialogue_threads t JOIN dialogue_members m ON m.office_code = t.office_code AND m.user_id = t.user_id WHERE t.office_code = ? AND t.user_id = ? ORDER BY t.updated_at DESC LIMIT 100').bind(code,user));
 // Message visibility always follows the individual thread, never the follower group.
 const requested=u.searchParams.get('thread');
 if(requested&&!threads.some(t=>t.id===requested)){const extra=await db.prepare('SELECT t.*, m.name AS participant FROM dialogue_threads t JOIN dialogue_members m ON m.office_code=t.office_code AND m.user_id=t.user_id WHERE t.id = ? AND t.office_code = ?').bind(requested,code).first();if(extra&&(owner||(membership?.status==='approved'&&extra.user_id===user)))threads.push(extra);}
 for(const t of threads){if(t.unread===undefined){const seen=owner?t.owner_seen:t.citizen_seen;const n=await db.prepare('SELECT COUNT(*) AS n FROM dialogue_messages WHERE thread_id = ? AND role != ? AND created_at > ?').bind(t.id,owner?'office':'citizen',seen).first();t.unread=n.n;}t.messages=t.id===requested?await list(db.prepare('SELECT id, role, body, created_at FROM dialogue_messages WHERE thread_id = ? ORDER BY created_at, rowid').bind(t.id)):[];delete t.owner_seen;delete t.citizen_seen;if(!owner)delete t.user_id;}
 if(requested&&!threads.some(t=>t.id===requested))fail(404,'会話が見つかりません。');
 return json({office:publicOffice,owner,membership:membership?{name:membership.name,status:membership.status}:null,members,threads,visits,availableThemes:owner?availableThemes:[]});
 }
 const action=input.action;
 if(action==='follow'){
 if(owner)fail(400,'ご自身の連絡ページには申請できません。');if(membership?.status==='blocked')fail(403,'この連絡ページへの申請は受け付けていません。');if(membership&&['pending','approved'].includes(membership.status))fail(409,'既に申請・承認済みです。');
 const name=str(input.name,100),note=str(input.note,1000);if(!name)fail(400,'表示名を入力してください。');
 const count=await db.prepare('SELECT COUNT(*) AS n FROM dialogue_members WHERE office_code = ?').bind(code).first();if(!membership&&count.n>=500)fail(409,'この連絡ページの受付上限に達しています。');
 await db.prepare("INSERT INTO dialogue_members (office_code, user_id, name, note, status, updated_at) VALUES (?, ?, ?, ?, 'pending', ?) ON CONFLICT(office_code, user_id) DO UPDATE SET name=excluded.name, note=excluded.note, status='pending', updated_at=excluded.updated_at").bind(code,user,name,note,at).run();return json({ok:true});
 }
 if(action==='member'){
 if(!owner)fail(403,'議員側のみ操作できます。');if(!['approved','rejected','blocked'].includes(input.status))fail(400,'承認状況を確認してください。');
 const target=str(input.user,200);const current=await db.prepare('SELECT status FROM dialogue_members WHERE office_code = ? AND user_id = ?').bind(code,target).first();if(input.status==='approved'&&current?.status==='withdrawn')fail(409,'フォローを解除した利用者は、本人の再申請が必要です。');const result=await db.prepare('UPDATE dialogue_members SET status = ?, updated_at = ? WHERE office_code = ? AND user_id = ?').bind(input.status,at,code,target).run();if(result.meta?.changes!==1)fail(404,'申請が見つかりません。');return json({ok:true});
 }
 if(action==='unfollow'){
 if(owner)fail(400,'ご自身の連絡ページでは操作できません。');await db.prepare("UPDATE dialogue_members SET status = CASE WHEN status = 'blocked' THEN 'blocked' ELSE 'withdrawn' END, updated_at = ? WHERE office_code = ? AND user_id = ?").bind(at,code,user).run();return json({ok:true});
 }
 if(!owner&&membership?.status!=='approved')fail(403,'議員によるフォロー承認後に連絡できます。');
 if(action==='thread'){
 if(owner)fail(400,'市民側から連絡を開始してください。');
 const title=str(input.title,200),body=str(input.body,5000),themeId=str(input.themeId,90);if(!title||!body)fail(400,'件名と内容を入力してください。');const theme=JSON.parse(office.themes).find(t=>t.id===themeId);if(!theme)fail(400,'関連する政策・テーマを選んでください。');
 const count=await db.prepare('SELECT COUNT(*) AS n FROM dialogue_threads WHERE office_code = ? AND user_id = ?').bind(code,user).first();if(count.n>=50)fail(409,'連絡は50件までです。既存の会話で続きを送ってください。');
 const tid=crypto.randomUUID();await db.batch([
 db.prepare("INSERT INTO dialogue_threads (id, office_code, user_id, theme_id, theme_title, title, status, owner_seen, citizen_seen, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'new', '', ?, ?)").bind(tid,code,user,themeId,theme.title,title,at,at),
 db.prepare("INSERT INTO dialogue_messages (id, thread_id, role, body, created_at) VALUES (?, ?, 'citizen', ?, ?)").bind(crypto.randomUUID(),tid,body,at)]);return json({ok:true,thread:tid});
 }
 const tid=str(input.thread,90),thread=await db.prepare('SELECT * FROM dialogue_threads WHERE id = ? AND office_code = ?').bind(tid,code).first();if(!thread||(!owner&&thread.user_id!==user))fail(404,'会話が見つかりません。');
 const participant=await db.prepare('SELECT status FROM dialogue_members WHERE office_code = ? AND user_id = ?').bind(code,thread.user_id).first();
 if(action==='seen'){const seen=input.seenAt||'';if(seen&&(!/^\d{4}-\d{2}-\d{2}T/.test(seen)||!Number.isFinite(Date.parse(seen))||seen>at))fail(400,'閲覧日時を確認してください。');const column=owner?'owner_seen':'citizen_seen';await db.prepare(`UPDATE dialogue_threads SET ${column} = MAX(${column}, ?) WHERE id = ?`).bind(seen,tid).run();return json({ok:true});}
 if(action==='status'){
 if(!owner)fail(403,'対応状況は議員側が更新します。');if(!['new','checking','answered','closed'].includes(input.status))fail(400,'対応状況を確認してください。');await db.prepare('UPDATE dialogue_threads SET status = ?, updated_at = ? WHERE id = ?').bind(input.status,at,tid).run();return json({ok:true});
 }
 if(action==='message'){
 if(participant?.status!=='approved')fail(403,'フォローが有効な会話のみ返信できます。');if(thread.status==='closed')fail(409,'この会話は対応終了です。');const body=str(input.body,5000);if(!body)fail(400,'返信内容を入力してください。');
 const count=await db.prepare('SELECT COUNT(*) AS n FROM dialogue_messages WHERE thread_id = ?').bind(tid).first();if(count.n>=200)fail(409,'この会話の投稿上限に達しています。');
 await db.batch([db.prepare('INSERT INTO dialogue_messages (id, thread_id, role, body, created_at) VALUES (?, ?, ?, ?, ?)').bind(crypto.randomUUID(),tid,owner?'office':'citizen',body,at),db.prepare(`UPDATE dialogue_threads SET updated_at = ?, ${owner?'owner_seen':'citizen_seen'} = ?, status = CASE WHEN ? = 'citizen' AND status = 'answered' THEN 'checking' ELSE status END WHERE id = ?`).bind(at,at,owner?'office':'citizen',tid)]);return json({ok:true});
 }
 fail(400,'利用できない操作です。');
 }catch(e){if(!e.status)console.error('Dialogue service operation failed');return json({error:e.status?e.message:'連絡の読み込み・保存に失敗しました。もう一度お試しください。'},e.status||503);}
}
