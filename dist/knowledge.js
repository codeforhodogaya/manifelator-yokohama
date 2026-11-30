/* MIT License. A read-only, local graph of explicitly recorded policy relationships. */
(function(root){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const key=v=>String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const id=(type,value)=>type+':'+encodeURIComponent(value);
 const kinds={manifest:'マニフェスト',policy:'政策',budget:'参照事業',source:'出典・参考資料',theme:'共通テーマ',region:'対象地域の記述',baseline:'原案の控え',trial:'試算案'};
 const relations={part:'含まれる',budget:'事業を参照',source:'資料を参照',theme:'タグとして記載',region:'対象地域として記載',snapshot:'試算開始時の控え',revision:'控えからの修正案',trial:'この政策の試算'};
 function safeURL(v){try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
 function build({policies=[],simulations=[]},catalog=[],references=()=>[]){
  const nodes=new Map(),edges=new Map(),projects=new Map(catalog.map(p=>[p.id,p]));
  const node=(kind,value,label,detail={})=>{const ident=id(kind,value);if(!nodes.has(ident))nodes.set(ident,{id:ident,kind,label:String(label||kinds[kind]),...detail});return ident;};
  const edge=(from,to,relation)=>{if(from!==to)edges.set(JSON.stringify([from,to,relation]),{from,to,relation,label:relations[relation]});};
  const manifest=node('manifest','current','作成中のマニフェスト');
  for(const p of policies){
   const pid=node('policy',p.id,p.title,{policyId:p.id,description:p.rationale||'',target:p.target||'',indicator:p.kpi||'',deadline:p.deadline||''});edge(pid,manifest,'part');
   const official=projects.get(p.officialId);
   if(official){const bid=node('budget',official.id,official.title,{description:'行政の参照事業です。政策の実現性や費用の根拠を認証するものではありません。',url:'open-data/id/budget/'+encodeURIComponent(official.id)+'/',department:official.department||''});edge(pid,bid,'budget');}
   const sources=[...(p.sourceUrls||[]).map(url=>({url,note:'作成者が登録した出典。内容の正しさ・権利は未検証。'})),...references(p).map(r=>({url:r.url,note:r.kind==='official_row_match'?'公式事業の行と対応する予算資料ページ。':'作成者が選んだ参考ページ。政策との対応は未検証。'}))];
   for(const source of sources){const url=safeURL(source.url);if(url){const sid=node('source',url,url,{url});edge(pid,sid,'source');}}
   for(const t of p.tags||[]){const normalized=key(t);if(normalized)edge(pid,node('theme',normalized,t,{description:'同じタグを記載した政策をつなぎます。同義語や因果関係を推定したものではありません。'}),'theme');}
   if(key(p.area))edge(pid,node('region',key(p.area),p.area,{description:'作成者が入力した地域の表記です。行政区域の識別URIへの対応は未検証。同じ表記でまとめます。'}),'region');
   for(const source of sources){const url=safeURL(source.url);if(url){const e=edges.get(JSON.stringify([pid,id('source',url),'source']));e.note=source.note;}}
  }
  for(const s of simulations){
   const baseline=node('baseline',s.id,(s.baseline?.title||'政策')+'（試算開始時）',{simulationId:s.id,description:s.baseline?.rationale||'',date:s.at||'',status:'試算開始時に保存した原案。現在の政策とは別の控えです。'});
   const trial=node('trial',s.id,s.label||s.draft?.title||'試算案',{simulationId:s.id,description:s.draft?.rationale||'',reason:s.reason||'',status:s.status==='adopted'?'反映済みの試算。現在の政策が同じ内容とは限りません。':'未採用の試算。現在の政策・通常出力とは別です。'});
   edge(baseline,trial,'revision');
   const pid=id('policy',s.policyId);if(nodes.has(pid)){edge(pid,baseline,'snapshot');edge(pid,trial,'trial');}
  }
  return {nodes:[...nodes.values()],edges:[...edges.values()]};
 }
 function filtered(graph,{query='',theme='',region=''}={}){
  const byId=new Map(graph.nodes.map(n=>[n.id,n]));
  const policies=graph.nodes.filter(n=>n.kind==='policy'&&(!key(query)||key(n.label+' '+n.description+' '+n.target+' '+n.indicator).includes(key(query)))&&[theme,region].filter(Boolean).every(other=>graph.edges.some(e=>e.from===n.id&&e.to===other)));
  const keep=new Set(policies.map(n=>n.id));
  for(const e of graph.edges)if(keep.has(e.from)&&byId.get(e.from)?.kind==='policy')keep.add(e.to);
  for(const e of graph.edges)if(e.relation==='revision'&&keep.has(e.from))keep.add(e.to);
  // Orphaned trial history remains discoverable when no policy filters are active.
  if(!key(query)&&!theme&&!region)for(const n of graph.nodes)if(['baseline','trial'].includes(n.kind))keep.add(n.id);
  return {nodes:graph.nodes.filter(n=>keep.has(n.id)),edges:graph.edges.filter(e=>keep.has(e.from)&&keep.has(e.to)),policies};
 }
 const initial=()=>({query:'',theme:'',region:'',center:'',mode:'graph',page:1});
 let view=initial();
 function markup(){return `<section class="page-panel knowledge-panel" id="policy-knowledge"><div class="section-row"><h2>政策ナレッジグラフ</h2><span class="tag">下書きの探索</span></div><p>政策を選び、つながる事業・出典・テーマをたどります。</p><p class="tiny">線は登録情報のつながりです。効果や因果関係を示しません。外部へ送信・公開しません。</p><div id="knowledge-workspace"></div></section>`;}
 function mount(el,{state,catalog,references,onEdit,onSimulation}){
  const full=build(state,catalog,references),allNodes=new Map(full.nodes.map(n=>[n.id,n]));
  if(!full.nodes.some(n=>n.kind==='policy'||n.kind==='trial')){el.innerHTML='<p>政策を1件作ると、つながりを探索できます。</p><a class="button" href="#dashboard" data-nav="dashboard">政策をつくる</a>';return;}
  // Remove stale filter values when the underlying policy is edited or deleted.
  if(!allNodes.has(view.theme))view.theme='';if(!allNodes.has(view.region))view.region='';
  const options=kind=>full.nodes.filter(n=>n.kind===kind).map(n=>`<option value="${esc(n.id)}" ${view[kind]===n.id?'selected':''}>${esc(n.label)}</option>`).join('');
  el.innerHTML=`<div class="knowledge-filters"><div class="field"><label class="label" for="knowledge-query">政策を検索</label><input id="knowledge-query" type="search" maxlength="200" value="${esc(view.query)}" placeholder="政策名・目的・対象など"></div><div class="field"><label class="label" for="knowledge-theme">テーマで絞る</label><select id="knowledge-theme"><option value="">すべてのテーマ</option>${options('theme')}</select></div><div class="field"><label class="label" for="knowledge-region">地域の記述で絞る</label><select id="knowledge-region"><option value="">すべての地域</option>${options('region')}</select></div></div><div class="knowledge-toolbar"><div class="field"><label class="label" for="knowledge-policy">中心にする政策・試算</label><select id="knowledge-policy"></select></div><div class="segmented" role="group" aria-label="つながりの表示方法"><button type="button" data-knowledge-view="graph">グラフ</button><button type="button" data-knowledge-view="list">一覧</button></div><button class="button" type="button" data-knowledge-reset>絞り込みを解除</button></div><div id="knowledge-result" aria-live="polite"></div><div id="knowledge-detail" tabindex="-1"></div>`;
  const result=el.querySelector('#knowledge-result'),detail=el.querySelector('#knowledge-detail'),picker=el.querySelector('#knowledge-policy');
  let current;
  const button=n=>`<button type="button" class="knowledge-node knowledge-${n.kind}" data-knowledge-node="${esc(n.id)}"><small>${kinds[n.kind]}</small><span>${esc(n.label)}</span></button>`;
  function show(focus=false){
   current=filtered(full,view);const byId=new Map(current.nodes.map(n=>[n.id,n]));
   if(!byId.has(view.center)){view.center=current.policies[0]?.id||current.nodes.find(n=>n.kind==='trial')?.id||'';view.page=1;}
   const center=byId.get(view.center),incident=current.edges.filter(e=>e.from===view.center||e.to===view.center);
   const peers=new Map();for(const e of incident){const other=byId.get(e.from===view.center?e.to:e.from);if(!peers.has(other.id))peers.set(other.id,{node:other,edges:[]});peers.get(other.id).edges.push(e);}
   const entries=[...peers.values()],pageCount=Math.max(1,Math.ceil(entries.length/12));view.page=Math.min(Math.max(view.page,1),pageCount);const shown=entries.slice((view.page-1)*12,view.page*12);
   const roots=current.nodes.filter(n=>['policy','baseline','trial'].includes(n.kind));
   picker.innerHTML=roots.map(n=>`<option value="${esc(n.id)}" ${view.center===n.id?'selected':''}>${esc(n.label)}${n.kind==='policy'?'':' / '+kinds[n.kind]}</option>`).join('');if(!roots.some(n=>n.id===view.center))picker.insertAdjacentHTML('afterbegin',`<option selected value="${esc(view.center)}">${esc(center?.label||'該当なし')}</option>`);
   el.querySelectorAll('[data-knowledge-view]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.knowledgeView===view.mode));b.classList.toggle('active',b.dataset.knowledgeView===view.mode);});
   const summary=`<p class="knowledge-count">対象政策 ${current.policies.length}件 / 情報 ${current.nodes.length}件 / 関係 ${current.edges.length}件</p>`;
   if(!center){result.innerHTML=summary+'<p>条件に合う政策がありません。検索語や絞り込みを変更してください。</p>';detail.innerHTML='';return;}
   const description=`<p>中心：<strong>${esc(center.label)}</strong> / 接続先 ${entries.length}件。${view.mode==='graph'?'情報のカードを押すと、その情報を中心に探索します。図は横にスクロールできます。':'矢印の向きと関係名で接続を確認できます。'}</p>`;
   const pager=pageCount>1?`<div class="knowledge-pager"><button class="button small" type="button" data-knowledge-page="-1" ${view.page===1?'disabled':''}>前の接続</button><span>${view.page} / ${pageCount}ページ</span><button class="button small" type="button" data-knowledge-page="1" ${view.page===pageCount?'disabled':''}>次の接続</button></div>`:'';
   if(view.mode==='list')result.innerHTML=summary+description+`<div class="table-scroll"><table><caption>現在の中心に接続する関係</caption><thead><tr><th>情報から</th><th>関係</th><th>情報へ</th></tr></thead><tbody>${shown.flatMap(({edges})=>edges.map(e=>`<tr><td>${button(byId.get(e.from))}</td><td>${esc(e.label)}${e.note?`<small class="knowledge-note">${esc(e.note)}</small>`:''}</td><td>${button(byId.get(e.to))}</td></tr>`)).join('')||'<tr><td colspan="3">接続はありません。</td></tr>'}</tbody></table></div>`+pager;
   else {
    const large=el.ownerDocument.documentElement.dataset.displaySize==='large',nodeHalf=large?60:40,rowHeight=large?200:118;
    const rows=Math.max(1,Math.ceil(shown.length/2)),height=rows*rowHeight+50,cy=height/2;
    const positions=shown.map((entry,i)=>({...entry,x:i%2===0?20:740,y:25+Math.floor(i/2)*rowHeight}));
    const paths=positions.map(({x,y,edges})=>{const end=x===20?300:740,start=x===20?390:650;return `<path d="M ${start} ${cy} C ${(start+end)/2} ${cy}, ${(start+end)/2} ${y+nodeHalf}, ${end} ${y+nodeHalf}" fill="none" stroke="#a8b9d8" stroke-width="2"/>`;}).join('');
    result.innerHTML=summary+description+`<div class="knowledge-scroll" tabindex="0" role="region" aria-label="政策の関係図。横にスクロールできます"><div class="knowledge-canvas" style="height:${height}px"><svg viewBox="0 0 1040 ${height}" aria-hidden="true" focusable="false">${paths}</svg><div class="knowledge-center" style="left:390px;top:${cy-nodeHalf}px">${button(center)}</div>${positions.map(({node,x,y,edges})=>`<div class="knowledge-position" style="left:${x}px;top:${y}px">${button(node)}<span class="knowledge-edge">${edges.map(e=>esc(e.label)+(e.from===view.center?'（中心から）':'（中心へ）')).join(' / ')}</span></div>`).join('')}</div></div>`+pager;
   }
   const neighbors=current.edges.filter(e=>e.from===view.center||e.to===view.center).map(e=>({edge:e,node:byId.get(e.from===view.center?e.to:e.from)}));
   const associated=neighbors.filter(x=>x.node.kind==='policy');
   detail.innerHTML=`<section class="knowledge-detail-card"><h3>${esc(center.label)}</h3><span class="tag">${kinds[center.kind]}</span>${['description','target','indicator','deadline','department','reason','status'].filter(k=>center[k]).map(k=>`<p><strong>${({description:'内容',target:'対象',indicator:'確認指標',deadline:'期限',department:'担当局',reason:'変更理由',status:'状態'})[k]}</strong>：${esc(center[k])}</p>`).join('')}${center.url?`<p><a class="guide-link" href="${esc(center.url)}" target="_blank" rel="noopener noreferrer">${center.kind==='budget'?'参照事業の出典・データを開く':'出典・参考資料を開く'}</a></p>`:''}${center.kind==='source'?'<p class="tiny">出典リンクは参照関係です。登録だけで内容・効果・権利を検証したとは扱いません。予算資料の手動選択は対応未検証です。</p>':''}${center.policyId?`<button class="button" type="button" data-knowledge-edit="${esc(center.policyId)}">この政策を編集</button>`:''}${center.simulationId?`<button class="button" type="button" data-knowledge-simulation="${esc(center.simulationId)}">原案と試算案を比較</button>`:''}${associated.length?`<details><summary>この情報につながる政策（全${associated.length}件）</summary><div class="knowledge-related">${associated.map(x=>button(x.node)).join('')}</div></details>`:''}<aside class="knowledge-data" aria-label="補足データ"><p class="knowledge-data-heading">データ情報（補足）</p><dl><div><dt>情報の種類</dt><dd>${esc(kinds[center.kind])}</dd></div><div><dt>アプリ内の識別子</dt><dd><code>${esc(center.id)}</code></dd></div></dl><details><summary>データのつながりとLODについて</summary><p>LODは、Web上のデータを識別用のURLでつなぎ、ほかのサービスでも使いやすくする仕組みです。ここでは、登録した政策や出典のつながりを確認できます。</p><p>上の識別子は、このアプリ内で情報を区別するためのものです。Web公開されたLODのURLではありません。地域は入力文の一致、テーマはタグの一致でまとめています。</p><p>公開・再利用用のデータを作る手順は、<a href="#help" data-nav="help" data-help-target="help-lod">LOD向けデータの使い方</a>で確認できます。</p></details></aside></section>`;
   if(focus){detail.focus();detail.scrollIntoView({block:'nearest'});}
  }
  el.addEventListener('input',e=>{if(e.target.id==='knowledge-query'){view.query=e.target.value;view.page=1;show();}});
  el.addEventListener('change',e=>{if(e.target.id==='knowledge-theme'||e.target.id==='knowledge-region'){view[e.target.id==='knowledge-theme'?'theme':'region']=e.target.value;view.page=1;show();}if(e.target===picker){view.center=picker.value;view.page=1;show();}});
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!el.contains(b))return;
   if(b.dataset.knowledgeNode){view.center=b.dataset.knowledgeNode;view.page=1;show(true);}
   if(b.dataset.knowledgeView){view.mode=b.dataset.knowledgeView;show();}
   if(b.hasAttribute('data-knowledge-reset')){view=initial();el.querySelector('#knowledge-query').value='';el.querySelector('#knowledge-theme').value='';el.querySelector('#knowledge-region').value='';show();}
   if(b.dataset.knowledgePage){view.page+=Number(b.dataset.knowledgePage);show();}
   if(b.dataset.knowledgeEdit)onEdit(b.dataset.knowledgeEdit);
   if(b.dataset.knowledgeSimulation)onSimulation(b.dataset.knowledgeSimulation);
  });
  show();
 }
 const api={build,filtered,markup,mount,kinds,relations};root.ManifelatorKnowledge=api;if(typeof module==='object')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
