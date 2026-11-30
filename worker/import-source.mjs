// Authenticated, bounded public-document fetch. No credentials, cookies or private-network bindings.
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export function publicURL(value){let u;try{if(typeof value!=='string'||value.length>2000||/[\s<>"\\]/.test(value))throw Error();u=new URL(value);}catch{fail('公開サイトのhttps URLを入力してください。');}const host=u.hostname.toLowerCase();if(u.protocol!=='https:'||u.port||u.username||u.password||!host.includes('.')||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(host)||/\.(?:local|localhost|internal|lan|home|test|invalid|example)$/.test(host))fail('認証情報・IPアドレス・内部向けURLは使えません。公開サイトのhttps URLを指定してください。');u.hash='';return u;}
function publicIP(ip){if(ip.includes(':'))return /^(?:2|3)[a-f0-9]{3}:/i.test(ip)&&!/^2001:(?:0*:|db8:|10:|20:)/i.test(ip);const parts=ip.split('.').map(Number);if(parts.length!==4||parts.some(x=>!Number.isInteger(x)||x<0||x>255))return false;const [a,b]=parts;return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===0||b===168)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51)||a===203&&b===0);}
async function limited(response,max){if(Number(response.headers.get('content-length'))>max)fail('資料が大きすぎます。ファイルを保存して取り込むか、文章を貼り付けてください。');const reader=response.body?.getReader();if(!reader)fail('本文を取得できません。');let n=0;const chunks=[];try{while(true){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>max)fail('資料が大きすぎます。文章の貼り付けでお試しください。');chunks.push(x.value);}}finally{await reader.cancel().catch(()=>{});}const bytes=new Uint8Array(n);let p=0;for(const x of chunks){bytes.set(x,p);p+=x.length;}return bytes;}
const entities=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,c)=>{if(c[0]==='#'){const n=c[1].toLowerCase()==='x'?parseInt(c.slice(2),16):parseInt(c.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[c.toLowerCase()];});
const plain=html=>entities(html.replace(/<\/(?:p|div|li|h[1-6]|section|article)>/gi,'\n\n').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'')).replace(/\r\n?/g,'\n').replace(/[ \t]+/g,' ').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
export function htmlText(html,base){
 const title=entities(html.match(/<title\b[^>]*>([^]*?)<\/title>/i)?.[1]?.replace(/<[^>]*>/g,'')||'サイトの公約').trim().slice(0,200);
 let body=html.replace(/<!--[^]*?-->/g,'').replace(/<(script|style|noscript|svg|nav|header|footer)\b[^>]*>[^]*?<\/\1\s*>/gi,'');const main=body.match(/<(main|article)\b[^>]*>([^]*?)<\/\1\s*>/i);if(main)body=main[2];
 const text=plain(body);if(!text||text.length>30000)fail('本文が空か、3万文字を超えています。公約の文章を選んで貼り付けてください。');
 const headings=[...body.matchAll(/<h([1-3])\b[^>]*>([^]*?)<\/h\1\s*>/gi)],level=[3,2].find(n=>headings.filter(h=>Number(h[1])===n).length>=2),blocks=[];
 if(level)for(let i=0;i<headings.length;i++){const h=headings[i];if(Number(h[1])!==level)continue;const stop=headings.slice(i+1).find(next=>Number(next[1])<=level)?.index??body.length,chunk=plain(body.slice(h.index,stop)),heading=plain(h[2]);
  // Heading-only menus are navigation, not promises. Keep each heading's conditions and subheadings together.
  if(chunk.slice(heading.length).replace(/\s/g,'').length<10)continue;
  if(text.includes(chunk))blocks.push({title:heading.replace(/\s+/g,' ').slice(0,200),text:chunk});
 }
 const links=[],seen=new Set();if(base)for(const a of body.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])([^]*?)\1[^>]*>([^]*?)<\/a\s*>/gi)){const label=plain(a[3]).replace(/\s+/g,' ').slice(0,200);if(!label)continue;try{const href=entities(a[2]);if(href.startsWith('#'))continue;const u=publicURL(new URL(href,base).href);if(u.href===base||seen.has(u.href)||/\.(?:png|jpe?g|gif|webp|svg|mp4|mp3|pdf)(?:\?|$)/i.test(u.href))continue;seen.add(u.href);const current=/(?:現在|最新)の(?:政策|公約)/.test(plain(body.slice(Math.max(0,a.index-100),a.index)));links.push({title:label,url:u.href,current});if(links.length>=40)break;}catch{}}
 links.sort((a,b)=>Number(b.current)-Number(a.current));
 const compact=text.replace(/\s/g,'').length,linkChars=links.reduce((n,l)=>n+l.title.replace(/\s/g,'').length,0);
 return {title,text,blocks,links,indexPage:links.length>=5&&blocks.length===0&&(headings.length>=5||linkChars>compact*0.6)};
}
const recent=new Map();
async function readInput(request){let size=0;const chunks=[],reader=request.body?.getReader();if(!reader)fail('URLを入力してインポートしてください。');while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>5000){await reader.cancel();fail('URLが長すぎます。');}chunks.push(chunk.value);}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}try{return JSON.parse(new TextDecoder().decode(bytes));}catch{fail('送信したURLを読み取れませんでした。もう一度入力してください。');}}
export async function importSource(request,env={},fetcher=fetch){
 const origin=new URL(request.url).origin,user=request.headers.get('oai-authenticated-user-id');
 if(!user||user.length>200)return json({error:'ログインが必要です。'},401);
 if(request.method!=='POST')return json({error:'取得ボタンから操作してください。'},405);
 if(request.headers.get('Origin')!==origin)return json({error:'同じサイトから操作してください。'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON形式で送信してください。'},415);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let phase='input';const reference=crypto.randomUUID().slice(0,8);
 try{
  const input=await readInput(request);let u=publicURL(input.url);if(u.origin===origin)fail('このアプリ自身のURLは取り込めません。');
  const now=Date.now();if(now-(recent.get(user)||0)<5000)fail('5秒ほど待ってから再実行してください。',429);if(recent.size>=1000)recent.clear();recent.set(user,now);
  let response;for(let redirects=0;redirects<=3;redirects++){
   // Fail closed on unresolvable / non-public A or AAAA records, including redirect hosts.
   phase='dns';const answers=await Promise.all(['A','AAAA'].map(async type=>{const dns=new URL('https://cloudflare-dns.com/dns-query');dns.searchParams.set('name',u.hostname);dns.searchParams.set('type',type);const r=await fetcher(dns.href,{headers:{Accept:'application/dns-json'},signal:controller.signal,redirect:'manual'});if(!r.ok)fail('安全な接続先を確認できませんでした。文章の貼り付けでお試しください。');return JSON.parse(new TextDecoder().decode(await limited(r,20000)));}));
   const ips=answers.flatMap(a=>(a.Answer||[]).filter(x=>x.type===1||x.type===28).map(x=>x.data));if(!ips.length||ips.some(ip=>!publicIP(ip)))fail('公開インターネットの接続先として確認できませんでした。');
   phase='fetch';response=await fetcher(u.href,{method:'GET',redirect:'manual',headers:{Accept:'text/html,text/plain;q=0.8','User-Agent':'Manifelator-Public-Import/0.34'},signal:controller.signal});
   if([301,302,303,307,308].includes(response.status)){const next=response.headers.get('location');await response.body?.cancel();if(!next||redirects===3)fail('転送先を確認できません。公約のページを直接指定してください。');u=publicURL(new URL(next,u).href);if(u.origin===origin)fail('このアプリへの転送は取得しません。');continue;}break;
  }
  if(!response?.ok)fail('取得先が拒否したか、ページがありません。認証を回避せず、文章の貼り付けかファイルで取り込んでください。');
  const type=response.headers.get('content-type')||'';if(!/text\/(?:html|plain)/i.test(type))fail('URLからはWebページの文章を取得します。PDFや画像は端末に保存してファイルから取り込んでください。');
  phase='extract';const raw=await limited(response,2*1024*1024),charset=type.match(/charset\s*=\s*["']?([^;\s"']+)/i)?.[1]||new TextDecoder('latin1').decode(raw.slice(0,4096)).match(/<meta\b[^>]*charset\s*=\s*["']?([\w-]+)/i)?.[1]||'utf-8';let body;try{body=new TextDecoder(charset).decode(raw);}catch{body=new TextDecoder().decode(raw);}const content=/html/i.test(type)?htmlText(body,u.href):{title:u.hostname,text:body.trim()};if(!content.text||content.text.length>30000)fail('本文は3万文字までです。必要な文章を貼り付けてください。');
  return json({...content,url:u.href,importedAt:new Date().toISOString(),sourceType:'website',extraction:'text',notice:content.indexPage?'目次・案内ページの可能性があります。「関連ページ」から政策本文のページを選んで読み取ってください。':content.blocks?.length?'見出しごとに'+content.blocks.length+'件の候補を確認できます。原サイトと照合してから整理してください。':'本文だけの取得です。画像・動的表示・全ページは取得しません。原サイトと照合してください。'});
 }catch(e){console.error(JSON.stringify({operation:'public-import',phase,reference,name:e.name,message:String(e.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,240)}));return json({error:e.name==='AbortError'?'インポートが時間切れです。文章の貼り付けでお試しください。':e.status?e.message:'URLからインポートできませんでした。文章・ファイルからもインポートできます。',code:'IMPORT_'+phase.toUpperCase(),reference},e.status||400);}finally{clearTimeout(timer);}
}
