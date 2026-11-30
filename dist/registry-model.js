(function(root){
'use strict';
const G=root.ManifelatorGeography || (typeof require==='function'?require('./geography.js'):null);
const R=root.ManifelatorMunicipality || (typeof require==='function'?require('./municipality.js'):null);
const NS='https://codeforhodogaya.github.io/manifelator-yokohama/manifestos/vocab/#';
const term=(v,type='literal')=>({type,value:String(v)});
const iri=v=>term(v,'uri'),lit=v=>term(v);
function text(v,n=3000){if(typeof v!=='string'||v.length>n)throw Error('文章の形式・長さを確認してください。');return v.trim();}
function url(v,required=false){v=text(v||'',2000);if(!v&&!required)return '';const u=new URL(v);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('出典にはhttp/httpsのURLを指定してください。');return u.href;}
function clean(input){
 if(!input||!Array.isArray(input.records)||input.records.length>500)throw Error('公約台帳は500件以内です。');
 const records=input.records.map(r=>{
  const x={};for(const k of ['id','candidateId','electionId','manifestId']){x[k]=text(r[k],100);if(!/^[a-zA-Z0-9_-]+$/.test(x[k]))throw Error('識別番号は英数字・ハイフン・アンダースコアで指定してください。');}
  for(const k of ['candidate','party','election','title','target','area','goal','funding','sourceTitle','license','reviewer'])x[k]=text(r[k]||'',k==='goal'||k==='funding'?3000:200);
  for(const k of ['quote','summary','correction'])x[k]=text(r[k]||'');
  for(const k of ['sourceDate','retrievedAt','deadline']){x[k]=text(r[k]||'',30);if(x[k]&&!/^\d{4}-\d{2}-\d{2}$/.test(x[k]))throw Error('日付は年月日で入力してください。');}
  x.sourceUrl=url(r.sourceUrl,true);
  x.status=['operator_unconfirmed','provided','confirmed'].includes(r.status)?r.status:'operator_unconfirmed';
  x.outcome=['elected','candidate','unknown'].includes(r.outcome)?r.outcome:'unknown';
  x.scope=['annual','term','unspecified'].includes(r.scope)?r.scope:'unspecified';
  x.year=r.year===null||r.year===''||r.year===undefined?null:Number(r.year);if(x.year!==null&&(!Number.isInteger(x.year)||x.year<1900||x.year>2200))throw Error('年度を確認してください。');
  x.budget=r.budget===null||r.budget===''||r.budget===undefined?null:Number(r.budget);if(x.budget!==null&&(!Number.isSafeInteger(x.budget)||x.budget<0))throw Error('金額は0以上の整数です。未記載は空欄にしてください。');
  if(!Array.isArray(r.tags)||r.tags.length>12)throw Error('タグは12個以内です。');x.tags=[...new Set(r.tags.map(t=>text(t,40)).filter(Boolean))];
  x.approved=r.approved===true;x.rightsChecked=r.rightsChecked===true;
  x.sample=r.sample===true;
  x.updatedAt=text(r.updatedAt||'',50);
  x.geography=G.clean(r.geography);if(r.mapShared!==undefined && typeof r.mapShared!=='boolean')throw Error('共通地図の掲載設定を確認してください。');x.mapShared=r.mapShared===true;
  if(!x.candidate||!x.election||!x.title)throw Error('候補者・選挙・公約名は必須です。');
  if(x.approved&&(!x.rightsChecked||!x.license||!x.reviewer||!x.retrievedAt))throw Error('閲覧用に掲載するには利用条件・確認者・取得日・権利確認が必要です。');
  return x;
 });
 if(new Set(records.map(r=>r.id)).size!==records.length)throw Error('公約IDが重複しています。');
 const candidates=new Map();for(const r of records){const key=r.electionId+'/'+r.candidateId,value=JSON.stringify([r.candidate,r.party,r.election]);if(candidates.has(key)&&candidates.get(key)!==value)throw Error('同じ選挙・候補者IDの名前・所属が一致しません。');candidates.set(key,value);}
 const manifests=new Map(),elections=new Map();for(const r of records){const value=r.candidateId+'/'+r.electionId;if(manifests.has(r.manifestId)&&manifests.get(r.manifestId)!==value)throw Error('同じマニフェストIDは同じ候補者・選挙に限定してください。');manifests.set(r.manifestId,value);if(elections.has(r.electionId)&&elections.get(r.electionId)!==r.election)throw Error('同じ選挙IDの名称を一致させてください。');elections.set(r.electionId,r.election);}return {records};
}
function triples(records,base){
 base=base.replace(/\/$/,'');const rows=[];
 const add=(s,p,o)=>rows.push([iri(s),iri(p),o]);
 for(const r of records){
 G.triples(r,base,add,iri,lit);
 const s=base+'/id/policy/'+r.id,c=base+'/id/candidate/'+r.candidateId,e=base+'/id/election/'+r.electionId,m=base+'/id/manifest/'+r.manifestId,v=s+'/version/'+encodeURIComponent(r.updatedAt||'1');
 for(const subject of [s,m]){add(subject,NS+'editionCode',lit(R.current.editionCode));add(subject,NS+'municipalityId',lit(R.current.id));add(subject,NS+'targetCouncilName',lit(R.current.councilName));add(subject,NS+'targetCouncilType',lit(R.current.councilType));}
 add(s,'http://www.w3.org/1999/02/22-rdf-syntax-ns#type',iri(NS+'Policy'));add(s,NS+'candidate',iri(c));add(c,NS+'name',lit(r.candidate));add(s,NS+'partyAtElection',lit(r.party||'未記載'));add(s,NS+'election',iri(e));add(e,NS+'name',lit(r.election));add(s,NS+'manifest',iri(m));add(m,NS+'candidate',iri(c));add(m,NS+'election',iri(e));if(r.party){const party=base+'/id/party/'+encodeURIComponent(r.party),membership=base+'/id/affiliation/'+r.electionId+'/'+r.candidateId;add(s,NS+'affiliation',iri(membership));add(membership,NS+'party',iri(party));add(membership,NS+'election',iri(e));add(membership,NS+'candidate',iri(c));add(party,NS+'name',lit(r.party));}add(s,NS+'version',iri(v));add(v,'http://www.w3.org/ns/prov#wasRevisionOf',iri(s));add(v,NS+'updatedAt',lit(r.updatedAt));add(v,NS+'snapshot',{...lit(JSON.stringify(r)),datatype:'http://www.w3.org/1999/02/22-rdf-syntax-ns#JSON'});
 for(const k of ['title','target','area','goal','funding','quote','summary','correction','sourceTitle','sourceDate','retrievedAt','deadline','status','outcome','scope','license'])if(r[k])add(s,NS+k,lit(r[k]));
 add(s,NS+'source',iri(r.sourceUrl));if(r.budget!==null)add(s,NS+'budget', {...lit(r.budget),datatype:'http://www.w3.org/2001/XMLSchema#integer'});if(r.year!==null)add(s,NS+'year',{...lit(r.year),datatype:'http://www.w3.org/2001/XMLSchema#integer'});
 r.tags.forEach(t=>{add(s,NS+'tag',lit(t));const concept=base+'/id/tag/'+encodeURIComponent(t.normalize('NFKC').toLowerCase());add(s,NS+'tagConcept',iri(concept));add(concept,'http://www.w3.org/2004/02/skos/core#prefLabel',lit(t));});add(s,NS+'sample',{...lit(r.sample),datatype:'http://www.w3.org/2001/XMLSchema#boolean'});
 }
 const unique=new Map(rows.map(t=>[JSON.stringify(t),t]));return [...unique.values()];
}
function jsonld(records,base){const rows=triples(records,base),nodes=new Map();for(const [s,p,o]of rows){if(!nodes.has(s.value))nodes.set(s.value,{'@id':s.value});const n=nodes.get(s.value);(n[p.value]??=[]).push(o.type==='uri'?{'@id':o.value}:{'@value':o.value,...(o.datatype?{'@type':o.datatype}:{})});}return {'@context':{mf:NS},'@graph':[...nodes.values()]};}
const serialize=t=>t.type==='uri'?'<'+t.value+'>':JSON.stringify(t.value)+(t.datatype?'^^<'+t.datatype+'>':'');
function turtle(records,base){return triples(records,base).map(t=>t.map(serialize).join(' ')+' .').join('\n')+'\n';}
// Deliberately bounded SPARQL 1.1 SELECT basic graph patterns. Unsupported syntax is rejected.
function sparql(query,rows){
 if(typeof query!=='string'||query.length>6000)throw Error('検索は6000文字以内です。');
 const prefixes={};query=query.replace(/PREFIX\s+([\w-]+):\s*<([^>]+)>/gi,(_,p,u)=>{prefixes[p]=u;return '';});
 const m=query.trim().match(/^SELECT\s+(DISTINCT\s+)?(\*|(?:\?[\w]+\s*)+)\s+WHERE\s*\{([\s\S]*?)\}\s*(?:LIMIT\s+(\d+))?\s*$/i);if(!m)throw Error('対応形式はSELECT [DISTINCT] ?変数 WHERE { 基本グラフパターン } LIMITです。FILTER・OPTIONAL・集計は未対応です。');
 const tokens=m[3].match(/<[^>]*>|"(?:\\.|[^"\\])*"|\?[\w]+|[\w-]+:[\w-]+|a|\./g)||[];
 const remainder=m[3].replace(/<[^>]*>|"(?:\\.|[^"\\])*"|\?[\w]+|[\w-]+:[\w-]+|\ba\b|\./g,'').trim();if(remainder)throw Error('この検索構文は未対応です。');
 const patterns=[];let i=0;
 const parse=t=>{if(t.startsWith('?'))return t;if(t.startsWith('<'))return iri(t.slice(1,-1));if(t.startsWith('"'))return lit(JSON.parse(t));if(t==='a')return iri('http://www.w3.org/1999/02/22-rdf-syntax-ns#type');const [p,name]=t.split(':');if(!prefixes[p])throw Error('接頭辞が未定義です。');return iri(prefixes[p]+name);};
 while(i<tokens.length){if(tokens[i]==='.'){i++;continue;}if(i+2>=tokens.length||tokens.slice(i,i+3).includes('.'))throw Error('主語・述語・目的語を指定してください。');patterns.push(tokens.slice(i,i+3).map(parse));i+=3;if(i<tokens.length&&tokens[i]!=='.')throw Error('三つ組はピリオドで区切ってください。');}
 if(!patterns.length||patterns.length>12)throw Error('基本グラフパターンは1〜12個です。');
 let bindings=[{}],work=0;for(const pattern of patterns){const next=[];for(const b of bindings)for(const row of rows){if(++work>2000000)throw Error('検索範囲が広すぎます。条件を追加してください。');const copy={...b};let ok=true;for(let j=0;j<3;j++){const t=pattern[j],v=row[j];if(typeof t==='string'){const key=t.slice(1);if(copy[key]&&(copy[key].value!==v.value||copy[key].type!==v.type)){ok=false;break;}copy[key]=v;}else if(t.type!==v.type||t.value!==v.value){ok=false;break;}}if(ok)next.push(copy);}bindings=next;}
 const vars=m[2]==='*'?[...new Set(patterns.flat().filter(v=>typeof v==='string').map(v=>v.slice(1)))]:m[2].match(/\?\w+/g).map(v=>v.slice(1));
 const selected=bindings.map(b=>Object.fromEntries(vars.filter(v=>b[v]).map(v=>[v,b[v]])));const unique=m[1]?[...new Map(selected.map(b=>[JSON.stringify(b),b])).values()]:selected;
 return {head:{vars},results:{bindings:unique.slice(0,Math.min(Number(m[4]||100),500))}};
}
function search(records,q){return G.search(records,q);}
function samples(){return ['A','B','C'].flatMap((name,i)=>['防災','子育て'].map((tag,j)=>({id:'sample-'+name+'-'+j,candidateId:'sample-'+name,electionId:'sample-election',manifestId:'sample-manifest-'+name,candidate:name+'候補（架空）',party:['政党X（架空）','政党Y（架空）','無所属'][i],election:'操作検証用の架空選挙',title:tag+'支援の拡充（架空）',quote:'操作検証用の架空公約です。',summary:tag+'支援',target:j?'子育て世帯':'地域住民',area:'架空地域',goal:'年度ごとの実施件数を確認',funding:'未記載',sourceUrl:'https://example.org/sample/'+name,sourceTitle:'架空検証資料',sourceDate:'2026-10-10',retrievedAt:'2026-10-10',deadline:'',status:'operator_unconfirmed',outcome:'elected',scope:'annual',year:2027,budget:i===2?null:10000000*(i+1),tags:[tag],license:'CC0-1.0（架空データ）',reviewer:'操作検証用',rightsChecked:true,approved:false,sample:true,correction:'',updatedAt:'2026-10-10T00:00:00.000Z'})));}
const api={NS,clean,triples,jsonld,turtle,sparql,search,samples};root.ManifelatorRegistryModel=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
