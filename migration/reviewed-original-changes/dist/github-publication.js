/* MIT License. GitHub App credentials and repository writes stay on the server. */
(function(root){
 'use strict';
 const L=root.ManifelatorOpenData,escape=L.escape;
 const labels={description:'目的・背景',creativeWorkStatus:'状態',license:'利用条件','mf:publicCreator':'作成者',keywords:'タグ',citation:'出典',spatialCoverage:'対象地域のURI',about:'政策テーマのURI','rdfs:seeAlso':'関連政策','mf:target':'対象者','mf:area':'地域','mf:indicator':'確認指標','mf:deadline':'期限','mf:authority':'実施条件','mf:risks':'リスク・限界','mf:origin':'政策の種類','mf:startYear':'開始年度','mf:year1Jpy':'初年度の提案額（円）','mf:year2Jpy':'2年度目の提案額（円）','mf:year3Jpy':'3年度目の提案額（円）','mf:year4Jpy':'4年度目の提案額（円）','mf:costStatus':'費用の記載状況'};
 const display=v=>(Array.isArray(v)?v:[v]).map(x=>x&&typeof x==='object'?x['@id']:x).join(' / ');
 async function request(method='GET',body){
  const response=await root.fetch('/api/github',{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  let data;try{data=await response.json();}catch{throw Error('この設置先ではGitHub連携を利用できません。通常の保存・出力をご利用ください。');}
  if(!response.ok)throw Error(data.error||'GitHub連携を確認できません。');return data;
 }
 function mount(el,{getGraph}){
  el.querySelector('#lod-publication').insertAdjacentHTML('afterend',`<section id="github-publication" class="github-publication"><h3>GitHubへ公開を申請する</h3><p>上で選んだ政策と作成者名・利用条件を使います。公開先は運営者が設定し、GitHubの操作なしで申請できます。</p><p><button type="button" class="video-lesson" data-action="video-open" data-video="26"><span>GitHub公開とLOD確認を動画で見る</span><span class="video-duration">約4分48秒</span></button></p><p id="github-status" role="status">接続状況を確認しています。</p><div id="github-links"></div><div class="policy-actions"><button class="button" type="button" id="github-refresh">状況を更新</button><button class="button" type="button" id="github-preview" disabled>公開内容を確認</button></div><div id="github-preview-content" hidden tabindex="-1"></div><div id="github-confirmation" hidden><label class="checkbox-row"><input type="checkbox" id="github-consent">申請すると、選んだ本文と作成者名・データがGitHub上で公開され、変更履歴にも残ることを理解しました。公開する権利と内容を確認しました。</label><button class="button primary" type="button" id="github-submit" disabled>GitHubへ公開を申請</button></div><p class="tiny">閲覧ページへの反映は運営者の承認後です。承認と公開反映は別に確認します。バックアップや議員活動の記録は送信しません。</p></section>`);
  const section=el.querySelector('#github-publication'),status=section.querySelector('#github-status'),preview=section.querySelector('#github-preview'),submit=section.querySelector('#github-submit'),form=el.querySelector('#lod-form');
  let prepared=null,configured=false,busy=false,revision=0;
  const invalidate=()=>{revision++;prepared=null;submit.disabled=true;section.querySelector('#github-confirmation').hidden=true;section.querySelector('#github-preview-content').hidden=true;};
  form.addEventListener('input',invalidate);form.addEventListener('change',invalidate);
  const links=data=>{section.querySelector('#github-links').innerHTML=(data.repositoryURL?`<p><a href="${escape(data.repositoryURL)}" target="_blank" rel="noopener noreferrer">公開先のGitHubを見る</a></p>`:'')+(data.prURL?`<p><a href="${escape(data.prURL)}" target="_blank" rel="noopener noreferrer">公開申請を確認する</a></p>`:'')+(data.recoveryURL?`<p><a href="${escape(data.recoveryURL)}" target="_blank" rel="noopener noreferrer">運営者が確認する送信済みファイル</a></p>`:'')+(data.state==='accepted'?`<p><a href="${escape(data.publicationURL)}" target="_blank" rel="noopener noreferrer">承認後の閲覧ページを確認する</a></p>`:'');};
  const messages={needs_review:'送信結果の確認が必要です。運営者に送信済みファイルのリンクを伝えてください。確認が終わるまで追加送信しません。',ready:'公開内容を確認してから申請できます。',pending:'GitHubにファイルを送信済みです。閲覧ページへの反映は運営者の承認後です。',processing:'公開申請の送信状況を確認中です。少し待って状況を更新してください。',accepted:'申請は承認済みです。閲覧ページとデータへの反映はリンク先で確認してください。',closed:'前の申請は承認されず終了しました。内容を見直して再申請できます。'};
  const refresh=async()=>{if(busy)return;busy=true;invalidate();preview.disabled=true;status.textContent='接続状況を確認しています。';try{const data=await request();if(!section.isConnected)return;configured=!!data.configured;status.textContent=data.message||messages[data.state]||'公開申請の状況を確認してください。';links(data);preview.disabled=!configured||['pending','processing','needs_review'].includes(data.state);}catch(e){configured=false;status.textContent=e.message;}finally{busy=false;}};
  section.querySelector('#github-refresh').addEventListener('click',refresh);
  preview.addEventListener('click',async()=>{
   if(busy||!configured)return;
   const stamp=revision;busy=true;preview.disabled=true;
   try{
    // Validate the local selection before reserving a destination; this URI is never uploaded.
    getGraph('https://preview.invalid/');
    const data=await request('POST',{action:'prepare'});if(!section.isConnected||stamp!==revision)return;
    if(['pending','processing','needs_review'].includes(data.state))throw Error(messages[data.state]);
    const graph=getGraph(data.publicationURL),nodes=graph['@graph'],content=section.querySelector('#github-preview-content');
    prepared={graph,requestId:root.crypto.randomUUID()};
    content.innerHTML=`<h4>送信する内容</h4><p>公開先：${escape(data.publicationURL)}</p><p>作成者名：${escape(nodes[0]['mf:publicCreator'])}</p><p>利用条件：${escape(nodes[0].license['@id'])}</p>${nodes.slice(1).map(n=>`<details><summary>${escape(n.name)}</summary>${Object.entries(n).filter(([k])=>!['@id','@type','name'].includes(k)).map(([k,v])=>`<p><strong>${escape(labels[k]||k)}</strong>：${escape(k==='creativeWorkStatus'?'下書き':k==='mf:origin'?({'custom_policy':'独自政策','official_reference':'公式事業参照','custom':'独自政策','official':'公式事業参照','imported':'既存原稿から取り込み'}[v]||display(v)):k==='mf:costStatus'?({'entered':'金額を記入済み','uncosted':'未積算','undecided':'時期未定'}[v]||display(v)):display(v))}</p>`).join('')}</details>`).join('')}<p>LOD構造：政策ごとの固定URIに加え、標準語彙で配布先・作成者・利用条件を接続します。対象地域・テーマの外部URIを指定した政策は${L.readiness(graph).checks[3].linkedPolicies} / ${nodes.length-1}件です。外部URIの意味・機械可読性・公開後の到達性は未検証です。</p><p>送信する6ファイル：閲覧ページ・JSON-LD・Turtle・CSV・公開準備の点検結果・利用説明。</p><p>本文中の個人情報・引用・金額は自動で隠しません。この内容がGitHubのファイルと履歴に残ります。</p>`;
    content.hidden=false;section.querySelector('#github-confirmation').hidden=false;section.querySelector('#github-consent').checked=false;submit.disabled=true;status.textContent='まだ送信していません。公開する内容を確認し、下の確認欄にチェックしてください。';links(data);content.focus();
   }catch(e){status.textContent=e.message;}finally{busy=false;preview.disabled=!configured;}
  });
  section.querySelector('#github-consent').addEventListener('change',e=>{submit.disabled=busy||!prepared||!e.target.checked;});
  submit.addEventListener('click',async()=>{
   if(busy||!prepared||!section.querySelector('#github-consent').checked)return;
   busy=true;submit.disabled=true;preview.disabled=true;const snapshot=prepared;
   status.textContent='公開用のファイルをGitHubへ送信しています。';
   try{const data=await request('POST',{action:'publish',rights:true,...snapshot});if(!section.isConnected)return;status.textContent=messages[data.state];links(data);invalidate();preview.disabled=true;}
   catch(e){status.textContent=e.message+' 「状況を更新」で確認してください。';invalidate();preview.disabled=!configured;}
   finally{busy=false;}
  });
  refresh();
 }
 root.ManifelatorGitHub={mount};
})(window);
