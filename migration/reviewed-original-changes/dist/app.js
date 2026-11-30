/* Manifelator beta: all editable state is explicitly device-local. No tracking. */
(() => {
  "use strict";
  const paidServiceVisible = false;
  const paidRoutes = ["analysis", "legal"];
  const APP_VERSION = document.documentElement.dataset.version || "不明";
  const Care=window.ManifelatorWorkspaceCare;
  const DISPLAY_SIZE_KEY = "manifelator.display-size.v1";
  let displaySize = "standard", displaySizePersisted = true;
  try { if(localStorage.getItem(DISPLAY_SIZE_KEY)==="large")displaySize="large"; } catch { displaySizePersisted=false; }
  document.documentElement.dataset.displaySize=displaySize;
  function setDisplaySize(value) {
    if(!["standard","large"].includes(value))return;
    displaySize=value;document.documentElement.dataset.displaySize=value;
    try { localStorage.setItem(DISPLAY_SIZE_KEY,value);displaySizePersisted=true; } catch { displaySizePersisted=false; }
    const status=document.getElementById("display-size-status");
    if(status)status.textContent=displaySizePersisted?"表示サイズを保存しました。次回も同じサイズで表示します。":"表示サイズを変更しましたが、このブラウザには保存できません。今回は選んだサイズで表示します。";
  }
  const stickyHeader=document.querySelector('.topbar');
  function measureHeader(){if(stickyHeader)document.documentElement.style.setProperty('--sticky-header-height',Math.ceil(stickyHeader.getBoundingClientRect().height)+'px');}
  if(window.ResizeObserver && stickyHeader)new ResizeObserver(measureHeader).observe(stickyHeader);
  window.addEventListener('resize',measureHeader);window.addEventListener('load',measureHeader);measureHeader();
  const M = window.ManifelatorModel,
    D = window.MANIFELATOR_DATA,
    P = D.projects,
    meta = D.metadata;
  const B=window.ManifelatorBudgetPages;
  const V=window.ManifelatorVisualizations;
  const K=window.ManifelatorKnowledge;
  const I=window.ManifelatorDocumentImport;
  const A=window.ManifelatorActivity;
  const S=window.ManifelatorSimulations;
  const L=window.ManifelatorOpenData;
  let selectedSimulation="",editingSimulation="";
  let disposeActivity=null,disposeRegistry=null,disposeImport=null,activityPolicyId="",disposeGeoEditor=null,disposePolicyMap=null;
  let importedPolicyIds=[];
  const pageMapReady=()=>B?.catalogHash===meta.sha256 && B?.url===meta.pdf && B?.printedPages===60;
  const budgetPageURL=n=>`${meta.pdf}#page=${n+2}`;
  function budgetReferences(p) {
    const refs=new Map((p.referencePages || []).map(n=>[n,{page:n,pdfPage:n+2,url:budgetPageURL(n),kind:'author_selected'}]));
    const page=pageMapReady()?B.mappings[p.officialId]:null;
    if(page)refs.set(page,{page,pdfPage:page+2,url:budgetPageURL(page),kind:'official_row_match'});
    return [...refs.values()].sort((a,b)=>a.page-b.page);
  }
  const budgetReferenceText=p=>budgetReferences(p).map(r=>`本文${r.page}ページ（PDF ${r.pdfPage}枚目） / ${r.kind==='official_row_match'?'事業名・当年度額一致':'作成者が選んだ参考ページ・対応未検証'}\n${r.url}`).join('\n');
  const budgetReferenceMarkup=p=>budgetReferences(p).map(r=>`<span>${link(r.url,`本文${r.page}ページ（PDF ${r.pdfPage}枚目）`)}<small> / ${r.kind==='official_row_match'?'事業名・当年度額一致':'作成者選択・対応未検証'}</small></span>`).join('<br>');
  const municipality=window.ManifelatorMunicipality.assertDataset(D);
  document.getElementById('municipality-brand').textContent=municipality.brandLabel;
  document.getElementById('municipality-name').textContent=municipality.editionLabel;
  document.getElementById('edition-code').textContent=municipality.editionCode;
  const KEY = municipality.workspaceKey;
  const $ = (s) => document.querySelector(s);
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const paths = {
    map: "m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16",
    explore: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    requests: "M21 11a8 8 0 0 1-8 8H5l-4 3V11a10 10 0 0 1 20 0ZM7 10h8M7 14h5",
    insights: "M4 20V10M10 20V4M16 20v-9M22 20H2",
    manifest: "M6 3h9l5 5v13H4V3h2M14 3v6h6M8 13h8M8 17h5",
    badges:
      "m12 2 3 3 4 1 1 4 2 3-3 3-1 4-4 1-3 2-3-3-4-1-1-4-2-3 3-3 1-4 4-1ZM8 12l3 3 5-6",
    sources: "M4 4h6l2 2 2-2h6v16h-6l-2 2-2-2H4ZM12 6v16",
    plus: "M12 5v14M5 12h14",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    arrow: "M5 12h14M13 6l6 6-6 6",
    close: "M6 6L18 18M6 18L18 6",
    check: "m5 12 4 4L19 6",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    edit: "m15 4 5 5M4 20l5-1L21 7a3 3 0 0 0-4-4L5 15z",
    clock: "M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    shield: "M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6z",
    users:
      "M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3M14 3a4 4 0 0 1 0 8M22 21v-3a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    info: "M12 11v6M12 7v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  };
  const icon = (n, size = 19) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n] || paths.info}"/></svg>`;
  const palette = {
    1: "#3157d8",
    2: "#c77713",
    3: "#087f84",
    4: "#b34b87",
    5: "#5869bc",
    6: "#9b6730",
    7: "#8360b9",
    8: "#278769",
    9: "#346ea7",
    10: "#b24e67",
    11: "#538030",
    12: "#677084",
    13: "#21817b",
    14: "#477933",
    99: "#6b7180",
  };
  const catTag = (c) =>
    `<span class="category-tag" style="--cat:${palette[c]};--cat-bg:${palette[c]}10">${esc(M.CATEGORIES[c])}</span>`;
  const dateText = (d) => {
    const n = new Date(d);
    return Number.isFinite(n.getTime())
      ? n.toLocaleString("ja-JP", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "日時不明";
  };
  const options = (values, chosen) =>
    Object.entries(values)
      .map(
        ([v, l]) =>
          `<option value="${esc(v)}"${String(v) === String(chosen) ? " selected" : ""}>${esc(l)}</option>`,
      )
      .join("");
  const link = (url, label) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  const scheduleText = (p, profile) => {
    const firstYear = profile.startYear;
    if (p.scheduleType === "undecided") return "時期・金額未定";
    if (p.scheduleType === "phased") {
      const years = M.yearAmounts(p)
        .map((amount, index) =>
          amount === undefined ? null : `${firstYear + index}年度 ${M.compact(amount)}`,
        )
        .filter(Boolean);
      return years.length ? years.join(" / ") : "年度別事業費未入力";
    }
    const start = firstYear + p.start - 1;
    if (p.scheduleType === "single") return `${start}年度・単年度`;
    return `${start}～${start + p.years - 1}年度・毎年度継続`;
  };
  const yearlyBudgetText = (p, profile) =>
    M.yearAmounts(p)
      .map(
        (amount, index) =>
          `${profile.startYear + index}年度：${
            amount === undefined ? "計上なし" : M.money(amount)
          }`,
      )
      .join(" / ");
  let state = M.fresh(),
    storageBlocked = false,
    storageError = "",
    conflict = false,
    rawSaved = null;
  try {
    rawSaved = localStorage.getItem(KEY);
    if (rawSaved)
      state = M.validateImport(JSON.parse(rawSaved), P, meta.sha256);
  } catch (e) {
    storageBlocked = rawSaved !== null;
    storageError = storageBlocked
      ? "保存済みデータを読み込めませんでした。上書きせず保持しています。設定から原データを退避・復元できます。"
      : "端末保存を利用できません。この画面では編集可能ですが、閉じる前にJSONを書き出してください。";
  }
  let route = [
    "home",
    "open-data",
    "registry",
    "impact",
    "citizen",
    "sns",
    "analysis",
    "activity",
    "simulations",
    "document-import",
    "dashboard",
    "explore",
    "requests",
    "insights",
    "manifest",
    "badges",
    "sources",
    "settings",
    "about",
    "app-info",
    "legal",
    "help",
  ].filter(id=>paidServiceVisible || !paidRoutes.includes(id)).includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "home";
  const view = {
    tab: state.policies.length ? "mine" : "catalog",
    query: "",
    category: "all",
    sort: "source",
    page: 1,
  };
  let editorDirty = false;
  let editorCloseFocus = null;
  let editing = null,
    returnFocus = null,
    dialogSubmit = null,
    confirmAction = null;
  const backup = (s = state) => ({
    applicationEdition: window.ManifelatorMunicipality.edition(),
    format: "manifelator-backup",
    schemaVersion: 2,
    datasetHash: meta.sha256,
    exportedAt: M.date(),
    workspace: s,
  });
  const allRequests = () => [...M.REQUESTS, ...state.requests];
  let backupReceipt=null,backupReceiptError=false,backupCheck=0,backupExporting=false;
  function readBackupReceipt(){
    try{return Care.receipt(JSON.parse(localStorage.getItem(Care.KEY)||'null'));}catch{return null;}
  }
  async function refreshBackupStatus(){
    if(!window.document)return;
    const host=$('#backup-status');if(!host)return;const check=++backupCheck;
    try{
      const signature=await Care.digest(Care.serialize(state));
      if(!window.document||check!==backupCheck||!host.isConnected)return;
      const status=Care.status(backupReceipt||readBackupReceipt(),signature,state.id);
      host.classList.toggle('backup-warning',status.due||status.changed);host.dataset.changed=String(status.changed);host.dataset.due=String(status.due);
      const age=status.at?'最終書き出し：'+status.days+'日前（'+dateText(status.at)+'）':'バックアップの書き出し記録がありません';
      host.innerHTML='<div><strong>'+esc(age)+'</strong><p>'+(status.changed?'バックアップに含まれていない変更があります。':'最終書き出し以降の変更はありません。')+(status.due?' 端末外にバックアップを書き出してください。':'')+'</p>'+(backupReceiptError?'<p>書き出し履歴を端末に記録できません。ファイルの保存先を確認してください。</p>':'')+'</div><button class="button" type="button" data-action="export-backup">'+icon('download',18)+'バックアップを書き出す</button>';
    }catch{
      if(!window.document||check!==backupCheck||!host.isConnected)return;
      host.classList.add('backup-warning');host.innerHTML='<p>バックアップ状況を確認できません。必要な変更はファイルへ書き出してください。</p><button type="button" class="button" data-action="export-backup">バックアップを書き出す</button>';
    }
  }
  function mountBackupStatus(){
    const hasData=state.policies.length||state.requests.length||state.snapshots.length||state.simulations.length||state.history.length||state.profile.name||state.profile.vision;
    if(!hasData&&route!=='settings'&&!readBackupReceipt())return;
    const host=document.createElement('section');host.id='backup-status';host.className='backup-status';host.setAttribute('aria-label','政策作成データのバックアップ状況');host.setAttribute('aria-live','polite');host.innerHTML='<p>バックアップ状況を確認中…</p>';
    const anchor=route==='settings'?$('#settings-data'):$('#main .page-heading');
    if(route==='settings')anchor?.prepend(host);else anchor?.after(host);
    void refreshBackupStatus();
  }
  function exportBackup(){
    if(backupExporting)return;
    const snapshot=backup(),payload=JSON.stringify(snapshot,null,2),workspaceText=Care.serialize(snapshot.workspace);
    try{download('manifelator-backup.json',payload);}catch{toast('書き出しを開始できませんでした。もう一度お試しください。');return;}
    backupExporting=true;
    void Care.digest(workspaceText).then(digest=>{
      if(!window.document)return;
      backupReceipt={at:snapshot.exportedAt,digest,workspaceId:snapshot.workspace.id};backupReceiptError=false;
      try{localStorage.setItem(Care.KEY,JSON.stringify(backupReceipt));}catch{backupReceiptError=true;}
      return refreshBackupStatus();
    }).catch(()=>{if(window.document)toast('書き出し履歴を記録できませんでした。保存したファイルを確認してください。');}).finally(()=>{backupExporting=false;});
    toast('書き出しを開始しました。保存先にファイルがあることを確認してください。');
  }
  function onboarding(){
    return '<section class="page-panel onboarding" aria-labelledby="onboarding-title"><h2 id="onboarding-title">最初の政策をつくる</h2><div class="onboarding-grid"><div><h3>分野のひな形から</h3><label class="label" for="starter-template">取り組みたい分野</label><select id="starter-template">'+Object.keys(Care.templates).map(id=>'<option value="'+id+'">'+esc(M.CATEGORIES[id])+'</option>').join('')+'</select><button class="button primary" type="button" data-action="starter-template">このひな形で作る</button></div><div><span class="tag">架空のサンプル</span><h3>通学路の危険箇所を点検する</h3><p>子どもや保護者の声を集め、対応の優先順位を市へ提案します。</p><button class="button" type="button" data-action="starter-sample">このサンプルを編集する</button></div></div><p class="tiny">内容を自分の考えに直してから保存します。予算は未積算で始められます。</p></section>';
  }
  function toast(message) {
    $("#toast").textContent = message;
    $("#toast").classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => $("#toast").classList.remove("show"), 4000);
  }
  const undoStack = [], redoStack = [];
  function commit(message, mutate, track = true) {
    if (conflict) {
      toast(
        "別タブで更新されました。このタブの案をJSON保存してから再読み込みしてください。",
      );
      return false;
    }
    if (storageBlocked) {
      toast("保存データの復元が必要です。「設定」を開いてください。");
      return false;
    }
    const previous = structuredClone(state);
    const next = structuredClone(state);
    mutate(next);
    next.revision++;
    next.updatedAt = M.date();
    next.history.unshift({ at: next.updatedAt, message });
    next.history = next.history.slice(0, 200);
    try {
      state = M.validateImport(backup(next), P, meta.sha256);
    } catch (error) {
      toast("保存を中止：" + error.message);
      return false;
    }
    if (track) { undoStack.push(previous); if (undoStack.length > 20) undoStack.shift(); redoStack.length = 0; }
    let saved = true;
    try {
      localStorage.setItem(KEY, JSON.stringify(backup()));
      storageError = "";
    } catch {
      saved = false;
      storageError =
        "端末保存に失敗しました。JSONバックアップを書き出してください。";
    }
    $("#save-status").textContent = saved
      ? "このブラウザに保存しました"
      : "未保存：JSONへ退避";
    $("#save-status").style.color = saved ? "" : "#b53b38";
    render();
    return true;
  }
  window.addEventListener("storage", (e) => {
    if(e.key===Care.KEY){backupReceipt=null;void refreshBackupStatus();}
    if (e.key === KEY) {
      conflict = true;
      toast("別タブで変更を検出しました。競合防止のため編集を停止しました。");
      render();
    }
  });
  const navItems = [
    ["home", "ホーム", ""],
    ["open-data", "データ出力・再利用", ""],
    ["registry", "公約台帳・市民意見", ""],
    ["impact", "政策づくりの検証記録", ""],
    ["sns", "インポート", ""],
    ["document-import", "インポート", ""],
    ["dashboard", "政策を編集・管理", ""],
    ["explore", "公式事業から政策をつくる", "01"],
    ["requests", "寄せられた意見を管理", "02"],
    ["insights", "政策を見直す", "03"],
    ["manifest", "出力・共有", "04"],
    ["badges", paidServiceVisible?"認証・記載内容の確認":"政策の記載内容を確認", "05"],
    ["analysis", "分析・認証の申請", ""],
    ["activity", "議員活動", ""],
    ["simulations", "政策の修正案を試す", ""],
    ["sources", "出典・利用上の注意", "06"],
    ["help", "使い方・ヘルプ", ""],
    ["settings", "設定・バックアップ", ""],
    ["about", "運営・開発について", ""],
    ["app-info", "Manifelatorについて", ""],
    ["legal", "特定商取引法・有料サービスの条件", ""],
  ].filter(([id])=>paidServiceVisible || !paidRoutes.includes(id));
  const navGroups = [
    ["start", "はじめに", ["home", "help"]],
    ["create", "政策をつくる・編集する", ["dashboard", "document-import", "explore"]],
    ["review", "政策を見直す", ["simulations", "insights", "badges", "impact"]],
    ["output", "出力・データの活用", ["manifest", "open-data"]],
    ["participate", "意見の管理・議員活動", ["requests", "activity", "registry"]],
    ["other", "設定・運営情報", ["settings", "app-info", "sources", "about", "analysis", "legal"]],
  ];
  function simulationCreate(policyId=''){
    if(!state.policies.length){toast('先に政策を1件作成してください。');return;}
    if(state.simulations.length>=20){toast('試算は20件までです。バックアップして不要な試算を整理してください。');return;}
    const chosen=state.policies.find(p=>p.id===policyId)||state.policies[0];
    showSmall('原案を残して修正案を試す',`<div class="field"><label class="label" for="f-simulation-policy">原案にする政策</label><select id="f-simulation-policy" name="simulationPolicy">${state.policies.map(p=>`<option value="${p.id}" ${chosen.id===p.id?'selected':''}>${esc(p.title)}</option>`).join('')}</select></div>${field('simulationLabel','試算名','段階導入案','text','required maxlength="100"')}<div class="field"><label class="label" for="f-simulation-reason">試す条件・変更理由</label><textarea id="f-simulation-reason" name="simulationReason" required maxlength="2000" placeholder="例：行政の回答を受け、重点地域から段階的に導入する場合を試す"></textarea></div><p class="note">現在の政策を原案として保存し、そのコピーを編集します。原案は試算内に残り、修正案は採用するまで政策合計・マニフェストへ入りません。</p>`, '<button class="button primary" type="submit">試算を作る</button>',fd=>{
      const p=state.policies.find(p=>p.id===String(fd.get('simulationPolicy')));if(!p){toast('元の政策が見つかりません。');return;}
      const v=S.create(p,String(fd.get('simulationLabel')||'').trim(),String(fd.get('simulationReason')||'').trim(),state.profile.startYear,M);
      if(commit('政策の試算「'+v.label+'」を作成',s=>s.simulations.unshift(v))){closeSmall();selectedSimulation=v.id;navigate('simulations');openEditor(v.draft,v.id);}
    });
  }
  function simulationsPage(){
    if(!state.simulations.some(v=>v.id===selectedSimulation))selectedSimulation=state.simulations[0]?.id||'';
    const v=state.simulations.find(v=>v.id===selectedSimulation);
    const intro=heading('原案を残して比較','政策の修正案を試す','原案を残し、修正案の費用・年度・内容を比較します。',`<button class="button primary" data-action="simulation-create" ${state.policies.length?'':'disabled'}>新しい試算を作る</button>`);
    if(!v)return intro+'<section class="page-panel"><h2>試算はまだありません</h2><p>政策管理の「修正案を試す」からも始められます。未積算の政策は、対象や実施条件から比較できます。</p><a class="guide-link" href="#dashboard" data-nav="dashboard">政策管理を開く</a></section>';
    const result=S.compare(v,M,P),adoptionError=S.adoptionError(v,state);
    const amount=x=>x===undefined?'計上なし':x===null?'未積算・未定':M.money(x);
    const delta=x=>x===null?'比較できません':(x>0?'+':'')+M.money(x);
    const moneyRows=[['任期中の提案額',result.totalBefore,result.totalAfter,result.difference],['任期中の財源案',result.fundingBefore,result.fundingAfter,result.fundingDifference],['任期中の未充当',result.gapBefore,result.gapAfter,result.gapBefore===null||result.gapAfter===null?null:result.gapAfter-result.gapBefore]];
    return intro+`<section class="page-panel"><label class="label" for="simulation-picker">比較する試算（最大20件）</label><select id="simulation-picker">${state.simulations.map(x=>`<option value="${x.id}" ${x.id===v.id?'selected':''}>${esc(x.label)} / ${esc(x.baseline.title)}${x.status==='adopted'?'（採用済み）':''}</option>`).join('')}</select><h2>${esc(v.label)} <span class="tag ${v.status==='adopted'?'green':'blue'}">${v.status==='adopted'?'採用済み':'試算中'}</span></h2><p class="simulation-original">条件・変更理由：${esc(v.reason)}</p><p class="tiny">原案保存：${dateText(v.at)} / 比較する任期：${v.startYear}〜${v.startYear+3}年度。現在の年度設定に合わせて自動変更しません。</p><div class="policy-actions"><button class="button primary" data-action="simulation-edit" data-id="${v.id}" ${v.status==='adopted'?'disabled':''}>修正案を編集する</button><button class="button" data-action="simulation-note" data-id="${v.id}" ${v.status==='adopted'?'disabled':''}>条件・変更理由を編集</button><button class="button" data-action="simulation-adopt" data-id="${v.id}" ${adoptionError?'disabled':''}>修正案を政策へ反映する</button><button class="button danger" data-action="simulation-delete" data-id="${v.id}">試算を削除</button></div>${adoptionError?`<p class="note">${esc(adoptionError)}</p>`:''}<p>「政策へ反映する」で政策管理を更新します。試算の原案・修正案は残り、議員活動の控えは変わりません。</p></section><section class="page-panel"><h2>費用・年度・財源を比較</h2><div class="table-scroll simulation-comparison"><table class="simulation-table" role="table"><thead><tr role="row"><th scope="col" role="columnheader">項目</th><th scope="col" role="columnheader">原案</th><th scope="col" role="columnheader">修正案</th><th scope="col" role="columnheader">修正案 − 原案</th></tr></thead><tbody>${moneyRows.map(([label,a,b,d])=>`<tr role="row"><th scope="row" role="rowheader">${label}</th><td role="cell" data-label="原案">${amount(a)}</td><td role="cell" data-label="修正案">${amount(b)}</td><td role="cell" data-label="修正案 − 原案">${delta(d)}</td></tr>`).join('')}${result.years.map(x=>`<tr role="row"><th scope="row" role="rowheader">${x.year}年度の事業費</th><td role="cell" data-label="原案">${amount(x.before)}</td><td role="cell" data-label="修正案">${amount(x.after)}</td><td role="cell" data-label="修正案 − 原案">${delta(x.difference)}</td></tr>`).join('')}</tbody></table></div><p class="tiny">未積算は0円と区別します。「計上なし」はその年度に予算を置かない設定です。財源の成立・物価・利息・任期後の維持費・政策効果は推計しません。</p></section><section class="page-panel"><h2>政策内容の違い</h2><p>${result.changed?'変更点を強調しています。原文・条件が意図どおりか確認してください。':'まだ原案と同じ内容です。「修正案を編集する」で条件を変えてください。'}</p><div class="table-scroll simulation-comparison"><table class="simulation-table" role="table"><thead><tr role="row"><th scope="col" role="columnheader">項目</th><th scope="col" role="columnheader">原案（保存時点）</th><th scope="col" role="columnheader">修正案</th></tr></thead><tbody>${result.rows.map(r=>`<tr role="row" ${r.changed?'class="simulation-changed"':''}><th scope="row" role="rowheader">${esc(r.label)}${r.changed?' / 変更あり':''}</th><td role="cell" data-label="原案（保存時点）" class="simulation-original">${esc(r.before||'未記入')}</td><td role="cell" data-label="修正案" class="simulation-original">${esc(r.after||'未記入')}</td></tr>`).join('')}</tbody></table></div><details><summary>取り込み元・出典の確認</summary><h3>原案</h3>${snsSourceMarkup(v.baseline.snsSource,true)}${I.provenance(v.baseline.documentSources,true)}<h3>修正案</h3>${snsSourceMarkup(v.draft.snsSource,true)}${I.provenance(v.draft.documentSources,true)}</details></section><p class="note">入力条件の比較です。政策の実現や効果を保証しません。</p><details class="page-panel"><summary>試算の保存・出力範囲</summary><p>原案・修正案・理由は政策作成のバックアップと保存版に含みます。通常の政策JSON・画像・PDFには未採用の試算を含めません。</p></details>`;
  }

  function activityPage(){const contact=!!new URL(location.href).searchParams.get("office");return heading("政策と議員活動", contact?"政策について連絡する":"議員活動ダッシュボード", contact?"テーマを選び、議員側へ意見・質問を伝えます。":"政策別の対話・次の行動・活動報告を管理します。")+'<div id="activity-workspace"></div>';}
  function documentImportPage(){return heading("既存の発信を、編集・試算へ", "インポート", "ウェブ・SNS・チラシ・原稿を政策にします。内容を確認してから確定できます。")+'<div id="document-import"></div>';}
  function renderNavigation() {
    const pages = navGroups.map(([,label,ids]) => `<optgroup label="${esc(label)}">${ids.filter(id=>navItems.some(([page])=>page===id)).map(id => {
      const item = navItems.find(([page]) => page === id);
      return `<option value="${id}" ${id === route||id==='document-import'&&route==='sns' ? "selected" : ""}>${esc(item[1])}</option>`;
    }).join("")}</optgroup>`).join("");
    $("#nav").innerHTML = `<div class="main-nav">${[["dashboard","政策"],["document-import","インポート"],["insights","見直し"],["manifest","出力・共有"],["requests","意見・活動"]].map(([id,label])=>`<a href="#${id}" data-nav="${id}" ${route===id||id==='document-import'&&route==='sns'?'aria-current="page"':""}>${icon(({dashboard:"edit","document-import":"sources",insights:"insights",manifest:"download",requests:"requests"})[id],24)}<span>${label}</span></a>`).join("")}</div><details id="nav-more" class="nav-more"><summary>その他の機能を探す</summary><label for="nav-search">機能名で検索</label><input id="nav-search" type="search" placeholder="例：試算、バックアップ" autocomplete="off"><label for="nav-page">移動先を選ぶ</label><select id="nav-page">${pages}</select><p id="nav-search-result" role="status" aria-live="polite"></p></details>`;
    document.querySelectorAll('#app-menu [data-nav]').forEach(a=>{const item=navItems.find(([id])=>id===a.dataset.nav);if(item)a.textContent=item[1];});
  }
  function filterNavigation(query){
    const terms=query.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
    const aliases={simulations:'試算 比較 シミュレーション',settings:'保存 復元 バックアップ',activity:'活動 報告',help:'マニュアル 使い方 動画',manifest:'マニフェスト PDF 画像 印刷', 'open-data':'LOD SPARQL 検索 JSON Turtle',registry:'台帳 審査 市民 公約', 'document-import':'ウェブ SNS チラシ 読み込み インポート'};
    let count=0,current=false;
    const groups=navGroups.map(([,label,ids])=>{
      const matches=ids.map(id=>navItems.find(([page])=>page===id)).filter(Boolean).filter(([id,label])=>terms.every(term=>(label+' '+(aliases[id]||'')).normalize('NFKC').toLowerCase().includes(term)));
      count+=matches.length;if(!matches.length)return '';
      return '<optgroup label="'+esc(label)+'">'+matches.map(([id,label])=>{const selected=id===route||id==='document-import'&&route==='sns';current||=selected;return '<option value="'+id+'" '+(selected?'selected':'')+'>'+esc(label)+'</option>';}).join('')+'</optgroup>';
    }).join('');
    const select=$('#nav-page');select.innerHTML=(!current&&count?'<option value="" selected disabled>機能を選択</option>':'')+groups;select.hidden=!count;select.disabled=!count;
    $('#nav-search-result').textContent=count?count+'件の機能':'該当する機能がありません。別の言葉で検索してください。';
  }
  const pageHelpTopics={
    home:['help-beginner','初めての方へ：政策を1件つくる'],
    dashboard:['help-step-1','政策の編集・並び替え・削除の使い方'],
    explore:['help-official','既存事業から政策をつくる方法'],
    manifest:['help-step-4','マニフェストの出力方法'],
    insights:['help-visualizations','グラフ・対応表の見方'],
    simulations:['help-simulations','原案を残して修正案を試す方法'],
    activity:['help-activity','重点テーマ・活動記録・報告の使い方'],
    citizen:['help-requests','市民の提案を書く方法'],
    requests:['help-requests','寄せられた意見の管理方法'],
    registry:['help-registry','公約台帳・市民意見・横断検索の使い方'],
    sns:['help-sns','自分の発信から政策をつくる方法'],
    'document-import':['help-document-import','インポートの使い方'],
    settings:['help-settings','設定・バックアップ・リセットの使い方'],
    badges:['help-checks','政策の記載チェックの見方'],
    sources:['guide-open-data','オープンデータの使い方'],
    'open-data':['help-lod','LOD向けデータの出力・公開方法'],
    impact:['help-impact','実証シートの書き方'],
    analysis:['help-analysis','分析申請の資料を準備する方法']
  };
  function renderPageHelp(){
    const topic=pageHelpTopics[route],nav=$('#page-help');
    nav.innerHTML=(topic?`<a href="#help" data-help-target="${topic[0]}">${topic[1]}</a>`:'')+(paidServiceVisible?'<a href="#legal" data-nav="legal">特定商取引法・有料サービスの条件</a>':'');
    const diagrams={home:'start',dashboard:'editor',explore:'start',simulations:'trial',activity:'activity',manifest:'output',settings:'backup',requests:'opinions',registry:'registry','open-data':'search'};
    if(diagrams[route])nav.innerHTML+=`<a href="screen-guide/#${diagrams[route]}" target="_blank" rel="noopener">この画面の図解マニュアル</a>`;
    nav.hidden=!nav.innerHTML;
  }
  function render() {
    if (route === "citizen") route = "requests";
    disposeActivity?.();disposeActivity=null;disposeRegistry?.();disposeRegistry=null;disposeImport?.();disposeImport=null;
    $("#app-menu").open = false;
    document.body.dataset.page = route;
    $(".workspace-notice").hidden = route === "home";
    $(".workspace-notice span:last-child").textContent=route==="registry"?"公約台帳と市民意見はサービス保存。閲覧用の掲載データだけを検索します。現在は限定公開です。":route==="activity"?"β版：議員活動はサービスに保存。市民投稿の受付は本体から分離しています。":"政策の下書きはこのブラウザに保存。掲載申請は確認して送信し、運営確認後に限定公開へ反映します。";
    if(route==="registry")$("#save-status").textContent="公約台帳はサービスに保存";
    else if(route==="activity")$("#save-status").textContent="活動記録はサービスに保存";
    else if(["活動記録はサービスに保存","公約台帳はサービスに保存"].includes($("#save-status").textContent))$("#save-status").textContent=storageError?"未保存：保存状態を確認":"政策はこのブラウザに保存";
    $(".storage-location-note").hidden = ["home","activity","registry"].includes(route);
    renderNavigation();
    renderPageHelp();
    $("#crumb").textContent = navItems.find((n) => n[0] === route)[1];
    document.title = `${$("#crumb").textContent}｜Manifelator ${municipality.editionCode}`;
    const warning =
      (storageError
        ? `<div class="note red" style="margin-bottom:20px">${esc(storageError)}</div>`
        : "") +
      (conflict
        ? '<div class="note warning" style="margin-bottom:20px">別タブで更新されました。先にこのタブの案をバックアップし、再読み込みしてください。</div>'
        : "");
    $("#main").innerHTML =
      warning + (route==="settings"?'<p class="note">この画面のバックアップ・復元・リセットは政策作成データが対象です。議員活動のデータは「議員活動」画面で別途管理します。</p>':'') +
      {
        home: entryPage,
        registry:()=>'<section class="page-panel"><h1>公約台帳・市民意見</h1><p>複数候補者・議員の公約を出典付きで管理します。市民向け画面は作成画面から分離しています。</p><div id="registry-workspace"></div></section>',
        "open-data":()=>L.markup(),
        impact:()=>L.impactMarkup(),
        sns: documentImportPage,
        "document-import": documentImportPage,
        analysis: analysisPage,
        activity: activityPage,
        simulations: simulationsPage,
        dashboard: dashboardPage,
        explore: explorePage,
        requests: requestsPage,
        insights: insightsPage,
        manifest: manifestPage,
        badges: badgesPage,
        sources: sourcesPage,
        settings: settingsPage,
        about: aboutPage,
        "app-info": appInfoPage,
        legal: legalPage,
        help: helpPage,
      }[route]();
    mountBackupStatus();
    if(!paidServiceVisible) hidePaidPresentation();
    if(route==="registry") disposeRegistry=window.ManifelatorRegistry?.mount($("#registry-workspace"));
    if(route==="open-data") L.mount($("#main"),{getExport:()=>policyExport(),download,copySample:addLearningSample});
    if(route==="impact") L.mountImpact($("#main"),download);
    if(route==='insights'&&K)K.mount($('#knowledge-workspace'),{state:{policies:state.policies,simulations:state.simulations},catalog:P,references:budgetReferences,onEdit:id=>{const p=state.policies.find(p=>p.id===id);if(p)openEditor(p);},onSimulation:id=>{selectedSimulation=id;navigate('simulations');}});
    if (route === "activity") {const initialPolicyId=activityPolicyId;activityPolicyId="";disposeActivity=A.mount($("#activity-workspace"),{policies:state.policies,download,initialPolicyId,showPaidServices:paidServiceVisible,enableDialogue:false,onTryPolicy:policyId=>simulationCreate(policyId)});}
    if (route === "document-import"||route==='sns') {if(route==='sns')I.setMode('sns-ai');disposeImport=I.mount($("#document-import"), {categories:M.CATEGORIES, policies:state.policies,snsMarkup:()=>snsPage(true),onSNSReady:snsResults, onImport:items=>{
      if(state.policies.length+items.length>200)throw Error("政策は合計200件までです。");
      const added=items.map(c=>I.toPolicy(c,M));
      added.forEach(p=>{const error=M.validatePolicy(p,state,P);if(error)throw Error(error);});
      if(!commit(`${added.length}件の政策を原稿から追加`,s=>s.policies.push(...added)))return false;
      importedPolicyIds=added.map(p=>p.id);navigate("dashboard");
      toast(`${added.length}件を未積算の政策として追加しました。`);return true;
    }});}
    if (route === "sns") snsResults();
    if (route === "help") revealHelpGuide();
    window.ManifelatorWorkflow?.enhance($("#main"),{route,policies:state.policies,onScope:()=>{render();$('#output-policy-scope')?.focus();}});
    if(route==='dashboard'){
      const added=state.policies.filter(p=>importedPolicyIds.includes(p.id));
      if(added.length){const next=document.createElement('section');next.className='page-panel import-next';next.innerHTML='<h2>'+added.length+'件の政策を登録しました</h2><div class="policy-actions"><button type="button" class="button primary import-manifest-button" data-action="import-manifest">'+icon('manifest',22)+'マニフェストを見る</button><button type="button" class="button" data-nav="document-import">続けてインポート</button></div><details><summary>登録した政策を編集・試算する（'+added.length+'件）</summary>'+added.map(p=>`<article><h3>${esc(p.title)}</h3><div class="actions"><button class="button primary" data-action="edit-policy" data-id="${esc(p.id)}">内容を具体化・拡張する</button><button class="button" data-action="simulation-create" data-id="${esc(p.id)}">原案を残して試す</button></div></article>`).join('')+'</details>';$('#main').querySelector('.page-heading')?.after(next);}
    }
    decorateActions();
  }

  const videoLessons = [{"id": 1, "slug": "policy-one", "title": "政策を1件つくる", "group": 0, "version": "0.30.0", "duration": 48}, {"id": 2, "slug": "policy-edit", "title": "作った政策を編集する", "group": 0, "version": "0.30.0", "duration": 48}, {"id": 3, "slug": "policy-organize", "title": "政策を並び替える・削除する", "group": 0, "version": "0.30.0", "duration": 48}, {"id": 4, "slug": "manifest-pdf", "title": "マニフェストをPDFで保存する", "group": 1, "version": "0.27.5", "duration": 118}, {"id": 5, "slug": "policy-image", "title": "政策を画像にして、LINEなどで送る", "group": 1, "version": "0.27.5", "duration": 124}, {"id": 6, "slug": "backup", "title": "作業データをバックアップ・復元する", "group": 3, "version": "0.27.5", "duration": 124}, {"id": 7, "slug": "official-policy", "title": "横浜市の既存事業から政策をつくる", "group": 0, "version": "0.30.0", "duration": 48}, {"id": 8, "slug": "sns-policy", "title": "自分のSNS投稿から政策の種をつくる", "group": 0, "version": "0.27.5", "duration": 118}, {"id": 9, "slug": "settings", "title": "マニフェストの表紙・表示設定を整える", "group": 1, "version": "0.27.5", "duration": 120}, {"id": 10, "slug": "policy-budget", "title": "予算と実施年度を入力する", "group": 0, "version": "0.30.0", "duration": 48}, {"id": 11, "slug": "policy-tags", "title": "タグで政策を関連付ける", "group": 0, "version": "0.27.5", "duration": 124}, {"id": 12, "slug": "request-answer", "title": "市民の提案に回答し、政策と結び付ける", "group": 2, "version": "0.30.0", "duration": 48}, {"id": 13, "slug": "manifest-version", "title": "マニフェストの版を保存する", "group": 3, "version": "0.27.5", "duration": 126}, {"id": 14, "slug": "policy-insights", "title": "グラフと対応表で政策を見直す", "group": 2, "version": "0.27.5", "duration": 124}, {"id": 15, "slug": "citizen-draft", "title": "市民の提案を下書きにする", "group": 2, "version": "0.27.5", "duration": 116}, {"id": 16, "slug": "policy-text", "title": "政策を文章で送る", "group": 1, "version": "0.27.5", "duration": 110}, {"id": 17, "slug": "reset", "title": "入力データをリセットする", "group": 3, "version": "0.27.5", "duration": 128}, {"id": 18, "slug": "open-data", "title": "オープンデータを使う", "group": 4, "version": "0.27.5", "duration": 110}, {"id": 19, "slug": "cc-license", "title": "CCライセンスを理解する", "group": 4, "version": "0.27.5", "duration": 110}, {"id": 20, "slug": "self-hosting", "title": "自社サーバーに設置する", "group": 4, "version": "0.27.5", "duration": 126}, {"id": 21, "slug": "manifest-visualizations", "title": "マニフェストに載せる可視化を選ぶ", "group": 1, "version": "0.27.5", "duration": 122}, {"id": 22, "slug": "open-manifest-certification", "title": "有料サービスとオープンマニフェスト認証", "group": 5, "version": "0.27.5", "duration": 108}, {"id": 23, "slug": "page-help", "title": "画面に合ったヘルプを開く", "group": 0, "version": "0.30.0", "duration": 48}, {"id": 24, "slug": "lod-export", "title": "マニフェストをLOD化する：操作編", "group": 4, "version": "0.30.0", "duration": 48}, {"id": 25, "slug": "lod-publish", "title": "マニフェストをLOD化する：公開・連携編", "group": 4, "version": "0.30.0", "duration": 48} , {"id":26,"slug":"github-lod","title":"GitHubでマニフェストを公開・確認する","group":4,"version":"0.28.2","duration":288}].filter(v=>v.id!==15 && (paidServiceVisible || v.id!==22));
  const videoGroups = ['政策をつくる・直す','マニフェストを整える・送る','市民の提案・政策の確認','保存・復元・リセット','データ・利用条件・設置','有料サービス・認証'].filter((_,i)=>paidServiceVisible || i!==5);
  const routeVideos = {
    home:[1,15], dashboard:[1,2,3,10,11], explore:[7], sns:[8],
    citizen:[], requests:[], insights:[14,11],
    manifest:[21,4,5,9,13,16,24,25,26], settings:[9,6,17], sources:[18,19,20,25,26], help:[23], analysis:[22], badges:[22], activity:[22]
  };
  const lodReferences = () => `<p class="tiny">参考：${link("https://www.w3.org/DesignIssues/LinkedData.html","W3C：Linked Data")} / ${link("https://www.wikidata.org/wiki/Wikidata:Data_access","Wikidata：データ取得手順")} / ${link("https://www.wikidata.org/wiki/Q38283","横浜市の項目")}</p>`;
  const videoDuration = v => (v.duration||78)<60?`約${v.duration}秒`:`約${Math.floor((v.duration||78)/60)}分${(v.duration||78)%60}秒`;
  const videoButton = v => `<button type="button" class="video-lesson" data-action="video-open" data-video="${v.id}"><span>${esc(v.title)}</span><span class="video-duration">${videoDuration(v)}</span></button>`;
  function videoGuides() {
    const ids=routeVideos[route];
    if(!ids || !ids.some(id=>videoLessons.some(v=>v.id===id)))return '';
    return `<details class="video-context"><summary>この画面の動画解説</summary><div class="video-list">${ids.filter(id=>videoLessons.some(v=>v.id===id)).map(id=>videoButton(videoLessons.find(v=>v.id===id))).join('')}</div><a class="guide-link" href="#help" data-nav="help">すべての動画を見る</a></details>`;
  }
  function videoLibrary() {
    return `<section class="page-panel" id="help-videos"><h2>動画で使い方を見る</h2><p>目的を選び、見たい動画を押してください。テロップと音楽付きです。長さは各動画に表示しています。</p><p class="tiny">操作を説明する図の動画です。音楽は再生ボタンを押してから流れます。</p>${videoGroups.map((label,group)=>`<details class="video-group" ${group===0?'open':''}><summary>${label}<span class="video-count">${videoLessons.filter(v=>v.group===group).length}本</span></summary><div class="video-list">${videoLessons.filter(v=>v.group===group).map(videoButton).join('')}</div></details>`).join('')}</section>`;
  }
  function openVideo(id) {
    const v=videoLessons.find(v=>v.id===Number(id));if(!v)return;
    showSmall(esc(v.title),`<video id="tutorial-player" class="tutorial-player" controls controlslist="nodownload" playsinline preload="none" poster="videos/${v.slug}.jpg?v=${v.version}" src="videos/${v.slug}.mp4?v=${v.version}" aria-label="${esc(v.title)}の動画解説"></video><p class="tiny">${videoDuration(v)}・テロップと音楽付き。β${esc(v.version)}の操作説明図です。必要に応じて一時停止しながら操作してください。</p>${[24,25].includes(v.id)?lodReferences():''}<p id="video-status" role="status"></p>`);
    $('#tutorial-player').addEventListener('error',()=>{
      const status=$('#video-status');if(status)status.textContent='動画を再生できませんでした。通信状態を確認し、閉じてからもう一度動画を開いてください。';
    });
  }
  function stopVideo() {
    const player=$('#tutorial-player');if(player)player.pause();
  }

  const routeIcon = id => ({dashboard:"edit",explore:"explore",manifest:"download",activity:"clock",simulations:"insights",requests:"requests",insights:"insights",settings:"shield",sources:"sources",help:"info",sns:"users","document-import":"sources",badges:"badges"})[id] || "info";
  const journey = () => `<nav class="task-journey" aria-label="政策作成の手順">${[["dashboard","作る","edit"],["insights","確認する","check"],["manifest","出力する","download"]].map(([id,text,glyph],i)=>`<a href="#${id}" data-nav="${id}" ${route===id?'aria-current="step"':""}><span class="step-number">${i+1}</span>${icon(glyph,22)}<span>${text}</span></a>`).join("")}</nav>`;
  function decorateActions() {
    const glyphs={"browse-official":"sources","new-policy":"plus","edit-policy":"edit","simulation-create":"insights","start-activity":"clock","image-open":"manifest","policy-share-open":"users","print":"download","manifest-ai":"insights","profile":"edit","freeze":"clock","backup":"download"};
    $("#main").querySelectorAll("button[data-action]").forEach(button=>{const glyph=glyphs[button.dataset.action];if(glyph && !button.querySelector('svg'))button.insertAdjacentHTML('afterbegin',icon(glyph,20));});
  }
  const heading = (label, title, sub, actions = "") =>
    `<div class="page-heading"><div><div class="visual-heading">${icon(routeIcon(route),28)}<h1>${title}</h1></div>${sub?`<p>${sub}</p>`:""}</div>${actions?`<div class="heading-actions">${actions}</div>`:""}</div>` + (["dashboard","insights","manifest"].includes(route)?journey():"") + videoGuides();
  let snsRaw = "", snsThemes = [], snsMessage = "", snsReviewed = false, snsNeedsParse = false;
  function clearSnsDraft() {
    snsRaw = ""; snsThemes = []; snsMessage = ""; snsReviewed = false; snsNeedsParse = false;
  }
  function invalidateSnsReview() {
    snsReviewed = false;
    if ($("#sns-reviewed")) $("#sns-reviewed").checked = false;
  }
  function entryPage() {
    return `<section class="home-start"><h1>何をしますか？</h1><p class="home-role">横浜市議会議員・市議選候補者・政策作成者のための作業画面です。</p><div class="home-actions"><button type="button" class="button primary" data-nav="dashboard">${icon("plus",32)}政策をつくる</button><button type="button" class="button" data-action="resume-policies">${icon("edit",32)}編集を続ける</button><a class="guide-link" href="#requests" data-nav="requests">寄せられた意見を管理</a></div>${journey()}<a class="home-help" href="#help" data-nav="help">使い方を見る（動画・入門ガイド）</a></section>` +
      `<section class="home-data-entry"><a class="guide-link" href="#open-data" data-nav="open-data">保存せずに試す・公開データを使う</a></section>` +
      (state.policies.length ? `<section class="home-resume" aria-label="作成中の政策"><p>作成中の政策 <strong>${state.policies.length}件</strong></p><div><button type="button" class="text-button" data-action="resume-policies">編集を続ける</button><a href="#manifest" data-nav="manifest">出力を確認する</a></div></section>` : "") +
      `<div class="home-storage"><details><summary>保存先・利用上の注意</summary><p>別の端末では自動で引き継がれません。大切な内容はバックアップしてください。</p><a href="#settings" data-nav="settings">バックアップ・引き継ぎ</a><p>保存・出力だけでは公開されません。共通地図・公約台帳への掲載は、申請内容の送信と運営確認が必要です。</p></details></div>`;
  }
  function addLearningSample(ratio){
    if(state.policies.length>=200){toast("政策は200件までです。");return;}
    confirm("学習用サンプルを追加しますか","架空の政策1件と比較用の試算1件を追加します。既存の政策は置き換えません。プロフィールと利用条件は変更しません。",()=>{
      if(state.simulations.length>=20){toast("試算は20件までです。");return;}
      const original=M.newPolicy();
      Object.assign(original,{title:"【学習用】通学路の安全対策を比較する",scheduleType:"phased",annualBudgets:[100000000,100000000,null,null],budget:null,start:1,years:2,target:"学習用の対象地域（未確認）",rationale:"架空の学習用提案。公式事業は参考資料であり、費用・効果・採用の根拠ではありません。",kpi:"危険箇所と対策案を確認する方法を検討（未実施）",risks:"効果・財源・対象・実施主体は未確認。",tags:["学習用","通学路"],evidenceUrl:L.BASE+"id/budget/yk26-f1c7c7ad4006ea/",evidenceUrls:[L.BASE+"id/budget/yk26-f1c7c7ad4006ea/",meta.url,""]});
      const trial=S.create(original,"【学習用】年度配分を変える","2年間の合計を保ち、配分だけ変える架空の比較",state.profile.startYear,M);
      trial.draft.annualBudgets=[200000000*ratio/100,200000000*(100-ratio)/100,null,null];
      if(commit("学習用サンプルを追加",s=>{s.policies.push(original);s.simulations.unshift(trial);})){selectedSimulation=trial.id;navigate("simulations");toast("学習用サンプルを追加しました。原案と修正案を確認できます。");}
    });
  }
  function snsThemeCard(t, i) {
    return `<article class="sns-theme" data-theme="${i}"><label class="checkbox-row"><input type="checkbox" name="sns-select" data-index="${i}" ${t.selected ? "checked" : ""}>この政策の種を追加する</label><div class="field"><label class="label" for="sns-title-${i}">政策名</label><input id="sns-title-${i}" data-sns-field="title" data-index="${i}" maxlength="200" value="${esc(t.title)}"></div><div class="field-row"><div class="field"><label class="label" for="sns-category-${i}">分野</label><select id="sns-category-${i}" data-sns-field="category" data-index="${i}">${options(M.CATEGORIES,t.category)}</select></div><div class="field"><label class="label" for="sns-area-${i}">対象地域</label><input id="sns-area-${i}" data-sns-field="area" data-index="${i}" maxlength="200" value="${esc(t.area)}"></div></div><div class="field"><label class="label" for="sns-target-${i}">対象者</label><input id="sns-target-${i}" data-sns-field="target" data-index="${i}" maxlength="200" value="${esc(t.target)}"></div>${[["statement","本人が明示した課題・目標"],["experience","本人の体験・活動"],["interpretation","AIの解釈（未検証）"],["proposal","政策案（本人確認前の候補）"],["unknowns","追加確認したいこと"]].map(([k,l])=>`<div class="field"><label class="label" for="sns-${k}-${i}">${l}</label><textarea id="sns-${k}-${i}" data-sns-field="${k}" data-index="${i}" maxlength="1000">${esc(t[k])}</textarea></div>`).join("")}<details><summary>根拠の投稿 ${t.evidence.length}件</summary>${t.evidence.map((e,j)=>`<div class="sns-evidence"><label class="label" for="sns-url-${i}-${j}">投稿URL</label><input id="sns-url-${i}-${j}" type="url" data-sns-evidence="url" data-index="${i}" data-evidence="${j}" maxlength="2000" value="${esc(e.url)}"><label class="label" for="sns-date-${i}-${j}">投稿の日付</label><input id="sns-date-${i}-${j}" data-sns-evidence="date" data-index="${i}" data-evidence="${j}" maxlength="100" value="${esc(e.date)}"><label class="label" for="sns-quote-${i}-${j}">該当箇所</label><textarea id="sns-quote-${i}-${j}" data-sns-evidence="quote" data-index="${i}" data-evidence="${j}" maxlength="1000">${esc(e.quote)}</textarea><button class="text-button" data-action="sns-evidence-remove" data-index="${i}" data-evidence="${j}">この根拠を外す</button></div>`).join("") || '<p class="muted">根拠の投稿は未登録です。追加確認事項として扱います。</p>'}<div class="policy-actions"><button class="button" data-action="sns-evidence-add" data-index="${i}" ${t.evidence.length >= 3 ? "disabled" : ""}>根拠の投稿を追加（3件まで）</button></div></details></article>`;
  }
  function snsResults() {
    const results = $("#sns-results");
    if (!results) return;
    results.innerHTML = snsThemes.length ? `<h2>追加する内容を確認する</h2><p>本人の発信・AIの解釈・提案を確認し、必要な箇所を修正してください。費用は未積算で追加します。</p>${snsThemes.map(snsThemeCard).join("")}<label class="checkbox-row"><input id="sns-reviewed" type="checkbox" ${snsReviewed ? "checked" : ""}>根拠と現在の自分の考えを確認し、選んだ内容を下書きに追加します</label><div class="policy-actions"><button class="button primary" data-action="sns-add" ${snsNeedsParse ? "disabled" : ""}>選んだ政策のインポートを確定</button></div>` : "";
  }
  function snsPage(embedded=false) {
    return (embedded?'':heading("SNSから政策の下書きへ", "インポート", "外部AIの回答を確認して、政策の下書きへ追加します。")) +
      `<section class="page-panel"><h2>1．分析用プロンプトを渡す</h2><p>外部AIにプロンプトと投稿を渡します。他人の個人情報・非公開情報は除いてください。</p><div class="policy-actions"><button class="button primary" data-action="sns-copy">分析用プロンプトをコピー</button><button class="button" data-action="sns-download">プロンプトを保存</button></div><details><summary>プロンプトの全文</summary><textarea id="sns-prompt" readonly aria-label="SNS分析用プロンプト">${esc(window.ManifelatorSNS.prompt)}</textarea></details></section><section class="page-panel"><h2>2．AIの回答を貼り付ける</h2><label class="label" for="sns-answer">分析結果</label><textarea id="sns-answer" maxlength="100000" placeholder="指定のJSON形式、またはAIの回答文を貼り付けます">${esc(snsRaw)}</textarea><div class="policy-actions"><button class="button primary" data-action="sns-parse">AI回答をインポート</button><button class="button" data-action="sns-manual">文章から手動で整理</button></div><p class="tiny">貼り付けた回答は操作中の画面で保持します。再読み込み前に、必要な文章を手元へ保存してください。</p><p id="sns-status" role="status" class="sns-message">${esc(snsMessage)}</p></section><section id="sns-results" class="page-panel" ${snsThemes.length ? "" : "hidden"}></section>`;
  }
  function hidePaidPresentation() {
    document.querySelectorAll('[data-nav="analysis"],[data-nav="legal"]').forEach(el=>el.remove());
    document.querySelectorAll('#main details').forEach(el=>{const summary=el.querySelector(':scope > summary');if(summary && /有料|分析申請|オープンマニフェスト認証/.test(summary.textContent))el.remove();});
    document.querySelectorAll('#help-releases details').forEach(el=>{if(/有料|認証|申請|課金/.test(el.textContent)&&!el.textContent.includes('GitHub'))el.remove();});
    document.querySelectorAll('#main .check-list li').forEach(el=>{if(/有料|バッジ|申請/.test(el.textContent))el.remove();});
  }
  function certificationGuide() {
    return `<section class="page-panel" id="certification-guide"><h2>オープンマニフェスト認証について</h2><p>候補者として作った政策を、当選後の議員活動へつなげます。SBC.が申込者本人と認証対象を確認し、有料プランの条件を満たした方へオープンバッジを発行する方針です。</p><ol><li><strong>政策と保存版を準備</strong><p>候補者段階からManifelatorを利用し、選挙時のマニフェストを保存版として残します。当選後も、原案を残しながら政策を見直せます。</p></li><li><strong>申込とSBC.による手動確認</strong><p>氏名・議会名・選挙区・任期・公式紹介ページなどを確認します。SBC.が公式情報から確認先を取得し、本人または正式な代理担当者の権限を確認します。氏名・番号の自己申告だけでは認証しません。</p></li><li><strong>認証対象を確認</strong><p>どのマニフェストの版を対象に、何を確認したかを明記します。支払い済みでも、本人確認・発行判断が終わるまでは認証済みにはなりません。</p></li><li><strong>オープンバッジを発行</strong><p>SBC.が利用する既存のブロックチェーン対応資格管理サービスを通じて発行します。名称・ロゴ・SBC.の認証番号を表示し、対応するウォレットへ保存する運用を予定しています。対応ウォレットと受取方法は受付開始時に案内します。</p></li><li><strong>政策を活動につなげる</strong><p>重点テーマ、政策別の対話、次の行動、活動報告を継続して管理します。選挙時の政策と、その後の変更・活動を辿れることを目指します。</p></li></ol><details><summary>認証で確認すること・確認しないこと</summary><p>本人確認、議員としての在籍確認、対象マニフェストの確認は区別して記録します。認証は政策の正しさ・実現性・成果や、自治体の公認を保証するものではありません。ブロックチェーン上の証明やウォレットの所持だけで、議員本人とは判断しません。</p><p>公的な議員番号等がある場合は補助資料として扱います。番号の入力を一律の必須条件にはしません。本人確認書類や機密情報を政策本文へ記載しないでください。</p><p>対象版・発行日・確認範囲・有効状態を確認できる案内を用意する方針です。退任・対象版の変更・受取先変更・なりすまし申告時の扱いと、失効手続は受付開始前に定めます。</p></details><details><summary>契約・決済・分析の提供方針</summary><p>決済・契約更新はStripe、利用者・利用権・認証の管理はSBC.側で行う設計です。1年契約・年額一括払いを基本案として検討しています。料金、試用期間、自動更新、更新停止、返金、契約終了後のデータ持ち出し条件は未確定です。</p><p>AI OF STACUL+による分析は有料サービス内で提供する方針です。分析の回数・対象・納期は提供開始時に明示します。月次の活動整理は自動化を基本案とし、本人が内容を確認します。SBC.が毎月手作業で活動を整理するサービスは標準提供に含めません。</p><p>決済状態と認証状態は別に管理します。解約や支払いの状態だけで認証履歴を削除する運用にはせず、有効・失効条件を別途定めます。</p></details><div class="note"><strong>現在は説明と申請資料の準備までです。</strong><p>Manifelatorからの申込送信・決済・本人確認・バッジ発行・ウォレット連携・自動AI分析は未接続です。基本の政策作成・編集・出力は認証なしで利用できます。</p></div><a class="guide-link" href="#about" data-nav="about">管理運営・開発について</a></section>`;
  }
  function analysisPage() {
    return heading("分析・認証", "分析と認証の申請案内", "SBC.による本人確認と、オープンマニフェスト認証の流れをご案内します。") +
      `<section class="page-panel"><h2>申請資料を準備する</h2><p>保存した版を選び、分析してほしい点を記入します。内容を確認して、依頼内容・マニフェスト・説明文を一つのZIPに保存できます。</p><div class="policy-actions"><button class="button primary" data-action="analysis-prepare" ${state.snapshots.length ? "" : "disabled"}>申請資料を作る</button><button class="button" data-action="freeze" ${state.policies.length ? "" : "disabled"}>現在の版を保存</button><button class="button" data-nav="manifest">保存版・出力を確認</button></div>${state.snapshots.length ? `<p>${state.snapshots.length}件の保存版から選べます。</p>` : '<p>先に政策を登録し、「現在の版を保存」してください。</p>'}<p class="tiny">資料作成は申請の送信・受付ではありません。依頼内容は画面上だけで保持し、閉じると消えます。</p></section><section class="page-panel"><h2>専用申請フォームの受付準備中</h2><p>申込先と詳細条件は受付開始前に案内します。現在は資料の準備だけを行えます。</p><button class="button" disabled>申請受付の準備中</button><p>基本の政策作成・編集・出力は、認証を取得せずに利用できます。認証は確認した版を対象とし、政策の実現保証や運営者の政治的支持を意味しません。</p></section>` + certificationGuide() + `<section class="page-panel"><h2>有料申込前の条件確認</h2><p>事業者情報、料金・更新・解約・返金とデータの取扱いをご確認ください。現在は準備中で、有料申込を受け付けていません。</p><a class="guide-link" href="#legal" data-nav="legal">特定商取引法・有料サービスの条件</a></section>`;
  }
  function analysisPreparation(draft = null) {
    if(!paidServiceVisible)return;
    if (!state.snapshots.length) { toast("先にマニフェストの版を保存してください"); return; }
    const initial = draft || {versionId:state.snapshots.at(-1).id,question:"",purpose:"",showBudget:budgetVisible(),includeSns:false};
    showSmall("申請資料の準備",
      `<div class="note">未送信・未受付。課金や分析、認証の発行は行いません。入力は閉じると消えます。</div><div class="field"><label class="label" for="analysis-version">分析対象の保存版</label><select id="analysis-version" name="versionId">${state.snapshots.map(v=>`<option value="${esc(v.id)}" ${v.id===initial.versionId ? "selected" : ""}>${esc(v.label)} / ${dateText(v.at)} / ${v.workspace.policies.length}政策</option>`).join("")}</select><small>現在の編集中の政策ではなく、この保存版を資料にします。</small></div>` +
      area("analysis-question","分析してほしい点（必須）",initial.question,"例：政策間の整合性、実施条件、費用と財源の前提など。第三者の個人情報は除いてください。") +
      area("analysis-purpose","分析結果の使い道・補足（任意）",initial.purpose) +
      `<label class="checkbox-row"><input id="analysis-budget" name="showBudget" type="checkbox" ${initial.showBudget ? "checked" : ""}>予算・財源の入力と集計を同梱する</label><p class="tiny">オフの場合、金額・財源の構造化項目を除きます。本文に書いた金額やリンク先は自動で隠れません。費用・財源を分析してほしい場合はオンにしてください。</p><label class="checkbox-row"><input id="analysis-sns" name="includeSns" type="checkbox" ${initial.includeSns ? "checked" : ""}>SNS分析の取込記録・投稿引用を同梱する</label><p>作成者の表示名、政策本文、公開ソースURL、タグ、参考ページは含みます。提案・回答・模擬コメント・履歴・他の保存版は含みません。</p>`,
      '<button class="button primary" type="submit">資料の内容を確認</button>', fd => {
        const next={versionId:String(fd.get("versionId")),question:String(fd.get("analysis-question") || "").trim(),purpose:String(fd.get("analysis-purpose") || "").trim(),showBudget:fd.has("showBudget"),includeSns:fd.has("includeSns")};
        const version=state.snapshots.find(v=>v.id===next.versionId);
        if (!version || !next.question || next.question.length>3000 || next.purpose.length>3000) {
          $("#small-error").textContent="保存版を選び、分析してほしい点を3,000文字以内で記入してください。";$("#small-error").classList.add("show");return;
        }
        analysisReview(next,version);
      });
    $("#f-analysis-question").required=true;
    $("#small-form .dialog-foot .tiny").textContent="画面上だけで保持";
  }
  function analysisReview(draft, version) {
    const manifest=structuredClone(policyExport(version.workspace,draft.showBudget));
    delete manifest.requests;delete manifest.responses;
    if (!draft.includeSns) manifest.policies.forEach(p=>delete p.snsSource);
    manifest.version={id:version.id,label:version.label,savedAt:version.at};
    const request={format:"manifelator-analysis-preparation",schemaVersion:1,preparedAt:M.date(),status:"prepared_not_submitted",service:"AI OF STACUL+分析・運営者確認・オープンバッジ（提供予定）",version:manifest.version,question:draft.question,purpose:draft.purpose,included:{budget:draft.showBudget,snsImportRecord:draft.includeSns,requests:false,responses:false,comments:false},acceptance:"未受付",payment:"課金なし",certification:"未認証・バッジ未発行"};
    const readme=`申請資料の準備 / 未送信・未受付\n対象：${version.label}（${version.at}）\n政策数：${manifest.policies.length}\n分析してほしい点：${draft.question}\n使い道・補足：${draft.purpose || "未記入"}\n予算・財源：${draft.showBudget ? "同梱" : "構造化項目を除外"}\nSNS分析の取込記録：${draft.includeSns ? "同梱" : "除外"}\n提案・回答・模擬コメント・履歴・他の保存版は除外。\n本文・公開ソースURL・リンク先の金額や個人情報は自動で除きません。\n受付先・料金・納期・資料の取扱い・認証条件は未設定です。\nこの資料は依頼・受付・支払い・分析結果・認証の証明ではありません。\n運営者へ渡す前に、正式な受付方法と条件を確認してください。\nmanifest.jsonは分析用資料であり、編集用バックアップとしては復元できません。\n`;
    const requestText=JSON.stringify(request,null,2),manifestText=JSON.stringify(manifest,null,2);
    showSmall("申請資料の内容を確認",
      `<p><strong>${esc(version.label)}</strong> / ${dateText(version.at)} / ${manifest.policies.length}政策</p><p>予算・財源：${draft.showBudget ? "同梱" : "構造化項目を除外"} / SNS取込記録：${draft.includeSns ? "同梱" : "除外"}</p><label class="label" for="analysis-summary">説明文・依頼内容</label><textarea id="analysis-summary" readonly>${esc(readme)}</textarea><details><summary>依頼内容のJSON全文</summary><textarea aria-label="依頼内容のJSON全文" readonly>${esc(requestText)}</textarea></details><details><summary>同梱するマニフェストのJSON全文</summary><textarea aria-label="同梱するマニフェストのJSON全文" readonly>${esc(manifestText)}</textarea></details><label class="checkbox-row"><input id="analysis-reviewed" name="reviewed" type="checkbox" required>同梱する内容を確認しました（送信・申込みは行いません）</label>`,
      '<button class="button" type="button" id="analysis-back">内容を修正</button><button class="button primary" type="submit">申請資料のZIPを保存</button>',fd=>{
        if(!fd.has("reviewed")){ $("#small-error").textContent="同梱内容を確認してチェックしてください。";$("#small-error").classList.add("show");return; }
        const files=[["README.txt",readme],["request.json",requestText],["manifest.json",manifestText]].map(([name,text])=>({name,bytes:new TextEncoder().encode(text)}));
        download("manifelator-analysis-preparation-"+version.id+".zip",window.ManifelatorOutput.zip(files),"application/zip");
      });
    $("#small-form .dialog-foot .tiny").textContent="未送信・未受付";
    $("#analysis-back").addEventListener("click",()=>analysisPreparation(draft));
  }
  function readSnsControls() {
    document.querySelectorAll('[data-sns-field]').forEach(el => { snsThemes[Number(el.dataset.index)][el.dataset.snsField] = el.dataset.snsField === "category" ? Number(el.value) : el.value; });
    document.querySelectorAll('[data-sns-evidence]').forEach(el => { snsThemes[Number(el.dataset.index)].evidence[Number(el.dataset.evidence)][el.dataset.snsEvidence] = el.value; });
    document.querySelectorAll('[name="sns-select"]').forEach(el => { snsThemes[Number(el.dataset.index)].selected = el.checked; });
    snsReviewed = $("#sns-reviewed")?.checked || false;
  }
  async function snsAction(action, control) {
    if (action === "sns-copy") {
      try { await navigator.clipboard.writeText(window.ManifelatorSNS.prompt); toast("プロンプトをコピーしました"); }
      catch { const text = $("#sns-prompt");if (!text) { toast("コピーできませんでした。自分の発信からの画面で再度お試しください。");return; }text.closest("details").open=true;text.focus();text.select();toast("コピーできないため、全文を選択しました。コピーしてください。"); }
      return;
    }
    if (action === "sns-download") { download("manifelator-sns-prompt.txt", window.ManifelatorSNS.prompt, "text/plain;charset=utf-8"); return; }
    if (action === "sns-evidence-add" || action === "sns-evidence-remove") {
      readSnsControls();
      const index = Number(control.dataset.index), theme = snsThemes[index];
      if (!theme) return;
      if (action === "sns-evidence-add" && theme.evidence.length < 3)
        theme.evidence.push({url:"",date:"",quote:""});
      else if (action === "sns-evidence-remove")
        theme.evidence.splice(Number(control.dataset.evidence), 1);
      invalidateSnsReview();
      snsResults();
      if (action === "sns-evidence-add") $("#sns-url-" + index + "-" + (theme.evidence.length - 1))?.focus();
      return;
    }
    if (action === "sns-parse" || action === "sns-manual") {
      snsRaw = $("#sns-answer").value;
      try {
        const themes = action === "sns-parse" ? window.ManifelatorSNS.parse(snsRaw) : [window.ManifelatorSNS.cleanTheme({ title:"新しい政策の種", unknowns:"貼り付けた回答を読んで、本人の考え・根拠・提案を各欄に整理してください。" })];
        snsThemes = themes.map(t => ({...t,selected:false}));snsReviewed=false;snsNeedsParse=false;
        snsMessage = action === "sns-parse" ? `${themes.length}件を読み取りました。内容を確認して、追加する項目を選んでください。` : "元の回答を見ながら下の各欄に整理してください。";
        $("#sns-status").textContent=snsMessage;$("#sns-results").hidden=false;snsResults();
      } catch(e) { snsThemes=[];snsReviewed=false;snsNeedsParse=false;snsMessage=e.message;$("#sns-status").textContent=snsMessage;snsResults();$("#sns-results").hidden=true; }
      return;
    }
    if (action === "sns-add") {
      if (snsNeedsParse) { toast("変更した回答を読み取り直してください");return; }
      readSnsControls();
      if (!snsReviewed) { toast("本人の確認チェックを入れてください");return; }
      const chosen=snsThemes.filter(t=>t.selected);
      if (!chosen.length) { toast("追加する政策の種を選んでください");return; }
      if (state.policies.length+chosen.length>200) { toast("政策は合計200件までです");return; }
      try {
        const created=chosen.map(t=>{
          const source=window.ManifelatorSNS.cleanTheme(t), p=M.newPolicy();
          Object.assign(p,{title:source.title,category:source.category,area:source.area||"横浜市全域",target:source.target,snsSource:source});
          p.rationale=[source.statement, source.proposal ? "提案する内容（下書き）：" + source.proposal : ""].filter(Boolean).join("\n\n");
          p.risks=source.unknowns.slice(0,3000);
          p.evidenceUrls=source.evidence.map(e=>e.url).filter(Boolean);while(p.evidenceUrls.length<3)p.evidenceUrls.push("");p.evidenceUrl=p.evidenceUrls.find(Boolean)||"";
          const error=M.validatePolicy(p,state,P);if(error)throw Error(error);
          return p;
        });
        if(commit("本人確認したSNS分析から政策の下書きを追加",s=>s.policies.push(...created))) {
          snsThemes=snsThemes.filter(t=>!t.selected);snsReviewed=false;view.tab="mine";navigate("explore");toast(`${created.length}件を未積算の下書きに追加しました。金額・内容を編集できます。`);
        }
      }catch(e){toast("追加を中止："+e.message);}
    }
  }
  const stat = (label, value, foot, accent = false) =>
    `<div class="stat ${accent ? "accent" : ""}"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`;
  function stats() {
    const c = M.calc(state.policies, P);
    return `<div class="stats">${stat("選んだ政策", `${c.count}<span class="unit">件</span>`, "公式事業への提案 ＋ 独自政策", true)}${stat("任期中の提案額", M.compact(c.total.proposed), `${c.uncosted ? c.uncosted + "件の未積算・時期未定を除く" : "年度別設定の単純合計・重複未調整"}・市全体の予算ではありません`)}${stat("追加財源の未充当", M.compact(c.total.gap), c.uncosted ? "未積算・時期未定の政策は未算定" : c.total.over ? "別に過大計上の財源があります" : "各政策の計上年度ごとの不足分を合計")}</div>`;
  }
  function summaryPanel() {
    const c = M.calc(state.policies, P);
    const answered = Object.keys(state.responses).length;
    const checks = [
      ["政策を選ぶ", c.count > 0],
      [
        "財源と実施条件を記す",
        c.count > 0 &&
          state.policies.every((p) =>
            Object.values(M.policyChecks(p, P)).every(Boolean),
          ),
      ],
      ["意見への回答を記録する", answered > 0],
      ["マニフェストの版を保存する", state.snapshots.length > 0],
    ];
    return `<aside class="summary-panel"><div class="panel-title"><h2>あなたのマニフェスト</h2><p class="sub">${esc(state.profile.name || "名前未設定")} <span class="tag">下書き</span></p></div><div><div class="summary-row"><span>選択した政策</span><strong>${c.count}件</strong></div><div class="summary-row"><span>意見への回答記録</span><strong>${answered} / ${allRequests().length}件</strong></div></div><div><div class="rule"></div><ol class="steps">${checks.map(([t, ok], i) => `<li class="${ok ? "done" : ""}"><span class="step-num">${ok ? icon("check", 13) : i + 1}</span>${t}</li>`).join("")}</ol></div><div class="panel-action"><button class="button primary wide" data-nav="manifest">マニフェストを確認 ${icon("arrow", 16)}</button></div></aside>`;
  }
  function explorePage() {
    return (
      heading(
        "横浜市の公式予算を参考に",
        "公式事業から政策をつくる",
        "事業を選び、自分の政策として編集します。",
        `<button class="button primary" data-action="new-policy">${icon("plus", 17)}独自政策をつくる</button>`,
      ) +
      `<div class="note editing-output-note">予算額は後から入力でき、出力時に非表示にもできます。非表示にしても編集用の金額は残ります。</div>` +
      stats() +
      `<div class="workspace-grid"><section><div class="segmented" role="group" aria-label="政策一覧の切替"><button class="${view.tab === "catalog" ? "active" : ""}" data-tab="catalog" aria-pressed="${view.tab === "catalog"}">公式事業から選ぶ<span class="count">${P.length}</span></button><button class="${view.tab === "mine" ? "active" : ""}" data-tab="mine" aria-pressed="${view.tab === "mine"}">わたしの政策<span class="count">${state.policies.length}</span></button></div>${
        view.tab === "catalog"
          ? `<div class="toolbar"><label class="searchbox">${icon("search", 18)}<input id="search" type="search" aria-label="事業名・担当局を検索" placeholder="事業名・担当局を検索" value="${esc(view.query)}"></label><select id="category-filter" aria-label="政策分野"><option value="all">すべての分野</option>${options(M.CATEGORIES, view.category)}</select><select id="sort-filter" aria-label="並び順">${options({ source: "公式資料の掲載順", budget: "予算額が大きい順", small: "予算額が小さい順", new: "新規事業を先に" }, view.sort)}</select></div><div class="chips">${[
              ["all", "すべて"],
              [4, "こども・子育て"],
              [5, "教育"],
              [2, "防災・減災"],
              [9, "交通"],
              [13, "環境"],
            ]
              .map(
                ([id, l]) =>
                  `<button class="filter-chip ${String(view.category) === String(id) ? "selected" : ""}" data-category="${id}">${l}</button>`,
              )
              .join(
                "",
              )}</div><div id="catalog-results">${catalogResults()}</div>`
          : myPolicies()
      }</section>${summaryPanel()}</div>`
    );
  }
  function filtered() {
    const q = view.query.normalize("NFKC").toLocaleLowerCase().trim();
    let ps = P.filter(
      (p) =>
        (view.category === "all" || p.category === Number(view.category)) &&
        (!q ||
          [p.title, p.department, p.categoryName, p.measureName]
            .join(" ")
            .normalize("NFKC")
            .toLocaleLowerCase()
            .includes(q)),
    );
    if (view.sort === "budget")
      ps.sort((a, b) => (b.budget ?? -1) - (a.budget ?? -1));
    if (view.sort === "small")
      ps.sort((a, b) => (a.budget ?? Infinity) - (b.budget ?? Infinity));
    if (view.sort === "new")
      ps.sort(
        (a, b) =>
          Number(b.status.includes("新規")) - Number(a.status.includes("新規")),
      );
    return ps;
  }
  function catalogResults() {
    const ps = filtered(),
      pages = Math.max(1, Math.ceil(ps.length / 12));
    view.page = Math.min(view.page, pages);
    return `<div class="catalog-meta"><span>${ps.length}件の事業 <span aria-hidden="true">/</span> ${view.page} / ${pages}ページ</span><span>公式値：2026年度・円換算</span></div>${
      ps.length
        ? `<div class="policy-grid">${ps
            .slice((view.page - 1) * 12, view.page * 12)
            .map(card)
            .join("")}</div>`
        : `<div class="empty">${icon("search", 30)}<h3>該当する事業がありません</h3><p>別のキーワードを試すか、独自政策を作成できます。</p><button class="button" data-action="clear-filter">条件をリセット</button></div>`
    }<div class="pagination"><button class="button small" data-page="${view.page - 1}" ${view.page === 1 ? "disabled" : ""}>前へ</button><span>${view.page} / ${pages}</span><button class="button small" data-page="${view.page + 1}" ${view.page === pages ? "disabled" : ""}>次へ</button></div>`;
  }
  function card(p) {
    const chosen = state.policies.find((x) => x.officialId === p.id);
    return `<article class="policy-card"><div class="card-top">${catTag(p.category)}<span class="official-tag">公式データ</span></div><h3>${esc(p.title)}</h3><div class="card-department">${esc(p.department)}<br><span class="tag ${p.status.includes("新規") ? "blue" : ""}">${esc(p.status)}</span> ${esc(p.measureName)}</div><div class="card-budget"><div class="card-budget-label">2026年度 公式参照額（補正額を除く列）</div><div class="money" title="${M.money(p.budget)}">${M.compact(p.budget)}</div></div><div class="card-bottom"><span class="tiny">前年度 ${M.compact(p.previous)}</span><button class="button ${chosen ? "soft" : ""} small" data-action="choose" data-id="${p.id}" aria-label="${esc(p.title)}を${chosen ? "編集" : "政策に追加"}">${icon(chosen ? "check" : "plus", 15)}${chosen ? "選択済み・編集" : "政策に追加"}</button></div></article>`;
  }
  function historyControls() {
    return `<div class="policy-actions"><button class="button small" data-action="undo-edit" ${!undoStack.length || conflict || storageBlocked ? 'disabled' : ''}>元に戻す</button><button class="button small" data-action="redo-edit" ${!redoStack.length || conflict || storageBlocked ? 'disabled' : ''}>やり直す</button><span class="tiny">この画面を開いてからの変更を取り消せます</span></div>`;
  }
  function myPolicies() {
    if (!state.policies.length)
      return historyControls() + `<div class="empty">${icon("manifest", 36)}<h3>最初の政策をつくりましょう</h3><p>公式事業への提案も、ゼロからの独自政策も登録できます。</p><div class="policy-actions"><button class="button primary" data-action="browse-official">公式事業から選ぶ</button><button class="button" data-action="new-policy">${icon("plus", 16)}独自政策をつくる</button></div></div>`;
    return historyControls() + `<div class="catalog-meta"><span>${state.policies.length}件 / 掲載順・金額・内容はいつでも変更できます</span></div><div class="policy-grid">${state.policies
      .map((p, index) => {
        const ok = M.policyChecks(p, P);
        return `<article class="policy-card"><div class="card-top">${catTag(p.category)}<span class="tag ${p.officialId ? "blue" : "orange"}">${p.officialId ? "公式事業参照" : "独自政策"}</span><span class="tag">${M.ACTIONS[p.action]}</span></div><h3>${esc(p.title)}</h3><div class="card-department">${esc(p.area)} / ${esc(M.SCHEDULES[p.scheduleType])}<br>${Object.values(ok).every(Boolean) ? '<span class="tag green">入力項目あり・内容未検証</span>' : '<span class="tag orange">追加の説明が必要</span>'}</div><div class="card-budget"><div class="card-budget-label">任期中の提案額</div><div class="money">${M.compact(M.periodTotal(p))}</div><small class="muted">${esc(scheduleText(p, state.profile))}<br>公式参照額との差額 ${M.compact(M.periodDelta(p, P))}</small></div><div class="policy-actions policy-actions-edit"><button class="button small" data-action="move-up" data-id="${p.id}" aria-label="${esc(p.title)}の掲載順を上へ" ${index === 0 ? "disabled" : ""}>上へ</button><button class="button small" data-action="move-down" data-id="${p.id}" aria-label="${esc(p.title)}の掲載順を下へ" ${index === state.policies.length - 1 ? "disabled" : ""}>下へ</button><button class="button primary small" data-action="edit-policy" data-id="${p.id}">${icon("edit", 15)}金額・内容を編集</button><button class="button danger small" data-action="delete-policy" data-id="${p.id}">マニフェストから削除</button><button class="button quiet small" data-action="dialogue" data-id="${p.id}">対話 ${p.comments.length}</button></div></article>`;
      })
      .join("")}</div>`;
  }
  const dashboardView={query:'',tag:'',status:'all'};
  const policyTags=p=>[...new Set([...(p.tags||[]),...window.ManifelatorGeography.labels(window.ManifelatorGeography.clean(p.geography))])];
  const tagMarkup=p=>policyTags(p).map(t=>`<span class="tag blue">${esc(t)}</span>`).join(' ');
  const pendingComments=p=>p.comments.filter(c=>!c.response?.trim()).length;
  function dashboardResults() {
    const query=dashboardView.query.trim().toLowerCase();
    const ps=state.policies.filter(p=> (!query || [p.title,p.rationale,...policyTags(p)].join(' ').toLowerCase().includes(query)) &&
      (!dashboardView.tag || policyTags(p).some(t=>M.tagKey(t)===dashboardView.tag)) &&
      (dashboardView.status==='all' || (dashboardView.status==='review' ? !Object.values(M.policyChecks(p,P)).every(Boolean) : pendingComments(p)>0)));
    return `<p class="muted">${ps.length} / ${state.policies.length}政策</p>`+(ps.length ? `<div class="dashboard-policy-list">${ps.map(p=>{
      const index=state.policies.findIndex(x=>x.id===p.id),checks=M.policyChecks(p,P),missing=Object.entries(checks).filter(([,v])=>!v).map(([k])=>({cost:'積算',funding:'財源',kpi:'成果・期限',authority:'権限',rationale:'目的',risk:'リスク'}[k]));
      return `<article class="dashboard-policy" data-policy-id="${p.id}"><div class="card-top"><span class="tag">${String(index+1).padStart(2,'0')}</span>${catTag(p.category)}<span class="tag ${p.officialId?'blue':'orange'}">${p.officialId?'公式事業参照':'独自政策'}</span></div><h2>${esc(p.title)}</h2><div class="policy-tags">${tagMarkup(p) || '<span class="muted">タグ未設定</span>'}</div><p class="tiny">任期中の提案額 ${M.compact(M.periodTotal(p))} / ${esc(scheduleText(p,state.profile))}</p><div class="policy-check-summary"><span class="tag ${missing.length?'orange':'green'}">${missing.length?'要確認 '+missing.length+'項目':'記載あり・内容は未検証'}</span><span class="tag">未回答 ${pendingComments(p)}件</span></div>${missing.length?`<details><summary>不足している項目を見る</summary><p class="tiny">記載の確認：${missing.join('・')}</p></details>`:''}${budgetReferences(p).length ? `<details><summary>参照する予算ページ ${budgetReferences(p).length}件</summary>${budgetReferenceMarkup(p)}<button type="button" class="button small" data-action="budget-pages" data-budget-page="${budgetReferences(p)[0].page}">このページの関連政策を見る</button></details>` : ""}<div class="policy-actions policy-primary-actions"><button type="button" class="button primary small" data-action="edit-policy" data-id="${p.id}">内容を編集</button><button type="button" class="button small" data-action="simulation-create" data-id="${p.id}">修正案を試す</button><button type="button" class="button small" data-action="start-activity" data-id="${p.id}">議員活動へ引き継ぐ</button></div><details class="policy-management"><summary>並べ替え・関連情報・削除</summary><div class="policy-actions"><button type="button" class="button small" data-action="move-up" data-id="${p.id}" ${index===0?'disabled':''}>上へ</button><button type="button" class="button small" data-action="move-down" data-id="${p.id}" ${index===state.policies.length-1?'disabled':''}>下へ</button><button type="button" class="button small" data-action="related-policies" data-id="${p.id}">同じタグの政策 ${M.relatedPolicies(p,state.policies).length}件</button><button type="button" class="button small" data-action="dialogue" data-id="${p.id}">意見・回答を記録</button><button type="button" class="button small" data-action="registry-draft" data-id="${p.id}">公約台帳の下書きへ</button><button type="button" class="button danger small" data-action="delete-policy" data-id="${p.id}">削除</button></div></details>${M.evidenceUrls(p).length?`<details><summary>登録した公開ソース</summary>${M.evidenceUrls(p).map((url,i)=>link(url,`公開ソース ${i+1}`)).join('<br>')}</details>`:''}</article>`;
    }).join('')}</div>` : '<div class="empty"><h2>該当する政策はありません</h2><p>条件を変えるか、新しい政策を追加してください。</p></div>');
  }
  function dashboardPage() {
    const tags=new Map();state.policies.forEach(p=>policyTags(p).forEach(t=>{const key=M.tagKey(t),old=tags.get(key);tags.set(key,{label:old?.label || t,count:(old?.count || 0)+1});}));
    if(dashboardView.tag && !tags.has(dashboardView.tag))dashboardView.tag='';
    const unreviewed=state.policies.filter(p=>!Object.values(M.policyChecks(p,P)).every(Boolean)).length,unanswered=state.policies.reduce((n,p)=>n+pendingComments(p),0);
    return heading('わたしの政策','政策を編集・管理','下のボタンから政策を追加できます。')+(!state.policies.length?onboarding():'')+
      `<div class="policy-actions"><button type="button" class="button" data-action="policy-map">${icon("map",20)}政策を地図で見る</button><a class="button" href="/maps/">地図から公約を横断検索</a></div><section class="policy-add-panel" aria-labelledby="policy-add-title"><h2 id="policy-add-title">政策を追加する</h2><div class="policy-add-options"><div class="creation-choice">${icon("sources",32)}<h3>既存の事業を改善</h3><button class="button primary" data-action="browse-official">公式事業から選ぶ</button></div><div class="creation-choice">${icon("plus",32)}<h3>新しい政策を提案</h3><button class="button" data-action="new-policy">独自政策をつくる</button></div></div></section>`+
      `<div class="dashboard-summary"><div><strong>${state.policies.length}</strong><span>登録政策</span></div><div><strong>${unreviewed}</strong><span>要確認の政策</span></div><div><strong>${unanswered}</strong><span>未回答の意見</span></div><div><strong>${tags.size}</strong><span>登録タグ</span></div></div><details class="dashboard-tools"><summary>取り込み・出力などの操作</summary><div class="policy-actions dashboard-shortcuts"><a class="guide-link" href="#document-import" data-nav="document-import">インポート</a><a class="inline-link" href="#document-import" data-nav="document-import" data-import-entry="sns">SNSをインポート</a><button class="button" data-nav="requests">意見への回答を記録</button><button class="button" data-action="budget-pages">予算資料と政策</button><button class="button" data-nav="manifest">出力・共有</button></div></details><p class="tiny">この端末内の下書きです。意見・回答は管理用の記録であり、相手には送信されません。</p><section class="page-panel"><div class="toolbar dashboard-filters"><label class="searchbox">${icon('search',18)}<input id="dashboard-query" type="search" aria-label="自分の政策を検索" placeholder="政策名・本文・タグで検索" value="${esc(dashboardView.query)}"></label><select id="dashboard-tag" aria-label="タグで絞り込む"><option value="">すべてのタグ</option>${[...tags].map(([key,t])=>`<option value="${esc(key)}" ${dashboardView.tag===key?'selected':''}>${esc(t.label)}（${t.count}政策）</option>`).join('')}</select><select id="dashboard-status" aria-label="確認状況で絞り込む">${options({all:'すべての政策',review:'確認項目の不足あり',comments:'回答未記録の意見あり'},dashboardView.status)}</select><button class="button small" data-action="dashboard-reset">条件を解除</button></div>${historyControls()}<div id="dashboard-results">${dashboardResults()}</div></section>`;
  }
  function relatedDialog(id) {
    const p=state.policies.find(x=>x.id===id);if(!p)return;
    const related=M.relatedPolicies(p,state.policies);
    showSmall('同じタグの政策',`<h3>${esc(p.title)}</h3><div class="policy-tags">${tagMarkup(p)}</div><p>本人が付けたタグの一致による関連です。因果関係・同じ効果を示すものではなく、LOD公開も行いません。</p>${related.map(r=>`<article class="resource"><h3>${esc(r.title)}</h3><div class="policy-tags">${tagMarkup(r)}</div><button type="button" class="button small" data-action="related-edit" data-id="${r.id}">この政策を編集</button></article>`).join('') || '<p>同じタグの政策はありません。編集画面でタグを追加できます。</p>'}`);
  }
  function openBudgetPages(page=1) {
    const tags=new Map();state.policies.forEach(p=>(p.tags || []).forEach(t=>tags.set(M.tagKey(t),t)));
    showSmall('予算資料と自分の政策',`<p>横浜市「令和8年度 資料編（主要事業一覧）」：本文1〜60ページ、表紙・目次を含むPDF62枚。選ぶ番号は本文に印刷されたページです。</p><div class="field-row"><div class="field"><label class="label" for="budget-reference-page">資料の本文ページ</label><select id="budget-reference-page">${Array.from({length:60},(_,i)=>`<option value="${i+1}" ${page===i+1?'selected':''}>本文 ${i+1}ページ / PDF ${i+3}枚目</option>`).join('')}</select></div><div class="field"><label class="label" for="budget-reference-tag">自分の政策をタグで絞る</label><select id="budget-reference-tag"><option value="">すべてのタグ</option>${[...tags].map(([key,label])=>`<option value="${esc(key)}">${esc(label)}</option>`).join('')}</select></div></div><div id="budget-reference-results"></div><p class="tiny">自動対応は同じ表の行で事業名・令和8年度額が一致し、掲載ページが一意の場合のみです。改行等で照合できない事業は未対応です。作成者によるページ選択は、公式事業との同一性・政策の妥当性を認証しません。PDFのページ移動は閲覧ソフトにより無効な場合があります。</p>`);
    renderBudgetPage();
  }
  function renderBudgetPage() {
    const page=Number($('#budget-reference-page').value),tag=$('#budget-reference-tag').value;
    const policies=state.policies.filter(p=>budgetReferences(p).some(r=>r.page===page) && (!tag || (p.tags || []).some(t=>M.tagKey(t)===tag)));
    const projects=pageMapReady()?P.filter(p=>B.mappings[p.id]===page):[];
    $('#budget-reference-results').innerHTML=`<p>${link(budgetPageURL(page),`公式PDF：本文 ${page}ページを開く（PDF ${page+2}枚目）`)}</p><h3>このページを参照する自分の政策 ${policies.length}件</h3>${policies.map(p=>`<article class="resource"><h3>${esc(p.title)}</h3><div class="policy-tags">${tagMarkup(p)}</div><p class="tiny">${budgetReferences(p).find(r=>r.page===page).kind==='official_row_match'?'公式事業の掲載ページ（事業名・当年度額一致）':'作成者が選択した参考ページ・対応未検証'}</p><button type="button" class="button small" data-action="related-edit" data-id="${p.id}" ${$("#editor-dialog").open?"disabled":""}>政策を編集</button></article>`).join('') || '<p>該当する政策はありません。編集画面の参考ページから登録できます。</p>'}<h3>掲載ページを照合できた公式事業 ${projects.length}件</h3>${projects.map(p=>`<article class="resource"><h3>${esc(p.title)}</h3><span class="tag">${esc(p.department)}</span><button type="button" class="button small" data-action="budget-reference-choose" data-id="${p.id}" ${$("#editor-dialog").open?"disabled":""}>公式事業から政策を作成・編集</button></article>`).join('') || `<p>${pageMapReady()?'このページで照合できた事業はありません。公式PDFで確認してください。':'対応表を利用できません。公式PDFで確認してください。'}</p>`}`;
  }
  function requestsPage() {
    const answered = Object.keys(state.responses).length;
    return (
      heading(
        "CITIZEN REQUIREMENTS",
        "寄せられた意見を管理",
        "受け取った意見を登録し、回答記録や対応政策を整理します。",
        `<button class="button primary" data-action="new-request">${icon("plus", 17)}受け取った意見を登録</button><a class="guide-link" href="#dashboard" data-nav="dashboard">政策をつくる</a>`,
      ) +
      `<div class="note" style="margin-bottom:24px">面談・メール・外部フォームなどで受け取った意見を手動登録します。記録はこの端末に保存され、回答は相手へ送信されません。氏名・連絡先は記入しないでください。</div><div class="workspace-grid"><section><div class="section-row"><h2>登録した意見・回答記録</h2><span class="muted">${answered} / ${allRequests().length} 件</span></div>${state.requests
        .map((r) => {
          const a = state.responses[r.id];
          return `<article class="request-card"><header><div><span class="tag">${esc(r.category)}</span><h3 style="margin-top:12px">${esc(r.title)}</h3></div><button class="button small" data-action="answer" data-id="${r.id}">${a ? "回答記録を編集" : "回答を記録"}</button></header><p>${esc(r.detail)}</p><div class="request-meta">確認条件：${esc(r.criterion)}</div><small class="muted">${esc(r.origin)} / 受付番号 ${esc(r.receiptId||r.id)} / ${esc(r.receivedAt||"日時未記録")} / ${esc(r.channel||"経路未記録")} / ${esc(a?.workflow||"未読")}</small>${
            a
              ? `<div class="response-box"><span class="tag blue">${esc(a.stance)}</span><p>${esc(a.reason || "理由は未記入です。")}</p><div class="policy-actions">${
                  a.policyIds
                    .map((id) => {
                      const p = state.policies.find((p) => p.id === id);
                      return p
                        ? `<button class="inline-link" data-action="edit-policy" data-id="${p.id}">${icon("manifest", 14)} ${esc(p.title)}</button>`
                        : "";
                    })
                    .join("") ||
                  '<small class="muted">対応政策はまだひも付いていません。</small>'
                }</div></div>`
              : ""
          }</article>`;
        })
        .join("")}${!state.requests.length?'<p class="muted">登録した意見はありません。「受け取った意見を登録」から追加できます。</p>':''}<details class="request-examples"><summary>操作練習用の提案例（実際の市民意見ではありません）</summary>${M.REQUESTS
        .map((r) => {
          const a = state.responses[r.id];
          return `<article class="request-card"><header><div><span class="tag">${esc(r.category)}</span><h3 style="margin-top:12px">${esc(r.title)}</h3></div><button class="button small" data-action="answer" data-id="${r.id}">${a ? "回答記録を編集" : "回答を記録"}</button></header><p>${esc(r.detail)}</p><div class="request-meta">確認条件：${esc(r.criterion)}</div><small class="muted">${esc(r.origin)} / 受付番号 ${esc(r.receiptId||r.id)} / ${esc(r.receivedAt||"日時未記録")} / ${esc(r.channel||"経路未記録")} / ${esc(a?.workflow||"未読")}</small>${
            a
              ? `<div class="response-box"><span class="tag blue">${esc(a.stance)}</span><p>${esc(a.reason || "理由は未記入です。")}</p><div class="policy-actions">${
                  a.policyIds
                    .map((id) => {
                      const p = state.policies.find((p) => p.id === id);
                      return p
                        ? `<button class="inline-link" data-action="edit-policy" data-id="${p.id}">${icon("manifest", 14)} ${esc(p.title)}</button>`
                        : "";
                    })
                    .join("") ||
                  '<small class="muted">対応政策はまだひも付いていません。</small>'
                }</div></div>`
              : ""
          }</article>`;
        })
        .join("")}</details></section>${summaryPanel()}</div>`
    );
  }
  const matrixView={policyPage:1,tagPage:1};
  function tagMatrixMarkup() {
    const tags=new Map();state.policies.forEach(p=>(p.tags || []).forEach(t=>{
      const key=M.tagKey(t),previous=tags.get(key);tags.set(key,{key,label:previous?.label || t,count:(previous?.count || 0)+1});
    }));
    const ordered=[...tags.values()].sort((a,b)=>b.count-a.count || a.key.localeCompare(b.key,'ja'));
    const policyPages=Math.max(1,Math.ceil(state.policies.length/20)),tagPages=Math.max(1,Math.ceil(ordered.length/12));
    matrixView.policyPage=Math.min(policyPages,Math.max(1,matrixView.policyPage));matrixView.tagPage=Math.min(tagPages,Math.max(1,matrixView.tagPage));
    const ps=state.policies.slice((matrixView.policyPage-1)*20,matrixView.policyPage*20),shown=ordered.slice((matrixView.tagPage-1)*12,matrixView.tagPage*12);
    const controls=`<div class="field-row"><div class="field"><label class="label" for="matrix-policy-page">表示する政策（掲載順・20件ずつ）</label><select id="matrix-policy-page">${Array.from({length:policyPages},(_,i)=>`<option value="${i+1}" ${matrixView.policyPage===i+1?'selected':''}>${i+1} / ${policyPages}</option>`).join('')}</select></div><div class="field"><label class="label" for="matrix-tag-page">表示するタグ（使用政策数順・12件ずつ）</label><select id="matrix-tag-page" ${ordered.length?'':'disabled'}>${Array.from({length:tagPages},(_,i)=>`<option value="${i+1}" ${matrixView.tagPage===i+1?'selected':''}>${i+1} / ${tagPages}</option>`).join('')}</select></div></div>`;
    return `<p>タグ ${ordered.length}種類 / 政策 ${state.policies.length}件。タグ名を押すと、該当政策を管理画面で絞り込みます。</p>${controls}${!ordered.length?'<p class="note">タグはまだありません。政策の編集画面で追加できます。</p>':''}<div class="table-scroll" tabindex="0" role="region" aria-label="政策とタグの対応表。横にスクロールできます"><table class="tag-matrix"><caption>本人が付けたタグと政策の対応。関連性の強さ・効果・優先順位を示すものではありません。</caption><thead><tr><th scope="col">政策</th>${shown.map(t=>`<th scope="col"><button type="button" class="inline-link matrix-tag-link" data-action="matrix-tag" data-tag="${esc(t.key)}">${esc(t.label)}<br><small>${t.count}政策</small></button></th>`).join('')}<th scope="col">予算資料への参照</th></tr></thead><tbody>${ps.map(p=>{
      const keys=new Set((p.tags || []).map(M.tagKey)),refs=budgetReferences(p);
      return `<tr data-matrix-policy="${p.id}"><th scope="row"><button type="button" class="inline-link" data-action="edit-policy" data-id="${p.id}">${esc(p.title)}</button></th>${shown.map(t=>`<td class="matrix-cell"><span class="${keys.has(t.key)?'matrix-present':'matrix-absent'}">${keys.has(t.key)?'あり':'なし'}</span></td>`).join('')}<td>${refs.length?`${refs.length}ページ<br><button type="button" class="inline-link" data-action="budget-pages" data-budget-page="${refs[0].page}">参照ページを見る</button>`:'未登録'}</td></tr>`;
    }).join('')}</tbody></table></div><p class="tiny">すべての政策・タグをページ切替で確認できます。タグが多いことは政策が優れていることを意味しません。参考ページの手動登録は対応未検証です。</p>`;
  }
  let visualMetric='budget';
  function insightInfographics(c) {
    const counts=visualMetric==='count';
    const groups=Object.keys(M.CATEGORIES).map(id=>{
      const ps=state.policies.filter(p=>p.category===Number(id));
      return {id:Number(id),count:ps.length,value:counts?ps.length:M.calc(ps,P).total.proposed};
    }).filter(g=>g.value>0).sort((a,b)=>b.value-a.value);
    const sum=groups.reduce((a,g)=>a+g.value,0),fmt=n=>counts?`${n}件`:M.compact(n);
    let offset=0;
    const arcs=groups.map(g=>{const share=g.value/sum*100,arc=`<circle cx="120" cy="120" r="88" fill="none" stroke="${palette[g.id]}" stroke-width="28" pathLength="100" stroke-dasharray="${share} ${100-share}" stroke-dashoffset="${-offset}" transform="rotate(-90 120 120)"><title>${esc(M.CATEGORIES[g.id])}：${esc(fmt(g.value))}</title></circle>`;offset+=share;return arc;}).join('');
    const covered=Math.max(0,c.total.increase-c.total.gap),pct=c.total.increase?covered/c.total.increase*100:0;
    const maximum=Math.max(...c.years.map(y=>y.proposed),1);
    const years=c.years.map((y,i)=>`<div class="viz-year" data-year-value="${y.proposed}"><strong>${M.compact(y.proposed)}</strong><div class="viz-column-space"><div class="viz-year-column" style="--year-share:${y.proposed/maximum*100}%;height:${y.proposed/maximum*100}%" aria-hidden="true"></div></div><b>${state.profile.startYear+i}年度</b><span>${y.active}政策${y.unknown?` / 未積算 ${y.unknown}`:''}</span><small>未充当 ${M.compact(y.gap)}</small></div>`).join('');
    const checks=['cost','funding','kpi','authority'];
    const checkNames=['積算','追加財源','成果・期限','実施権限'];
    const checkCounts=checks.map(k=>state.policies.filter(p=>M.policyChecks(p,P)[k]).length);
    return `<section class="viz-overview" aria-label="政策の全体像"><div><span class="eyebrow">POLICY OVERVIEW</span><h2>政策の全体像</h2><p>公式事業を参照した提案 <strong>${state.policies.filter(p=>p.officialId).length}件</strong> / 独自政策 <strong>${state.policies.filter(p=>!p.officialId).length}件</strong></p></div><div class="viz-cost-status"><span><strong>${c.count-c.uncosted}</strong>件<br>積算済み</span><span><strong>${c.uncosted}</strong>件<br>未積算・時期未定</span></div></section>
      <div class="viz-grid"><section class="page-panel viz-panel"><div class="section-row"><h2>${counts?'分野別の政策数':'分野別の提案額'}</h2><div class="segmented viz-switch" role="group" aria-label="分野別グラフの集計方法"><button type="button" data-action="visual-metric" data-metric="budget" aria-pressed="${!counts}" class="${!counts?'active':''}">提案額</button><button type="button" data-action="visual-metric" data-metric="count" aria-pressed="${counts}" class="${counts?'active':''}">政策数</button></div></div><p class="tiny">${counts?'未積算の政策も1件として数えます。':'4年間に計上した金額の構成。未積算の年度は含めません。'}分野名を押すと政策を確認できます。</p><div class="viz-composition"><svg viewBox="0 0 240 240" role="img" aria-label="${counts?'政策数':'提案額'}の分野別構成。合計${esc(fmt(sum))}"><circle cx="120" cy="120" r="88" fill="none" stroke="#e1e6ef" stroke-width="28"/>${arcs}<text x="120" y="112" text-anchor="middle" class="viz-ring-label">${counts?'政策数':'4年間の提案額'}</text><text x="120" y="144" text-anchor="middle" class="viz-ring-value">${esc(fmt(sum))}</text></svg><div class="viz-legend">${groups.map(g=>`<button type="button" class="viz-legend-item" data-action="visual-category" data-category-id="${g.id}" data-value="${g.value}"><i style="background:${palette[g.id]}" aria-hidden="true"></i><span>${esc(M.CATEGORIES[g.id])}<small>${g.count}政策 / ${Math.round(g.value/sum*100)}%</small></span><strong>${fmt(g.value)}</strong></button>`).join('')||'<p>積算済みの金額がありません。「政策数」に切り替えると分野の構成を確認できます。</p>'}</div></div><p class="tiny">図の大きさは件数・金額の割合です。政策の重要度や効果の評価ではありません。</p></section>
      <section class="page-panel viz-panel"><h2>追加財源の充当状況</h2><p class="tiny">増額分に対する財源案。政策ごとの不足を合計し、他の政策の余剰とは相殺しません。</p><div class="viz-fund-amount"><span>追加で必要な金額</span><strong>${M.compact(c.total.increase)}</strong></div><div class="viz-fund-track ${c.total.increase===0?'is-zero':''}" role="img" aria-label="計画上の充当${M.money(covered)}、未充当${M.money(c.total.gap)}" data-covered="${covered}" data-gap="${c.total.gap}"><span style="width:${pct}%"></span></div><div class="viz-fund-key"><span><i class="viz-dot covered"></i>計画上の充当<strong>${M.compact(covered)}</strong></span><span><i class="viz-dot gap"></i>未充当<strong>${M.compact(c.total.gap)}</strong></span></div>${c.total.increase===0?'<p class="note">積算済みの政策には増額分がありません。</p>':''}${c.total.over?`<p class="note warning">別に過大計上の財源案が ${M.compact(c.total.over)} あります。</p>`:''}<p class="tiny">財源案の記載は、資金の確保を意味しません。未積算の政策の不足は未算定です。</p></section></div>
      <section class="page-panel viz-panel"><h2>任期4年間の年度別計画</h2><p class="tiny">棒の高さは年度ごとの提案額。同じ尺度で4年間を比較します。</p><div class="viz-years" aria-label="年度別の提案額">${years}</div><p class="tiny">未積算は0円として扱いません。時期未定 ${c.unscheduled}件は年度別の図に含めていません。将来の公式予算を予測したものではありません。</p></section>
      <section class="page-panel viz-panel"><h2>記載状況を確認する</h2><p class="tiny">入力の有無を整理した図です。実現性の点数や認証ではありません。</p><div class="viz-checks">${checks.map((k,i)=>`<div><b>${checkNames[i]}</b><div class="viz-check-track"><span style="width:${checkCounts[i]/c.count*100}%"></span></div><strong>${checkCounts[i]} / ${c.count}件</strong><small>要確認 ${c.count-checkCounts[i]}件</small></div>`).join('')}</div></section>${policyNetwork()}`;
  }
  function policyNetwork() {
    const counts=new Map();state.policies.forEach(p=>(p.tags||[]).forEach(t=>{const key=M.tagKey(t),old=counts.get(key);counts.set(key,{key,label:old?.label||t,count:(old?.count||0)+1});}));
    const tags=[...counts.values()].filter(t=>t.count>1).sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key,'ja')).slice(0,6);
    if(!tags.length)return `<section class="page-panel viz-panel"><h2>タグでつながる政策</h2><p>同じタグが付いた政策が2件以上あると、つながりを図で表示します。</p><p class="tiny">政策の編集画面で、共通するテーマをタグとして登録できます。</p></section>`;
    const policies=state.policies.filter(p=>(p.tags||[]).some(t=>tags.some(tag=>tag.key===M.tagKey(t)))).slice(0,8);
    const height=Math.max(tags.length,policies.length)*64+28;
    const edge=tags.map((t,i)=>policies.map((p,j)=>(p.tags||[]).some(tag=>M.tagKey(tag)===t.key)?`<path d="M 240 ${i*64+40} C 340 ${i*64+40}, 340 ${j*64+40}, 440 ${j*64+40}" fill="none" stroke="#b8c8e9" stroke-width="2"/>`:'').join('')).join('');
    const node=(label,x,y,attributes,kind)=>`<a ${attributes}><rect x="${x}" y="${y}" width="${kind==='tag'?210:310}" height="44" rx="10" fill="${kind==='tag'?'#edf2ff':'#fff'}" stroke="#b8c8e9"/><text x="${x+12}" y="${y+28}" font-size="16" fill="#172b4d">${esc(Array.from(label).slice(0,kind==='tag'?12:17).join(''))}${Array.from(label).length>(kind==='tag'?12:17)?'…':''}</text><title>${esc(label)}</title></a>`;
    return `<section class="page-panel viz-panel"><h2>タグでつながる政策</h2><p class="tiny">左は共通タグ、右は政策。線は同じタグを持つ関係です。タグを押すと絞り込み、政策を押すと編集できます。</p><div class="viz-network-scroll" tabindex="0" role="region" aria-label="タグと政策のつながり図。横にスクロールできます"><svg viewBox="0 0 780 ${height}" role="group" aria-label="共通タグと政策のつながり">${edge}${tags.map((t,i)=>node(t.label,30,i*64+18,`href="#dashboard" data-action="matrix-tag" data-tag="${esc(t.key)}"`,'tag')).join('')}${policies.map((p,j)=>node(p.title,440,j*64+18,`href="#insights" data-action="edit-policy" data-id="${p.id}"`,'policy')).join('')}</svg></div><p class="tiny">共通タグは最大6種類、政策は最大8件を表示。全件は下の対応表で確認できます。線は効果・因果関係・関連性の強さを示しません。</p></section>`;
  }
  function openVisualCategory(id) {
    const ps=state.policies.filter(p=>p.category===Number(id));if(!ps.length)return;
    showSmall(esc(M.CATEGORIES[id]),`<p>この分野の政策 ${ps.length}件。政策名を押すと編集できます。</p><div class="viz-legend">${ps.map(p=>`<button type="button" class="video-lesson" data-action="visual-edit" data-id="${p.id}"><span>${esc(p.title)}</span><span>${M.isUncosted(p)?'未積算・時期未定':M.compact(M.periodTotal(p))}</span></button>`).join('')}</div>`);
  }

  function insightsPage() {
    const c = M.calc(state.policies, P);
    const groups = Object.keys(M.CATEGORIES)
      .map((id) => ({
        id: Number(id),
        budget: M.calc(state.policies.filter(p=>p.category===Number(id)),P).total.proposed,
      }))
      .filter((g) => g.budget);
    const funds = Object.keys(M.FUNDS).map((k) => ({
      key: k,
      value: state.policies.reduce(
        (s, p) => s + p.funding[k] * M.activeYearCount(p),
        0,
      ),
    }));
    const fcolors = ["#3157d8", "#19857d", "#a37bc7", "#d7a039", "#c96b60"];
    return (
      heading(
        "POLICY VISUALIZATION",
        "政策を見直す",
        "政策のつながりや分野・年度・財源を確認します。",
      ) +
      (K?.markup()||'') + stats() +
      (c.count ? insightInfographics(c) : "") +
      (state.policies.length ? `<details class="page-panel viz-details"><summary>タグと政策の対応表（全件）</summary><div id="tag-matrix">${tagMatrixMarkup()}</div></details>` : '') +
      (!c.count
        ? `<div class="empty"><h3>政策を追加するとグラフが表示されます</h3><button class="button primary" data-nav="explore">公式事業から政策をつくる</button></div>`
        : `<details class="page-panel viz-details"><summary>金額・年度の集計表と政策ごとの確認事項</summary><div class="two-col"><section class="page-panel"><h2>分野別の提案額</h2><p class="muted">任期中の積算済み年度の提案額。未積算の年度は含みません。</p>${groups.map(g => `<div class="bar-row"><div class="bar-label"><span>${esc(M.CATEGORIES[g.id])}</span><strong>${M.compact(g.budget)}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${c.total.proposed ? g.budget / c.total.proposed * 100 : 0}%;background:${palette[g.id]}"></div></div></div>`).join("") || '<p class="muted">積算済みの政策はありません。</p>'}</section><section class="page-panel"><h2>追加財源の構成案</h2><p class="muted" style="font-size:13px">公式参照額からの増額分に対する、各計上年度の財源案の任期中合計。</p><div class="stacked" aria-hidden="true">${funds.map((f, i) => `<div style="background:${fcolors[i]};width:${c.total.funds ? (f.value / c.total.funds) * 100 : 0}%"></div>`).join("")}</div>${funds.map((f, i) => `<div class="summary-row"><span><i class="swatch" style="background:${fcolors[i]}"></i>${M.FUNDS[f.key]}</span><strong>${M.compact(f.value)}</strong></div>`).join("")}<div class="rule"></div><div class="summary-row"><span>政策ごとの未充当額合計</span><strong style="color:${c.total.gap ? "var(--red)" : "var(--green)"}">${M.compact(c.total.gap)}</strong></div>${c.total.over ? `<div class="note warning">必要額を超える財源が ${M.compact(c.total.over)} あります。他の政策の不足とは相殺していません。</div>` : ""}</section></div><section class="page-panel"><h2>任期4年間の年度別計画</h2><div class="table-scroll"><table><thead><tr><th>年度</th><th class="right">提案額</th><th class="right">増額分</th><th class="right">削減分</th><th class="right">未充当</th></tr></thead><tbody>${c.years.map((y, i) => `<tr><td>${state.profile.startYear + i}年度 <small class="muted">${i + 1}年目</small></td><td class="right">${M.compact(y.proposed)}${y.unknown ? " *" : ""}</td><td class="right">${M.compact(y.increase)}</td><td class="right">${M.compact(y.savings)}</td><td class="right">${M.compact(y.gap)}</td></tr>`).join("")}</tbody></table></div><p class="tiny" style="margin-top:12px">${c.uncosted ? "* 未積算の政策を含む年度です。金額は積算済みの政策のみ。 " : ""}横浜市の公式2026年度予算は1年度分の比較基準です。単年度・毎年度継続・年度別の選択に従って提案額を計上し、将来の公式予算は予測しません。</p>${c.unscheduled ? `<div class="note warning" style="margin-bottom:10px">時期・金額未定の政策が ${c.unscheduled}件あります。年度別合計には含めていません。</div>` : ""}<div class="note warning">事業間の包含・重複は未調整です。削減分は自動で自由財源になりません。契約・用途制限・人件費等の確認が必要です。市債の利息・償還、物価変動、終了後の維持費は計算に含みません。</div>${c.years.some((y) => y.reallocation > y.savings) ? '<div class="note warning" style="margin-top:10px">「他事業の見直し」の財源案が、登録済み政策の削減額を超える年度があります。外部事業を含む具体的な根拠を確認してください。</div>' : ""}</section><section class="page-panel"><h2>政策ごとの確認事項</h2><div class="table-scroll"><table><thead><tr><th>政策</th><th>積算</th><th>追加財源の記載</th><th>KPI・期限</th><th>権限の自己申告</th></tr></thead><tbody>${state.policies
            .map((p) => {
              const ck = M.policyChecks(p, P);
              return `<tr><td class="wrap-cell"><button class="inline-link" data-action="edit-policy" data-id="${p.id}">${esc(p.title)}</button></td>${["cost", "funding", "kpi", "authority"].map((k) => `<td><span class="tag ${ck[k] ? "green" : "orange"}">${ck[k] ? "記載あり" : "要確認"}</span></td>`).join("")}</tr>`;
            })
            .join(
              "",
            )}</tbody></table></div><small class="muted">記載の有無を確認する機能です。財源の確保や政策実現性を認証しません。</small></section></details>`)
    );
  }
  function snsSourceMarkup(source, expanded = false) {
    if (!source) return "";
    return `<details class="sns-source" ${expanded ? "open" : ""}><summary>SNS分析からの政策の種（本人が取込確認・分析内容は未検証）</summary><dl class="definition">${[["statement","本人が明示した課題・目標"],["experience","本人の体験・活動"],["interpretation","AIの解釈"],["proposal","政策案"],["unknowns","追加確認事項"]].map(([k,l])=>`<dt>${l}</dt><dd>${esc(source[k]||"未記入")}</dd>`).join("")}</dl>${source.evidence.map(e=>`<p>${e.url?link(e.url,"根拠の投稿"):"投稿URL未登録"} / ${esc(e.date||"日付未登録")}<br>${esc(e.quote)}</p>`).join("")}</details>`;
  }
  const budgetVisible = () => state.outputOptions.showBudget;
  function visualizationControls(s=state){
    return `<details class="manifest-viz-options"><summary>マニフェストに載せる図を選ぶ</summary><p>表示したい種類にチェックします。複数選べます。印刷・PDF・全体の画像出力にも適用します。</p>${Object.entries(V.TYPES).map(([id,label])=>`<label class="checkbox-row"><input type="checkbox" data-visualization="${id}" ${s.outputOptions.visualizations?.[id]?'checked':''} ${V.FINANCIAL.has(id)&&!s.outputOptions.showBudget?'disabled':''}>${esc(label)}</label>`).join('')}<p class="tiny">金額の図は「予算額を表示する」がオンのときだけ掲載します。文字の頻度や図の大きさは、政策の重要度・効果・評価ではありません。</p></details>`;
  }
  function visualizationImageSections(s){
    return V.selected(s,P,M).map(c=>({label:'マニフェスト / 可視化',title:c.title,blocks:[{visualization:c},{label:'集計の範囲',text:c.note},...c.rows.map((r,i)=>({label:(c.kind==='histogram'?`${i+1}：`:'')+r.label,text:c.money?M.money(r.value):`${r.value}件${c.kind==='cloud'?'の政策に出現':''}`}))]}));
  }
  function timingText(p, profile) {
    if(p.scheduleType === 'undecided') return '実施時期未定';
    if(p.scheduleType !== 'phased') return scheduleText(p,profile);
    return M.yearAmounts(p).map((amount,i)=>amount === undefined ? null : `${profile.startYear+i}年度`).filter(Boolean).join(' / ') || '実施年度未設定';
  }
  function outputState(){
    const id=window.ManifelatorWorkflow?.policyId;
    if(!id||!['manifest','open-data'].includes(route)||!state.policies.some(p=>p.id===id))return state;
    const s=structuredClone(state);s.policies=s.policies.filter(p=>p.id===id);
    s.outputScoped=true;
    s.responses=Object.fromEntries(Object.entries(s.responses).filter(([,r])=>(r.policyIds||[]).includes(id)));
    return s;
  }
  function docMarkup(s = outputState(), snapshotLabel = '') {
    const c=M.calc(s.policies,P), show=budgetVisible() && s.outputOptions.showBudget;
    const budgetFields=(p,official)=>`<dt>任期中提案額</dt><dd>${M.money(M.periodTotal(p))}</dd><dt>年度別事業費</dt><dd>${esc(yearlyBudgetText(p,s.profile))}</dd><dt>公式参照額</dt><dd>${official ? M.money(official.budget)+' / 2026年度の1年度分 / '+esc(official.title) : '独自政策のため公式参照額なし。'}</dd><dt>追加財源</dt><dd>${Object.keys(M.FUNDS).filter(k=>p.funding[k]).map(k=>`${M.FUNDS[k]}：${M.money(p.funding[k])}/計上年度`).join('、') || '記載なし'}<br>${esc(p.fundingNote || '財源の根拠・条件は未記入。')}</dd>`;
    return `<article class="document"><header class="document-heading"><div class="eyebrow">MANIFEST SIMULATOR / ${esc(municipality.editionCode)}</div><h1>${esc(M.manifestTitle(s.profile))}</h1><div class="document-meta"><span>${esc(municipality.editionLabel)}</span><span>作成者：${esc(s.profile.name || '未設定')}</span><span>対象：${s.profile.startYear}–${s.profile.startYear+3}年度</span><span>本人未認証</span><span>${esc(snapshotLabel || '下書き・未公開')}</span></div></header>${s.profile.vision ? `<p class="lead">${esc(s.profile.vision)}</p>` : '<p class="muted">作成者設定で、このマニフェストが目指す姿を記入できます。</p>'}
      <div class="note"><strong>${s.policies.length}政策${show ? ` / 任期中の提案額 ${M.compact(c.total.proposed)} / 追加財源未充当 ${M.compact(c.total.gap)}` : ' / 予算額を非表示'}</strong><br>${show ? (c.uncosted ? `未積算・時期未定 ${c.uncosted}件を除く。 ` : '')+'作成者による提案値。事業間の包含・重複は未調整です。' : '金額を示していないことは、費用が不要・財源が確保済みであることを意味しません。'}市の予算案・公式決定ではありません。</div>
      ${V.markup({...s,outputOptions:{...s.outputOptions,showBudget:show}},P,M)}${s.policies.map((p,i)=>{
        const official=P.find(x=>x.id===p.officialId), reqs=[...M.REQUESTS,...s.requests].filter(r=>s.responses[r.id]?.policyIds.includes(p.id));
        return `<section class="document-policy" data-document-policy="${p.id}" tabindex="-1"><div class="card-top"><div class="policy-origin-tags">${official ? '<span class="tag blue">公式事業参照</span>' : '<span class="tag orange">独自政策</span>'}${catTag(p.category)}</div><span class="tag">${M.ACTIONS[p.action]}</span></div><h3>${String(i+1).padStart(2,'0')}　${esc(p.title)}</h3><p>${esc(p.rationale || '政策の目的・理由は未記入です。')}</p>${snsSourceMarkup(p.snsSource,true)}${I.provenance(p.documentSources,true)}${(p.tags || []).length ? `<div class="policy-tags">${tagMarkup(p)}</div>` : ""}${M.relatedPolicies(p,s.policies).length ? `<p class="document-related">同じタグの政策：${M.relatedPolicies(p,s.policies).map(r=>`<button type="button" class="inline-link" data-action="document-policy" data-id="${r.id}">${esc(r.title)}</button>`).join(" / ")}</p>` : ""}<dl class="definition"><dt>政策区分</dt><dd>${official ? '横浜市公式事業を参照した提案' : '独自政策（公式事業との対応なし）'}</dd><dt>実施計画</dt><dd>${esc(show ? M.SCHEDULES[p.scheduleType]+"（"+timingText(p,s.profile)+"）" : timingText(p,s.profile))}</dd>${show ? budgetFields(p,official) : ''}<dt>対象</dt><dd>${esc(p.area)} / ${esc(p.target || '対象者未記入')}</dd><dt>成果・期限</dt><dd>${esc(p.kpi || '未記入')} / ${esc(p.deadline || '期限未設定')}</dd><dt>実施権限</dt><dd>${esc(p.authority)}（作成者の自己申告・未検証）</dd><dt>条件・リスク</dt><dd>${esc(p.risks || '未記入')}</dd>${M.evidenceUrls(p).length ? `<dt>候補者・政党等の公開ソース</dt><dd>${M.evidenceUrls(p).map((url,index)=>link(url,`公開ソース ${index+1}`)).join('<br>')}</dd>` : ''}${reqs.length ? `<dt>市民の提案</dt><dd>${reqs.map(r=>esc(r.title)+'：'+esc(s.responses[r.id].stance)).join('<br>')}</dd>` : ''}${budgetReferences(p).length ? `<dt>予算資料の参照</dt><dd>${budgetReferenceMarkup(p)}</dd>` : ""}</dl>${official ? `<small class="muted">公式出典：${link(meta.url,'横浜市 主要事業CSV')}（原本 ${official.sourceRow}行目）</small>` : ''}</section>`;
      }).join('') || '<div class="empty"><h3>政策はまだ登録されていません</h3><p>「公式事業から政策をつくる」で事業を選ぶか、独自政策を追加してください。</p></div>'}
      ${s.outputOptions.showMap?`<section class="document-policy"><h3>政策の場所</h3>${window.ManifelatorGeography.svg(s.policies)}</section>`:""}<section class="document-policy"><h3>意見への回答記録</h3>${[...M.REQUESTS,...s.requests].filter(r=>s.responses[r.id]).map(r=>`<p><strong>${esc(r.title)}</strong><br>${esc(s.responses[r.id].stance)}：${esc(s.responses[r.id].reason || '理由未記入')}</p>`).join('') || '<p class="muted">回答はまだありません。</p>'}</section><div class="note">提案部分の利用条件：${esc(M.LICENSES[s.license].name)}<br>参照データ：横浜市「令和8年度予算 資料編（主要事業一覧）」／取得 ${esc(meta.retrievedAt.slice(0,10))}。公式値と作成者の提案は区別してください。<br>行政の認定・候補者の推薦・実現性の保証ではありません。端末内の保存版は電子署名付き証明書ではありません。</div></article>`;
  }
  function manifestPage() {
    return (
      heading(
        "YOUR MANIFESTO",
        "出力・共有",
        "目的と対象を選び、内容を確認して出力します。掲載申請は別の確認操作です。",
        `<button class="button" data-action="profile">${icon("edit", 16)}表紙を編集</button><button class="button primary" data-action="freeze">${icon("clock", 16)}原案全体の版を保存</button>`,
      ) +
      `<div class="workspace-grid"><section>${docMarkup()}</section><aside><div class="page-panel"><h2>書き出し</h2><button type="button" class="button wide" data-action="manifest-ai" ${state.policies.length?"":"disabled"}>AIに渡す・図解する</button><p class="tiny">NotebookLMなどへ渡す政策資料と目的別プロンプトを作れます。</p><details open><summary>出力前の確認</summary><p>作成者：${esc(state.profile.name||"未設定")}</p><p>政策 ${state.policies.length}件 / 未積算 ${state.policies.filter(p=>M.periodTotal(p)===null).length}件</p><p>利用条件：${esc(state.license)}。氏名・連絡先・公開してはいけない引用がないか本文を確認してください。</p></details><label class="checkbox-row"><input id="output-map" type="checkbox" ${state.outputOptions.showMap?"checked":""}>政策の地図を掲載する</label><p class="tiny">印刷・PDFの地図表示を切り替えます。登録した位置と本文の住所は保持します。画像素材のPNGには地図を含みません。</p><label class="checkbox-row"><input id="output-budget" type="checkbox" ${budgetVisible() ? "checked" : ""}>予算額を表示する</label><p class="tiny">印刷・画像・政策データに適用します。編集用の金額と復元用バックアップは保持します。本文・引用内の金額や出典リンク先は自動で隠しません。</p>${visualizationControls()}<div class="field"><label class="label" for="license-select">提案部分の利用条件</label><select id="license-select">${options(Object.fromEntries(Object.entries(M.LICENSES).map(([k, v]) => [k, v.name])), state.license)}</select><small>公式データの利用条件は別途適用されます。自分が権利を持つ文章だけを対象にしてください。</small></div><button class="button wide" data-action="image-open" ${state.policies.length ? "" : "disabled"}>画像素材として出力（PNG）</button><button class="button wide" style="margin-top:9px" data-action="policy-share-open" ${state.policies.length ? "" : "disabled"}>政策を文章で送る</button><button class="button primary wide" style="margin-top:9px" data-action="print">印刷 / PDFとして保存</button><details class="technical-export"><summary>${icon("download",20)}データ・LODで出力</summary><button class="button wide" data-action="export-json" style="margin-top:9px">${icon("download", 16)}政策JSON（他のツールへ）</button><button class="button wide" data-action="export-csv" style="margin-top:9px">${icon("download", 16)}政策CSV（分析用）</button><button class="button wide" data-action="export-ld" style="margin-top:9px">政策JSON-LD（手元保存用）</button><a class="button wide" style="margin-top:9px" href="#open-data" data-nav="open-data">LOD向けに出力（JSON-LD・Turtle・CSV）</a></details><p class="tiny" style="margin-top:14px">Web公開は自動では行いません。</p><details><summary>政策データとLODの違い</summary><p>政策JSON・JSON-LDは手元保存用です。同じタグで政策を関連付けますが、意味の同一性や因果関係は未検証です。</p><a href="#open-data" data-nav="open-data">公開用データを整える</a></details></div><div class="page-panel"><h2>保存した版 <span class="tag">端末内</span></h2>${
        state.snapshots.length
          ? state.snapshots
              .slice()
              .reverse()
              .map(
                (v, i) =>
                  `<div style="padding:12px 0;border-bottom:1px solid var(--line)"><strong style="font-size:13px">${esc(v.label)}</strong><small class="muted" style="display:block">${dateText(v.at)} / ${v.workspace.policies.length}政策</small><button class="text-button" data-action="view-snapshot" data-id="${v.id}">保存時の内容を確認</button><button class="text-button" data-action="export-snapshot" data-id="${v.id}">この版のJSONを保存</button></div>`,
              )
              .join("")
          : '<p class="muted" style="font-size:13px">節目の案を最大20版保存できます。上書きせず、変更前の内容を残します。</p>'
      }</div><div class="page-panel"><h2>変更履歴</h2><ul class="timeline">${
        state.history
          .slice(0, 8)
          .map(
            (h) => `<li>${esc(h.message)}<small>${dateText(h.at)}</small></li>`,
          )
          .join("") || "<li>まだ変更はありません。</li>"
      }</ul></div></aside></div>`
    );
  }
  let imageJob = null, imageURL = null;
  function releaseImageOutput() {
    if(imageURL) URL.revokeObjectURL(imageURL);
    imageURL=null;
    const linkBox=$('#image-download');if(linkBox)linkBox.replaceChildren();
  }
  function imageSections(s, scope, selected) {
    const show=s.outputOptions.showBudget, sections=[];
    const block=(label,text)=>({label,text:String(text || '未記入')});
    if(scope==='visualizations') {
      const charts=visualizationImageSections(s);
      if(!charts.length)throw Error('マニフェストで表示する図を選んでください。金額の図には予算表示も必要です。');
      return charts;
    }
    if(scope === 'chart') {
      const sum=M.calc(s.policies,P),total=show ? sum.total.proposed : s.policies.length;
      const groups=Object.keys(M.CATEGORIES).map(id=>{
        const ps=s.policies.filter(p=>p.category===Number(id));
        const value=show ? ps.reduce((n,p)=>n+(M.periodTotal(p) || 0),0) : ps.length;
        return {chart:true,label:M.CATEGORIES[id],value:show ? (ps.some(p=>M.periodTotal(p)!==null) ? M.compact(value) : '未積算') : `${value}件`,ratio:total ? value/total : 0,count:ps.length};
      }).filter(g=>g.count);
      return [{label:'分野別グラフ',title:show ? '分野別の提案額' : '分野別の政策数',blocks:[
        block('集計の範囲',show ? '任期中の積算済み提案額。未積算・時期未定は金額に含めません。政策間の重複は未調整です。' : 'このマニフェストに登録した政策の件数です。予算額は表示していません。'),...groups
      ]}];
    }
    if(scope === 'all' || scope === 'cover') {
      const sum=M.calc(s.policies,P);
      sections.push({label:'マニフェスト / 表紙',title:M.manifestTitle(s.profile),blocks:[
        block('目指す姿',s.profile.vision),block('対象期間',`${s.profile.startYear}〜${s.profile.startYear+3}年度 / ${s.policies.length}政策`),
        ...(show ? [block('任期中の提案額',M.money(sum.total.proposed)),block('追加財源の未充当',M.money(sum.total.gap)),block('積算の範囲',`${sum.uncosted}件の未積算・時期未定を除く。公式予算案ではなく作成者の提案です。重複・包含は未調整。`)] : [block('予算表示','予算額は非表示です。費用が不要・財源が確保済みという意味ではありません。')])
      ]});
    }
    s.policies.filter(p=>scope === 'all' || (scope === 'selected' && selected.includes(p.id))).forEach(p=>{
      const official=P.find(x=>x.id===p.officialId), index=s.policies.findIndex(x=>x.id===p.id)+1;
      const blocks=[block('目的・具体策',p.rationale),block('対象',`${p.area}${p.target ? ' / '+p.target : ''}`),block('実施計画',timingText(p,s.profile))];
      if((p.tags || []).length)blocks.push(block('関連付け用タグ',p.tags.join(' / ')));
      if(budgetReferences(p).length)blocks.push(block('予算資料への参照',budgetReferenceText(p)));
      if(show) {
        blocks.push(block('任期中の提案額',M.money(M.periodTotal(p))),block('年度別事業費',yearlyBudgetText(p,s.profile)));
        if(official) blocks.push(block('公式参照額（2026年度・1年度分）',M.money(official.budget)));
        const funds=Object.keys(M.FUNDS).filter(k=>p.funding[k]).map(k=>`${M.FUNDS[k]}：${M.money(p.funding[k])}/計上年度`);
        if(funds.length || p.fundingNote)blocks.push(block('追加財源の案',[...funds,p.fundingNote].filter(Boolean).join('\n')));
      }
      if(p.kpi || p.deadline)blocks.push(block('成果・期限',[p.kpi,p.deadline].filter(Boolean).join(' / ')));
      blocks.push(block('実施権限（自己申告・未検証）',p.authority));
      if(p.risks)blocks.push(block('条件・リスク',p.risks));
      (p.documentSources||[]).forEach(source=>blocks.push(block("取り込み元・本人が採用確認",[I.KINDS[source.kind],source.title,source.publisher,source.edition,source.url,"原文："+source.excerpt].filter(Boolean).join("\n"))));
      if(p.snsSource) {
        blocks.push(block('SNS由来の情報','本人が取込確認。分析内容は未検証。以下は取込時の記録です。'));
        for(const [k,label] of [['statement','本人が明示した課題・目標'],['experience','本人の体験・活動'],['interpretation','AIの解釈（未検証）'],['proposal','取込時の政策案'],['unknowns','追加確認事項']])
          if(p.snsSource[k])blocks.push(block(label,p.snsSource[k]));
        p.snsSource.evidence.forEach((e,i)=>blocks.push(block(`根拠の投稿 ${i+1}`,[e.url,e.date,e.quote].filter(Boolean).join('\n'))));
      }
      M.evidenceUrls(p).forEach((url,i)=>blocks.push(block(`公開ソース ${i+1}`,url)));
      const requests=[...M.REQUESTS,...s.requests].filter(r=>s.responses[r.id]?.policyIds.includes(p.id));
      if(requests.length)blocks.push(block('対応する市民の提案（この端末）',requests.map(r=>`${r.title}：${s.responses[r.id].stance}`).join('\n')));
      if(official)blocks.push(block('公式出典',`${official.title}\n横浜市 令和8年度主要事業CSV / 原本 ${official.sourceRow}行目\n${meta.url}`));
      if(!show)blocks.push(block('予算表示','予算額は非表示です。費用が不要・財源が確保済みという意味ではありません。'));
      sections.push({label:`政策 ${String(index).padStart(2,'0')} / ${official ? '公式事業参照' : '独自政策'} / ${M.CATEGORIES[p.category]} / ${M.ACTIONS[p.action]}`,title:p.title,blocks});
    });
    if(scope === 'all' || scope === 'responses') {
      const responses=[...M.REQUESTS,...s.requests].filter(r=>s.responses[r.id]);
      if(scope==='responses' && !responses.length)throw Error('画像にする回答がありません。意見への回答記録を先に記録してください。');
      if(responses.length) sections.push({label:'マニフェスト / 回答',title:'意見への回答記録（この端末）',blocks:responses.map(r=>block(r.title,`${s.responses[r.id].stance}\n${s.responses[r.id].reason || '理由未記入'}`))});
    }
    if(scope==='all')sections.push(...visualizationImageSections(s));
    return sections;
  }
  function rebuildImagePreview() {
    const job=imageJob;if(!job || job.busy)return;
    releaseImageOutput();
    job.shareTicket={};job.shareFile=null;if($('#image-send'))$('#image-send').disabled=true;
    try {
      const scope=$('#image-scope').value, selected=[...document.querySelectorAll('[name=image-policy]:checked')].map(el=>el.value);
      $('#image-policy-list').hidden=scope!=='selected';
      if(scope==='selected' && !selected.length)throw Error('画像にする政策を選んでください。');
      const canvas=$('#image-preview'),ctx=canvas.getContext('2d');
      if(!ctx)throw Error('このブラウザでは画像生成を利用できません。印刷／PDFをご利用ください。');
      const footer=[`${municipality.editionLabel}｜${municipality.editionCode}`,`作成者：${job.state.profile.name || '未設定'}`,`編集版 ${job.state.revision} / 更新 ${job.state.updatedAt.slice(0,10)} / 出力 ${new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'})}`,
        '下書き・本人未認証 / 行政の認定・実現性の保証ではありません',`提案部分：${M.LICENSES[job.state.license].name}`];
      job.pages=window.ManifelatorOutput.layout(imageSections(job.state,scope,selected),ctx,footer);
      $('#image-page').innerHTML=job.pages.map((p,i)=>`<option value="${i}">${i+1} / ${job.pages.length}：${esc(p.title)}（${p.part}/${p.parts}）</option>`).join('');
      $('#image-error').textContent='';$('#image-generate').disabled=false;$('#image-preview').hidden=false;
      $('#image-status').textContent=`${job.pages.length}枚 / 予算額 ${job.state.outputOptions.showBudget ? '表示' : '非表示'}。長い文章は自動で分割します。`;
      drawImagePreview();
    }catch(error){job.pages=[];$('#image-error').textContent=error.message;$('#image-generate').disabled=true;$('#image-preview').hidden=true;$('#image-page').replaceChildren();$('#image-alt').value='';}
  }
  function drawImagePreview() {
    const job=imageJob, page=job?.pages[Number($('#image-page')?.value || 0)];if(!page)return;
    window.ManifelatorOutput.draw($('#image-preview'),page);$('#image-alt').value=page.alt;
    void prepareImageShare(job,page);
  }
  async function prepareImageShare(job,page) {
    const ticket={};job.shareTicket=ticket;job.shareFile=null;
    const button=$('#image-send');if(!button)return;button.disabled=true;
    $('#image-share-note').textContent='対応端末では、このプレビューの1枚をLINEなどへ渡せます。送信先は自分で選びます。';
    if(!navigator.share || !navigator.canShare){$('#image-share-note').textContent='この端末では画像を保存して、LINEなどに添付してください。';return;}
    const canvas=document.createElement('canvas');
    try {
      window.ManifelatorOutput.draw(canvas,page);
      const blob=await window.ManifelatorOutput.png(canvas);
      if(imageJob!==job || job.shareTicket!==ticket)return;
      const file=new File([blob],window.ManifelatorMunicipality.fileName('manifelator-policy.png'),{type:'image/png'});
      if(!navigator.canShare({files:[file]})){ $('#image-share-note').textContent='画像の共有に非対応です。画像を保存してLINEなどに添付してください。';return; }
      job.shareFile=file;button.disabled=false;
    }catch{if(imageJob===job && job.shareTicket===ticket)$('#image-share-note').textContent='画像を保存して、LINEなどに添付してください。';}
    finally{canvas.width=canvas.height=1;}
  }
  async function sendImage() {
    const job=imageJob,file=job?.shareFile;if(!file || !navigator.share)return;
    const button=$('#image-send');button.disabled=true;
    try {await navigator.share({files:[file]});if(imageJob===job)$('#image-share-note').textContent='端末の共有メニューに渡しました。送達は確認していません。';}
    catch(error){if(imageJob===job)$('#image-share-note').textContent=error.name==='AbortError'?'共有をキャンセルしました。':'共有できませんでした。画像を保存して添付してください。';}
    finally{if(imageJob===job && job.shareFile===file)button.disabled=false;}
  }
  function policyShareText(id) {
    const section=imageSections(state,'selected',[id])[0];if(!section)return '';
    return [`${municipality.editionLabel}｜${municipality.editionCode}`,`作成者：${state.profile.name || '未設定'}`,section.label,section.title,...section.blocks.map(b=>`${b.label ? b.label+'：' : ''}${b.text || ''}`),'下書き・本人未認証。市の公式決定・実現性の保証ではありません。',`提案部分の利用条件：${M.LICENSES[state.license].name}`,budgetVisible()?'':'予算額は非表示です。本文・引用に書いた金額はそのままです。'].filter(Boolean).join('\n\n');
  }
  function openPolicyShare() {
    const state=outputState();
    if(!state.policies.length)return;
    showSmall('政策を文章で送る',`<p>送る内容を確認してください。端末の共有メニューでLINEなどの送信先を選びます。アプリから自動送信はしません。</p><label class="label" for="share-policy">送る政策</label><select id="share-policy">${state.policies.map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select><textarea id="share-text" readonly aria-label="送る文章"></textarea><div class="policy-actions"><button class="button primary" data-action="policy-send" ${navigator.share?'':'disabled'}>この政策を文章で送る</button><button class="button" data-action="policy-copy">文章をコピー</button></div><p id="share-status" role="status">${navigator.share?'送信先と最終送信は、ご自身で確認してください。':'この端末では文章をコピーし、LINEなどに貼り付けてください。'}</p>`);
    $('#share-text').value=policyShareText($('#share-policy').value);
  }
  async function sendPolicyText() {
    const input=$('#share-text'),button=$('[data-action="policy-send"]');if(!input || !navigator.share)return;
    button.disabled=true;
    try {await navigator.share({text:input.value});if(input.isConnected)$('#share-status').textContent='端末の共有メニューに渡しました。送達は確認していません。';}
    catch(error){if(input.isConnected)$('#share-status').textContent=error.name==='AbortError'?'共有をキャンセルしました。':'共有できませんでした。文章をコピーして貼り付けてください。';}
    finally{if(input.isConnected)button.disabled=false;}
  }
  async function copyPolicyText() {
    const input=$('#share-text');if(!input)return;
    try {await navigator.clipboard.writeText(input.value);if(input.isConnected)$('#share-status').textContent='文章をコピーしました。';}
    catch{if(input.isConnected){input.focus();input.select();$('#share-status').textContent='全文を選択しました。コピーして貼り付けてください。';}}
  }
  async function openImages() {
    const state=outputState();
    if(!state.policies.length){toast('先に政策を追加してください');return;}
    const job={state:structuredClone(state),pages:[],busy:false};imageJob=job;
    showSmall('サイト掲載用の画像素材',`<p>白背景・横幅1,080pxのPNGです。画面の余白やメニューは含めません。複数枚はZIPで保存します。</p><fieldset id="image-controls"><div class="field"><label class="label" for="image-scope">出力する範囲</label><select id="image-scope"><option value="selected">政策を選ぶ</option><option value="all">全体（表紙・全政策・回答・選んだ可視化）</option><option value="cover">表紙だけ</option><option value="responses">意見への回答記録だけ</option><option value="chart">分野別グラフ</option><option value="visualizations">選んだ可視化だけ</option></select></div><details id="image-policy-list" open><summary>画像にする政策</summary>${state.policies.map(p=>`<label class="checkbox-row image-policy-choice"><input type="checkbox" name="image-policy" value="${p.id}">${esc(p.title)}</label>`).join('')}</details><div class="field"><label class="label" for="image-page">プレビューする画像</label><select id="image-page"></select></div></fieldset><p id="image-status" role="status">準備しています。</p><p id="image-error" role="alert"></p><canvas id="image-preview" aria-label="画像のプレビュー" hidden></canvas><div class="policy-actions"><button id="image-generate" class="button primary" type="button" data-action="image-generate" disabled>保存用の画像を生成</button><button id="image-send" class="button" type="button" data-action="image-send" disabled>この画像を送る</button></div><p id="image-share-note" class="tiny" role="status">画像を選んでください。</p><div id="image-download"></div><details><summary>代替テキスト</summary><textarea id="image-alt" readonly aria-label="サイト掲載用の代替テキスト"></textarea><button class="button" type="button" data-action="image-alt-copy">代替テキストをコピー</button></details><p class="tiny">予算表示はマニフェスト画面の設定を使います。本文・引用に書いた金額はそのままです。サイトに掲載する際は文字が読める幅で配置し、代替テキストも設定してください。SVG・透明背景・自由な切り抜きはこの版には含めません。</p>`);
    if(document.fonts?.ready)await document.fonts.ready;
    if(imageJob===job && $('#image-controls'))rebuildImagePreview();
  }
  async function generateImages() {
    const job=imageJob;if(!job || job.busy || !job.pages.length)return;
    job.busy=true;$('#image-controls').disabled=true;$('#image-generate').disabled=true;releaseImageOutput();
    const canvas=document.createElement('canvas'),files=[];let size=0,one=null;
    try {
      for(let i=0;i<job.pages.length;i++) {
        if(imageJob!==job)return;
        $('#image-status').textContent=`画像を生成中 ${i+1}/${job.pages.length}。閉じると中止します。`;
        window.ManifelatorOutput.draw(canvas,job.pages[i]);
        const blob=await window.ManifelatorOutput.png(canvas);
        if(imageJob!==job)return;
        size+=blob.size;if(size>64*1024*1024)throw Error('画像が64MBを超えました。政策を選んで分けて出力してください。');
        if(job.pages.length===1)one=blob;
        else files.push({name:`manifest-${String(i+1).padStart(3,'0')}.png`,bytes:new Uint8Array(await blob.arrayBuffer())});
      }
      if(imageJob!==job)return;
      const alt=job.pages.map((p,i)=>`manifest-${String(i+1).padStart(3,'0')}.png\n${p.alt}`).join('\n\n');
      const blob=one || window.ManifelatorOutput.zip([...files,{name:'alt-text.txt',bytes:new TextEncoder().encode(alt)}]);
      imageURL=URL.createObjectURL(blob);
      const name=window.ManifelatorMunicipality.fileName(one?'manifelator-policy.png':'manifelator-images.zip');
      $('#image-download').innerHTML=`<a class="button primary wide" href="${esc(imageURL)}" download="${name}">${one ? 'PNGを保存' : '画像ZIPを保存'}</a>`;
      $('#image-status').textContent=`生成完了：${job.pages.length}枚。保存ボタンからダウンロードしてください。`;
      $('#image-error').textContent='';
    }catch(error){if(imageJob===job){$('#image-error').textContent=error.message;$('#image-status').textContent='生成できませんでした。対象を確認して再度お試しください。';}}
    finally{canvas.width=canvas.height=1;if(imageJob===job){job.busy=false;$('#image-controls').disabled=false;$('#image-generate').disabled=false;}}
  }
  async function copyImageAlt() {
    const text=$('#image-alt');if(!text?.value){toast('先に画像をプレビューしてください');return;}
    try {await navigator.clipboard.writeText(text.value);toast('代替テキストをコピーしました');}
    catch {if(text.isConnected){text.closest('details').open=true;text.focus();text.select();toast('全文を選択しました。コピーしてください。');}}
  }
  function badgesPage() {
    const n = state.policies.length;
    const catalogCount = state.policies.filter((p) => p.officialId).length;
    const cards = [
      [
        "作成者の本人確認",
        "未接続",
        "運営による本人確認は未実施です。Googleログインもこの版には接続していません。",
        false,
      ],
      [
        "公式データへの参照",
        `${catalogCount}件ひも付け`,
        "参照先と原資料の行番号を記録。引用内容の妥当性は運営が確認します。",
        catalogCount > 0,
      ],
      [
        "財源の説明",
        `${state.policies.filter((p) => M.policyChecks(p, P).funding).length} / ${n}件に記載`,
        "入力の有無・金額を機械確認しています。財源の確保を証明するものではありません。",
        n > 0 && state.policies.every((p) => M.policyChecks(p, P).funding),
      ],
      [
        "成果指標・期限",
        `${state.policies.filter((p) => M.policyChecks(p, P).kpi).length} / ${n}件に記載`,
        "成果を確かめる指標と期限を登録できます。内容の適切性は未検証です。",
        n > 0 && state.policies.every((p) => M.policyChecks(p, P).kpi),
      ],
      [
        "意見への回答記録",
        `${Object.keys(state.responses).length}件回答`,
        "手動で受け取った意見への回答記録です。相手への送信や回答の到達は確認しません。",
        Object.keys(state.responses).length > 0,
      ],
      [
        "公開と版の証明",
        "未発行",
        "保存版を証拠に、将来運営が審査・発行する想定です。本アプリから正式バッジは発行しません。",
        false,
      ],
    ];
    if(!paidServiceVisible)return heading('政策の確認','政策の記載チェック','目的・財源・成果指標などの記入状況を確認します。')+`<div class="note">記入と金額の確認です。政策の正しさ・実現性の評価や本人認証ではありません。</div><div class="badge-grid">${cards.slice(0,-1).map(([title,status,detail,ready])=>`<article class="badge-card ${ready?'ready':''}"><h2>${title}</h2><p>${detail}</p><span class="tag">${status}</span></article>`).join('')}</div>`;
    return (
      heading(
        "PROCESS & EVIDENCE",
        "政策の記載内容を確認",
        "候補者の優秀さや、政策への賛同を認定するものではありません。",
      ) +
      `<div class="note warning" style="margin-bottom:24px">以下は入力状況のセルフチェックです。オープンバッジ、電子証明書、横浜市の公認マークではありません。正式認証の申込・本人確認・発行の流れは、分析・認証の申請案内をご覧ください。</div><div class="badge-grid">${cards.map(([title, status, detail, ready]) => `<article class="badge-card ${ready ? "ready" : ""}"><div class="badge-icon">${icon("shield", 25)}</div><h3>${title}</h3><p>${detail}</p><span class="tag ${ready ? "green" : ""}">${status}</span></article>`).join("")}</div><section class="page-panel" style="margin-top:24px"><h2>正式認証の申請案内</h2><p><a class="guide-link" href="#analysis" data-nav="analysis">オープンマニフェスト認証の流れを見る</a></p><h3>専門分析は別の工程へ</h3><p class="muted" style="font-size:14px">AI OF STACUL+による分析はアプリ内で自動採点せず、運営・専門チームが必要に応じて実施する設計です。この版にはAI分析機能や外部AIへの送信を含めていません。</p></section>`
    );
  }
  let pendingHelpGuide=null,pendingHelpTarget=null;
  function revealHelpGuide() {
    if(route!=='help'||(!pendingHelpGuide&&!pendingHelpTarget))return;
    const id=pendingHelpTarget||`guide-${pendingHelpGuide}`;pendingHelpGuide=null;pendingHelpTarget=null;
    const target=document.getElementById(id);
    if(target){
      for(let node=target;node&&node.id!=='main';node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
      target.tabIndex=-1;target.scrollIntoView({block:'start'});target.focus({preventScroll:true});
    }
  }
  function guideLinks() {
    return `<div class="usage-guide-links"><a href="#help" data-help-guide="open-data">オープンデータとは</a><a href="#help" data-help-guide="license">利用条件・CCライセンス</a><a href="#help" data-help-guide="install">自社サーバーへの設置</a></div>`;
  }
  function usageGuides() {
    const cityTerms='https://data.city.yokohama.lg.jp/terms.html';
    const cc='https://creativecommons.org/licenses/by/4.0/deed.ja';
    const installer=document.documentElement.dataset.packaged
      ? '<p>本体ZIPは、このアプリの入手元で保存してください。</p>'
      : '<p><a href="downloads/manifelator-sakura.zip" download>本体の設置用ZIPを保存する</a></p>';
    return `<section class="page-panel usage-guides" id="help-guides"><h2>データの使い方と設置方法</h2><p>知りたい項目を押すと、説明が開きます。</p>
      <details id="guide-open-data" tabindex="-1"><summary>オープンデータとは</summary><div class="usage-guide-body"><h3>まず知っておくこと</h3><p>オープンデータは、決められた利用条件に従って再利用できるよう公開されたデータです。「インターネットに載っているものは何でも自由に使える」という意味ではありません。</p><h3>このアプリで使っているもの</h3><p>横浜市財政局の「${esc(meta.title)}」から${P.length}件の事業を収録しています。公式の事業名や予算額を参考に、自分の政策を考えられます。</p><ul><li>原資料の金額は百万円単位です。アプリでは円に換算しています。</li><li>取得時のデータを同梱しています。市の更新が自動で反映される仕組みではありません。</li><li>主要事業の一覧であり、市全体の予算ではありません。事業の重複を考慮せず合計すると誤解につながります。</li></ul><h3>自分で確かめる3つのこと</h3><ol><li><strong>年度：</strong>収録資料は${meta.fiscalYear}年度です。${link(meta.page,'横浜市の公式予算ページ')}で年度を確認します。</li><li><strong>出典：</strong>${link(meta.url,'原本CSV')}や${link(meta.pdf,'事業説明PDF')}で、事業名・金額・担当局を確認します。CSVは表計算ソフトなどで読める表形式のファイルです。</li><li><strong>利用条件：</strong>${link(meta.dataset,'予算データセット')}の表示と${link(cityTerms,'横浜市の利用規約')}を確認します。</li></ol><p class="note">公式データを使っても、自分の政策が市の公式決定になるわけではありません。提案額・実施時期・財源案は、作成者の入力です。</p><p class="tiny">この説明の確認日：2026-10-04。資料ごとに異なる条件や第三者の権利がある場合は、その条件も確認してください。</p></div></details>
      <details id="guide-license" tabindex="-1"><summary>クリエイティブ・コモンズと利用条件</summary><div class="usage-guide-body"><h3>CCは「使ってよい条件」を示すもの</h3><p>クリエイティブ・コモンズ（CC）は、著作物の共有や加工を認める条件を、共通の表示で伝える仕組みです。著作権がなくなる、誰の名前でも発表できる、という意味ではありません。</p><h3>このアプリでは3つを分けます</h3><dl class="definition"><dt>横浜市のデータ</dt><dd>市のデータセットはCC BYの表示です。市の利用規約では、特別の記載がない著作物にCC BY 4.0を適用しています。個別の例外と第三者の権利も確認します。${link(meta.dataset,'データセット')} / ${link(cityTerms,'市の利用規約')}</dd><dt>自分の政策文章</dt><dd>「設定」または「マニフェスト」の「提案部分の利用条件」で選びます。自分が権利を持つ部分だけが対象です。市のデータや他人の文章の条件は変更できません。</dd><dt>アプリ本体</dt><dd>アプリ独自のHTML・CSS・JavaScriptと生成ツールはMITライセンスで再利用できます。${link("LICENSE","ライセンス全文")}。市のデータ、利用者の政策、フォント、ロゴ、画像・音楽・動画は別の利用条件です。市のCC表示を全素材の許諾と読み替えないでください。</dd></dl><h3>政策文章の選択肢</h3><div class="table-scroll" tabindex="0" role="region" aria-label="提案部分の利用条件の比較"><table><thead><tr><th scope="col">選択肢</th><th scope="col">簡単な説明</th></tr></thead><tbody><tr><th scope="row">二次利用を許可しない</th><td>この設定では、他の人への二次利用許諾を示しません。選択しても公開・アクセス制限は自動では行われません。</td></tr><tr><th scope="row">${link(cc,'CC BY 4.0')}</th><td>作者・出典・ライセンスを表示し、変更した場合はその旨を示して利用します。商用利用や加工も認めます。</td></tr><tr><th scope="row">${link('https://creativecommons.org/licenses/by-sa/4.0/deed.ja','CC BY-SA 4.0')}</th><td>BYの条件に加え、加工した内容を配布する際に同じライセンス等で共有する条件です。商用利用も認めます。</td></tr><tr><th scope="row">${link('https://creativecommons.org/licenses/by-nc/4.0/deed.ja','CC BY-NC 4.0')}</th><td>表示などの条件に加え、非営利目的に限る条件です。商用利用も自由なオープンデータと同じ扱いにはしません。</td></tr><tr><th scope="row">${link('https://creativecommons.org/publicdomain/zero/1.0/deed.ja','CC0 1.0')}</th><td>著作権などを可能な範囲で放棄するための仕組みです。第三者の権利やプライバシーまでなくなるわけではありません。</td></tr></tbody></table></div><p class="note">CCで一度提供した内容について、条件を守る利用者への許諾を後から取り消すことはできません。公開・共有する前に選んだ条件を確認しましょう。設定の保存だけでは公開されません。</p><h3>出典表記の例</h3><p>市の資料を加工して使う場合は、資料名・提供者・元資料のURL・ライセンス・加工内容を示します。</p><div class="guide-credit">出典：神奈川県横浜市 財政局「${esc(meta.title)}」<br>${link(meta.page,'元資料の掲載ページ')} / ${link(cc,'CC BY 4.0')}<br>加工：Manifelatorで金額を百万円から円へ換算し、事業を分類して表示。政策の提案部分は作成者によるもので、横浜市の公式決定ではありません。</div><p class="tiny">これは利用条件の要点を説明するものです。ロゴ・写真・引用文などは別の権利が関わることがあります。正式な条件は、上記の利用規約と各ライセンスの本文を確認してください。確認日：2026-10-04。</p></div></details>
      <details id="guide-install" tabindex="-1"><summary>自社サーバーに設置するには</summary><div class="usage-guide-body"><h3>設置前に知っておくこと</h3><p>ここでの「設置」は、アプリのファイルを自社のWebサーバーに置き、ブラウザで開けるようにする作業です。実際のサーバーへのアップロードは、担当者が行います。</p><p class="note"><strong>設置しても、入力データは各利用者のブラウザ内に保存されます。</strong>サーバー保存・ログイン・利用者間共有が有効になるわけではありません。利用者自身のバックアップが必要です。</p><h3>準備するもの</h3><ul><li>管理権限のあるWebサーバーと、HTTPSで開ける設置先。</li><li>サーバーへのアップロード手段。例：管理画面のファイル管理、SFTPなど。</li><li>本体の設置用ZIP。説明動画はこのアプリ内で視聴できます。</li></ul><p>HTML・CSS・JavaScriptを配信できれば動作します。利用時のNode.js・PHP・データベース・AI API契約は不要です。サーバー側の管理方法は契約先によって異なります。本体の配布・改変条件は、上のライセンス説明も確認してください。</p><h3>設置の手順</h3><ol class="guide-steps"><li><strong>既存のサイトと下書きを退避する</strong><p>同じ場所にファイルがある場合は、上書き前に控えを取ります。各利用者は「設定」から全データをバックアップします。</p></li><li><strong>配布ファイルを保存する</strong>${installer}<p>本体ZIPには説明動画のMP4は含まれません。動画のダウンロード機能はありません。</p></li><li><strong>ZIPを同じ場所に展開する</strong><p>本体ZIPを展開し、<code>manifelator/dist/index.html</code> があることを確認します。ZIP内の「dist」は、公開するファイルが入ったフォルダーです。</p></li><li><strong>新しい設置先を用意する</strong><p>担当者に公開フォルダーを確認します。例：公開フォルダー内に <code>manifelator/</code> を作成します。公開前のアクセス制限が必要な場合は、サーバー側で設定してください。このアプリにはログイン機能はありません。</p></li><li><strong>distの中身をアップロードする</strong><p><code>index.html</code>、JavaScript・CSS、<code>data/</code>、<code>downloads/</code>、<code>videos/</code> など、dist内のファイルとフォルダーをまとめて送ります。distというフォルダー自体を余分に挟まないようにします。</p><div class="guide-credit"><strong>配置例</strong><br>公開フォルダー/manifelator/index.html<br>公開フォルダー/manifelator/app.js<br>公開フォルダー/manifelator/styles.css<br>公開フォルダー/manifelator/data/<br>公開フォルダー/manifelator/downloads/<br>公開フォルダー/manifelator/videos/</div><p><code>scripts/</code>、<code>tests/</code>、<code>node_modules/</code> は公開不要です。個人のバックアップJSON、認証情報、APIキーは公開フォルダーに置かないでください。</p></li><li><strong>HTTPSのURLで確認する</strong><p>例：<code>https://自社のドメイン/manifelator/</code> を開きます。ホーム、公式事業の検索、政策の保存と再読み込み、バックアップ、画像出力を確認します。ファイルを直接開くより、設置したURLで確認してください。</p></li></ol><h3>困ったときの確認</h3><dl class="definition"><dt>ページがない</dt><dd>設置先とURLが一致するか、index.htmlが直下にあるか確認します。</dd><dt>文字だけ・白い画面</dt><dd>JavaScriptやstyles.cssを含むdistの中身を全て送ったか、ファイル名の大文字・小文字やサーバーの配信設定を確認します。</dd><dt>動画が再生できない</dt><dd>本体の設置用ZIPには説明動画のMP4は含まれません。動画は提供元のアプリ内で視聴してください。</dd><dt>別端末で下書きがない</dt><dd>現在の仕様です。「政策作成のバックアップを保存」で保存し、別端末で読み込みます。</dd></dl><h3>更新するとき</h3><p>サーバー側の旧ファイルと、各利用者の下書きを退避してから更新します。更新後は再読み込みし、バージョンと主要操作を確認します。問題があれば旧ファイルへ戻します。別ドメインへの移転時は下書きのバックアップを引き継ぎます。</p><details><summary>同じドメインに複数設置する場合</summary><p>このアプリは同じ保存キーを使います。同じオリジン（プロトコル・ホスト・ポート）の別フォルダーに置くと、そのブラウザの下書きを共有します。分けて運用したい場合は、別サブドメインや別ブラウザを使うなど、担当者と保存先を設計してください。</p></details><p class="tiny">この手順は配布ファイルの構成に基づく案内です。実際の自社サーバーへの設置確認はまだ行っていません。</p></div></details></section>`;
  }
  function helpPage() {
    const releases=[
      ["0.35.0","最終バックアップ書き出しの日数・未バックアップの変更・7日リマインドを追加。その他の機能を検索でき、登録0件では15分野のひな形や編集用サンプルから政策を作成。"],
      ["0.34.3","政策の作成・編集・試算の終了確認をアプリ内ダイアログへ変更。閉じるボタンとEscapeキーで終了でき、未保存の変更は確認後に破棄。"],
      ["0.34.2","インポート登録時の案内をボタンの近くへ移動。採用確認の不足件数と登録可能な状態を表示し、未確認時のタップで確認欄へ案内。"],
      ["0.34.1","インポート候補の全選択・選択分の一括確認と登録件数表示を追加。登録後にマニフェスト全体を確認するボタンを設置。"],
      ["0.34.0","ウェブ・SNS・チラシ・文章の入口をインポートへ統合。元を選び、内容を確認して確定する流れに整理。公開サーバーでURL取得を止めていた未対応のredirect指定を修正し、実Workerエンジンの回帰テストを追加。"],
      ["0.33.1","政策の目次・リンク集で段落数の制限に止まる問題を修正。案内先・関連ページを選んで取得し、本文を見出し単位でまとめて整理できます。別サイトへは選択した場合だけ移動し、原稿の上書きと政策の採用を確認します。"],
      ["0.33.0","公開URL・PDF・Word・ビラ画像の取り込みを追加。端末内OCR、原画像の一時照合、同じタブでの作業復元に対応。原文・出典を確認して政策へ追加し、編集・原案を残す試算へ進めます。SNSの取得制限時は文章の貼り付けを利用してください。AI自動整理は未接続です。"],
      ["0.32.1","横浜市議会版をYOKOHAMA-SHIGIとして識別。上部・出力物・AI資料・ファイル名・JSON/CSV/LODへ対象版と議会を明記。既存の政策URIと端末保存先は維持し、旧バックアップも読み込み可能。"],
      ["0.32.0","目的別に操作の入口を統合。政策追加の4方式、見直しの共通入口、出力・共有の5目的と政策の共通選択、保存先・意見・運営の案内を整理。古い掲載・保存の説明を修正し、既存の出力・掲載審査・バックアップを維持。"],
      ["0.31.2","AIに渡す・図解する：NotebookLM・ChatGPT・Geminiなどの利用先と目的を選び、政策資料TXTと専用プロンプトを分離出力。図解・スライド・市民向け説明・比較・分析に対応。自動送信せず出力設定を維持。"],
      ["0.31.1","背景地図の標準をOpenStreetMapに変更。地図右上から地理院地図へ切り替えられ、選択をマニフェストの表示・印刷・PDFにも反映。政策の位置・区タグ・LODは維持。"],
      ["0.31.0","政策の地点・区間・範囲と区タグを追加。個人地図、印刷・PDFの地図掲載切替、審査付き共通地図と逆引き・比較、URI・LOD・SPARQL連動、本人による掲載取り下げに対応。"],
      ["0.30.7","アプリの上部を固定しトップへのリンクを追加。画面マニュアルとデータ再利用ページにも固定の戻り導線を追加し、見出しが固定バーの下に隠れないよう調整。"],
      ["0.30.6","運営・開発案内の役割ラベルと名称リンクの上端を揃え、スマートフォンで折り返す名称も同じ行から始まるように修正。"],
      ["0.30.5","主な操作をアイコン付きにし、作る・確認・出力の手順を表示。政策名と目的を先に入力し、出典説明と専門的なデータ出力を折りたたみに整理。"],
      ["0.30.4","ワードクラウドの複合語分割を修正。政策用語・連続したカタカナ語・登録タグを先に保護し、端末ごとの辞書差による断片化を防止。"],
      ["0.30.3","AIに渡す・図解する資料作成を追加。全体／政策1件と目的を選択し、出典・計算条件付きのプレビューをコピー／TXT保存。外部送信なし、原案は保持。"],
      ["0.30.2","政策保存を一度のクリック・タップから実行。入力中の値を確定し、タッチ後の重複クリックを抑制。入力検証と保存エラー表示は維持。"],
      ["0.30.1","12項目の画面構成図による操作マニュアルを追加。画面別ヘルプから直接参照し、印刷・PDF保存に対応。政策・活動・公約台帳・市民意見の保存先を説明。"],
      ["0.30.0","部品で組み立てる政策入力、未保存警告、万円・億円入力、出力確認を追加。出典付き公約台帳・別入口の市民閲覧と意見審査、JSON-LD・Turtle・SPARQL検索を実装。動画9本を更新。限定公開は維持。"],
      ["0.29.11","政策作成者向けに入口を統一。市民投稿画面を外し、寄せられた意見の手動登録・回答記録に変更。提案例は操作練習として分離。"],
      ["0.29.10","政策管理に公式事業と独自政策の二つの追加入口を表示。主な操作と補助操作を整理し、スマホの検索欄・操作ボタンを縦配置に修正。"],
      ["0.29.9","動画を除く各ページの重複説明を整理。操作に必要な注意は残し、LOD仕様と試算の出力範囲は折りたたみで確認できます。"],
      ["0.29.8","説明動画のダウンロードボタンと保存処理を削除。アプリ内での動画視聴は継続します。"],
      ["0.29.7","横展開に備えて自治体設定を分離。横浜版の保存先・公開URIを維持し、参照データの取り違えを公開前に確認します。"],
    ["0.29.6","設定に標準・大きめの表示サイズ切り替えを追加。選ぶと即時反映し、このブラウザに保存します。政策データ・印刷・画像出力は変更しません。"],
      ["0.29.5","画面幅・向き・タッチ操作に合わせてUIを調整。スマホは縦並びの試算比較、タブレットは上部メニューと縦横の作業配置、PCは広い一覧と詳細表示に対応しました。"],
      ["0.29.4","Manifelatorについてを追加。アプリのロゴ・バージョン・更新確認をまとめ、公開中の版と比較してから更新状況を表示します。"],
      ["0.29.3","メニューを目的別の6グループへ整理。政策の作成・見直し・出力の順に並べ、取り込み元や操作内容が分かる名称へ変更。ページ見出し・案内・設定メニューもそろえました。"],
      ["0.29.2","動画を除く全18画面の表示を点検。本文・入力欄・操作ボタンを読みやすくし、スマートフォンでのカード・ヘッダー・長文・比較表・運営情報の配置を改善しました。"],
      ["0.29.1","政策の可視化で、情報の種類・識別子を補足データとして表示。読みやすいグレー文字と日本語の説明で、LODの専門知識なしでもつながりを確認できます。"],
      ["0.29.0","政策ナレッジグラフを追加。政策・参照事業・出典・共通テーマ・地域の記述・原案の控え・試算案を、グラフと一覧で探索できます。検索・絞り込み・編集・試算比較への移動に対応。"],
      ["0.28.2","GitHub公開とLOD確認の解説動画を追加。公開申請・履歴・承認・匿名取得・外部リンク・5つ星への点検を約4分48秒で案内します。"],
      ["0.28.1","GitHubへ送る政策をLOD構造に強化。配布先・作成者・利用条件・政策の関係を標準語彙で記述し、5つ星への準備と公開後の未検証事項を分けて記録します。"],
      ["0.28.0","GitHubへの公開申請を追加。公開先は運営設定で後から指定し、利用者別の保存先・内容確認・同意・承認状況の確認に対応。設定前は送信しません。"],
      ["0.27.5","使い方動画を全件見直し。バックアップ・MITライセンス・設置・LOD公開の説明を更新し、全動画の字幕表示時間を延長。"],
      ["0.27.4","マニフェストのLOD化を説明する操作編（3分28秒）と公開・連携編（3分54秒）の動画を追加。LOD出力画面・マニフェスト・該当ヘルプから再生可能。"],
      ["0.27.3","ページ別ヘルプの使い方を、テロップと既存の音楽付き・約2分36秒の動画で解説。動画ごとの長さ表示に対応。"],
      ["0.27.2","ページ下部の共通リンクを整理し、各画面に合ったヘルプへ直接移動。折りたたみの展開と該当箇所への移動に対応。"],
      ["0.27.1","マニフェストの公開用JSON-LD・Turtle・CSVを個別出力。対象地域・テーマの外部URI、公開準備の点検結果、政策URIの維持手順を追加。"],
      ["0.27.0","公開データ393件の識別URL・JSON-LD・Turtle・CSV、保存しない比較体験、選択政策の公開用ZIP、再利用手順・MITライセンス、社会的効果の実証シートを追加。"],
      ["0.26.6","応募用の表示を整理。政策作成・試算・可視化・議員活動の説明に集約。"],
      ["0.26.5","有料販売前の特定商取引法表記、契約・解約・返金・最終確認画面とデータ取扱いの案内を追加。未確定条件と未受付を明示。"],
      ["0.26.4","オープンマニフェスト認証の申込・手動確認・発行方針と契約管理の説明、字幕と音楽付きの解説動画を追加。"],
      ["0.26.3","試算案の保存と原案への反映を明確化。政策から活動テーマを直接開き、報告作成と公開・バックアップの説明を改善。"],
      ["0.26.2","議員活動支援の説明を利用者向けに整理。管理運営のリンクをアプリ内の運営・開発案内へ変更。"],
      ["0.26.1","議員モードの使いやすさを改善。入力途中の保持、初回導線、掲載テーマの独立選択、受信箱の絞り込み、古い会話の参照を修正。"],
      ["0.26.0","政策別の連絡ページ、フォロー申請・承認、非公開の対話、未読・対応状況、会話からのタスク登録を追加。"],
      ["0.25.0","原案を保持した修正案の試算を追加。予算・年度・財源・対象・実施条件を比較し、確認後に採用。原案変更時は上書きを防止。"],
      ["0.24.0","当選後の政策ダッシュボードを追加。重点テーマ3件、タスク、活動記録、月次報告、利用者ごとの活動データ保存に対応。課金・自動AI分析は準備中。"],
      ["0.23.0","本人のマニフェスト・政党公約の文章取り込み。原文・出典と採用確認を保持し、選択・候補統合・未積算での追加に対応。"],
      ["0.22.0","市民の提案に表記を統一。ホーム・入力・回答・出力・ヘルプと関連する5本の動画を更新。"],
      ["0.21.0","変更のある使い方動画12本と設置動画を更新。可視化の選び方を追加し、データ・ライセンス・設置の3本を含む21本を掲載。"],
      ["0.20.0","マニフェストに5種類の可視化と個別の表示設定を追加。印刷・PNG出力・保存版に反映します。"],
      ["0.19.0","オープンデータ・CCライセンス・自社サーバーへの設置を、使い方・ヘルプに追加しました。"],
      ["0.18.1","ホームの大きなカードと重複案内を整理。主操作を先に表示し、使い方・動画と保存先の説明をまとめました。"],
      ["0.18.0","政策の可視化に分野別ドーナツ図、年度別棒グラフ、財源充当図、記載状況、共通タグのつながり図を追加。提案額と政策数の切替に対応。運営・開発・発明者のリンクを追加。"],
      ["0.17.1","フッターの案内リンクの大きさと配置を統一。運営・開発、出典・利用上の注意の表記を整理。"],
      ["0.17.0","17本の動画解説をヘルプに目的別で掲載。各画面の関連動画からも再生でき、自動再生は行いません。"],
      ["0.16.0","運営団体についてのページを追加。管理運営・開発元・発明者を明記し、フッターから案内。"],
      ["0.15.2","ページ選択後のフォーカスを本文へ移動し、選択メニューが再表示される原因となる再フォーカスを削除。"],
      ["0.15.1","ページ選択を白い背景・濃い文字・明示した矢印へ変更。ホームの説明と重複する集計を整理。"],
      ["0.15.0","スマホの上部固定を解除。右上の3本線から設定とヘルプを開けるメニューを追加。"],
      ["0.14.3","最初のページ名を「二つの入口」から「ホーム」に変更。ページ選択・現在位置・タイトルを統一。"],
      ["0.14.2","ページ選択の下に重複していたリンクを削除し、ページ移動をプルダウンに一本化。"],
      ["0.14.1","プルダウンをページ選択に変更。選択項目・メニューの強調・現在のページを同期。"],
      ["0.14.0","設定画面に作成者・出力設定・バックアップを集約。設定を残して入力データを削除する確認付きリセットを追加。"],
      ["0.13.0","政策編集の詳細を折りたたみ、記入状況を表示。メニューを4分類に整理し、説明文字とブラウザ保存の案内を改善。"],
      ["0.12.3","案内リンクの不自然な折り返しを抑え、スマホの見出しと操作を縦に配置。"],
      ["0.12.2","初期画面とヘルプの補助導線を文字リンクに整理。主要な操作をボタンとして残しました。"],
      ["0.12.1","入門ガイド・ヘルプへの入口を青く強調し、押せる範囲を拡大。"],
      ["0.12.0","初めて使う人向けの3ステップ入門、印刷できる大きな文字のPDFを追加。詳しい説明を折りたたみへ移動。"],
      ["0.11.0","使い方・ヘルプ、バージョン情報、リリース履歴、利用者向けマニュアルを追加。"],
      ["0.10.1","改善案の照合表を追加。申請資料の説明とテスト件数を更新。"],
      ["0.10.0","JSON・JSON-LDにタグと関連政策の参照を追加。"],
      ["0.9.0","保存版と依頼内容を確認して、申請準備のZIPを作成。受付・課金は未接続。"],
      ["0.8.0","タグと政策の対応表、表紙だけ・回答だけの画像出力を追加。"],
      ["0.7.0","予算資料のページと政策を関連付け。未対応の事業は区別。"],
      ["0.6.0","政策管理ダッシュボードとタグによる関連付けを追加。"],
      ["0.5.0","予算の表示切替、PNG・画像ZIP、文章・画像の端末共有を追加。"],
      ["0.4.0","市民／作成者の入口、SNSプロンプトと確認後の取込、閉じるボタンの枠修正。"],
      ["0.3.1","閉じるアイコンとボタンの大きさを修正。"],
    ];
    const steps=[
      ["政策をつくる","政策管理から独自政策を追加するか、「公式事業から政策をつくる」で公式事業を選びます。政策名・目的を入力し、金額が分からなければ「まだ積算していない」を選んで保存できます。","dashboard","政策管理へ"],
      ["編集・並び替え・削除","政策管理で再編集し、「上へ」「下へ」で掲載順を変えます。削除は確認後に実行します。誤操作は「元に戻す」で戻せますが、再読み込みで取り消し履歴は消えます。","dashboard","政策を編集する"],
      ["政策を関連付ける","編集画面にカンマ区切りでタグを入れると、同じタグの政策を関連付けます。参考にした予算資料の本文ページも登録できます。対応表は「政策を可視化」で確認します。","insights","対応表を見る"],
      ["マニフェストを整える","設定で表示名・目指す姿・開始年度を設定します。予算を出したくない場合は「予算額を表示する」をオフにします。独自政策は出力でも区別されます。","manifest","マニフェストへ"],
      ["画像・PDF・データを出す","「画像素材として出力（PNG）」で範囲を選び、「保存用の画像を生成」後に保存します。複数枚はZIPです。PDFは「印刷 / PDFとして保存」から端末の保存機能を使います。JSON・CSV・JSON-LDも出力できます。","manifest","出力画面へ"],
      ["大切な案を退避する","「政策作成のバックアップを保存」でJSONを手元に保存します。復元は「バックアップを読み込む」です。政策JSONや申請資料のJSONは、編集用バックアップとしては復元できません。","settings","バックアップ画面へ"],
    ];
    const faqs=[
      ["別の端末に政策が出てこない","下書きはこのURLを開いたブラウザ内に保存されます。別端末では編集用の全データバックアップを読み込んでください。クラウド同期・ログインは未接続です。"],
      ["0円と未積算は何が違う？","0円は費用を0円として入力した状態、未積算はまだ費用を決めていない状態です。未積算を0円として集計しません。"],
      ["予算を非表示にしたのに金額が残る","自動の金額欄・財源欄を除く設定です。本文・投稿引用に書いた金額や、リンク先の予算資料はそのまま残ります。出力前に本文も確認してください。"],
      ["画像の保存やLINEへの送付ができない","画像を選び、保存用の画像を生成してから保存します。共有メニューに対応しない端末では、画像を保存してLINEへ手動で添付してください。文章はコピーして送れます。共有メニューが開くだけでは送信完了ではありません。"],
      ["保存できない・別タブの変更と出る","現在の案を全データバックアップで退避してください。容量不足や別タブとの競合では上書きを止めることがあります。競合時は退避後に再読み込みし、内容を確認してから続けてください。"],
      ["バックアップの読込を拒否された","政策JSONや申請資料ではなく、全データバックアップか確認してください。公式データの版が異なるバックアップは読込できません。元ファイルを残し、むやみに上書き・初期化しないでください。"],
      ["提案やコメントは誰に届く？","政策作成画面の意見管理は端末内の手動記録で、相手へ送信しません。市民画面の投稿は公約別のサービス台帳へ届き、管理者が審査します。審査前は本人と管理者、掲載後はアクセス権を持つ閲覧者に表示します。"],
      ["有料分析や認証は申し込める？","現在は申請資料の準備までです。受付・課金・専門分析・正式バッジ発行は、タイミングを見て実装する次期開発です。資料を保存しても申込みにはなりません。"],
      ["未認証やセルフチェックは何を意味する？","本人確認・正式バッジはまだ接続していません。記載チェックは入力の有無であり、政策の実現性、行政の認定や運営者の推薦を示しません。"],
      ["このアプリでWeb公開される？","出力や利用条件の選択だけでは公開されません。掲載申請して運営確認を受けた政策は、限定公開の共通地図・公約台帳・LOD検索に表示されます。外部への一般公開は別操作です。"],
    ];
    return heading("HELP & RELEASES","使い方・ヘルプ","画面の図解、動画、入門ガイドから選べます。")+'<p class="screen-guide-entry"><a class="guide-link" href="screen-guide/" target="_blank" rel="noopener">画面で見る使い方：押す場所・入力例・保存後の確認</a></p>'+videoLibrary()+
      `<section class="page-panel beginner-guide" id="help-beginner"><h2>まずは、政策を1件書いてみましょう</h2><p>予算や難しい項目は、あとで大丈夫です。</p><ol><li><h3>政策の作り方を選ぶ</h3><p>「政策」を開き、「公式事業から選ぶ」か「独自政策をつくる」を選びます。</p><button class="button primary" type="button" data-nav="dashboard">政策管理を開く</button></li><li><h3>政策名と、やりたいことを書く</h3><p><strong>政策名の例：</strong>公園にベンチを増やす<br><strong>「目的・解決したい課題」の例：</strong>散歩の途中で休める場所を増やしたい。</p><p>「部品を選んで組み立てる」から、課題・対象者・取り組み・成果を押して追加できます。金額が分からなければ「まだ積算していない」にチェック。ほかの欄は、まずそのままで構いません。</p></li><li><h3>「政策を保存」を押す</h3><p>入力画面のいちばん下にあります。政策管理に政策名が出れば保存できています。直したいときは、その政策の「編集」を押します。</p></li></ol><div class="note"><strong>保存先は、今使っている端末の中です。</strong><br>保存しただけでは、誰にも送られず、インターネットにも公開されません。</div><div class="policy-actions"><a class="guide-link guide-entry" href="downloads/manifelator-first-steps.pdf" download>大きな文字の入門ガイド（PDF）</a></div><details><summary>できた政策をPDFで持ち出すには</summary><p>「マニフェスト」を開きます。金額を出したくなければ「予算額を表示する」をオフにし、「印刷 / PDFとして保存」を押します。続く保存方法は、端末の印刷画面で選びます。</p><a class="guide-link" href="#manifest" data-nav="manifest">マニフェストを開く</a></details><details><summary>次回のために、もう一つ保存するには</summary><p>「政策作成のバックアップを保存」を押し、ファイルを手元に保存してください。これは作業内容の控えです。印刷用PDFとは用途が違います。</p><a class="guide-link" href="#settings" data-nav="settings">バックアップの画面を開く</a></details></section>`+
      `<details class="page-panel" id="help-manual"><summary>詳しい操作手順（慣れてきたら）</summary><h2>詳しい使い方</h2><ol>${steps.map(([title,text,route,label],i)=>`<li id="help-step-${i}"><h3>${title}</h3><p>${text}</p><a class="guide-link" href="#${route}" data-nav="${route}">${label}</a></li>`).join("")}</ol><details id="help-ai-analysis"><summary>AIに渡す・図解する</summary><ol><li>「出力・共有」で「AIに渡す・図解する」を押します。</li><li>利用先と目的を選び、全体または政策1件を指定します。</li><li>政策資料TXTを確認して利用先へ読み込み、プロンプトをコピーして案内された欄へ貼り付けます。</li><li>回答の根拠と出典を確認し、採用する修正だけを政策編集で反映します。</li></ol><p>作成者名は初期除外です。市民意見・回答・活動記録・SNS原文・取込引用・未採用試算は含めません。予算欄は表示設定に従い、本文の個人情報や金額は自動では消しません。アプリ内でのAI自動回答は未接続です。</p></details><details id="help-simulations"><summary>原案を残して修正案を試す</summary><p>政策管理の「修正案を試す」で試算名と変更理由を入力します。原案のコピーを編集し、「政策を試す」で年度別予算・財源・対象・実施条件を比較できます。未採用の案はマニフェストや政策合計に入りません。「修正案を政策へ反映する」は確認後に実行し、原案は試算内に残ります。元の政策や開始年度が変更されている場合は反映を止めます。現在の政策から新しい試算を作成してください。</p><a class="guide-link" href="#simulations" data-nav="simulations">政策を試す</a></details><details id="help-activity"><summary>当選後の政策ダッシュボードを使う</summary><p>「議員活動」で重点テーマを最大3件設定し、次の行動・期限・活動内容を記録します。政策管理の「この政策の活動を始める」から、元の政策名と本文を確認して引き継ぐことも、委員会活動などから新しく登録することもできます。重点を外す理由は履歴とともに残します。月次報告はテーマと個々の記録の「報告に含める」を選んだ内容だけで作成します。作成・保存だけでWeb公開や送信はされません。配布前に内容を確認してください。活動データはログイン中の利用者ごとに保存し、活動画面で別途バックアップを保存できます。政策のブラウザ内リセットでは削除しません。本体の個別対話機能は停止中です。市民の投稿は、公約台帳の別入口で受け付けて審査します。活動記録・報告と市民投稿は自動統合しません。現在はサイトへのアクセス権限を持つ利用者が対象です。議員の本人確認・スタッフ共同利用・自動AI分析は未対応です。</p><a class="guide-link" href="#activity" data-nav="activity">議員活動を開く</a></details><details id="help-document-import"><summary>インポートする</summary><p>「インポート」でウェブ・SNS・チラシ／ファイル・文章を選びます。URL・投稿本文・資料を指定して「インポート内容を確認」を押します。目次なら案内先を選択。必要な候補の原文・条件・出典を確認し、「選んだ政策のインポートを確定」で保存します。金額は未積算です。PDFは初期値1ページのみなので、必要に応じて範囲を指定してください。</p><a class="guide-link" href="#document-import" data-nav="document-import">インポート</a></details><details id="help-sns"><summary>SNSをインポートする</summary><p>「インポート」のSNSカードを選び、投稿本文を貼り付けて内容を確認できます。外部AIの分析結果は同じカード内の詳細を開き、プロンプトを渡して得た回答をインポートします。本人の発信・AIの解釈・根拠を区別して確認し、採用する政策だけを確定してください。</p><a class="guide-link" href="#document-import" data-nav="document-import" data-import-entry="sns">自分の発信からへ</a></details><details id="help-official"><summary>既存事業から政策をつくる</summary><p>「公式事業から政策をつくる」で事業名や分野を検索し、参考にする事業を選びます。公式の予算額は比較用の参照値です。自分の提案内容・実施年度・提案額を確認して保存してください。</p></details><details id="help-visualizations"><summary>グラフ・対応表の見方</summary><p>「政策を可視化」の政策ナレッジグラフでは、政策・参照事業・出典・テーマ・地域の記述・原案の控え・試算案を探索できます。中心にする政策を選び、カードを押して移動します。テーマから同じタグの政策をたどれます。グラフと一覧を切り替え、検索・絞り込み・接続ページで確認できます。線は登録内容の関係であり、効果や因果関係の証明ではありません。識別子はアプリ内用で、Web公開済みのLODのURIではありません。編集や試算比較は詳細欄から開けます。探索だけでは保存データを変更・公開しません。</p><p>「政策を可視化」で分野別・年度別の金額や政策数、タグの関連を確認します。未積算の費用を0円と扱わないようにしてください。マニフェストに載せる図は、マニフェスト画面で種類ごとに表示・非表示を選べます。</p></details><details id="help-registry"><summary>公約台帳・市民意見・横断検索</summary><ol><li>管理者は候補者・当該選挙時の所属・選挙・原文・要約・出典・取得日を登録します。本人提供／本人確認／管理者転記を区別してください。</li><li>利用条件と権利・確認者を記入し、掲載チェックを付けると市民向け画面に表示します。限定公開の範囲は維持します。</li><li>市民は別画面で検索・比較・意見投稿を行います。意見はサービスの公約別台帳へ累積し、管理者が審査して掲載します。</li><li>JSON-LD・Turtle・SPARQL 1.1のSELECT検索を提供します。未記載と0円・年度額と任期合計を区別してください。AI向けの出典付き検索資料と対応ブラウザの読み取りツールを用意しています。生成AIの自動回答は未接続です。</li></ol></details><details id="help-requests"><summary>寄せられた意見を登録・整理する</summary><p>政策作成者が、面談・メール・外部フォームで受け取った意見を手動登録します。「寄せられた意見を管理」で回答記録と対応政策を整理できます。保存先はこの端末です。市民投稿の受付、回答の送信は行いません。以前の下書きは引き続き確認できます。操作練習用の提案例は実際の市民意見とは別に表示します。</p></details><details id="help-settings"><summary>設定・バックアップ・リセット</summary><p>設定では、作成者名・目指す姿・開始年度・利用条件を変更できます。端末を変える前に全データバックアップを保存し、移動先で読み込みます。政策JSONやPDFは復元用ファイルではありません。リセット前にバックアップを保存し、確認画面で削除対象を確認してください。議員活動のデータは政策作成データのリセット対象ではありません。</p></details><details id="help-checks"><summary>政策の記載チェックの見方</summary><p>目的・財源・確認指標などの入力状況を確認する画面です。入力がそろっていても、政策の正しさ・実現性・本人確認を認証したことにはなりません。不足する項目は政策管理で編集してください。</p></details><details id="help-github"><summary>GitHubへマニフェストの公開を申請する</summary><p>「データ出力・再利用」で公開する政策、作成者名、利用条件、予算表示を整えます。GitHub欄の「公開内容を確認」で送信対象を確認し、GitHub上での公開と履歴への保存に同意してから申請します。設置予定URLの手入力は不要です。</p><p>公開先は運営者が設定します。未設定時は送信できません。申請したファイルはGitHub上で公開され、運営者が承認すると閲覧ページへ反映されます。承認後も反映とデータの取得を確認してください。更新は同じ政策を編集し、同じ公開先へ申請します。政策を削除して作り直すと識別子が変わります。</p><a href="#open-data" data-nav="open-data">データ出力・再利用を開く</a></details><details id="help-lod"><summary>LOD向けデータの出力・公開方法</summary><div class="video-list">${[24,25].map(id=>videoButton(videoLessons.find(v=>v.id===id))).join("")}</div><p class="tiny">操作編の後に、公開・連携編をご覧ください。</p><ol><li>書き出す政策を選び、提案部分の利用条件をCC BY・CC BY-SA・CC0のいずれかにします。</li><li>公開する作成者名と、自分が管理する公開先URLを入力します。</li><li>必要に応じて、対象地域・政策テーマを表す外部データのURIを指定します。地域名やタグから自動推定しません。</li><li>JSON-LD・Turtle・CSVを選んで保存します。ZIPには閲覧ページ・設置手順・公開準備の点検結果も入ります。</li><li>公開用ZIPの中身を指定した公開先に設置し、ログインしていない状態で政策URIとデータを取得できることを確認します。</li></ol><p>予算額の非表示は出力にも適用しますが、本文の金額・個人情報は自動除去されません。政策の識別URIは公開URLの #policy- 以下です。更新時も公開URLと政策IDを維持します。外部リンクの意味・到達性・機械可読性は別途確認が必要です。ファイル保存だけで5つ星達成とは判定しません。</p></details><details id="help-impact"><summary>実証シートの書き方</summary><p>一つの政策テーマについて、確認したい仮説、成功基準、小さく試す方法、リスクを記入します。利用前後の変更と、実際の結果を分けて記録し、未実施は未検証としてください。氏名・連絡先・非公開の相談は入れず、再読み込み前にCSVで保存します。運営者への自動送信はありません。</p></details><details id="help-analysis"><summary>分析申請の資料を準備する</summary><p>マニフェストの版を保存し、「分析・認証の申請」で対象版と依頼内容、同梱する予算・SNS記録を選びます。全文を確認してZIPを保存します。送信・受付・課金は行いません。</p><a class="guide-link" href="#analysis" data-nav="analysis">申請資料の準備へ</a></details><details><summary>有料サービスとオープンマニフェスト認証</summary><p>申込後、SBC.が公式情報と本人を手動で確認し、対象マニフェストを確認して発行判断を行う方針です。支払いだけで認証済みにはなりません。現在は申込・決済・バッジ発行のアプリ連携は未接続です。</p><a class="guide-link" href="#analysis" data-nav="analysis">申込から認証までの流れを見る</a><p><a class="guide-link" href="#legal" data-nav="legal">特定商取引法・有料サービスの条件</a></p></details></details>`+
      `<section class="page-panel" id="help-faq"><h2>よくある質問・困ったとき</h2>${faqs.map(([question,answer])=>`<details><summary>${question}</summary><p>${answer}</p></details>`).join("")}<p>問題を伝えるときは、この画面のバージョン、端末・ブラウザ、操作手順、期待した結果と実際の結果を添えてください。個人情報を含むバックアップ全体ではなく、必要な画面や説明を使ってください。</p><p class="tiny">問い合わせの送信窓口は未設定です。この画面から運営者への送信は行いません。</p></section>`+
      usageGuides()+
      `<section class="page-panel" id="help-version"><div class="section-row"><h2>現在のバージョン</h2><span class="tag blue" id="help-current-version">β ${releases[0][0]}</span></div><p>更新日：2026-10-15 / 基本の政策作成・編集・出力を使うβ版です。</p><p>政策作成・出力、審査付きの掲載申請と市民投稿に対応しています。料金の決済、正式バッジ、自動AI分析は未接続です。</p><div class="policy-actions"><a class="guide-link" href="#app-info" data-nav="app-info">バージョン・更新状況を確認</a><a class="guide-link" href="MANUAL.md" download>使い方マニュアルを保存</a><a class="guide-link" href="AUDIT.md" target="_blank" rel="noopener">改善案の対応状況</a><a class="guide-link" href="QA.md" target="_blank" rel="noopener">検証記録</a></div></section>`+
      `<section class="page-panel" id="help-releases"><h2>リリース履歴</h2><p class="tiny">公開済みの主な変更です。過去版への切替・データの巻き戻しは行いません。</p>${releases.map(([version,text],i)=>`<details ${i===0 ? "open" : ""}><summary>β ${version}${i===0 ? "（現在の版）" : ""}</summary><p>${text}</p></details>`).join("")}</section>`;
  }
  function legalPage() {
    const rows=[
      ['役務提供事業者','特定非営利活動法人まちづくりエージェント SIDE BEACH CITY.'],
      ['所在地','〒231-0012 神奈川県横浜市中区相生町3-61 泰生ビル2F'],
      ['電話番号','<a href="tel:0459006054">045-900-6054</a>（法人の連絡先。サービス専用の受付時間は未確定）'],
      ['代表者または通信販売業務の責任者','販売開始前に確定して掲載します。法人公式サイトには理事長として山口良介の記載があります。'],
      ['問い合わせ窓口','有料サービス専用のメールアドレス・問い合わせ方法・受付時間は準備中です。現在の法人情報は<a href="https://sbc.yokohama/npo" target="_blank" rel="noopener noreferrer">SBC.の法人概要</a>で確認できます。このページでは申込・解約の受付は行いません。'],
      ['役務の内容・提供量','政策・議員活動の管理、認証、AI OF STACUL+による分析を提供する方針です。プランごとの機能・利用人数・分析回数・認証対象数・利用上限は販売開始前に明示します。'],
      ['販売価格・支払総額','未確定。税込価格、契約期間中の支払総額、更新後の金額、追加サービスの料金を販売開始前に掲載します。'],
      ['対価以外に必要な費用','通信料は利用者の通信契約によります。追加分析・ウォレット関連費用など、別途負担がある場合は内容と額を事前に明示します。現時点では未確定です。'],
      ['支払方法・支払時期','Stripeによる決済を予定しています。対応する支払方法、初回と更新時の請求時期は未確定です。現在、Manifelatorから決済は行えません。'],
      ['提供開始時期・分析納期・認証発行時期','未確定。利用開始の条件と時期、分析の納期、本人確認後の発行時期、確認できなかった場合の扱いを販売開始前に明示します。支払いだけで認証済みにはなりません。'],
      ['契約期間・更新','1年契約・年額一括払いを検討中です。契約開始日、終了日、自動更新の有無、更新周期・請求額、最低利用期間の有無は未確定です。'],
      ['申込期限','現在は有料申込を受け付けていません。期限を設ける場合は、受付期間を明示します。'],
      ['申込の撤回・解約・更新停止','未確定。手続方法・連絡先・受付期限・利用終了日・違約金の有無と額を明示します。アプリの入力データのリセットやフォロー解除は、契約の解約手続ではありません。'],
      ['返金・中途解約・提供不能時の対応','未確定。中途解約時の返金、認証不承認、分析未提供、障害・サービス終了時の対応と精算方法を明示します。この準備中の表示で、返金不可の条件を設定するものではありません。'],
      ['動作環境','インターネット接続とJavaScriptを利用できるブラウザが必要です。議員活動にはログインとサービス接続が必要です。正式な対応OS・ブラウザの種類とバージョン、ウォレットの対応範囲は販売開始前に確定します。'],
      ['契約終了後のデータ','持ち出し可能なデータ、保存・削除期間、閲覧可能期間、会話とフォローの扱いは未確定です。政策のバックアップと活動記録のバックアップは別で、活動バックアップには会話・フォローを含みません。'],
    ];
    return heading('有料サービスの案内','特定商取引法に基づく表記','販売開始前の準備中の表示です。現在、有料契約の申込・決済は受け付けていません。')+
      `<section class="page-panel" id="legal-disclosure"><div class="note"><strong>正式な販売条件は未確定です。</strong><p>未確定の項目を確定し、申込画面・決済画面の内容と一致させてから有料受付を開始します。法人情報はSBC.の公式法人概要を2026-10-05に確認しました。</p></div><dl class="definition">${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>`+
      `<section class="page-panel" id="legal-confirmation"><h2>申込確定前に確認する内容</h2><p>正式受付時は、申込内容を確認・訂正できる最終確認画面を用意します。ここは申込画面ではなく、契約は成立しません。</p><ul><li>選んだプラン、サービスの提供量・回数、利用期間</li><li>税込価格・支払総額・追加費用、更新後の請求額</li><li>支払方法と初回・更新時の支払時期</li><li>利用開始時期、分析納期、認証発行の条件と時期</li><li>申込期限（設ける場合）</li><li>解約・更新停止・返金の条件、連絡先と手続期限</li></ul><p>自動更新がある場合は、その旨と停止方法を明示します。資料作成と契約申込のボタンを区別し、確定前に入力を修正できるようにします。</p></section>`+
      `<section class="page-panel" id="legal-data"><h2>データの取扱いと利用条件</h2><p>現在、政策作成データはこのブラウザ内に保存し、議員活動と政策別の会話はログイン利用者に紐付けてサービスへ保存します。活動記録の管理と、議員側・承認された当該市民の対話に利用します。記録の保存だけでマニフェストや活動報告がWeb公開されることはありません。</p><p>有料受付前に、個人情報の利用目的、本人確認資料の必要範囲、外部委託先・第三者提供・国外での取扱い、保存・削除期間、開示等の請求窓口を確定し、プライバシーポリシーを掲載します。Stripe・バッジ発行サービス・外部AIに渡す情報と条件も明示します。現在、このアプリからそれらへの自動送信は行いません。</p><p>本人確認資料や市民の機密情報を、公開用の政策本文・報告へ記載しないでください。氏名などを公開する範囲と、認証の証明情報として残す範囲は受付時に説明します。</p><p>正式な利用規約では、提供内容、禁止事項、停止・終了手続、利用者のデータと出力物の権利、障害時の対応、契約条件の変更手続を定めます。本案内は、未確定の契約条件への同意を求めるものではありません。</p></section>`+
      `<details class="page-panel"><summary>表示整備の参考資料</summary><p><a href="https://www.no-trouble.caa.go.jp/what/mailorder/" target="_blank" rel="noopener noreferrer">消費者庁：通信販売の表示事項</a></p><p><a href="https://www.caa.go.jp/notice/assets/consumer_transaction_cms203_230628_03.pdf" target="_blank" rel="noopener noreferrer">消費者庁：最終確認画面の表示事項</a></p><p><a href="https://www.ppc.go.jp/personalinfo/legal/guidelines_tsusoku/" target="_blank" rel="noopener noreferrer">個人情報保護委員会：個人情報保護法ガイドライン</a></p></details><a class="guide-link" href="#analysis" data-nav="analysis">分析・認証の申請案内へ</a>`;
  }
  function aboutPage() {
    return heading("ABOUT", "運営・開発について", "") +
      `<section class="page-panel" id="about-roles"><dl class="definition"><dt>管理運営</dt><dd><a class="about-url" href="https://sbc.yokohama" target="_blank" rel="noopener noreferrer">特定非営利活動法人まちづくりエージェント SIDE BEACH CITY.</a></dd><dt>開発元</dt><dd><a class="about-url" href="https://sites.google.com/view/ict-and-green" target="_blank" rel="noopener noreferrer">Code for Hodogaya（SBC.情報通信技術部特別班）</a></dd><dt>発明者</dt><dd><a class="about-url" href="https://note.com/shidamasonry" target="_blank" rel="noopener noreferrer">志田健一</a></dd></dl><p><a class="guide-link" href="#legal" data-nav="legal">特定商取引法・有料サービスの条件</a></p></section>`;
  }
  function appInfoPage() {
    return heading("アプリ情報", "Manifelatorについて", "") +
      `<section class="page-panel app-info-card"><div class="app-info-brand"><span class="app-info-logo" aria-hidden="true">M</span><div><h2>Manifelator</h2><p>Manifest Simulator（マニフェスト・シミュレーター）</p></div></div><p>横浜市の行政データを参考に、政策を作成・比較するWebアプリです。</p><dl class="definition"><dt>バージョン</dt><dd id="app-version">β ${esc(APP_VERSION)}</dd><dt>対象版</dt><dd>${esc(municipality.editionLabel)} / ${esc(municipality.editionCode)}</dd><dt>対象議会</dt><dd>${esc(municipality.councilName)}</dd><dt>提供形態</dt><dd>Webアプリ・試用版</dd></dl><section class="app-update-section" aria-labelledby="app-update-title"><h3 id="app-update-title">更新状況</h3><p id="app-update-status" role="status" aria-live="polite">更新状況は未確認です。</p><div class="policy-actions"><button type="button" class="button" data-action="app-update-check">更新状況を確認</button><button type="button" class="button primary" data-action="app-reload" hidden>新しいバージョンを読み込む</button></div><p class="tiny">このサイトの公開中の版と比較します。確認だけでは、再読み込みや入力データの変更は行いません。</p></section><div class="app-info-links"><a class="guide-link" href="#help" data-help-target="help-releases">更新内容・リリース履歴</a><a class="guide-link" href="#help" data-nav="help">使い方・ヘルプ</a><a class="guide-link" href="#about" data-nav="about">運営・開発について</a></div></section>`;
  }
  async function checkAppVersion() {
    const status=$('#app-update-status'),button=$('[data-action="app-update-check"]'),reload=$('[data-action="app-reload"]');
    if(!status||button.disabled)return;
    button.disabled=true;reload.hidden=true;status.textContent='公開中のバージョンを確認しています…';delete status.dataset.state;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    try {
      const response=await fetch(new URL('version.json',document.baseURI),{cache:'no-store',credentials:'same-origin',signal:controller.signal});
      if(!response.ok)throw Error('version unavailable');
      const info=await response.json(),valid=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v);
      if(info.app!=='Manifelator'||!valid(info.version)||!valid(APP_VERSION))throw Error('invalid version');
      if(!status.isConnected)return;
      const a=info.version.split('.').map(Number),b=APP_VERSION.split('.').map(Number),different=a.findIndex((n,i)=>n!==b[i]);
      if(different<0){status.textContent='公開中の最新バージョンを利用しています。';status.dataset.state='current';}
      else if(a[different]>b[different]){status.textContent=`新しいバージョン β ${info.version} が公開されています。`;status.dataset.state='available';reload.hidden=false;}
      else{status.textContent=`公開中の版は β ${info.version} です。この画面の版とは異なります。`;status.dataset.state='different';}
    } catch {
      if(status.isConnected){status.textContent='更新状況を確認できませんでした。通信状態を確認し、もう一度お試しください。';status.dataset.state='unavailable';}
    } finally {clearTimeout(timer);if(button.isConnected)button.disabled=false;}
  }
  function settingsPage() {
    return heading("データを守る・引き継ぐ", "設定・バックアップ", "表示・作成者情報・バックアップを設定します。") +
      `<section class="page-panel" id="settings-display"><fieldset class="display-size-options"><legend>表示サイズ</legend><label><input type="radio" name="displaySize" value="standard" ${displaySize==="standard"?"checked":""}><span>標準</span></label><label><input type="radio" name="displaySize" value="large" ${displaySize==="large"?"checked":""}><span>大きめ</span></label></fieldset><p>文字と操作部分をすぐに切り替えます。印刷・画像・出力データには適用しません。</p><p class="tiny" id="display-size-status" role="status" aria-live="polite">${displaySizePersisted?'選んだサイズは、このブラウザに保存されます。':'表示設定をこのブラウザに保存できません。変更は今回の表示に適用します。'}</p></section>` +
      `<section class="page-panel"><form id="settings-form"><h2>作成者情報</h2>${field("settingsName","表示名（本人未認証）",state.profile.name,"text",'maxlength="100" autocomplete="off"')}${area("settingsVision","目指す横浜の姿",state.profile.vision)}${field("settingsYear","計画の開始年度",state.profile.startYear,"number",'min="2026" max="2100" required')}<p>表示名から表紙のタイトルを作ります。氏名の入力は必須ではありません。</p><h2>出力設定</h2><label class="checkbox-row"><input name="showMap" type="checkbox" ${state.outputOptions.showMap?"checked":""}>政策の地図を掲載する</label><label class="checkbox-row"><input id="settings-budget" name="showBudget" type="checkbox" ${budgetVisible() ? "checked" : ""}>予算額を表示する</label><p>印刷・画像・政策データに適用します。編集用の金額とバックアップは保持します。本文に書いた金額は自動では隠れません。</p><div class="field"><label class="label" for="settings-license">提案部分の利用条件</label><select id="settings-license" name="license">${options(Object.fromEntries(Object.entries(M.LICENSES).map(([k,v])=>[k,v.name])),state.license)}</select><small>自分が権利を持つ文章が対象です。公式データの利用条件は別途適用されます。設定の保存だけでは公開されません。</small></div><button class="button primary" type="submit">設定を保存</button></form></section>` +
      `<section class="page-panel" id="settings-data"><h2>バックアップ・引き継ぎ</h2><p>別端末への引き継ぎや紛失に備え、政策作成のバックアップを保存してください。</p><div class="policy-actions"><button class="button" data-action="export-backup">政策作成のバックアップを保存</button><button class="button" data-action="import">バックアップを読み込む</button>${storageBlocked ? '<button class="button" data-action="recover-raw">読み込めなかった原データを退避</button>' : ""}</div><p>読み込みは、作成者情報・出力設定も含めて現在の作業を置き換えます。出力用の政策データや分析申請資料は、編集用バックアップの代わりにはなりません。<small>最終書き出しはこのブラウザで記録し、7日以上でお知らせします。ダウンロードを取り消した場合も履歴に残るため、保存先のファイルを確認してください。ファイル形式：JSON。議員活動の記録は活動画面から別途保存します。</small></p></section>` +
      `<section class="page-panel settings-reset"><h2>入力データのリセット</h2><p>削除対象：政策 ${state.policies.length}件、登録した意見 ${state.requests.length}件、回答 ${Object.keys(state.responses).length}件、保存版 ${state.snapshots.length}件、政策の試算 ${state.simulations.length}件、模擬コメント・変更履歴・SNS入力途中の内容。</p><p><strong>保存済みの作成者情報と出力設定は残します。</strong>横浜市の公式データと初期の提案の例も残ります。削除は「元に戻す」で取り消せません。必要なら先にバックアップしてください。</p>${conflict || storageBlocked ? '<p class="note warning">別タブとの競合・読み込めないデータがあるため、リセットを停止しています。先にバックアップ・原データの退避と復元を行ってください。</p>' : ""}<button class="button danger" data-action="reset" ${conflict || storageBlocked ? "disabled" : ""}>入力データをリセット</button></section>`;
  }
  function sourcesPage() {
    return (
      heading(
        "DATA & TRANSPARENCY",
        "出典・利用上の注意",
        "原資料・利用条件・加工方法を確認します。",
      ) +
      `<section class="page-panel"><h2>データの使い方・設置方法</h2>${guideLinks()}</section><section class="page-panel"><div class="section-row"><h2>横浜市の公式データ</h2><span class="tag green">${P.length}件 読み込み済み</span></div><dl class="definition"><dt>資料</dt><dd>${esc(meta.title)}</dd><dt>発行者</dt><dd>${esc(meta.publisher)}</dd><dt>取得日時</dt><dd>${dateText(meta.retrievedAt)}</dd><dt>単位</dt><dd>原資料：百万円 → アプリ内：円（1,000,000倍）</dd><dt>採用列</dt><dd>「８年度予算額」「７年度予算額」。補正を含む別列も保持。</dd><dt>原資料</dt><dd>${link(meta.page, "公式予算ページ")} / ${link(meta.url, "主要事業CSV")} / ${link(meta.pdf, "事業説明PDF")}</dd><dt>利用条件</dt><dd>${link(meta.dataset, "予算データセット（CC BY表示）")}。加工元は横浜市。原本の条件を引き継ぎます。</dd><dt>原本指紋</dt><dd class="code-text">SHA-256: ${meta.sha256}</dd></dl><div class="note">${meta.notes.map(esc).join("<br>")}</div><div class="policy-actions"><a class="button small" href="data/catalog.json" download>整形済みデータ</a><a class="button small" href="data/official-source.csv" download>取得時の原本CSV</a></div></section><section class="page-panel"><h2>公式情報と提案の境界</h2><div class="resource-grid"><div class="resource"><h3>公式情報</h3><p>事業名、担当局、政策分類、年度予算額、新規・拡充・継続。元データを変更せず参照します。</p></div><div class="resource"><h3>作成者の提案</h3><p>政策方針、提案額、財源案、対象者、KPI、実施権限。作成者の入力であり実現性は未検証です。</p></div><div class="resource"><h3>計算上の仮定</h3><p>公式2026年度額は1年度分の比較基準です。新規政策は単年度が初期値で、作成者が毎年度継続・年度別・時期未定へ変更できます。4年分への自動倍増はしません。市全体の予算収支、将来の公式予算、利息・償還は推計しません。</p></div><div class="resource"><h3>提案の例と模擬対話</h3><p>初期の提案例10件は運営作成。市民全体の総意ではありません。コメントも端末内の動作確認用です。</p></div></div></section><section class="page-panel"><h2>データを守る・引き継ぐ</h2><p>バックアップ・読み込み・入力データのリセットは「設定」にまとめました。</p><a class="guide-link" href="#settings" data-nav="settings">設定を開く</a></section><section class="page-panel"><h2>自社サーバーで使う</h2><p><a href="#help" data-help-guide="install">初めての方向けの設置手順を読む</a></p><p class="muted" style="font-size:14px">HTML・CSS・JavaScriptのみの構成です。ZIPの展開後、dist の中身を設置先へアップロードできます。PHP・データベース・外部AI APIは不要です。操作説明と本番化の未接続項目は同梱のREADMEに記載しています。</p><div class="policy-actions">${document.documentElement.dataset.packaged ? '<span class="tag">さくら設置用パッケージ</span>' : '<a class="button primary" href="downloads/manifelator-sakura.zip" download>さくら設置用ZIPをダウンロード</a>'}<a class="button" href="README.md" target="_blank" rel="noopener">使い方・設置手順</a><a class="button" href="QA.md" target="_blank" rel="noopener">検証記録</a></div></section><section class="page-panel"><h2>この版の実装範囲</h2><p>改善案ごとの「完了・部分対応・未着手」と、実機で確認が必要な項目を照合表にまとめています。</p><p><a class="button" href="REFRESH.md" target="_blank" rel="noopener">今回の刷新仕様・確認範囲</a><a class="button" href="AUDIT.md" target="_blank" rel="noopener">以前の対応状況</a></p><ul class="check-list"><li>${icon("check", 17)}二つの入口、SNS分析プロンプト・本人確認後の下書き取込<span class="flag tag green">動作</span></li><li>${icon("check", 17)}政策管理、タグ対応表・予算ページ関連、公式事業393件の検索・選択、独自政策編集<span class="flag tag green">動作</span></li><li>${icon("check", 17)}円単位の積算、掲載順の変更、単年度・継続・年度別の計画と財源不足表示<span class="flag tag green">動作</span></li><li>${icon("check", 17)}意見への回答記録・対応政策、模擬コメントと回答<span class="flag tag green">端末内</span></li><li>${icon("check", 17)}予算表示切替、PNG・JSON / CSV / JSON-LD出力、端末共有、印刷、保存版<span class="flag tag green">動作</span></li><li>${icon("check", 17)}有料分析・認証の申請資料作成（保存版・依頼内容・ZIP）<span class="flag tag green">準備のみ</span></li><li>${icon("clock", 17)}有料分析・認証の専用申請フォーム<span class="flag tag">受付先の設定待ち</span></li><li>${icon("clock", 17)}Googleログイン・候補者本人認証<span class="flag tag">未接続</span></li><li>${icon("clock", 17)}ユーザー投票・一般公開の別サイト配信<span class="flag tag">未接続</span></li><li>${icon("clock", 17)}オープンバッジの正式発行・取消<span class="flag tag">未接続</span></li><li>${icon("clock", 17)}会計明細・統計・GISの事業別対応、データ自動更新<span class="flag tag">未実装</span></li></ul><p class="tiny" style="margin-top:16px">制作版 ${esc(APP_VERSION)}。政策作成はブラウザ内保存、議員活動は利用者別のサービス保存です。自動AI分析・アクセス解析・広告はありません。出典リンクを開いた場合は外部サイトに移動します。</p></section>`
    );
  }
  function showSmall(title, content, foot = "", submit = null) {
    disposePolicyMap?.();disposePolicyMap=null;$("#small-dialog").classList.remove("policy-map-dialog");
    returnFocus = document.activeElement;
    dialogSubmit = submit;
    $("#small-body").innerHTML =
      `<div class="dialog-head"><h2 id="small-title">${title}</h2><button type="button" class="icon-button" data-action="close-small" aria-label="閉じる">${icon("close", 18)}</button></div><form id="small-form"><div class="dialog-content">${content}<div id="small-error" class="form-error" role="alert"></div></div>${foot ? `<div class="dialog-foot"><span class="tiny">この端末内に保存</span><div class="actions">${foot}</div></div>` : ""}</form>`;
    if (!$("#small-dialog").open) $("#small-dialog").showModal();
  }
  function closeSmall() {
    disposePolicyMap?.();disposePolicyMap=null;$("#small-dialog").classList.remove("policy-map-dialog");
    stopVideo();
    imageJob=null;releaseImageOutput();
    $("#small-dialog").close();
    $("#small-body").replaceChildren();
    dialogSubmit = null;
    restoreFocus();
  }
  function restoreFocus() {
    if (returnFocus?.isConnected) returnFocus.focus();
    else $("#main").focus();
  }
  function closeEditor(force=false) {
    if(editorDirty && !force){
      const dialog=$("#editor-discard-dialog");
      if(!dialog.open){editorCloseFocus=document.activeElement;dialog.showModal();dialog.querySelector('[data-action=editor-continue]').focus();}
      return;
    }
    if($("#editor-discard-dialog").open)$("#editor-discard-dialog").close();
    editorCloseFocus=null;
    editorDirty=false;
    disposeGeoEditor?.dispose();disposeGeoEditor=null;
    $("#editor-dialog").close();
    $("#editor-body").replaceChildren();
    editing = null;
    editingSimulation="";
    restoreFocus();
  }
  function continueEditor(){
    $("#editor-discard-dialog").close();
    if(editorCloseFocus?.isConnected)editorCloseFocus.focus();
    else $("#f-title")?.focus();
    editorCloseFocus=null;
  }
  const field = (name, label, value, type = "text", extra = "") =>
    `<div class="field"><label class="label" for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value ?? "")}" ${extra}></div>`;
  const area = (name, label, value, hint = "") =>
    `<div class="field"><label class="label" for="f-${name}">${label}</label><textarea id="f-${name}" name="${name}" maxlength="3000">${esc(value || "")}</textarea>${hint ? `<small>${hint}</small>` : ""}</div>`;
  function profileDialog() {
    showSmall(
      "作成者と表紙",
      field(
        "name",
        "ユーザー名・表示名（本人未認証）",
        state.profile.name,
        "text",
        'maxlength="100" autocomplete="off"',
      ) +
        area("vision", "目指す横浜の姿", state.profile.vision) +
        field(
          "startYear",
          "計画の開始年度",
          state.profile.startYear,
          "number",
          'min="2026" max="2100" required',
        ) +
        '<div class="note">表紙タイトルは表示名から「（表示名）のマニフェスト」と自動生成します。氏名の入力は必須ではなく、正式な候補者認証は運営との接続後に行います。</div>',
      '<button class="button primary" type="submit">設定を保存</button>',
      (fd) => {
        const v = Object.fromEntries(fd);
        if (
          commit(
            "作成者・表紙を更新",
            (s) =>
              (s.profile = {
                name: v.name.trim(),
                title: M.manifestTitle({ name: v.name.trim() }),
                vision: v.vision.trim(),
                startYear: Number(v.startYear),
              }),
          )
        ) {
          closeSmall();
          toast("表紙を更新しました");
        }
      },
    );
  }
  const parseYen = value => {
    const text = String(value ?? "").normalize("NFKC").replaceAll(",", "").trim();
    if(text === "")return null;
    const match=text.match(/^([0-9]+)(?:\.([0-9]+))?\s*(億|万)?円?$/);
    if(!match)return NaN;
    const scale=match[3]==='億'?100000000n:match[3]==='万'?10000n:1n,decimals=match[2]||'',denominator=10n**BigInt(decimals.length),raw=(BigInt(match[1])*denominator+BigInt(decimals||'0'))*scale;
    return raw%denominator===0n?Number(raw/denominator):NaN;
  };
  function yenWords(value) {
    if (value === null) return "未積算・計上なし";
    if (!Number.isSafeInteger(value) || value < 0 || value > M.MAX) return "0～1兆円で入力してください（例：3000万円・1.5億円）";
    if (value === 0) return "0円";
    let rest = value, out = "";
    for (const [unit, label] of [[1e12, "兆"], [1e8, "億"], [1e4, "万"]]) {
      const count = Math.floor(rest / unit);
      if (count) out += count.toLocaleString("ja-JP") + label;
      rest %= unit;
    }
    return out + (rest ? rest.toLocaleString("ja-JP") : "") + "円";
  }
  function formatMoneyInput(input, preserveCursor = false) {
    const raw = input.value, start = input.selectionStart, end = input.selectionEnd;
    const value = parseYen(raw);
    const valid = value === null || Number.isSafeInteger(value) && value >= 0 && value <= M.MAX;
    input.setCustomValidity(valid ? "" : "0～1兆円で入力してください（例：3000万円・1.5億円）");
    if (valid) input.removeAttribute("aria-invalid"); else input.setAttribute("aria-invalid", "true");
    const hint = document.getElementById(input.id + "-yen");
    if (hint) hint.textContent = yenWords(value);
    if (!valid) return;
    input.value = value === null ? "" : value.toLocaleString("ja-JP");
    if (preserveCursor && start !== null) {
      const locate = pos => {
        const digits = raw.slice(0, pos).normalize("NFKC").replace(/[^0-9]/g, "").length;
        if (!digits) return 0;
        let count = 0;
        for (let i = 0; i < input.value.length; i++) if (/[0-9]/.test(input.value[i]) && ++count === digits) return i + 1;
        return input.value.length;
      };
      input.setSelectionRange(locate(start), locate(end));
    }
  }
  function prepareMoneyInputs() {
    document.querySelectorAll('#policy-form input[name="budget"], #policy-form input[name^="budget_y"], #policy-form input[name^="fund_"]').forEach(input => {
      input.type = "text"; input.inputMode = "text"; input.dataset.money = "true";
      for (const attr of ["min", "max", "step"]) input.removeAttribute(attr);
      if (!document.getElementById(input.id + "-yen")) {
        const hint = document.createElement("small"); hint.id = input.id + "-yen"; hint.className = "yen-hint";
        input.insertAdjacentElement("afterend", hint); input.setAttribute("aria-describedby", hint.id);
      }
      formatMoneyInput(input);
    });
  }
  function openEditor(p,simulationId="") {
    disposeGeoEditor?.dispose();disposeGeoEditor=null;
    editingSimulation=simulationId;
    returnFocus = document.activeElement;
    editing = structuredClone(p);
    const official = P.find((x) => x.id === p.officialId),
      schedule = p.scheduleType || "single",
      annualBudgets = Array.isArray(p.annualBudgets)
        ? p.annualBudgets
        : [null, null, null, null],
      annualRows = annualBudgets
        .map(
          (amount, index) =>
            `<label class="annual-budget-row" for="f-budget-y${index + 1}"><span>${(state.simulations.find(v=>v.id===editingSimulation)?.startYear||state.profile.startYear) + index}年度 <small>${index + 1}年目</small></span><input id="f-budget-y${index + 1}" name="budget_y${index + 1}" type="number" min="0" max="${M.MAX}" step="1" value="${amount ?? ""}" placeholder="計上なし"></label>`,
        )
        .join("");
    returnFocus = document.activeElement;
    const editor = $("#editor-dialog");
    $("#editor-body").innerHTML =
      `<div class="dialog-head"><div><div class="eyebrow">政策の入力</div><h2 id="editor-title">${editingSimulation ? "修正案を編集する（試算）" : state.policies.some((x) => x.id === p.id) ? "政策を編集する" : official ? "公式事業から政策をつくる" : "独自政策をつくる"}</h2><p>まずは政策名と目的。途中でも保存できます。</p></div><button type="button" class="icon-button" data-action="close-editor" aria-label="閉じる">${icon("close", 18)}</button></div><form id="policy-form"><div class="dialog-content">${editingSimulation?'<div class="note simulation-safety" role="note"><strong>試算案を編集中です。原案は変更されません。</strong><p>保存しただけでは政策管理・マニフェストへ反映しません。比較画面で確認し、「修正案を政策へ反映する」を選んだときに更新します。</p></div>':''}${official ? `<div class="official-box"><span class="tag blue">公式参照・2026年度（1年度分）</span> ${esc(official.department)}<br><strong>${esc(official.title)}</strong><div class="money">${M.money(official.budget)}</div><small>補正含む別列 ${M.money(official.withSupplement)} / ${link(meta.pdf, "公式の事業説明を読む")}</small></div>` : '<div class="note">独自政策として登録します。横浜市に類似の既存事業がないか、事前に確認してください。</div>'}${snsSourceMarkup(p.snsSource)}${I.provenance(p.documentSources)}<div class="note">予算額は出力時に非表示にできます。未積算のまま保存して、後から入力できます。</div><h3 class="form-section"><span>1</span>何を実現するか</h3>${field("title", "政策名", p.title, "text", 'required maxlength="200" placeholder="例：政策を市民とつくるマニフェレーターの導入"')}${area("rationale", "目的・解決したい課題", p.rationale)}<label class="checkbox-row" style="margin-top:10px"><input type="checkbox" id="f-uncosted" name="uncosted" ${p.budget === null ? "checked" : ""}>まだ積算していない（0円とは区別）</label><p class="editor-simple-hint">${icon("check",18)}ここまでで保存できます</p><details class="editor-details" id="editor-meta"><summary>分野・対象・関連資料 <span class="editor-detail-status" id="editor-meta-status"></span></summary><div class="field-row"><div class="field"><label class="label" for="f-category">政策分野</label><select id="f-category" name="category" ${official ? "disabled" : ""}>${options(M.CATEGORIES, p.category)}</select></div><div class="field"><label class="label" for="f-action">政策方針</label><select id="f-action" name="action">${options(official ? Object.fromEntries(Object.entries(M.ACTIONS).filter(([k]) => k !== "new")) : { new: "新設" }, p.action)}</select></div></div>${field("tags","関連付け用のタグ（任意）",(p.tags || []).join(", "),"text",'maxlength="600" placeholder="例：子育て, 居場所, 防災"')}<small>カンマ・読点で区切り、1件40文字・12件まで。同じタグの政策をつなぎます。</small>${field("referencePages","参考にした予算資料の本文ページ（任意）",(p.referencePages || []).join(", "),"text",'maxlength="60" placeholder="例：1, 33"')}<small>令和8年度主要事業一覧の本文1〜60ページ。カンマで区切り10件まで。作成者が選んだ参考ページとして記録し、公式事業との対応は未検証です。</small>${budgetReferences(p).length ? `<p>${budgetReferenceMarkup(p)}</p>` : ""}<button type="button" class="button small" data-action="budget-pages">資料のページと政策を確認</button><div class="field-row">${field("area", "対象地域", p.area, "text", 'maxlength="200"')}${field("target", "対象者", p.target, "text", 'maxlength="200" placeholder="例：市民、政策作成者"')}</div></details><details class="editor-details" id="editor-budget"><summary>予算・年度・財源 <span class="editor-detail-status" id="editor-budget-status"></span></summary><h3 class="form-section"><span>2</span>金額・年度</h3><div class="field"><label class="label" for="f-schedule-type">予算計上方法</label><select id="f-schedule-type" name="scheduleType">${options(M.SCHEDULES, schedule)}</select><small>市の予算は年度ごとに編成されます。新規政策の初期値は「単年度実施」です。</small></div><div id="budget-standard" ${["phased", "undecided"].includes(schedule) ? "hidden" : ""}><div class="field"><label class="label" id="f-budget-label" for="f-budget">提案する事業費（円）</label><input id="f-budget" name="budget" type="number" min="0" max="${M.MAX}" step="1" value="${p.budget ?? ""}" ${p.budget === null ? "disabled" : ""} placeholder="30000000"><div class="quick-amount"><button type="button" data-amount="1000">＋1,000円</button><button type="button" data-amount="10000000">＋1,000万円</button><button type="button" data-amount="100000000">＋1億円</button><button type="button" data-amount="1000000000">＋10億円</button><button type="button" data-amount="reset">0円にする</button></div><small>増減額ではなく事業全体の額です。任意の整数、3000万円・1.5億円のような金額も入力できます。</small></div></div><div class="field" id="budget-phased" ${schedule === "phased" ? "" : "hidden"}><div class="label">年度別事業費（円）</div><div class="annual-budget-grid">${annualRows}</div><small>計上しない年度は空欄にします。0円として実施する年度は「0」と入力してください。</small></div><div class="field-row three"><div class="field" id="start-group" ${["phased", "undecided"].includes(schedule) ? "hidden" : ""}><label class="label" for="f-start">開始（何年目）</label><input id="f-start" name="start" type="number" min="1" max="4" step="1" required value="${p.start}"></div><div class="field" id="years-group" ${schedule === "recurring" ? "" : "hidden"}><label class="label" for="f-years">継続年数</label><input id="f-years" name="years" type="number" min="1" max="4" step="1" required value="${p.years}"></div></div><div id="editor-math" class="preview-math"></div><div class="note" id="schedule-note">公式2026年度額は1年度分の比較基準です。4年分へ自動では増やしません。任期後の維持費・市債返済・利息は含みません。</div><h3 class="form-section"><span>3</span>増額分の財源を説明する</h3><p class="muted" id="funding-schedule-note" style="font-size:13px">公式参照額より増える分（独自政策は全額）に対する財源案です。</p><div class="field-row">${Object.entries(
        M.FUNDS,
      )
        .map(([k, l]) =>
          field(
            "fund_" + k,
            l + "（円／計上年度）",
            p.funding[k],
            "number",
            `min="0" max="${M.MAX}" step="1" required`,
          ),
        )
        .join(
          "",
        )}</div>${area("fundingNote", "財源の根拠・未確定の条件", p.fundingNote, "他事業の見直しは事業名・削減根拠、補助金は制度名・適用条件などを記載。")}</details><details class="editor-details" id="editor-outcomes"><summary>成果・実施条件・根拠 <span class="editor-detail-status" id="editor-outcomes-status"></span></summary><h3 class="form-section"><span>4</span>成果と実施条件</h3>${area("kpi", "成果指標・確認方法", p.kpi, "誰が、何を、どの資料で確認するかを記入します。")}${field("deadline", "成果を確認する期限", p.deadline, "date")}<div class="field"><label class="label" for="f-authority">実施に必要な権限・手続（自己申告）</label><select id="f-authority" name="authority">${options(Object.fromEntries(M.AUTHORITIES.map((x) => [x, x])), p.authority)}</select><small>市長だけで予算・政策を決定できることを意味しません。専門家の確認は別途必要です。</small></div>${area("risks", "前提条件・リスク・任期後の負担", p.risks)}<div class="field"><div class="label">候補者・政党等の公開ソースURL（最大3件・任意）</div><small>候補者サイト、政党サイト、公開されている政策・実績ページなどを登録できます。内容の自動取込みや真偽確認は行いません。</small><div class="source-url-grid">${Array.from({ length: 3 }, (_, index) => field(`evidenceUrl${index + 1}`, `公開ソース ${index + 1}`, M.evidenceUrls(p)[index] || "", "url", 'maxlength="2000" placeholder="https://…"')).join("")}</div></div></details><div id="editor-error" class="form-error" role="alert"></div></div><div class="dialog-foot"><span class="tiny">${editingSimulation?"試算案のみ保存・原案はそのまま":"このブラウザに保存"}</span><div class="actions">${!editingSimulation && state.policies.some((x) => x.id === p.id) ? `<button class="button danger" type="button" data-action="delete-policy" data-id="${p.id}">マニフェストから削除</button>` : ""}<button class="button primary" type="submit">${icon("check", 16)}${editingSimulation?"試算案として保存":"政策を保存"}</button></div></div></form>`;
    const content=$("#policy-form .dialog-content"), basic=content.querySelector('.form-section');
    const reference=document.createElement('details');reference.className='editor-reference';reference.innerHTML='<summary>'+icon('sources',20)+'出典・保存に関する説明</summary>';
    for(const node of [...content.children]) { if(node===basic)break;if(!node.classList.contains('simulation-safety'))reference.append(node); }
    content.querySelector('.editor-simple-hint').after(reference);
    window.ManifelatorBlocks?.mount($("#policy-form"));
    const blocks=content.querySelector('.policy-blocks');if(blocks)content.querySelector('.editor-simple-hint').before(blocks);
    if(window.ManifelatorPolicyMap){const geoHost=document.createElement("div");geoHost.id="policy-geo-editor";content.querySelector("#editor-meta").before(geoHost);disposeGeoEditor=window.ManifelatorPolicyMap.mountEditor(geoHost,p.geography,{knownPlaces:state.policies.flatMap(p=>window.ManifelatorGeography.clean(p.geography).places),onChange:(geo,shown)=>{editing.geography=geo;editing.mapInManifest=shown;editorDirty=true;$("#policy-form").dispatchEvent(new Event("input",{bubbles:true}));}});disposeGeoEditor.setMapInManifest(p.mapInManifest);}
    editorDirty=false;
    prepareMoneyInputs();
    if (!editor.open) editor.showModal();
    syncScheduleFields();
    updateEditorMath();
  }
  function syncScheduleFields() {
    if (!$("#policy-form")) return;
    const type = $("#f-schedule-type").value,
      standard = $("#budget-standard"),
      phased = $("#budget-phased"),
      start = $("#start-group"),
      years = $("#years-group"),
      uncosted = $("#f-uncosted"),
      budget = $("#f-budget"),
      annualInputs = [...document.querySelectorAll('[name^="budget_y"]')];
    standard.hidden = type === "phased" || type === "undecided";
    uncosted.closest("label").hidden = standard.hidden;
    phased.hidden = type !== "phased";
    start.hidden = type === "phased" || type === "undecided";
    years.hidden = type !== "recurring";
    if (type === "single") $("#f-years").value = 1;
    budget.disabled = standard.hidden || uncosted.checked;
    annualInputs.forEach((input) => (input.disabled = type !== "phased"));
    $("#f-budget-label").textContent =
      type === "recurring"
        ? "毎年度の事業費（円）"
        : "単年度の事業費（円）";
    $("#funding-schedule-note").textContent =
      type === "undecided"
        ? "時期・金額が未定のため、入力した財源案は年度別集計に含めません。"
        : type === "single"
          ? "公式参照額より増える分（独自政策は全額）に対する、その年度の財源案です。"
          : "各計上年度に同額を充てる簡易な財源案です。年度ごとの差は根拠欄に記載してください。";
  }

  function openPolicyMap(){
    showSmall("自分の政策を地図で見る",'<p class="tiny">このブラウザの下書きです。登録だけでは共通地図に掲載しません。</p><div id="own-policy-map"></div>');
    $("#small-dialog").classList.add("policy-map-dialog");
    disposePolicyMap=window.ManifelatorPolicyMap.mountView($("#own-policy-map"),{records:state.policies,onEdit:id=>{closeSmall();const p=state.policies.find(p=>p.id===id);if(p)openEditor(p);},onSubmit:openMapSubmit});
  }
  function openMapSubmit(){
    const state=outputState();
    let busy=false;
    showSmall("共通地図への掲載を申請",`<p>選んだ政策だけを運営側に送ります。運営側の掲載確認後、限定公開の共通地図・LOD・SPARQLに表示されます。</p><label class="field">政策<select name="mapPolicy" required>${state.policies.map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join("")}</select></label>${field("mapCandidate","候補者・議員・作成者の表示名",state.profile.name,"text",'required maxlength="200"')}${field("mapElection","選挙・政策計画の名称","","text",'required maxlength="200" placeholder="例：2027年横浜市議会議員選挙"')}${field("mapParty","所属（任意）","","text",'maxlength="200"')}<label class="field">共有する文章の利用条件<select name="mapLicense">${options(Object.fromEntries(Object.entries(M.LICENSES).map(([k,v])=>[k,v.name])),state.license)}</select></label><p class="tiny">政策名・目的・対象・成果・財源の説明・位置情報・出典を送ります。予算額は現在の出力設定に従います。コメント・個人の意見・活動記録は送りません。施設所在地と政策対象を区別してください。</p><label class="checkbox-row"><input name="mapRights" type="checkbox" required>送信内容、位置情報、利用条件、掲載範囲を確認した</label><p id="map-submit-status" role="status"></p><details><summary>自分の申請・掲載取り下げ</summary><div id="map-own-submissions">読み込んでいます…</div></details>`, '<button type="button" class="button" data-action="close-small">閉じる</button><button type="submit" class="button primary" '+(state.policies.length?'':'disabled')+'>掲載審査へ送信</button>',async fd=>{
      if(busy)return;busy=true;const el=$("#map-submit-status");try{const p=state.policies.find(p=>p.id===fd.get("mapPolicy"));if(!p)throw Error("政策を選択してください。");const record={title:p.title,candidate:String(fd.get("mapCandidate")),party:String(fd.get("mapParty")||""),election:String(fd.get("mapElection")),quote:p.rationale,summary:"",target:p.target,area:p.area,goal:p.kpi,funding:p.fundingNote,deadline:p.deadline,year:state.profile.startYear,budget:budgetVisible()?M.periodTotal(p):null,scope:"term",tags:policyTags(p).slice(0,12),geography:p.geography,sourceUrl:M.evidenceUrls(p)[0]||"",license:String(fd.get("mapLicense"))};const r=await fetch('/api/manifestos/submissions',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'submit',localPolicyId:p.id,manifestId:state.id,record,rightsChecked:fd.has("mapRights")})}),j=await r.json();if(!r.ok)throw Error(j.error);commit('共通地図への申請番号を記録',s=>{const found=s.policies.find(x=>x.id===p.id);if(found)found.serviceRecordId=j.id;});if(el.isConnected)el.textContent='申請番号：'+j.id+'／審査待ち。今回の申請内容は確認後に反映されます。';await load();}catch(e){if(el.isConnected)el.textContent=e.message;}finally{busy=false;}
    });
    const host=$("#map-own-submissions");
    async function load(){try{const r=await fetch('/api/manifestos/submissions',{credentials:'same-origin'}),j=await r.json();if(!r.ok)throw Error(j.error);if(!host.isConnected)return;host.innerHTML=(j.records||[]).map(r=>`<div class="note"><strong>${esc(r.data.title)}</strong><p>${({pending:'審査待ち',published:'掲載済み',withdrawn:'取り下げ'})[r.status]||esc(r.status)}</p><button type="button" class="button small" data-map-withdraw="${esc(r.id)}">共通地図・LODから取り下げる</button></div>`).join('')||'申請はありません。';}catch(e){if(host.isConnected)host.textContent=e.message;}}
    host.addEventListener('click',async e=>{const b=e.target.closest('[data-map-withdraw]');if(!b)return;e.preventDefault();e.stopPropagation();if(busy)return;busy=true;try{const r=await fetch('/api/manifestos/submissions',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'withdraw',id:b.dataset.mapWithdraw})}),j=await r.json();if(!r.ok)throw Error(j.error);await load();}catch(err){if(host.isConnected)host.textContent=err.message;}finally{busy=false;}});load();
  }

  function readEditor() {
    const form = $("#policy-form"),
      fd = new FormData(form),
      p = structuredClone(editing);
    for (const k of [
      "title",
      "rationale",
      "area",
      "target",
      "kpi",
      "deadline",
      "authority",
      "fundingNote",
      "risks",
    ])
      p[k] = String(fd.get(k) || "").trim();
    p.evidenceUrls = Array.from({ length: 3 }, (_, index) =>
      String(fd.get(`evidenceUrl${index + 1}`) || "").trim(),
    );
    p.evidenceUrl = p.evidenceUrls.find(Boolean) || "";
    p.tags = M.parseTags(fd.get('tags'));
    p.referencePages=M.parseReferencePages(fd.get('referencePages'));
    p.category = p.officialId ? p.category : Number(fd.get("category"));
    p.action = fd.get("action");
    p.scheduleType = String(fd.get("scheduleType") || "single");
    p.annualBudgets = Array.from({ length: 4 }, (_, index) => {
      const value = fd.get(`budget_y${index + 1}`);
      return value === null || value === "" ? null : parseYen(value);
    });
    if (p.scheduleType === "phased") {
      const active = p.annualBudgets
        .map((amount, index) => (amount === null ? null : index))
        .filter((index) => index !== null);
      p.budget = null;
      p.start = active.length ? active[0] + 1 : 1;
      p.years = active.length ? active.at(-1) - active[0] + 1 : 1;
    } else if (p.scheduleType === "undecided") {
      p.budget = null;
      p.annualBudgets = [null, null, null, null];
      p.start = 1;
      p.years = 1;
    } else {
      p.budget = fd.has("uncosted")
        ? null
        : fd.get("budget") === ""
          ? null
          : parseYen(fd.get("budget"));
      p.annualBudgets = [null, null, null, null];
      p.start = Number(fd.get("start"));
      p.years = p.scheduleType === "recurring" ? Number(fd.get("years")) : 1;
    }
    for (const k of Object.keys(M.FUNDS))
      p.funding[k] = parseYen(fd.get("fund_" + k)) ?? 0;
    return p;
  }
  function updateEditorMath() {
    if (!editing || !$("#policy-form")) return;
    const p = readEditor(),
      d = M.periodDelta(p, P),
      cost = M.periodTotal(p),
      funding = M.fundingPeriodTotal(p),
      gap = d === null ? null : Math.max(Math.max(d, 0) - funding, 0);
    $("#editor-meta-status").textContent = `${M.CATEGORIES[p.category]} / タグ${p.tags.length}件 / 参考ページ${p.referencePages.length}件`;
    $("#editor-budget-status").textContent = `${M.SCHEDULES[p.scheduleType]} / ${cost === null ? "未積算" : M.money(cost) + "（任期中）"} / 財源案${Object.values(p.funding).some(v => v !== 0) || p.fundingNote ? "あり" : "未記入"}`;
    const outcomeCount = [p.kpi,p.deadline,p.authority !== "未確認" ? p.authority : "",p.risks,...p.evidenceUrls].filter(Boolean).length;
    $("#editor-outcomes-status").textContent = outcomeCount ? `${outcomeCount}項目記入済み` : "未記入・あとで設定できます";
    $("#editor-math").innerHTML =
      `<div><small>公式参照額との差額</small><strong>${M.compact(d)}</strong></div><div><small>任期中の提案額</small><strong>${M.compact(cost)}</strong></div><div><small>任期中の未充当</small><strong style="color:${gap ? "var(--red)" : "inherit"}">${M.compact(gap)}</strong></div>`;
  }
  function confirm(title, message, fn) {
    confirmAction = fn;
    showSmall(
      title,
      `<p>${esc(message)}</p>`,
      '<button class="button" type="button" data-action="close-small">キャンセル</button><button class="button danger" type="button" data-action="confirm">実行する</button>',
    );
  }
  function answerDialog(id) {
    const r = allRequests().find((r) => r.id === id);
    if (!r) return;
    const a = state.responses[id] || {
      stance: "判断保留",
      reason: "",
      policyIds: [],
    };
    showSmall(
      "意見への回答記録",
      `<h3>${esc(r.title)}</h3><p class="muted" style="font-size:14px">${esc(r.detail)}</p><div class="field"><label class="label" for="f-stance">回答</label><select name="stance" id="f-stance">${options(Object.fromEntries(M.STANCES.map((x) => [x, x])), a.stance)}</select></div><div class="field"><label for="request-workflow">対応状況（送信とは別）</label><select id="request-workflow" name="workflow">${options({未読:"未読",確認中:"確認中",回答下書き:"回答下書き",完了:"完了"},a.workflow||"未読")}</select></div>${field("deliveredAt","実際に別経路で回答を届けた日（任意）",a.deliveredAt||"","date")}${area("reason", "理由・実現方法", a.reason)}<div class="field"><div class="label">対応する政策</div>${state.policies.map((p) => `<label class="checkbox-row" style="margin:8px 0"><input type="checkbox" name="policyIds" value="${p.id}" ${a.policyIds.includes(p.id) ? "checked" : ""}>${esc(p.title)}</label>`).join("") || "<small>「公式事業から政策をつくる」で政策を登録すると選択できます。</small>"}</div>`,
      '<button class="button primary" type="submit">回答を保存</button>',
      (fd) => {
        if (
          commit(
            "意見への回答記録を保存",
            (s) =>
              (s.responses[id] = {
                workflow:String(fd.get("workflow")||"未読"),deliveredAt:String(fd.get("deliveredAt")||""),
                stance: fd.get("stance"),
                reason: String(fd.get("reason")).trim(),
                policyIds: fd.getAll("policyIds"),
              }),
          )
        ) {
          closeSmall();
          toast("回答と対応政策を記録しました");
        }
      },
    );
  }
  function requestDialog() {
    showSmall(
      "受け取った意見を登録",
      '<p>政策作成者が受け取った意見の要点を記録してください。</p>' +
      field("title", "意見の件名", null, "text", 'required maxlength="200"') +
        area("detail", "背景・解決したい課題", "") +
        area("criterion", "何をもって実現を確認するか", "") + field("receiptId","外部受付番号・台帳番号（任意）","","text",'maxlength="100"') + field("receivedAt","受け取った日",new Date().toISOString().slice(0,10),"date") + field("channel","受け取った経路（例：メール・面談・外部フォーム）","","text",'maxlength="100"') +
        '<div class="note">この端末に管理用の記録を保存します。投稿の受付や相手への送信は行いません。氏名・連絡先は記入しないでください。</div>',
      '<button class="button primary" type="submit">意見を記録</button>',
      (fd) => {
        if (
          commit("受け取った意見を登録", (s) =>
            s.requests.push({
              id: M.uid(),
              title: String(fd.get("title")).trim(),
              detail: String(fd.get("detail")).trim(),
              criterion: String(fd.get("criterion")).trim(),
              receiptId:String(fd.get("receiptId")||"").trim(),receivedAt:String(fd.get("receivedAt")||""),channel:String(fd.get("channel")||"").trim(),
              category: "手動登録した意見",
              origin: "政策作成者による手動登録（端末内・未公開）",
            }),
          )
        ) {
          closeSmall();
          toast("意見を記録しました");
        }
      },
    );
  }
  function dialogueDialog(id) {
    const p = state.policies.find((p) => p.id === id);
    if (!p) return;
    showSmall(
      "政策への意見・回答記録",
      `<h3>${esc(p.title)}</h3><div class="note warning">政策作成者が受け取った意見と回答を手動で記録する欄です。この端末に保存され、相手には送信されません。以前の模擬記録も含まれます。</div>${p.comments.map((c) => `<article class="comment"><small>${esc(c.author)} / ${dateText(c.createdAt)}</small><p>${esc(c.body)}</p><span class="tag">${esc(c.status)}</span>${c.response ? `<p><strong>作成者の回答</strong><br>${esc(c.response)}</p>` : ""}<button class="text-button" type="button" data-action="reply" data-id="${p.id}" data-comment="${c.id}">回答・処理状況を記録</button></article>`).join("")}<h3 style="margin-top:24px">受け取った意見を記録</h3>${field("author", "意見の出所（氏名は不要）", "", "text", 'required maxlength="80"')}${area("body", "意見・改善案", "")}`,
      '<button class="button primary" type="submit">端末内に記録</button>',
      (fd) => {
        const body = String(fd.get("body")).trim();
        if (!body) {
          $("#small-error").textContent = "意見を入力してください。";
          $("#small-error").classList.add("show");
          return;
        }
        if (p.comments.length >= 100) {
          toast("1政策あたり100件までです");
          return;
        }
        if (
          commit("模擬意見を記録", (s) =>
            s.policies
              .find((x) => x.id === id)
              .comments.push({
                id: M.uid(),
                author: String(fd.get("author")).trim(),
                body,
                response: "",
                status: "未回答",
                createdAt: M.date(),
              }),
          )
        )
          dialogueDialog(id);
      },
    );
  }
  function replyDialog(id, cid) {
    const p = state.policies.find((p) => p.id === id),
      c = p?.comments.find((c) => c.id === cid);
    if (!c) return;
    showSmall(
      "意見への回答",
      `<div class="comment"><p>${esc(c.body)}</p></div><div class="field"><label class="label" for="f-status">処理状況</label><select name="status" id="f-status">${options(Object.fromEntries(["未回答", "採用", "一部採用", "検討中", "不採用"].map((x) => [x, x])), c.status)}</select></div>${area("response", "回答・採否の理由", c.response)}`,
      '<button class="button primary" type="submit">回答を記録</button>',
      (fd) => {
        if (
          fd.get("status") !== "未回答" &&
          !String(fd.get("response")).trim()
        ) {
          toast("採否・検討状況の理由を入力してください");
          return;
        }
        if (
          commit("模擬意見への回答を記録", (s) =>
            Object.assign(
              s.policies
                .find((x) => x.id === id)
                .comments.find((x) => x.id === cid),
              {
                status: fd.get("status"),
                response: String(fd.get("response")).trim(),
              },
            ),
          )
        )
          dialogueDialog(id);
      },
    );
  }
  function download(name, body, type = "application/json") {
    name=window.ManifelatorMunicipality.fileName(name);
    const blob = new Blob([body], { type }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast("書き出しを開始しました");
  }
  function policyExport(s = outputState(), showBudget = budgetVisible() && s.outputOptions.showBudget) {
    return window.ManifelatorOutput.publicManifest({
      applicationEdition: window.ManifelatorMunicipality.edition(),
      outputOptions:structuredClone(s.outputOptions),
      format: "manifelator-manifest",
      schemaVersion: 2,
      manifestId: s.id,
      exportedAt: M.date(),
      status: "draft_unverified",
      visibility: "not_published",
      profile: { ...s.profile, title: M.manifestTitle(s.profile) },
      license: s.license,
      source: { ...meta },
      budgetReferenceSource: pageMapReady()?{sourceId:B.sourceId,title:B.title,url:B.url,pdfHash:B.pdfHash,catalogHash:B.catalogHash,checkedAt:B.checkedAt,printedPages:B.printedPages,pdfPages:B.pdfPages}:null,
      assumptions: {
        currency: "JPY",
        costMethod:
          "single-year by default; recurring or year-specific only when selected",
        baselineYear: 2026,
        baselineIsSingleFiscalYear: true,
        autoMultiplyBaselineByTerm: false,
        includesDebtService: false,
        includesPostTermCosts: false,
      },
      totals: M.calc(s.policies, P),
      policies: s.policies.map(({ comments, ...p }) => ({
        ...p,
        draftURI:"urn:uuid:"+p.id,
        draftManifestURI:"urn:uuid:"+s.id,
        draftURIStatus:"local_identifier",
        serviceURI:p.serviceRecordId?location.origin+"/manifestos/id/policy/"+p.serviceRecordId:null,
        implementationYears: M.yearAmounts(p).map((v,i)=>v === undefined ? null : s.profile.startYear+i).filter(v=>v !== null),
        sourceUrls: M.evidenceUrls(p),
        relatedPolicyIds: M.relatedPolicies(p,s.policies).map(other=>other.id),
        budgetReferences: budgetReferences(p),
        policyOrigin: p.officialId ? "official_reference" : "custom_policy",
        policyOriginLabel: p.officialId
          ? "横浜市公式事業を参照"
          : "独自政策",
        officialReference: p.officialId
          ? P.find((x) => x.id === p.officialId)
          : null,
        yearlyProposedJpy: M.yearAmounts(p),
        periodProposedJpy: M.periodTotal(p),
        officialReferencePeriodJpy: M.referencePeriodTotal(p, P),
        deltaPeriodJpy: M.periodDelta(p, P),
        fundingPeriodJpy: M.fundingPeriodTotal(p),
      })),
      requests: [...M.REQUESTS, ...s.requests].filter(r=>!s.outputScoped||s.responses[r.id]),
      responses: s.responses,
    }, showBudget);
  }
  function openManifestAI(){
    const snapshot=policyExport(),AI=window.ManifelatorManifestAI;
    if(!snapshot.policies.length){toast('先に政策を1件保存してください。');return;}
    showSmall('自分のAIへ渡す・図解する',`<div class="field-row"><label class="field">利用先<select id="manifest-ai-target">${Object.entries(AI.targets).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label class="field">作りたいもの・目的<select id="manifest-ai-purpose">${Object.entries(AI.purposes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label></div><label class="field">対象の政策<select id="manifest-ai-scope"><option value="">マニフェスト全体（${snapshot.policies.length}政策）</option>${snapshot.policies.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></label><label class="field">追加の希望・質問（任意）<textarea id="manifest-ai-question" maxlength="2000" placeholder="例：大きな文字で、青を基調にした図解"></textarea></label><label class="checkbox-row"><input id="manifest-ai-creator" type="checkbox">作成者名・表紙の文章も含める</label><p class="tiny">金額欄：${snapshot.outputOptions.showBudget?'含めます':'除外します'}。市民意見・回答・活動記録・SNS原文・取込引用・未採用試算は除外。本文の個人情報・金額は自動で消しません。</p><div class="note"><strong>資料を渡す → プロンプトを貼る → 原案と照合</strong><p id="manifest-ai-guidance"></p></div><label class="field">1. 政策資料を確認<textarea id="manifest-ai-source" rows="6" readonly></textarea></label><label class="field">2. プロンプトを確認<textarea id="manifest-ai-instruction" rows="6" readonly></textarea></label><details><summary>ほかのコピー・保存方法</summary><div class="policy-actions"><button type="button" class="button" id="manifest-ai-source-copy">政策資料をコピー</button><button type="button" class="button" id="manifest-ai-prompt-download">プロンプトをTXT保存</button><button type="button" class="button" id="manifest-ai-copy">資料＋プロンプトをコピー</button><button type="button" class="button" id="manifest-ai-download">まとめてTXT保存</button></div><textarea id="manifest-ai-preview" rows="6" readonly aria-label="資料とプロンプトをまとめたプレビュー"></textarea></details><p id="manifest-ai-status" role="status"></p><p class="tiny">外部AIへ自動送信しません。利用枠・料金は利用先によります。画像の文字・数値・年度・出典を確認してから配布してください。原案は変更しません。</p>`, '<button type="button" class="button" id="manifest-ai-source-download">1. 政策資料TXTを保存</button><button type="button" class="button primary" id="manifest-ai-prompt-copy">2. プロンプトをコピー</button>');
    $('#small-form .dialog-foot .tiny').textContent='自動送信なし・原案は変更しません';
    let packet;
    const update=()=>{packet=AI.prepare(snapshot,{target:$('#manifest-ai-target').value,purpose:$('#manifest-ai-purpose').value,policyId:$('#manifest-ai-scope').value,includeCreator:$('#manifest-ai-creator').checked,question:$('#manifest-ai-question').value});$('#manifest-ai-source').value=packet.sourceText;$('#manifest-ai-instruction').value=packet.instruction;$('#manifest-ai-preview').value=packet.prompt;$('#manifest-ai-guidance').textContent=packet.guidance;$('#manifest-ai-status').textContent=packet.data.policies.length+'政策 / '+packet.prompt.length.toLocaleString('ja-JP')+'文字'+(packet.prompt.length>50000?'。資料が長いため、政策1件ずつの出力を検討してください。':'');};
    ['#manifest-ai-target','#manifest-ai-scope','#manifest-ai-purpose','#manifest-ai-creator'].forEach(s=>$(s).addEventListener('change',update));$('#manifest-ai-question').addEventListener('input',update);
    const copy=async(selector)=>{const field=$(selector),text=field.value,status=$('#manifest-ai-status');try{if(!navigator.clipboard?.writeText)throw Error('unavailable');await navigator.clipboard.writeText(text);if(status.isConnected)status.textContent='コピーしました。案内に従って利用先へ手動で貼り付けてください。';}catch{if(!status.isConnected||!field.isConnected)return;field.closest('details')?.setAttribute('open','');field.focus();field.select();status.textContent='自動コピーを利用できません。選択した内容を手動でコピーするか、TXTで保存してください。';}};
    $('#manifest-ai-copy').addEventListener('click',()=>copy('#manifest-ai-preview'));$('#manifest-ai-source-copy').addEventListener('click',()=>copy('#manifest-ai-source'));$('#manifest-ai-prompt-copy').addEventListener('click',()=>copy('#manifest-ai-instruction'));
    const save=(name,text)=>{download(name,text,'text/plain;charset=utf-8');$('#manifest-ai-status').textContent='保存を開始しました。外部AIへは送信していません。';};
    $('#manifest-ai-download').addEventListener('click',()=>save('manifelator-ai-analysis.txt',packet.prompt));$('#manifest-ai-source-download').addEventListener('click',()=>save('manifelator-policy-source.txt',packet.sourceText));$('#manifest-ai-prompt-download').addEventListener('click',()=>save('manifelator-'+packet.target+'-'+packet.purpose+'-prompt.txt',packet.instruction));update();
  }
  function exportLD() {
    const x = policyExport(),
      license = M.LICENSES[state.license];
    const termSetId = "urn:manifelator:" + state.id + ":tags";
    const termId = tag => termSetId + ":" + encodeURIComponent(M.tagKey(tag));
    const terms = new Map();
    x.policies.forEach(p=>(p.tags || []).forEach(tag=>{
      const id=termId(tag);
      if(!terms.has(id))terms.set(id,{"@type":"DefinedTerm","@id":id,name:tag,termCode:M.tagKey(tag),inDefinedTermSet:{"@id":termSetId}});
    }));
    const ld = {
      "@context": {
        "@vocab": "https://schema.org/",
        mf: municipality.vocabularyBase+"vocab/#",
        dcterms: "http://purl.org/dc/terms/",
        "mf:proposal": { "@id": "mf:proposal", "@type": "@json" },
      },
      "@type": "CreativeWork",
      "@id": "urn:uuid:" + state.id,
      "mf:editionCode": municipality.editionCode,
      "mf:municipalityId": municipality.id,
      "mf:targetCouncilName": municipality.councilName,
      "mf:targetCouncilType": municipality.councilType,
      name: M.manifestTitle(state.profile),
      creator: {
        "@type": "Person",
        name: state.profile.name || "作成者未設定",
      },
      dateModified: state.updatedAt,
      creativeWorkStatus: "Draft; identity not verified",
      ...(license.url ? { license: license.url } : {}),
      citation: [meta.url,L.BASE],
      ...(terms.size ? {about:{"@type":"DefinedTermSet","@id":termSetId,name:"このマニフェストの関連付け用タグ",description:"作成者が入力したタグ。同じタグによる関連付けであり、因果関係・政策の同一性・外部概念との一致は未検証。",hasDefinedTerm:[...terms.values()]}} : {}),
      hasPart: x.policies.map((p) => ({
        "@type": "CreativeWork",
        "@id": "urn:uuid:" + p.id,
        name: p.title,
        description: p.rationale,
        about: [{"@type":"Thing",name:M.CATEGORIES[p.category]},...(p.tags || []).map(tag=>({"@id":termId(tag)}))],
        keywords: p.tags || [],
        ...(p.relatedPolicyIds.length ? {"dcterms:relation":p.relatedPolicyIds.map(id=>({"@id":"urn:uuid:"+id}))} : {}),
        "mf:targetRegion": window.ManifelatorGeography.clean(p.geography).citywide?[{"@id":window.ManifelatorGeography.regionURI(location.origin+"/manifestos","")}]:window.ManifelatorGeography.clean(p.geography).districts.map(id=>({"@id":window.ManifelatorGeography.regionURI(location.origin+"/manifestos",id)})),
        location: window.ManifelatorGeography.clean(p.geography).places.map(place=>({"@id":"urn:uuid:"+p.id+":place:"+place.id,"@type":"Place",name:place.label,"mf:locationRelation":place.relation,"mf:geometry":JSON.stringify(place.geometry),...(place.sourceUrl?{citation:place.sourceUrl}:{})})),
        "mf:policyOrigin": p.policyOrigin,
        ...(p.officialId || p.sourceUrls.length || p.budgetReferences.length
          ? {
              citation: [
                ...(p.officialId ? [meta.url,L.BASE+"id/budget/"+p.officialId+"/"] : []),
                ...p.sourceUrls,
                ...p.budgetReferences.map(r=>r.url),
              ],
            }
          : {}),
        "mf:proposal": p,
      })),
      description:
        "LOD公開準備用。タグの識別子はこのマニフェスト内のURN。同じタグの政策を相互参照するが、同義語・因果関係を推定しない。mf語彙は公開定義を参照。公式事業は公開カタログのHTTP識別URLへ接続するが、このファイル自体のWeb公開・4スター公開を保証しない。",
    };
    download(
      "manifelator-manifest.jsonld",
      JSON.stringify(ld, null, 2),
      "application/ld+json",
    );
  }
  function exportCSV() {
    const state=outputState();
    const fiscalYears = Array.from(
      { length: 4 },
      (_, index) => state.profile.startYear + index,
    );
    const columns = [
      "policy_id",
      "service_policy_uri",
      "district_tags",
      "geography_geojson",
      "map_in_manifest",
      "title",
      "category",
      "policy_origin",
      "policy_origin_label",
      "action",
      "schedule_type",
      "standard_amount_jpy",
      ...fiscalYears.map((year) => `budget_${year}_jpy`),
      "official_2026_jpy",
      "official_reference_period_jpy",
      "delta_period_jpy",
      "start_year",
      "active_years",
      "period_total_jpy",
      "area",
      "target",
      "rationale",
      "tags",
      "reference_pages",
      "kpi",
      "deadline",
      "authority_self_reported",
      ...Object.keys(M.FUNDS).map(
        (k) => "fund_" + k + "_per_active_year_jpy",
      ),
      "funding_note",
      "risks",
      "evidence_url_1",
      "evidence_url_2",
      "evidence_url_3",
      "official_project_id",
      "source_url",
      "source_row",
      "source_sha256",
      "proposal_license",
      "document_sources_json",
      "edition_code","municipality_id","target_council_name","target_council_type",
    ];
    const rows = state.policies.map((p) => [
      p.id,
      p.serviceRecordId?location.origin+"/manifestos/id/policy/"+p.serviceRecordId:"",
      window.ManifelatorGeography.labels(window.ManifelatorGeography.clean(p.geography)).join(" | "),
      JSON.stringify(window.ManifelatorGeography.clean(p.geography)),
      p.mapInManifest!==false,
      p.title,
      M.CATEGORIES[p.category],
      p.officialId ? "official_reference" : "custom_policy",
      p.officialId ? "横浜市公式事業を参照" : "独自政策",
      M.ACTIONS[p.action],
      p.scheduleType,
      p.budget,
      ...M.yearAmounts(p).map((amount) =>
        amount === undefined ? null : amount,
      ),
      M.base(p, P),
      M.referencePeriodTotal(p, P),
      M.periodDelta(p, P),
      p.scheduleType === "undecided"
        ? null
        : state.profile.startYear + p.start - 1,
      M.activeYearCount(p),
      M.periodTotal(p),
      p.area,
      p.target,
      p.rationale,
      (p.tags || []).join(' | '),
      budgetReferences(p).map(r=>`${r.page}:${r.kind}`).join(' | '),
      p.kpi,
      p.deadline,
      p.authority,
      ...Object.keys(M.FUNDS).map((k) => p.funding[k]),
      p.fundingNote,
      p.risks,
      ...Array.from(
        { length: 3 },
        (_, index) => M.evidenceUrls(p)[index] || "",
      ),
      p.officialId,
      p.officialId ? meta.url : "",
      p.officialId ? P.find((x) => x.id === p.officialId).sourceRow : "",
      p.officialId ? meta.sha256 : "",
      state.license,
      JSON.stringify(p.documentSources||[]),
      municipality.editionCode,municipality.id,municipality.councilName,municipality.councilType,
    ]);
    download(
      "manifelator-policies.csv",
      "\ufeff" +
        [columns, ...rows].map(row=>row.filter((_,i)=>budgetVisible() || (!columns[i].endsWith("_jpy") && columns[i] !== "funding_note")))
          .map((row) => row.map(M.csvCell).join(","))
          .join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  function freeze() {
    if (!state.policies.length) {
      toast("先に政策を登録してください");
      return;
    }
    if (state.snapshots.length >= 20) {
      toast("保存版は20件までです。全体をバックアップしてください。");
      return;
    }
    showSmall(
      "この版を保存",
      field(
        "label",
        "保存版の名前",
        `第${state.snapshots.length + 1}版`,
        "text",
        'required maxlength="100"',
      ) +
        '<div class="note">今の政策・提案・回答・表紙・ライセンスを保存します。保存版は編集されません。ただし端末内記録であり、電子署名付きの改ざん防止証明ではありません。</div>',
      '<button class="button primary" type="submit">版を保存する</button>',
      (fd) => {
        const snapshot = structuredClone(state);
        snapshot.snapshots = [];
        snapshot.history = [];
        if (
          commit("マニフェストの版を保存", (s) =>
            s.snapshots.push({
              id: M.uid(),
              at: M.date(),
              label: String(fd.get("label")).trim(),
              workspace: snapshot,
            }),
          )
        ) {
          closeSmall();
          toast("現在の版を保存しました");
        }
      },
    );
  }
  function navigate(to) {
    if (route === to) {
      render();
      return;
    }
    location.hash = to;
  }
  document.addEventListener("click", (e) => {
    const menu = $("#app-menu");
    if (menu.open && !menu.contains(e.target)) menu.open = false;
    const el = e.target.closest("button,a");
    if (!el) return;
    if(el.dataset.action==="import-manifest"){e.preventDefault();if(window.ManifelatorWorkflow)window.ManifelatorWorkflow.policyId="";navigate("manifest");return;}
    if (el.dataset.action === "visual-metric") { visualMetric=el.dataset.metric==='count'?'count':'budget';render();return; }
    if (el.dataset.action === "visual-category") { openVisualCategory(el.dataset.categoryId);return; }
    if (el.dataset.action === "visual-edit") { const p=state.policies.find(p=>p.id===el.dataset.id);if(p){closeSmall();openEditor(p);}return; }
    if (el.dataset.action === "video-open") { openVideo(el.dataset.video); return; }
    if (el.dataset.action === "app-update-check") { void checkAppVersion(); return; }
    if (el.dataset.action === "app-reload") {
      if(!el.hidden && $('#app-update-status')?.dataset.state==='available')confirm('新しいバージョンを読み込みますか？','保存していないフォーム入力は失われます。必要な内容を保存・バックアップしてから読み込んでください。保存済みの政策は削除しません。',()=>location.reload());
      return;
    }
    if (el.dataset.helpTarget) {
      e.preventDefault();pendingHelpTarget=el.dataset.helpTarget;pendingHelpGuide=null;navigate("help");return;
    }
    if (el.dataset.helpGuide) {
      e.preventDefault();
      pendingHelpTarget=null;pendingHelpGuide=el.dataset.helpGuide;
      navigate("help");
      return;
    }
    if (el.dataset.nav) {
      menu.open = false;
      if(el.dataset.importEntry)I.setMode(el.dataset.importEntry);
      navigate(el.dataset.nav);
      return;
    }
    if (el.dataset.tab) {
      view.tab = el.dataset.tab;
      render();
      return;
    }
    if (el.dataset.category) {
      view.category = el.dataset.category;
      view.page = 1;
      render();
      return;
    }
    if (el.dataset.page) {
      view.page = Number(el.dataset.page);
      $("#catalog-results").innerHTML = catalogResults();
      $("#catalog-results").scrollIntoView({
        block: "start",
        behavior: "smooth",
      });
      return;
    }
    if (el.dataset.amount) {
      const n = $("#f-budget");
      $("#f-uncosted").checked = false;
      n.disabled = false;
      n.value =
        el.dataset.amount === "reset"
          ? 0
          : Math.min(M.MAX, (parseYen(n.value) || 0) + Number(el.dataset.amount));
      formatMoneyInput(n);
      editorDirty=true;$("#save-status").textContent="入力中・まだ保存していません";
      updateEditorMath();
      return;
    }
    if (["edit-policy","matrix-tag"].includes(el.dataset.action)) e.preventDefault();
    const a = el.dataset.action,
      id = el.dataset.id;
    if (!a) return;
    if(a==='registry-draft'){const p=state.policies.find(p=>p.id===id);if(p){window.ManifelatorRegistry.fromPolicy(p,state.profile);navigate('registry');}return;}
    if(a==='start-activity'){const p=state.policies.find(p=>p.id===id);if(!p)return;showSmall('議員活動への引き継ぎ',`<h3>${esc(p.title)}</h3><p>テーマ名：${esc(p.title)}</p><p>目標：${esc(p.rationale||'未記入')}</p><p>政策との関連を保存します。既にあるテーマは編集画面を開き、重複追加を防ぎます。</p>`, '<button class="button primary" type="submit">内容を確認して活動画面へ</button>',()=>{closeSmall();activityPolicyId=id;navigate('activity');});return;}
    if(a==='simulation-create'){simulationCreate(id);return;}
    if(a==='simulation-edit'){const v=state.simulations.find(v=>v.id===id);if(v&&v.status==='trial')openEditor(v.draft,v.id);return;}
    if(a==='simulation-note'){const v=state.simulations.find(v=>v.id===id);if(!v||v.status!=='trial')return;showSmall('試す条件・変更理由',field('simulationLabel','試算名',v.label,'text','required maxlength="100"')+area('simulationReason','試す条件・変更理由',v.reason).replace('maxlength="3000"','maxlength="2000"'),'<button class="button primary" type="submit">保存する</button>',fd=>{if(commit('試算の条件を更新',s=>{const x=s.simulations.find(x=>x.id===id);x.label=String(fd.get('simulationLabel')||'').trim();x.reason=String(fd.get('simulationReason')||'').trim();x.updatedAt=M.date();}))closeSmall();});return;}
    if(a==='simulation-delete'){const v=state.simulations.find(v=>v.id===id);if(v)confirm('試算を削除しますか？','試算内の原案・修正案・変更理由を削除します。政策管理の現在の政策は変更しません。原案を残す場合は先にバックアップしてください。',()=>{if(commit('政策の試算を削除',s=>s.simulations=s.simulations.filter(v=>v.id!==id)))toast('試算を削除しました。');});return;}
    if(a==='simulation-adopt'){
      const v=state.simulations.find(v=>v.id===id);if(!v)return;const error=S.adoptionError(v,state);if(error){toast(error);return;}
      confirm('修正案を政策へ反映しますか？','政策管理の内容を修正案で更新します。試算内の原案と採用した修正案は保存し、議員活動の控えは自動変更しません。',()=>{
        const current=state.simulations.find(v=>v.id===id);if(!current)return;const error=S.adoptionError(current,state);if(error){toast(error);return;}
        if(commit('修正案「'+current.label+'」を政策へ反映',s=>{const x=s.simulations.find(v=>v.id===id),index=s.policies.findIndex(p=>p.id===x.policyId);const comments=s.policies[index].comments;s.policies[index]={...structuredClone(x.draft),comments,updatedAt:M.date()};x.status='adopted';x.adoptedAt=M.date();}))toast('修正案を反映しました。原案は試算内に残っています。');
      });return;
    }
    if(a==='manifest-ai'){openManifestAI();return;}
    if(a==='analysis-prepare'){analysisPreparation();return;}
    if(a==='matrix-tag'){Object.assign(dashboardView,{query:'',status:'all',tag:el.dataset.tag});navigate('dashboard');return;}
    if(a==='budget-pages'){openBudgetPages(Number(el.dataset.budgetPage || 1));return;}
    if(a==='budget-reference-choose'){if($('#editor-dialog').open){toast('先に元の政策編集を保存・終了してください');return;}closeSmall();openEditor(state.policies.find(p=>p.officialId===id) || M.newPolicy(P.find(p=>p.id===id)));return;}
    if(a === 'dashboard-reset'){Object.assign(dashboardView,{query:'',tag:'',status:'all'});render();return;}
    if(a === 'related-policies'){relatedDialog(id);return;}
    if(a === 'related-edit'){if($('#editor-dialog').open){toast('先に元の政策編集を保存・終了してください');return;}closeSmall();openEditor(state.policies.find(p=>p.id===id));return;}
    if(a === 'document-policy'){const target=el.closest('.document')?.querySelector(`[data-document-policy="${id}"]`);target?.scrollIntoView({block:'start'});target?.focus();return;}
    if (a === "image-open") { void openImages();return; }
    if (a === "image-generate") { void generateImages();return; }
    if (a === "image-alt-copy") { void copyImageAlt();return; }
    if (a === "image-send") { void sendImage();return; }
    if (a === "policy-share-open") { openPolicyShare();return; }
    if (a === "policy-send") { void sendPolicyText();return; }
    if (a === "policy-copy") { void copyPolicyText();return; }
    if (a.startsWith("sns-")) { void snsAction(a,el);return; }
    if (a === "resume-policies" || a === "browse-official") { view.tab=a === "resume-policies" ? "mine" : "catalog";navigate("explore");return; }
    if (a === "undo-edit" || a === "redo-edit") {
      const from = a === "undo-edit" ? undoStack : redoStack;
      const to = a === "undo-edit" ? redoStack : undoStack;
      if (!from.length) return;
      const target = from.at(-1), current = structuredClone(state);
      if (commit(a === "undo-edit" ? "変更を取り消し" : "変更をやり直し", s => {
        const revision = s.revision, history = s.history;
        Object.assign(s, structuredClone(target), { revision, history });
      }, false)) { from.pop(); to.push(current); render(); }
      return;
    }
    if (a === "move-up" || a === "move-down") {
      const index = state.policies.findIndex(p => p.id === id);
      const destination = index + (a === "move-up" ? -1 : 1);
      if (index < 0 || destination < 0 || destination >= state.policies.length) return;
      commit("政策の掲載順を変更", s => {
        [s.policies[index], s.policies[destination]] = [s.policies[destination], s.policies[index]];
      });
      document.querySelector(`[data-action="${a}"][data-id="${id}"]`)?.focus();
      return;
    }
    if (a === "choose") {
      const p =
        state.policies.find((p) => p.officialId === id) ||
        M.newPolicy(P.find((p) => p.id === id));
      openEditor(p);
    }
    if (a === "new-policy") {
      if (state.policies.length >= 200) {
        toast("この版では政策は200件までです。");
        return;
      }
      openEditor(M.newPolicy());
    }
    if(a==='starter-template'||a==='starter-sample'){
      if(state.policies.length>=200){toast('この版では政策は200件までです。');return;}
      const category=a==='starter-sample'?1:Number($('#starter-template').value);
      openEditor(Care.templateDraft(category,M,a==='starter-sample'));editorDirty=true;
      $('#save-status').textContent='ひな形の内容を確認して保存してください';
    }
    if (a === "edit-policy") {
      const p = state.policies.find((p) => p.id === id);
      if (p) openEditor(p);
    }
    if (a === "profile") profileDialog();
    if (a === "close-editor") closeEditor();
    if (a === "editor-continue") continueEditor();
    if (a === "editor-discard") closeEditor(true);
    if (a === "policy-map") openPolicyMap();
    if (a === "map-submit") openMapSubmit();
    if (a === "close-small") closeSmall();
    if (a === "clear-filter") {
      Object.assign(view, { query: "", category: "all", page: 1 });
      render();
    }
    if (a === "answer") answerDialog(id);
    if (a === "new-request") {
      if (state.requests.length >= 100) {
        toast("独自提案は100件までです");
        return;
      }
      requestDialog();
    }
    if (a === "dialogue") dialogueDialog(id);
    if (a === "reply") replyDialog(id, el.dataset.comment);
    if (a === "delete-policy")
      confirm(
        "政策を削除しますか",
        "この政策と端末内の模擬コメントを削除します。市民の提案との関連も解除します。保存した過去版には残ります。",
        () => {
          if (
            commit("政策を削除", (s) => {
              s.policies = s.policies.filter((p) => p.id !== id);
              Object.values(s.responses).forEach(
                (r) => (r.policyIds = r.policyIds.filter((x) => x !== id)),
              );
            })
          ) {
            closeEditor();
            toast("政策を削除しました。自分の政策の「元に戻す」で復元できます。");
          }
        },
      );
    if (a === "confirm") {
      const fn = confirmAction;
      closeSmall();
      confirmAction = null;
      fn?.();
    }
    if (a === "export-backup") exportBackup();
    if (a === "export-json")
      download(
        "manifelator-manifest.json",
        JSON.stringify(policyExport(), null, 2),
      );
    if (a === "export-csv") exportCSV();
    if (a === "export-ld") exportLD();
    if (a === "print") {
      $("#print-content").innerHTML = docMarkup();
      const previousTitle = document.title;
      document.title = M.manifestTitle(state.profile)+" - "+municipality.editionCode;
      window.addEventListener(
        "afterprint",
        () => {
          document.title = previousTitle;
        },
        { once: true },
      );
      const images=[...$("#print-content").querySelectorAll('.manifest-policy-map image')].map(n=>n.getAttribute('href'));
      if(images.length){const prepare=url=>new Promise(resolve=>{const image=new Image(),timer=setTimeout(()=>resolve(false),7000);image.onload=()=>{clearTimeout(timer);resolve(true);};image.onerror=()=>{clearTimeout(timer);resolve(false);};image.src=url;});Promise.all(images.map(prepare)).then(ok=>{if(ok.every(Boolean))window.print();else{document.title=previousTitle;toast("背景地図を取得できません。通信を確認するか、地図掲載を外して印刷してください。");}});}else window.print();
    }
    if (a === "freeze") freeze();
    if (a === "view-snapshot") {
      const v = state.snapshots.find((x) => x.id === id);
      if (v)
        showSmall("保存版：" + esc(v.label), docMarkup(v.workspace, v.label));
    }
    if (a === "export-snapshot") {
      const v = state.snapshots.find(x => x.id === id);
      if (v) download("manifelator-manifest-" + v.id + ".json", JSON.stringify({
        ...policyExport(v.workspace), version: { id:v.id, label:v.label, savedAt:v.at }
      }, null, 2));
    }
    if (a === "import") $("#import-file").click();
    if (a === "recover-raw")
      download("manifelator-unreadable-backup.json", rawSaved || "{}");
    if (a === "reset") {
      if (conflict || storageBlocked) { toast("先にデータを退避し、競合・復元の問題を解消してください。"); return; }
      confirm(
        "政策作成の入力データをリセットしますか？",
        `政策${state.policies.length}件・登録した意見${state.requests.length}件・回答・模擬コメント・保存版${state.snapshots.length}件・政策の試算${state.simulations.length}件・変更履歴・SNS・原稿の入力途中の内容を削除します。保存済みの作成者情報・出力設定と公式データは残ります。議員活動のサービス保存データは削除しません。バックアップがなければ復元できません。`,
        () => {
          if (conflict || storageBlocked) { toast("別タブの更新などを検出したため、リセットを中止しました。"); return; }
          try {
            const next = M.fresh();
            next.profile = structuredClone(state.profile);
            next.outputOptions = structuredClone(state.outputOptions);
            next.license = state.license;
            next.revision = state.revision + 1;
            const validated = M.validateImport(backup(next), P, meta.sha256);
            const raw = JSON.stringify(backup(validated));
            localStorage.setItem(KEY, raw);
            state = validated;
            rawSaved = raw;
            clearSnsDraft();
            I.reset();
            undoStack.length = redoStack.length = 0;
            Object.assign(dashboardView,{query:"",tag:"",status:"all"});
            Object.assign(matrixView,{policyPage:1,tagPage:1});
            Object.assign(view,{tab:"catalog",query:"",category:"all",page:1});
            $("#print-content").replaceChildren();
            storageError = "";
            $("#save-status").textContent = "このブラウザに保存しました";
            $("#save-status").style.color = "";
            render();
            toast("入力データをリセットしました。作成者情報と出力設定は残しています。");
          } catch {
            toast("リセットできませんでした。入力データは保持しています。");
          }
        },
      );
    }
  });
  document.addEventListener("keydown", (e) => {
    const menu = $("#app-menu");
    const more=$("#nav-more");if(e.key==="Escape"&&more?.open&&!document.querySelector("dialog[open]")){e.preventDefault();more.open=false;more.querySelector("summary").focus();return;}
    if (e.key === "Escape" && menu.open) {
      e.preventDefault();
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  document.addEventListener("compositionend", e => { if (e.target.dataset.money) { formatMoneyInput(e.target, true); updateEditorMath(); } });
  document.addEventListener("input", (e) => {
    if(e.target.id==="nav-search"){filterNavigation(e.target.value);return;}
    if(e.target.id==='dashboard-query'){dashboardView.query=e.target.value;$('#dashboard-results').innerHTML=dashboardResults();}
    if (e.target.id === "sns-answer") {
      if (snsRaw !== e.target.value && snsThemes.length) {
        snsNeedsParse = true; invalidateSnsReview();
        snsMessage = "回答文を変更しました。内容を読み取り直すか、文章から手動で整理してください。";
        $("#sns-status").textContent = snsMessage;
        $("[data-action=sns-add]").disabled = true;
      }
      snsRaw = e.target.value;
    }
    if (e.target.dataset.snsField || e.target.dataset.snsEvidence) { invalidateSnsReview();readSnsControls(); }
    if (e.isComposing) return;
    if (e.target.dataset.money) formatMoneyInput(e.target, true);
    if (e.target.id === "search") {
      view.query = e.target.value;
      view.page = 1;
      clearTimeout(view.timer);
      view.timer = setTimeout(() => {
        $("#catalog-results").innerHTML = catalogResults();
      }, 150);
    }
    if (e.target.closest("#policy-form")) {editorDirty=true;$("#save-status").textContent="入力中・まだ保存していません";updateEditorMath();}
  });
  document.addEventListener("change", (e) => {
    if(e.target.name==="displaySize"&&e.target.checked){setDisplaySize(e.target.value);return;}
    if(e.target.id==="simulation-picker"){selectedSimulation=e.target.value;render();return;}
    const el = e.target;
    if (el.id === "nav-page") {
      const next = el.value;
      el.blur();
      navigate(next);
      $("#main").focus({ preventScroll: true });
      return;
    }
    if(el.id==='matrix-policy-page' || el.id==='matrix-tag-page'){
      const key=el.id==='matrix-policy-page'?'policyPage':'tagPage';matrixView[key]=Number(el.value) || 1;
      $('#tag-matrix').innerHTML=tagMatrixMarkup();$('#'+el.id)?.focus();
    }
    if(el.id==='budget-reference-page' || el.id==='budget-reference-tag')renderBudgetPage();
    if(el.id==='dashboard-tag' || el.id==='dashboard-status'){dashboardView[el.id==='dashboard-tag'?'tag':'status']=el.value;$('#dashboard-results').innerHTML=dashboardResults();}
    if (el.id === "image-scope" || el.name === "image-policy") rebuildImagePreview();
    if (el.id === "image-page") drawImagePreview();
    if (el.id === "share-policy") $('#share-text').value=policyShareText(el.value);
    if (el.id === "output-map") {
      if(commit("地図の出力設定を変更",s=>{s.outputOptions.showMap=el.checked;})){render();$("#output-map")?.focus();}
      return;
    }
    if (el.id === "output-budget") {
      const showBudget = el.checked;
      commit("出力時の予算表示を変更", s=>s.outputOptions.showBudget=showBudget);
      $("#output-budget")?.focus();
    }
    if(el.dataset.visualization && M.VISUALIZATION_KEYS.includes(el.dataset.visualization)){
      const key=el.dataset.visualization,checked=el.checked;
      commit('マニフェストの可視化を変更',s=>s.outputOptions.visualizations[key]=checked);
      const details=$('.manifest-viz-options');if(details)details.open=true;
      document.querySelector(`[data-visualization="${key}"]`)?.focus();
    }
    if (el.dataset.snsField || el.dataset.snsEvidence || el.name === "sns-select") { invalidateSnsReview();readSnsControls(); }
    if (el.id === "sns-reviewed") readSnsControls();
    if (el.id === "category-filter") {
      view.category = el.value;
      view.page = 1;
      render();
    }
    if (el.id === "sort-filter") {
      view.sort = el.value;
      view.page = 1;
      $("#catalog-results").innerHTML = catalogResults();
    }
    if (el.id === "f-schedule-type") {
      syncScheduleFields();
      updateEditorMath();
    }
    if (el.id === "f-uncosted") {
      $("#f-budget").disabled = el.checked;
      updateEditorMath();
    }
    if (el.id === "f-action") {
      const schedule = $("#f-schedule-type")?.value;
      if (schedule === "phased") {
        const inputs = [...document.querySelectorAll('[name^="budget_y"]')],
          active = inputs.filter((input) => input.value !== ""),
          targets = active.length ? active : [inputs[0]],
          value = el.value === "abolish" ? 0 : M.base(editing, P);
        if (["abolish", "maintain"].includes(el.value))
          targets.forEach((input) => (input.value = value ?? ""));
      } else if (schedule !== "undecided") {
        if (el.value === "abolish") {
          $("#f-budget").value = 0;
          $("#f-uncosted").checked = false;
        }
        if (el.value === "maintain") {
          $("#f-budget").value = M.base(editing, P) ?? "";
          $("#f-uncosted").checked = M.base(editing, P) === null;
        }
        syncScheduleFields();
      }
      prepareMoneyInputs();
      updateEditorMath();
    }
    if (el.id === "license-select") {
      const license = el.value;
      commit("提案部分の利用条件を変更", (s) => (s.license = license));
      toast("選択した条件を記録しました。公開はされていません。");
    }
  });
  // A touch on Save is an action, including while the software keyboard is open.
  // Submit explicitly from the completed gesture; do not require a first tap to focus/blur.
  const policySaveButton=target=>target instanceof Element ? target.closest('#policy-form .dialog-foot button[type="submit"]') : null;
  let saveTouch=null,lastTouchSave=null;
  function activatePolicySave(button){
    const form=button?.form;
    if(!editing || !form?.isConnected || button.disabled)return;
    const active=document.activeElement;
    if(active && form.contains(active) && active!==button)active.blur();
    form.requestSubmit(button);
  }
  document.addEventListener('pointerdown',e=>{
    const button=policySaveButton(e.target);
    if(!button || !e.isPrimary || !['touch','pen'].includes(e.pointerType))return;
    saveTouch={id:e.pointerId,button,x:e.clientX,y:e.clientY};
    e.preventDefault();
  },{capture:true,passive:false});
  document.addEventListener('pointerup',e=>{
    const gesture=saveTouch;
    if(!gesture || gesture.id!==e.pointerId)return;
    saveTouch=null;
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>14)return;
    e.preventDefault();
    lastTouchSave={button:gesture.button,at:performance.now()};
    activatePolicySave(gesture.button);
  },{capture:true,passive:false});
  document.addEventListener('pointercancel',e=>{if(saveTouch?.id===e.pointerId)saveTouch=null;},true);
  document.addEventListener('click',e=>{
    const button=policySaveButton(e.target);
    if(!button)return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(lastTouchSave?.button===button && performance.now()-lastTouchSave.at<700){lastTouchSave=null;return;}
    activatePolicySave(button);
  },true);
  document.addEventListener("invalid", (e) => {
    if (!e.target.closest("#policy-form")) return;
    e.target.closest("details")?.setAttribute("open", "");
  }, true);
  document.addEventListener("submit", (e) => {
    if (e.target.id === "settings-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (commit("作成者・出力設定を更新", s => {
        const name = String(fd.get("settingsName") || "").trim();
        s.profile = {name,title:M.manifestTitle({name}),vision:String(fd.get("settingsVision") || "").trim(),startYear:Number(fd.get("settingsYear"))};
        s.outputOptions.showBudget = fd.has("showBudget");
        s.outputOptions.showMap = fd.has("showMap");
        s.license = String(fd.get("license"));
      })) toast("設定を保存しました");
    }
    if (e.target.id === "small-form") {
      e.preventDefault();
      dialogSubmit?.(new FormData(e.target));
    }
    if (e.target.id === "policy-form") {
      e.preventDefault();
      try{disposeGeoEditor?.commitDraft();}catch(err){const error=$("#editor-error");error.textContent=err.message;error.classList.add("show");$(".geo-editor").open=true;return;}
      const p = readEditor();
      const error = M.validatePolicy(p, editingSimulation?{...state,policies:[p]}:state, P);
      if (error) {
        document.querySelectorAll("#policy-form .editor-details").forEach(d => { d.open = true; });
        $("#editor-error").textContent = error;
        $("#editor-error").classList.add("show");
        $("#editor-error").scrollIntoView({ block: "center" });
        return;
      }
      p.updatedAt = M.date();
      if(editingSimulation){
        const scenarioId=editingSimulation,current=state.simulations.find(v=>v.id===scenarioId);
        if(!current||current.status!=='trial'){ $('#editor-error').textContent='この試算は編集できません。';return; }
        if(commit('修正案「'+current.label+'」を保存',s=>{const v=s.simulations.find(v=>v.id===scenarioId);v.draft=p;v.updatedAt=M.date();})){
          closeEditor(true);selectedSimulation=scenarioId;navigate('simulations');toast('修正案を保存しました。原案は変更していません。');
        }return;
      }
      if (
        commit(`政策「${p.title}」を保存`, (s) => {
          const i = s.policies.findIndex((x) => x.id === p.id);
          if (i < 0) s.policies.push(p);
          else s.policies[i] = p;
        })
      ) {
        closeEditor(true);
        toast(storageError ? "政策は画面内のみです。バックアップを保存してください。" : "政策を保存しました");
      }
    }
  });
  $("#editor-dialog").addEventListener("cancel", e=>{e.preventDefault();closeEditor();});
  $("#editor-discard-dialog").addEventListener("cancel",e=>{e.preventDefault();continueEditor();});
  $("#editor-dialog").addEventListener("close", () => {
    if (!$("#editor-dialog").open) {
      $("#editor-body").replaceChildren();
      editing = null;
      editingSimulation="";
    }
  });
  $("#small-dialog").addEventListener("close", () => {
    if (!$("#small-dialog").open) {
      stopVideo();
      imageJob=null;releaseImageOutput();
      $("#small-body").replaceChildren();
      dialogSubmit = null;
    }
  });
  $("#import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024)
        throw Error("10MB以下のバックアップを選択してください。");
      const incoming = M.validateImport(
        JSON.parse(await file.text()),
        P,
        meta.sha256,
      );
      confirm(
        "バックアップを復元",
        `${incoming.policies.length}件の政策を読み込み、この端末の作業全体を置き換えます。現在の案は事前にバックアップしてください。`,
        () => {
          try {
            localStorage.setItem(KEY, JSON.stringify(backup(incoming)));
            state = incoming;
            clearSnsDraft();
            I.reset();
            undoStack.length = redoStack.length = 0;
            storageBlocked = false;
            storageError = "";
            conflict = false;
            render();
            toast("バックアップを復元しました");
          } catch {
            toast("保存領域が不足しています。現在の案は変更していません。");
          }
        },
      );
    } catch (err) {
      toast("読み込みを中止：" + err.message);
    }
  });
  window.addEventListener("hashchange", () => {
    const next = location.hash.slice(1);
    route = next === "citizen" ? "requests" : navItems.some((n) => n[0] === next) ? next : "home";
    window.scrollTo(0, 0);
    render();
  });
  window.addEventListener("focus",()=>{void refreshBackupStatus();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)void refreshBackupStatus();});
  window.setInterval(()=>{if(!document.hidden)void refreshBackupStatus();},3600000);
  window.addEventListener("beforeunload", (e) => {
    if (editorDirty || (storageError && !storageBlocked)) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  // Expose only the same navigation and read operations as the interface. No external writes.
  if (document.modelContext?.registerTool) {
    const controller = new AbortController();
    window.addEventListener("pagehide", () => controller.abort(), {
      once: true,
    });
    const specs = [
      {
        name: "search_official_projects",
        description:
          "Search the pinned Yokohama FY2026 official project catalog. Read only.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string" },
            category: { type: "integer" },
          },
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, untrustedContentHint: true },
        execute(input) {
          if (
            !input ||
            typeof input !== "object" ||
            Array.isArray(input) ||
            Object.keys(input).some(
              (k) => !["query", "category"].includes(k),
            ) ||
            (input.query !== undefined && typeof input.query !== "string") ||
            (input.category !== undefined &&
              (!Number.isInteger(input.category) ||
                !Object.hasOwn(M.CATEGORIES, input.category)))
          )
            throw Error("Invalid search");
          const q = (input.query || "").normalize("NFKC").toLowerCase();
          return P.filter(
            (p) =>
              (!input.category || p.category === input.category) &&
              p.title.normalize("NFKC").toLowerCase().includes(q),
          )
            .slice(0, 20)
            .map((p) => ({
              id: p.id,
              title: p.title,
              budgetYen: p.budget,
              category: p.categoryName,
            }));
        },
      },
      {
        name: "read_manifest_summary",
        description:
          "Read device-local draft policy and funding totals. Does not publish or assess candidates.",
        inputSchema: {
          type: "object",
          properties: {},
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, untrustedContentHint: true },
        execute(input) {
          if (
            !input ||
            typeof input !== "object" ||
            Array.isArray(input) ||
            Object.keys(input).length
          )
            throw Error("No arguments accepted");
          return {
            status: "device_local_draft",
            revision: state.revision,
            ...M.calc(state.policies, P),
          };
        },
      },
    ];
    for (const spec of specs) {
      try {
        Promise.resolve(
          document.modelContext.registerTool(spec, {
            signal: controller.signal,
          }),
        ).catch(() => {});
      } catch {}
    }
  }
  render();
})();
