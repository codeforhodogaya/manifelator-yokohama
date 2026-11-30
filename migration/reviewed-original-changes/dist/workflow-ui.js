(function(root){
'use strict';
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api={policyId:'',purpose:'print'};
const purposes={print:'印刷・PDF',share:'画像・文章',ai:'AIで図解・分析',data:'データ活用',publish:'掲載を申請'};
const link=(route,label)=>'<a class="button" href="#'+route+'" data-nav="'+route+'">'+label+'</a>';
const card=(glyph,title,detail,action)=>'<article class="workflow-card"><span class="workflow-symbol" aria-hidden="true">'+glyph+'</span><h3>'+title+'</h3><p>'+detail+'</p>'+action+'</article>';
function breadcrumbs(main,route){
 const groups={explore:['dashboard','政策をつくる'],'document-import':['dashboard','政策をつくる'],sns:['dashboard','政策をつくる'],simulations:['insights','政策を見直す'],badges:['insights','政策を見直す'],impact:['insights','政策を見直す'],'open-data':['manifest','出力・共有'],registry:['requests','意見・運営の入口'],activity:['requests','意見・活動の入口']};
 if(groups[route]){const n=document.createElement('nav');n.className='workflow-back';n.setAttribute('aria-label','作業の入口');n.innerHTML=link(...groups[route]);main.prepend(n);}
}
function output(main,policies,onScope){
 const grid=main.querySelector('.workspace-grid'),old=grid?.querySelector('aside>.page-panel');if(!old)return;
 if(api.policyId&&!policies.some(p=>p.id===api.policyId))api.policyId='';
 const hub=document.createElement('section');hub.className='page-panel workflow-output';hub.id='output-hub';
 hub.innerHTML='<h2>1. 出したいものを選ぶ</h2><div class="workflow-purposes" role="group" aria-label="出力の目的">'+Object.entries(purposes).map(([id,text])=>'<button type="button" class="button" data-output-purpose="'+id+'" aria-pressed="false">'+text+'</button>').join('')+'</div><label class="field">対象の政策<select id="output-policy-scope"><option value="">マニフェスト全体（'+policies.length+'政策）</option>'+policies.map(p=>'<option value="'+E(p.id)+'">'+E(p.title)+'</option>').join('')+'</select></label><p class="tiny">対象の選択は出力用です。原案と復元用バックアップは変更しません。</p><details id="output-common-settings"><summary>2. 表示・利用条件を確認</summary><div data-output-settings></div></details><h2>3. 内容を確認して出力</h2>'+Object.keys(purposes).map(id=>'<section class="workflow-output-panel" data-output-panel="'+id+'" hidden></section>').join('');
 const panel=id=>hub.querySelector('[data-output-panel="'+id+'"]');
 const move=(selector,id)=>{const el=old.querySelector(selector);if(el)panel(id).append(el);};
 panel('print').innerHTML='<p>下のプレビューを確認して、印刷または端末のPDF保存を選びます。端末への出力で、Web掲載はしません。</p>';
 panel('share').innerHTML='<p>画像は生成後のプレビュー、文章は送る内容を確認してから保存・共有します。PNGには地図を含みません。</p>';
 panel('ai').innerHTML='<p>政策資料と目的別プロンプトを作り、NotebookLMなどへ手動で渡します。外部AIへの自動送信はしません。</p>';
 panel('data').innerHTML='<p>配布・他ツール用のデータです。復元用バックアップは「設定」にあります。JSON・CSVには登録した位置情報が含まれます。</p>';
 panel('publish').innerHTML='<p>運営への送信を伴います。申請画面で対象・表示名・利用条件を確認し、運営確認後に限定公開の範囲で掲載されます。申請だけでは掲載完了になりません。</p><button type="button" class="button primary" data-action="map-submit" '+(policies.length?'':'disabled')+'>共通地図・公約台帳への掲載を申請</button><p class="tiny">申請状況・取り下げは同じ申請画面で確認できます。</p><details><summary>自分でWeb・LODを公開する場合</summary>'+link('open-data','公開用データ・GitHubの設定を開く')+'<p>こちらは別の公開先を使う詳細操作です。公開先・権限・承認・反映を個別に確認します。</p></details>';
 move('[data-action="print"]','print');move('[data-action="image-open"]','share');move('[data-action="policy-share-open"]','share');move('[data-action="manifest-ai"]','ai');move('.technical-export','data');
 old.querySelectorAll(':scope>h2').forEach(el=>el.remove());old.querySelector(':scope>.tiny')?.remove();
 const explanation=old.querySelector('details a[data-nav="open-data"]')?.closest('details');if(explanation)panel('data').append(explanation);
 const check=old.querySelector('details');if(check){const ps=check.querySelectorAll('p');if(ps[1]){const n=api.policyId?policies.filter(p=>p.id===api.policyId):policies;ps[1].textContent='今回の対象：'+n.length+'政策。金額・年度・出典をプレビューで確認してください。';}}
 hub.querySelector('[data-output-settings]').append(...old.childNodes);old.remove();
 grid.before(hub);
 hub.querySelector('#output-policy-scope').value=api.policyId;
 const common=hub.querySelector('#output-common-settings');common.open=api.purpose==='print';
 function choose(id){api.purpose=Object.hasOwn(purposes,id)?id:'print';hub.querySelectorAll('[data-output-purpose]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.outputPurpose===api.purpose)));hub.querySelectorAll('[data-output-panel]').forEach(p=>p.hidden=p.dataset.outputPanel!==api.purpose);if(api.purpose==='data'){const d=panel('data').querySelector('details');if(d)d.open=true;}}
 hub.addEventListener('click',e=>{const b=e.target.closest('[data-output-purpose]');if(b){e.preventDefault();choose(b.dataset.outputPurpose);}});
 hub.querySelector('#output-policy-scope').addEventListener('change',e=>{api.policyId=e.target.value;onScope();});choose(api.purpose);
 const preview=grid.querySelector(':scope>section');if(preview){const title=document.createElement('h2');title.textContent='出力内容のプレビュー';preview.prepend(title);if(api.policyId){const hint=document.createElement('p');hint.className='note';hint.textContent='政策1件を選択した出力です。保存版は原案全体を記録し、過去の保存版には今回の絞り込みを適用しません。';preview.prepend(hint);}}
 grid.querySelectorAll('aside>.page-panel').forEach(p=>{const d=document.createElement('details');d.className='page-panel';const title=p.querySelector('h2');const s=document.createElement('summary');s.textContent=title?.textContent||'保存した版';title?.remove();d.append(s,...p.childNodes);p.replaceWith(d);});
}
function enhance(main,{route,policies,onScope}){
 main.addEventListener('click',e=>{const b=e.target.closest('[data-workflow-scroll]');if(b){e.preventDefault();e.stopPropagation();const el=document.getElementById(b.dataset.workflowScroll);el?.scrollIntoView?.({block:'start'});el?.setAttribute('tabindex','-1');el?.focus();}});
 breadcrumbs(main,route);
 if(route==='manifest')output(main,policies,onScope);
 if(route==='dashboard'){
  const add=main.querySelector('.policy-add-options');
  if(add){add.insertAdjacentHTML('beforeend',card('資料','インポート','ウェブ・SNS・チラシ・原稿を、確認して政策へ。',link('document-import','インポート')));}
  const shortcuts=main.querySelector('.dashboard-shortcuts');shortcuts?.querySelectorAll('[data-nav="document-import"],[data-nav="sns"],[data-nav="manifest"]').forEach(n=>n.remove());
  const out=document.createElement('div');out.className='workflow-next';out.innerHTML=link('insights','政策を見直す')+link('manifest','出力・共有へ');main.querySelector('.policy-add-panel')?.after(out);
 }
 if(route==='insights'){
  const n=document.createElement('section');n.className='page-panel';n.innerHTML='<h2>何を確認しますか？</h2><div class="workflow-cards">'+card('記入','不足を確認','目的・財源・成果指標の記入を確認します。',link('badges','記載チェック'))+card('比較','別案を試す','原案を残し、金額や年度を変えて比較します。',link('simulations','修正案を試す'))+card('場所','場所で確認','地点・区間・範囲と区タグを確認します。','<button class="button" data-action="policy-map">自分の政策を地図で見る</button>')+card('検証','結果を記録','仮説と実際の結果を分けて残します。',link('impact','検証記録を開く'))+'</div><p class="tiny">下のグラフ・関係図でも政策のつながりを確認できます。</p>';main.querySelector('.task-journey')?.after(n);
 }
 if(route==='requests'){
  const n=document.createElement('section');n.className='page-panel workflow-cards';n.innerHTML=card('記録','受け取った意見','この画面で面談・メールなどの意見を手動記録。回答は送信されません。','<button type="button" class="button" data-action="new-request">受け取った意見を登録</button>')+card('活動','議員活動に使う','重点テーマ・次の行動・報告を管理します。',link('activity','議員活動へ'))+card('運営','投稿・掲載を確認','公約台帳・市民投稿の審査は運営用です。',link('registry','公約台帳・投稿の審査へ'))+'<a class="guide-link" href="/citizens/">市民の公約閲覧・意見投稿はこちら</a>';main.querySelector('.page-heading')?.after(n);
 }
 if(route==='settings'){
  const n=document.createElement('section');n.className='page-panel';n.innerHTML='<h2>保存先・バックアップを選ぶ</h2><div class="workflow-cards">'+card('政策','政策作成データ','このブラウザに保存。下のバックアップ・復元を使います。','<button type="button" class="button" data-workflow-scroll="settings-data">政策のバックアップへ</button>')+card('活動','議員活動データ','利用者別にサービス保存。活動画面で別にバックアップ・復元します。',link('activity','活動データを管理'))+card('運営','公約台帳・市民投稿','運営側のサービス保存。台帳バックアップは公約のみで、投稿や全履歴の復元用ではありません。',link('registry','運営台帳を開く'))+'</div><p class="tiny">配布用PDF・政策JSONは全データの復元用ではありません。</p>';main.querySelector('.page-heading')?.after(n);
 }
 if(route==='open-data'){
  const n=document.createElement('p');n.className='note';n.innerHTML='目的別の入口は「出力・共有」です。この画面は公開先URL・LOD・GitHubなどの詳細設定です。現在の出力対象：'+(api.policyId?'選択した政策1件':'マニフェスト全体')+'。 '+link('manifest','対象・表示設定を確認する');main.prepend(n);
 }
 if(route==='help'){
  const n=document.createElement('section');n.className='page-panel';n.innerHTML='<h2>目的から操作を開く</h2><div class="workflow-next">'+link('dashboard','政策をつくる')+link('insights','政策を見直す')+link('manifest','出力・共有')+link('settings','保存・バックアップ')+'</div><p class="tiny">画面ごとの詳しい説明は、各ページ下部のヘルプから直接開けます。</p>';main.querySelector('.page-heading')?.after(n);
 }
}
api.enhance=enhance;root.ManifelatorWorkflow=api;
})(window);
