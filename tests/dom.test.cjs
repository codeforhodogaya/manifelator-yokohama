/* Structural DOM integration tests, not real-browser/visual QA. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.resolve(__dirname, "../dist");
test('共通の補助ダイアログは閉じるボタンとブラウザのEscape取消で終了する',()=>{
 const h=boot({hash:'manifest'});try{
  h.w.confirm=()=>{throw Error('Native confirm must not be used');};
  h.click('[data-action=profile]');assert(h.$('#small-dialog').open);h.click('[data-action=close-small]');assert(!h.$('#small-dialog').open);assert.equal(h.$('#small-body').childElementCount,0);
  h.click('[data-action=profile]');const dialog=h.$('#small-dialog'),event=new h.w.Event('cancel',{cancelable:true});dialog.dispatchEvent(event);assert(!event.defaultPrevented);dialog.close();dialog.dispatchEvent(new h.w.Event('close'));assert(!dialog.open);assert.equal(h.$('#small-body').childElementCount,0);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('政策ダイアログは標準confirmなしで閉じ、未保存確認の取消と破棄を作成・編集・試算で共通化する',async()=>{
 const h=boot({hash:'dashboard'}),cancel=id=>h.$(id).dispatchEvent(new h.w.Event('cancel',{cancelable:true}));
 try{
  h.w.confirm=()=>{throw Error('Native confirm must not be used');};
  h.click('[data-action=new-policy]');h.click('[data-action=close-editor]');assert(!h.$('#editor-dialog').open);
  h.click('[data-action=new-policy]');cancel('#editor-dialog');assert(!h.$('#editor-dialog').open);
  for(const close of [()=>h.click('[data-action=close-editor]'),()=>cancel('#editor-dialog')]){
   h.click('[data-action=new-policy]');h.value('#f-title','保存しない新規政策');close();assert(h.$('#editor-dialog').open);assert(h.$('#editor-discard-dialog').open);
   cancel('#editor-discard-dialog');assert(!h.$('#editor-discard-dialog').open);assert.equal(h.$('#f-title').value,'保存しない新規政策');
   close();h.click('[data-action=editor-continue]');assert(!h.$('#editor-discard-dialog').open);assert(h.$('#editor-dialog').open);
   close();h.click('[data-action=editor-discard]');assert(!h.$('#editor-dialog').open);assert(!h.$('#editor-discard-dialog').open);assert.equal(h.w.localStorage.getItem(KEY),null);
  }
  h.custom('保存済み政策');const before=h.w.localStorage.getItem(KEY);
  for(const close of [()=>h.click('[data-action=close-editor]'),()=>cancel('#editor-dialog')]){
   h.click('[data-action=edit-policy]');h.value('#f-title','破棄する変更');close();h.click('[data-action=editor-discard]');assert(!h.$('#editor-dialog').open);assert.equal(h.w.localStorage.getItem(KEY),before);
  }
  h.click('[data-action=simulation-create]');h.value('#f-simulation-reason','閉じる動作を確認');h.submit('#small-form');await tick();const trial=h.w.localStorage.getItem(KEY);h.value('#f-title','保存しない試算');cancel('#editor-dialog');h.click('[data-action=editor-discard]');assert(!h.$('#editor-dialog').open);assert.equal(h.w.localStorage.getItem(KEY),trial);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('council branding identifies the edition in documents and backups without changing policy IDs',async()=>{
 const h=boot({hash:'dashboard'});try{h.custom('版識別の政策');const id=h.saved().workspace.policies[0].id;assert.equal(h.$('#municipality-brand').textContent,'YOKOHAMA-SHIGI');assert.equal(h.$('#municipality-name').textContent,'横浜市議会版');assert.equal(h.$('#edition-code').textContent,'YOKOHAMA-SHIGI');await h.go('manifest');assert(h.$('.document').textContent.includes('YOKOHAMA-SHIGI'));const x=JSON.parse(await h.download('export-json'));assert.equal(x.applicationEdition.code,'YOKOHAMA-SHIGI');assert.equal(x.policies[0].id,id);assert.equal(h.downloads.at(-1).name,'manifelator-yokohama-shigi-manifest.json');h.click('[data-action=manifest-ai]');assert(h.$('#manifest-ai-source').value.includes('YOKOHAMA-SHIGI'));h.click('[data-action=close-small]');await h.go('settings');const b=JSON.parse(await h.download('export-backup'));assert.equal(b.applicationEdition.councilType,'city_council');assert.equal(b.workspace.policies[0].id,id);assert.equal(h.downloads.at(-1).name,'manifelator-yokohama-shigi-backup.json');assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('purpose-based hubs keep creation, review, output and storage destinations reachable',async()=>{
 const h=boot({hash:'dashboard'});try{
 const before=h.w.localStorage.getItem(KEY);assert.equal(h.d.querySelectorAll('.policy-add-options [data-nav=document-import]').length,1);assert.equal(h.d.querySelectorAll('.policy-add-options [data-nav=sns]').length,0);
 await h.go('insights');for(const to of ['badges','simulations','impact'])assert(h.$('.workflow-cards [data-nav='+to+']'));assert(h.$('.workflow-cards [data-action=policy-map]'));
 await h.go('settings');h.click('[data-workflow-scroll=settings-data]');assert.equal(h.w.location.hash,'#settings');assert.equal(h.d.activeElement.id,'settings-data');
 await h.go('requests');assert(h.$('.workflow-cards [data-nav=activity]'));assert(h.$('.workflow-cards [data-nav=registry]'));assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('output purpose panels share one set of controls and keep purpose after settings changes',async()=>{
 const h=boot({hash:'dashboard'});try{h.custom('目的切替の政策');await h.go('manifest');
 assert.equal(h.d.querySelectorAll('[data-output-panel]:not([hidden])').length,1);assert(h.$('[data-output-panel=print] [data-action=print]'));h.click('[data-output-purpose=ai]');assert.equal(h.$('[data-output-purpose=ai]').getAttribute('aria-pressed'),'true');assert.equal(h.$('[data-output-panel=ai]').hidden,false);
 h.value('#output-budget',false);assert.equal(h.$('[data-output-panel=ai]').hidden,false);assert.equal(h.d.querySelectorAll('#output-budget').length,1);assert.equal(h.d.querySelectorAll('[data-action=manifest-ai]').length,1);
 h.click('[data-output-purpose=data]');assert(h.$('.technical-export').open);h.click('[data-output-purpose=publish]');assert(h.$('[data-output-panel=publish] [data-action=map-submit]'));assert.match(h.$('[data-output-panel=publish]').textContent,/限定公開/);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('selected policy scope is consistent across preview, PDF, JSON, CSV, JSON-LD, AI and full backup',async()=>{
 const h=boot({hash:'dashboard',canvas:true});try{h.custom('対象政策アルファ',10000000);h.custom('除外政策ベータ',20000000);const before=h.w.localStorage.getItem(KEY),id=h.saved().workspace.policies[0].id;await h.go('manifest');h.value('#output-policy-scope',id);
 const preview=h.$('.document').textContent;assert(preview.includes('対象政策アルファ'));assert(!preview.includes('除外政策ベータ'));h.click('[data-action=print]');assert(!h.$('#print-content').textContent.includes('除外政策ベータ'));
 for(const action of ['export-json','export-csv','export-ld']){const text=await h.download(action);assert(text.includes('対象政策アルファ'),action);assert(!text.includes('除外政策ベータ'),action);}
 h.click('[data-action=manifest-ai]');assert(h.$('#manifest-ai-source').value.includes('対象政策アルファ'));assert(!h.$('#manifest-ai-source').value.includes('除外政策ベータ'));h.click('[data-action=close-small]');
 h.click('[data-action=policy-share-open]');assert.equal(h.$('#share-policy').options.length,1);assert(h.$('#share-text').value.includes('対象政策アルファ'));h.click('[data-action=close-small]');
 h.click('[data-action=image-open]');assert.equal(h.d.querySelectorAll('[name=image-policy]').length,1);h.click('[data-action=close-small]');
 assert.equal(h.w.localStorage.getItem(KEY),before);await h.go('settings');const backup=await h.download('export-backup');assert(backup.includes('対象政策アルファ'));assert(backup.includes('除外政策ベータ'));assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('データ説明の直接リンクで対象を開き、下書きを変更しない',async()=>{
 const h=boot({hash:'sources'});
 try {
  const before=h.w.localStorage.getItem(KEY);
  assert.equal(h.d.querySelectorAll('.usage-guide-links a').length,3);
  h.click('[data-help-guide="license"]');for(let i=0;i<30&&h.d.body.dataset.page!=="help";i++)await tick();
  assert.equal(h.$('#nav-page').value,'help');
  assert(h.$('#guide-license').open);
  assert.equal(h.d.activeElement.id,'guide-license');
  assert.equal(h.d.querySelectorAll('#help-guides > details').length,3);
  assert.match(h.$('#guide-license').textContent,/アプリ本体/);
  assert.match(h.$('#guide-license').textContent,/CC BY-NC/);
  assert(h.$('#guide-open-data a[href="https://data.city.yokohama.lg.jp/terms.html"]'));
  await h.go('sources');h.click('[data-help-guide="install"]');await tick();
  assert(h.$('#guide-install').open);
  assert.equal(h.w.localStorage.getItem(KEY),before);
  assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});
test('設置手順は動画ダウンロードを案内せず、同梱版で存在しない本体ZIPへ誘導しない',async()=>{
 const h=boot({hash:'help'});
 try {
  assert(h.$('#guide-install a[href="downloads/manifelator-sakura.zip"]'));
  assert.equal(h.d.querySelectorAll('#guide-install [data-action="video-pack"]').length,0);
  assert.match(h.$('#guide-install').textContent,/ブラウザ内/);
  assert.match(h.$('#guide-install').textContent,/まだ行っていません/);
  h.d.documentElement.dataset.packaged='true';
  await h.go('sources');await h.go('help');
  assert(!h.d.querySelector('#guide-install a[href="downloads/manifelator-sakura.zip"]'));
  assert.equal(h.d.querySelectorAll('#guide-install [data-action="video-pack"]').length,0);
  assert.match(h.$('#guide-install').textContent,/入手元/);
  assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});
const KEY = "manifelator.yokohama.workspace.v1";
test('表示サイズを即時変更し、未保存フォーム・政策・出力を変えず次回へ引き継ぐ',async()=>{
 const preferenceKey='manifelator.display-size.v1',h=boot();
 const choose=(ctx,value)=>{const radio=ctx.$(`[name="displaySize"][value="${value}"]`);radio.checked=true;radio.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};
 try{
  h.custom('拡大して読む政策');await h.go('settings');
  const before=h.w.localStorage.getItem(KEY),name=h.$('#f-settingsName');h.value('#f-settingsName','保存前の表示名');
  assert.equal(h.d.documentElement.dataset.displaySize,'standard');choose(h,'large');
  assert.equal(h.d.documentElement.dataset.displaySize,'large');assert.equal(h.w.localStorage.getItem(preferenceKey),'large');assert.equal(h.$('#f-settingsName'),name);assert.equal(name.value,'保存前の表示名');assert.equal(h.w.localStorage.getItem(KEY),before);
  const reload=boot({raw:before,displaySizePreference:h.w.localStorage.getItem(preferenceKey),hash:'settings'});
  try{assert.equal(reload.d.documentElement.dataset.displaySize,'large');assert(reload.$('[name="displaySize"][value="large"]').checked);}finally{reload.dom.window.close();}
  await h.go('insights');const largeHeight=parseInt(h.$('.knowledge-canvas').style.height);
  await h.go('manifest');h.click('[data-action="print"]');const printed=h.$('#print-content').innerHTML;
  await h.go('settings');choose(h,'standard');assert.equal(h.d.documentElement.dataset.displaySize,'standard');assert.equal(h.w.localStorage.getItem(preferenceKey),'standard');
  await h.go('insights');assert(parseInt(h.$('.knowledge-canvas').style.height)<largeHeight);
  await h.go('manifest');h.click('[data-action="print"]');assert.equal(h.$('#print-content').innerHTML,printed);assert.equal(h.w.localStorage.getItem(KEY),before);
  await h.go('settings');choose(h,'large');h.click('[data-action="reset"]');h.click('[data-action="confirm"]');assert.equal(h.w.localStorage.getItem(preferenceKey),'large');assert.equal(h.d.documentElement.dataset.displaySize,'large');assert(h.$('[name="displaySize"][value="large"]').checked);
  assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('表示設定の保存失敗でも今回の拡大は適用し、不正な保存値は標準に戻す',()=>{
 const h=boot({hash:'settings',denyStorage:true});
 try{const before=h.w.localStorage.getItem(KEY),radio=h.$('[name="displaySize"][value="large"]');radio.checked=true;radio.dispatchEvent(new h.w.Event('change',{bubbles:true}));assert.equal(h.d.documentElement.dataset.displaySize,'large');assert.match(h.$('#display-size-status').textContent,/保存できません/);assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
 const invalid=boot({hash:'settings',displaySizePreference:'huge<script>'});try{assert.equal(invalid.d.documentElement.dataset.displaySize,'standard');assert(invalid.$('[name="displaySize"][value="standard"]').checked);}finally{invalid.dom.window.close();}
});
test('アプリ情報で版を確認し、成功・更新あり・失敗を区別して下書きを変えない',async()=>{
 const h=boot({hash:'app-info'}),metadata=require('../dist/version.json');
 try{
  const before=h.w.localStorage.getItem(KEY);
  assert.equal(h.$('#app-version').textContent,'β '+require('../package.json').version);
  assert.equal(metadata.version,require('../package.json').version);
  assert.match(h.$('#app-update-status').textContent,/未確認/);
  h.w.fetch=async(url,options)=>{assert.equal(url.href,'https://example.test/lod/manifelator/version.json');assert.equal(options.cache,'no-store');return{ok:true,json:async()=>metadata};};
  h.click('[data-action="app-update-check"]');await tick();
  assert.equal(h.$('#app-update-status').dataset.state,'current');assert(h.$('[data-action="app-reload"]').hidden);
  h.w.fetch=async()=>({ok:true,json:async()=>({...metadata,version:'99.0.0'})});h.click('[data-action="app-update-check"]');await tick();
  assert.equal(h.$('#app-update-status').dataset.state,'available');assert(!h.$('[data-action="app-reload"]').hidden);
  h.click('[data-action="app-reload"]');assert(h.$('#small-dialog').open);assert.match(h.$('#small-dialog').textContent,/保存していない/);h.click('[data-action="close-small"]');
  h.w.fetch=async()=>({ok:true,json:async()=>({...metadata,version:'0.28.0'})});h.click('[data-action="app-update-check"]');await tick();assert.equal(h.$('#app-update-status').dataset.state,'different');assert(h.$('[data-action="app-reload"]').hidden);
  for(const mock of [async()=>({ok:true,json:async()=>({app:'Manifelator',version:'<script>'})}),async()=>({ok:false}),async()=>{throw Error('offline');}]){
   h.w.fetch=mock;h.click('[data-action="app-update-check"]');await tick();assert.equal(h.$('#app-update-status').dataset.state,'unavailable');assert(!h.$('[data-action="app-update-check"]').disabled);assert(h.$('[data-action="app-reload"]').hidden);
  }
  let resolve;h.w.fetch=()=>new Promise(r=>{resolve=r;});h.click('[data-action="app-update-check"]');await h.go('home');resolve({ok:true,json:async()=>metadata});await tick();assert.equal(h.d.body.dataset.page,'home');
  h.click('.version-tag');await tick();assert.equal(h.d.body.dataset.page,'app-info');
  h.click('[data-help-target="help-releases"]');await tick();assert.equal(h.d.activeElement.id,'help-releases');
  assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('動画を除く全画面を空の状態と長文入りの状態で開き、見出し・導線・下書きを保持する',async()=>{
 const M=require('../dist/model.js'),D=require('../dist/data/catalog.json'),S=require('../dist/simulations.js'),s=M.fresh();
 const p=Object.assign(M.newPolicy(),{title:'通学路の安全対策と地域の見守り体制を継続して改善する政策'.repeat(3),rationale:'地域からの提案と事業の出典を確認し、実施条件を整理します。'.repeat(8),area:'横浜市の小学校周辺',tags:['交通安全','地域の見守り'],sourceUrls:['https://example.org/'+ 'long-reference-'.repeat(12)]});
 s.policies=[p];s.simulations=[S.create(p,'段階的な実施を試す','対象地域と実施年度を比較する',s.profile.startYear,M)];
 for(const raw of [undefined,JSON.stringify({format:'manifelator-backup',schemaVersion:2,datasetHash:D.metadata.sha256,workspace:s})]){
  const h=boot({raw,hash:'home'});
  try{
   const before=h.w.localStorage.getItem(KEY),routes=[...h.d.querySelectorAll('#nav-page option')].map(x=>x.value);
   assert.equal(routes.length,18);
   for(const route of routes){
    await h.go(route);
    assert(h.$('#main h1').textContent.trim(),route+' heading');
    assert.equal(h.$('#nav-page').value,route);
    assert.equal(h.$('#app-menu').open,false);
    const ids=[...h.d.querySelectorAll('[id]')].map(x=>x.id);
    assert.equal(new Set(ids).size,ids.length,route+' duplicate IDs');
    assert.equal(h.w.localStorage.getItem(KEY),before,route+' changed draft');
   }
   assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
 }
});
test('政策可視化のナレッジグラフから編集・試算比較へ移動し、探索中に原案を変更しない',async()=>{
 const M=require('../dist/model.js'),D=require('../dist/data/catalog.json'),S=require('../dist/simulations.js'),s=M.fresh();
 const p=Object.assign(M.newPolicy(),{title:'通学路の安全',tags:['安全'],area:'横浜市',sourceUrls:['https://example.org/source'],rationale:'危険箇所を調べる'});s.policies=[p];s.simulations=[S.create(p,'段階導入','範囲を変える',s.profile.startYear,M)];
 const h=boot({raw:JSON.stringify({format:'manifelator-backup',schemaVersion:2,datasetHash:D.metadata.sha256,workspace:s}),hash:'insights'});
 try{const before=h.w.localStorage.getItem(KEY);assert(h.$('#policy-knowledge'));h.click('[data-knowledge-view="list"]');assert(h.$('#knowledge-result table'));h.click('[data-knowledge-edit]');assert.equal(h.$('#f-title').value,p.title);h.click('[data-action="close-editor"]');assert.equal(h.w.localStorage.getItem(KEY),before);h.value('#knowledge-policy','trial:'+s.simulations[0].id);h.click('[data-knowledge-simulation]');await tick();assert.equal(h.d.body.dataset.page,'simulations');assert.equal(h.$('#simulation-picker').value,s.simulations[0].id);assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('複数の可視化を選択し、保存・印刷・JSONに反映して予算非表示を優先する',async()=>{
 const h=boot({canvas:true});
 try{
  h.custom('防災公園の整備',20000000);h.custom('防災避難路',10000000);await h.go('manifest');
  const before=structuredClone(h.saved().workspace.policies);
  for(const key of ['categories','timeline','histogram','wordCloud','origin'])h.value(`[data-visualization="${key}"]`,true);
  assert.equal(h.d.querySelectorAll('#main [data-manifest-viz]').length,5);
  h.click('[data-action="print"]');assert.equal(h.d.querySelectorAll('#print-content [data-manifest-viz]').length,5);
  h.click('[data-action="freeze"]');h.value('#f-label','可視化あり');h.submit('#small-form');
  h.value('[data-visualization="origin"]',false);assert.equal(h.d.querySelectorAll('#main [data-manifest-viz]').length,4);
  h.click('[data-action="view-snapshot"]');assert(h.d.querySelector('#small-dialog [data-manifest-viz="origin"]'));
  h.click('[data-action="close-small"]');h.value('#output-budget',false);
  assert(!h.d.querySelector('#main [data-manifest-viz="histogram"]'));assert(!h.d.querySelector('#main [data-manifest-viz="timeline"]'));
  assert(h.$('[data-visualization="histogram"]').disabled);assert(h.$('[data-visualization="histogram"]').checked);
  h.click('[data-action="view-snapshot"]');assert(!h.d.querySelector('#small-dialog [data-manifest-viz="histogram"]'));h.click('[data-action="close-small"]');
  const exported=JSON.parse(await h.download('export-json'));assert(exported.outputOptions.visualizations.wordCloud);assert.equal(exported.totals,undefined);
  assert.deepEqual(h.saved().workspace.policies,before);
  const reloaded=boot({raw:h.w.localStorage.getItem(KEY),hash:'manifest'});
  try{assert(reloaded.$('[data-visualization="wordCloud"]').checked);assert(reloaded.$('[data-visualization="histogram"]').disabled);}finally{reloaded.dom.window.close();}
  assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('選んだ図をPNGへ複数出力でき、全体出力と非表示設定に従う',async()=>{
 const h=boot({canvas:true});
 try{
  h.custom('公園の防災',20000000);await h.go('manifest');
  h.value('[data-visualization="categories"]',true);h.value('[data-visualization="histogram"]',true);h.value('[data-visualization="wordCloud"]',true);
  h.click('[data-action="image-open"]');await tick();h.value('#image-scope','visualizations');
  assert.equal(h.$('#image-error').textContent,'');assert(h.$('#image-alt').value.includes('分野別の政策数'));
  const options=h.$('#image-page').textContent;assert(options.includes('ヒストグラム'));assert(options.includes('ワードクラウド'));
  h.value('#image-page','1');assert(h.$('#image-alt').value.includes('ヒストグラム'));
  h.click('#image-generate');await tick();await tick();assert(h.$('#image-download a[download]').download.endsWith('.zip'));
  h.click('[data-action="close-small"]');h.value('#output-budget',false);
  h.click('[data-action="image-open"]');await tick();h.value('#image-scope','all');assert(!h.$('#image-page').textContent.includes('ヒストグラム'));
  assert(h.$('#image-page').textContent.includes('ワードクラウド'));assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
const tick = () => new Promise((r) => setTimeout(r, 10));
function boot({ backupReceipt, displaySizePreference, paidPreview=false, raw, denyStorage = false, webmcp = false, hash = "explore", canvas = false } = {}) {
  const errors = [],
    downloads = [],
    registered = [];
  const console = new VirtualConsole();
  console.on("jsdomError", (e) => errors.push(e));
  const dom = new JSDOM(
    fs.readFileSync(path.join(root, "index.html"), "utf8"),
    {
      url: "https://example.test/lod/manifelator/" + (hash ? "#" + hash : ""),
      runScripts: "outside-only",
      virtualConsole: console,
    },
  );
  const w = dom.window,
    d = w.document;
  w.structuredClone = structuredClone;
  w.Blob = Blob;
  w.TextEncoder = TextEncoder;
  Object.defineProperty(w.crypto,"subtle",{value:require("node:crypto").webcrypto.subtle,configurable:true});
  if (canvas) {
    w.imageDrawn = [];
    w.HTMLCanvasElement.prototype.getContext = function () {
      if (!this.testContext) this.testContext = {
        font:'40px sans-serif', textAlign:'left',
        measureText(text) { const size=Number(this.font.match(/([0-9]+)px/)[1]);return {width:Array.from(text).reduce((n,c)=>n+(c.charCodeAt(0)>255 ? size : size*0.6),0)}; },
        fillRect() {},
        beginPath() {}, arc() {}, stroke() {},
        fillText(text,x,y) {w.imageDrawn.push({text,x,y,font:this.font});},
      };
      return this.testContext;
    };
    w.HTMLCanvasElement.prototype.toBlob = function (callback) {
      queueMicrotask(()=>callback(new Blob([new Uint8Array([137,80,78,71,13,10,26,10])],{type:'image/png'})));
    };
  }
  w.confirm = () => true;
  w.scrollTo = () => {};
  w.print = () => {
    w.printed = true;
  };
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  let pendingBlob;
  w.URL.createObjectURL = (blob) => {
    pendingBlob = blob;
    return "blob:test";
  };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {
    downloads.push({ name: this.download, blob: pendingBlob });
  };
  if (raw) w.localStorage.setItem(KEY, raw);
  if(backupReceipt)w.localStorage.setItem("manifelator.backup-receipt.YOKOHAMA-SHIGI.v1",backupReceipt);
  if (displaySizePreference!==undefined) w.localStorage.setItem("manifelator.display-size.v1",displaySizePreference);
  if (denyStorage) {
    w.Storage.prototype.setItem = () => {
      throw new Error("QuotaExceeded");
    };
  }
  if (webmcp)
    d.modelContext = { registerTool: (spec) => registered.push(spec) };
  for (const file of ["municipality.js", "data.js", "sns.js", "document-import.js", "import-reader.js", "import-workspace.js", "dialogue.js", "activity.js", "simulations.js", "model.js", "visualizations.js", "knowledge.js", "output.js", "budget-pages.js", "open-data.js", "github-publication.js", "blocks.js", "geography.js", "policy-map.js", "manifest-ai.js", "workflow-ui.js", "workspace-care.js", "app.js"])
    w.eval(fs.readFileSync(path.join(root, file), "utf8").replace("const paidServiceVisible = false;",`const paidServiceVisible = ${paidPreview};`));
  const $ = (s) => {
    const x = d.querySelector(s);
    assert(x, "Missing element: " + s);
    return x;
  };
  const click = (s) =>
    $(s).dispatchEvent(
      new w.MouseEvent("click", { bubbles: true, cancelable: true }),
    );
  const value = (s, v) => {
    const e = $(s);
    if (e.type === "checkbox") e.checked = v;
    else e.value = v;
    e.dispatchEvent(new w.Event("input", { bubbles: true }));
    e.dispatchEvent(new w.Event("change", { bubbles: true }));
  };
  const submit = (s) =>
    $(s).dispatchEvent(
      new w.Event("submit", { bubbles: true, cancelable: true }),
    );
  const go = async (route) => {
    w.location.hash = route;
    await tick();
    for(let i=0;i<30 && d.body.dataset.page!==route;i++)await tick();
    assert.equal(d.body.dataset.page,route);
  };
  const saved = () => JSON.parse(w.localStorage.getItem(KEY));
  async function download(action) {
    click(`[data-action="${action}"]`);
    assert(downloads.length);
    return downloads.at(-1).blob.text();
  }
  function custom(title = "クマ対策", budget = 30000000) {
    click('[data-action="new-policy"]');
    value("#f-title", title);
    value("#f-uncosted", false);
    value("#f-budget", budget);
    submit("#policy-form");
  }
  return {
    dom,
    w,
    d,
    $,
    click,
    value,
    submit,
    go,
    saved,
    download,
    custom,
    errors,
    registered,
    downloads,
  };
}
test("analysis preparation requires a saved version and remains unavailable for submission", async () => {
  const h=boot({paidPreview:true,hash:'analysis'});
  try {
    assert(h.$('[data-action="analysis-prepare"]').disabled);
    h.click('[data-action="analysis-prepare"]');
    assert.equal(h.$('#small-dialog').open,false);
    assert.match(h.$('#main').textContent,/未確定/);
    assert.equal(h.d.querySelector('form[action]'),null);
  } finally {h.dom.window.close();}
});
test("analysis package uses the reviewed saved version, excludes dialogue, and honors optional data", async () => {
  const h=boot({paidPreview:true,hash:'sns'});
  try {
    h.value('#sns-answer',analysisAnswer([{title:'保存版の政策',category:9,statement:'実施条件を整理したい',interpretation:'未検証の解釈',evidence:[{url:'https://example.test/post/1',date:'2026-10-01',quote:'分析資料の引用'}]}]));
    h.click('[data-action="sns-parse"]');h.value('[name="sns-select"]',true);h.value('#sns-reviewed',true);h.click('[data-action="sns-add"]');await tick();
    await h.go('dashboard');h.click('[data-action="edit-policy"]');h.value('#f-uncosted',false);h.value('#f-budget',31415926);h.submit('#policy-form');
    await h.go('manifest');h.click('[data-action="freeze"]');h.value('#f-label','分析対象');h.submit('#small-form');
    await h.go('explore');h.custom('現在だけの政策',27182818);
    await h.go('analysis');h.click('[data-action="analysis-prepare"]');
    h.value('#f-analysis-question','整合性を確認したい <script>');h.value('#f-analysis-purpose','サイト掲載用');
    h.value('#analysis-budget',false);h.submit('#small-form');
    assert.equal(h.d.querySelector('script:not([src])'),null);
    let outputBlob;
    h.w.URL.createObjectURL=blob=>{outputBlob=blob;return 'blob:test';};
    h.submit('#small-form');assert.equal(outputBlob,undefined);
    h.value('#analysis-reviewed',true);h.submit('#small-form');
    async function unzip(blob) {
      const bytes=Buffer.from(await blob.arrayBuffer()),files={};let i=0;
      while(bytes.readUInt32LE(i)===0x04034b50){const size=bytes.readUInt32LE(i+18),len=bytes.readUInt16LE(i+26),extra=bytes.readUInt16LE(i+28),start=i+30+len+extra;files[bytes.subarray(i+30,i+30+len).toString()]=bytes.subarray(start,start+size).toString();i=start+size;}
      return files;
    }
    let files=await unzip(outputBlob),manifest=JSON.parse(files['manifest.json']),request=JSON.parse(files['request.json']);
    assert.deepEqual(Object.keys(files),['README.txt','request.json','manifest.json']);
    assert.equal(manifest.policies.length,1);assert.equal(manifest.policies[0].title,'保存版の政策');
    assert.equal(manifest.version.label,'分析対象');assert.equal(manifest.policies[0].budget,undefined);
    assert.equal(manifest.totals,undefined);assert.equal(manifest.requests,undefined);assert.equal(manifest.responses,undefined);
    assert.equal(manifest.policies[0].comments,undefined);assert.equal(manifest.policies[0].snsSource,undefined);
    assert.equal(request.status,'prepared_not_submitted');assert.equal(request.payment,'課金なし');
    assert.match(files['README.txt'],/未送信・未受付/);
    assert(!h.w.localStorage.getItem(KEY).includes('整合性を確認したい'));
    h.click('#analysis-back');h.value('#analysis-budget',true);h.value('#analysis-sns',true);h.submit('#small-form');
    assert.equal(h.$('#analysis-reviewed').checked,false);
    h.value('#analysis-reviewed',true);h.submit('#small-form');
    files=await unzip(outputBlob);manifest=JSON.parse(files['manifest.json']);request=JSON.parse(files['request.json']);
    assert.equal(manifest.policies[0].budget,31415926);assert(manifest.totals);
    assert.equal(manifest.policies[0].snsSource.evidence[0].quote,'分析資料の引用');
    assert.equal(request.included.snsImportRecord,true);
    h.click('[data-action="close-small"]');h.click('[data-action="analysis-prepare"]');
    assert.equal(h.$('#f-analysis-question').value,'');
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("linked tags have stable scoped identities, reciprocal policy links, and no stale snapshot links", async () => {
  const h=boot({hash:'manifest'});
  try {
    const empty=JSON.parse(await h.download('export-ld'));assert.equal(empty.about,undefined);assert.equal(empty.hasPart.length,0);
    await h.go('explore');
    for(const title of ['政策A','政策B','政策C','政策D'])h.custom(title,1000);
    await h.go('dashboard');const ids=h.saved().workspace.policies.map(p=>p.id);
    for(const [i,tags] of [[0,'ＬＯＤ, 防災'],[1,'lod, 防災'],[2,'避難']]){
      h.click(`[data-action="edit-policy"][data-id="${ids[i]}"]`);h.value('#f-tags',tags);h.submit('#policy-form');
    }
    await h.go('manifest');h.click('[data-action="freeze"]');h.value('#f-label','関連の保存版');h.submit('#small-form');h.value('#output-budget',false);
    const json=JSON.parse(await h.download('export-json'));
    assert.deepEqual(json.policies.map(p=>p.relatedPolicyIds),[[ids[1]],[ids[0]],[],[]]);
    assert.equal(json.policies[0].budget,undefined);
    const ld=JSON.parse(await h.download('export-ld')),terms=ld.about.hasDefinedTerm;
    assert.equal(terms.length,3);assert.equal(ld['@context'].dcterms,'http://purl.org/dc/terms/');
    const termIds=new Set(terms.map(t=>t['@id']));assert.equal(termIds.size,3);
    const policyIds=new Set(ld.hasPart.map(p=>p['@id']));
    for(const p of ld.hasPart){
      for(const ref of p.about.filter(t=>t['@id']))assert(termIds.has(ref['@id']));
      for(const ref of p['dcterms:relation'] || []){assert(policyIds.has(ref['@id']));assert.notEqual(ref['@id'],p['@id']);}
      assert(!('budget' in p['mf:proposal']));
    }
    assert.deepEqual(ld.hasPart[0]['dcterms:relation'],[{'@id':ld.hasPart[1]['@id']}]);
    assert.deepEqual(ld.hasPart[1]['dcterms:relation'],[{'@id':ld.hasPart[0]['@id']}]);
    assert.equal(ld.hasPart[2]['dcterms:relation'],undefined);assert.equal(ld.hasPart[3]['dcterms:relation'],undefined);
    assert.equal(ld.hasPart[0].about[1]['@id'],ld.hasPart[1].about[1]['@id']);
    assert(terms.every(t=>t.inDefinedTermSet['@id']===ld.about['@id']));
    await h.go('dashboard');h.click(`[data-action="move-up"][data-id="${ids[1]}"]`);
    await h.go('manifest');const reordered=JSON.parse(await h.download('export-ld'));
    assert.deepEqual(new Set(reordered.about.hasDefinedTerm.map(t=>t['@id'])),termIds);
    await h.go('dashboard');h.click(`[data-action="delete-policy"][data-id="${ids[1]}"]`);h.click('[data-action="confirm"]');await h.go('manifest');
    const current=JSON.parse(await h.download('export-json'));assert.deepEqual(current.policies[0].relatedPolicyIds,[]);
    const saved=JSON.parse(await h.download('export-snapshot'));
    assert.deepEqual(saved.policies[0].relatedPolicyIds,[ids[1]]);assert.equal(saved.policies.length,4);
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("help exposes the current version, release history and actionable manuals without changing policies", async () => {
  const h=boot({hash:'help'});
  try {
    assert.equal(h.$('#help-current-version').textContent,'β '+require('../package.json').version);
    assert.equal(h.$('.version-tag').textContent,h.$('#help-current-version').textContent);
    assert.equal(h.$('.version-tag').getAttribute('href'),'#app-info');
    assert.equal(h.$('#nav-page').value,'help');
    assert(h.d.querySelectorAll('#help-releases details').length>25);
    assert(h.$('#help-beginner a[download]').classList.contains('guide-entry'));
    assert(!h.$('#help-beginner a[download]').classList.contains('button'));
    assert(h.$('#help-beginner [data-nav=dashboard]'));
    await h.go('home');assert.equal(h.d.querySelectorAll('.home-actions .button').length,2);assert.equal(h.d.querySelectorAll('.entry-card').length,0);assert.equal(h.d.querySelectorAll('.video-context').length,0);h.click('.home-help');await tick();assert(h.$('#help-beginner'));
    assert(h.$('#help-releases details').open);
    assert.equal(h.$('a[href="MANUAL.md"]').hasAttribute('download'),true);
    assert(h.$('#help-faq').textContent.includes('問い合わせの送信窓口は未設定'));
    assert(h.$('#help-manual').textContent.includes('政策作成のバックアップを保存'));
    h.click('#help-manual [data-nav="dashboard"]');await tick();h.custom('ヘルプ確認',1000);
    const before=h.saved();await h.go('help');assert.deepEqual(h.saved(),before);
    h.click('#help-manual [data-nav="manifest"]');await tick();assert(h.$('.document').textContent.includes('ヘルプ確認'));
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("beginner guide permits a first uncosted policy without optional fields and keeps advanced help closed", async () => {
  const h=boot({hash:'help'});
  try {
    assert(!/JSON|CSV|LOD|タグ/.test(h.$('#help-beginner').textContent));
    assert.equal(h.$('#help-manual').tagName,'DETAILS');assert.equal(h.$('#help-manual').open,false);
    assert.equal(h.$('#help-beginner a[download]').getAttribute('href'),'downloads/manifelator-first-steps.pdf');
    h.click('#help-beginner [data-nav="dashboard"]');await tick();h.click('[data-action="new-policy"]');
    h.value('#f-title','公園にベンチを増やす');h.value('#f-rationale','散歩の途中で休める場所を増やしたい。');
    assert(h.$('#f-uncosted').checked);h.submit('#policy-form');
    assert.equal(h.saved().workspace.policies[0].budget,null);
    assert(h.$('#dashboard-results').textContent.includes('公園にベンチを増やす'));
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("collapsed editor retains all detail values and reveals invalid fields", async () => {
  const h=boot({hash:'dashboard'});
  try {
    h.click('[data-action="new-policy"]');
    assert.equal(h.d.querySelectorAll('#policy-form .editor-details').length,4);
    assert([...h.d.querySelectorAll('#policy-form .editor-details')].every(d=>!d.open));
    assert(!h.$('#f-title').closest('details'));assert(!h.$('#f-rationale').closest('details'));
    assert(!h.$('#f-uncosted').closest('details'));
    h.value('#f-title','ベンチ設置');h.value('#f-rationale','休憩できる場所を増やす');
    h.value('#f-tags','公園, 健康');h.value('#f-referencePages','1, 33');
    h.value('#f-uncosted',false);h.value('#f-budget',1000000);h.value('#f-kpi','ベンチ5台');
    assert(h.$('#editor-meta-status').textContent.includes('タグ2件'));
    assert(h.$('#editor-budget-status').textContent.includes('1,000,000'));
    assert(h.$('#editor-outcomes-status').textContent.includes('1項目'));
    h.submit('#policy-form');
    const before=h.saved().workspace.policies[0];
    h.click('[data-action="edit-policy"]');
    assert([...h.d.querySelectorAll('#policy-form .editor-details')].every(d=>!d.open));
    h.value('#f-title','ベンチを追加する');h.submit('#policy-form');
    const after=h.saved().workspace.policies[0];
    for(const key of ['budget','funding','tags','referencePages','kpi','scheduleType','area','authority']) assert.deepEqual(after[key],before[key]);
    h.click('[data-action="edit-policy"]');
    h.$('#f-evidenceUrl1').dispatchEvent(new h.w.Event('invalid',{bubbles:false}));
    assert(h.$('#editor-outcomes').open);
    h.value('#f-referencePages','61');h.submit('#policy-form');
    assert(h.$('#editor-error').classList.contains('show'));
    assert([...h.d.querySelectorAll('#policy-form .editor-details')].every(d=>d.open));
    assert.deepEqual(h.saved().workspace.policies[0],after);
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("single page picker reaches all public routes and reflects current location", async () => {
  const h=boot({hash:'home'});
  try {
    const groups=[['home','help'],['dashboard','document-import','explore'],['simulations','insights','badges','impact'],['manifest','open-data'],['requests','activity','registry'],['settings','app-info','sources','about']];
    assert.equal(h.$('#nav-page').selectedOptions[0].textContent,'ホーム');
    assert.equal(h.$('#crumb').textContent,'ホーム');
    assert.equal(h.d.title,'ホーム｜Manifelator YOKOHAMA-SHIGI');
    assert.equal(h.$('#nav-page').options.length,18);
    assert.equal(h.d.querySelectorAll('#nav-page optgroup').length,6);
    assert.deepEqual([...h.d.querySelectorAll('#nav-page optgroup')].map(g=>[...g.querySelectorAll('option')].map(o=>o.value)),groups);
    assert.equal(new Set([...h.$('#nav-page').options].map(o=>o.value)).size,18);
    for(const a of h.d.querySelectorAll('#app-menu [data-nav]'))assert.equal(a.textContent,h.$(`#nav-page option[value="${a.dataset.nav}"]`).textContent);
    for(const routes of groups) for(const route of routes) {
      h.$('#nav-page').focus();h.value('#nav-page',route);await tick();
      assert.equal(h.w.location.hash,'#'+route);
      assert.equal(h.$('#nav-page').value,route);
      assert.equal(h.d.activeElement.id,'main');
      assert.equal(h.$('#nav-page').selectedOptions[0].textContent,h.$('#crumb').textContent);
      h.$('#nav-page').focus();h.value('#nav-page',route);await tick();
      assert.equal(h.d.activeElement.id,'main');assert.equal(h.w.location.hash,'#'+route);
      assert.equal(h.d.querySelectorAll('#nav a').length,5);
      const next=routes[(routes.indexOf(route)+1)%routes.length];
      await h.go(next);
      assert.equal(h.$('#nav-page').value,next);
      assert.equal(h.$('#nav-page').selectedOptions[0].textContent,h.$('#crumb').textContent);
    }
    await h.go('settings');assert.equal(h.$('#nav-page').value,'settings');assert(h.$('#settings-form'));
    const reload=boot({hash:'manifest'});
    try {assert.equal(reload.$('#nav-page').value,'manifest');assert(reload.$('.document'));} finally {reload.dom.window.close();}
    h.click('.storage-location-note a');await tick();assert.equal(h.w.location.hash,'#settings');
    const before=h.w.localStorage.getItem(KEY);h.click('#app-menu [data-nav="about"]');await tick();
    assert.equal(h.$('#nav-page').value,'about');
    assert.deepEqual([...h.d.querySelectorAll('#about-roles dt')].map(e=>e.textContent),['管理運営','開発元','発明者']);
    assert.deepEqual([...h.d.querySelectorAll('#about-roles dd')].map(e=>e.childNodes[0].textContent),['特定非営利活動法人まちづくりエージェント SIDE BEACH CITY.','Code for Hodogaya（SBC.情報通信技術部特別班）','志田健一']);
    assert.equal(h.w.localStorage.getItem(KEY),before);
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("hamburger offers settings and help with dismissal and keyboard focus recovery", async () => {
  const h=boot({hash:'home'});
  try {
    const menu=h.$('#app-menu');const before=h.w.localStorage.getItem(KEY);
    assert.equal(menu.open,false);
    h.click('#app-menu summary');await tick();assert(menu.open);
    h.click('main h1');assert.equal(menu.open,false);
    h.click('#app-menu summary');await tick();
    h.w.document.dispatchEvent(new h.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    assert.equal(menu.open,false);assert.equal(h.d.activeElement,menu.querySelector('summary'));
    h.click('#app-menu summary');await tick();h.click('#app-menu [data-nav="settings"]');await tick();
    assert.equal(menu.open,false);assert(h.$('#settings-form'));assert.equal(h.$('#nav-page').value,'settings');
    h.click('#app-menu summary');await tick();h.click('#app-menu [data-nav="help"]');await tick();
    assert.equal(menu.open,false);assert(h.$('#help-beginner'));assert.equal(h.$('#nav-page').value,'help');
    assert.equal(h.w.localStorage.getItem(KEY),before);assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("all fourteen routes render with no application errors", async () => {
  const h = boot();
  try {
    assert.equal(h.d.querySelectorAll(".policy-card").length, 12);
    for (const route of [
      "home",
      "sns",
      "dashboard",
      "requests",
      "insights",
      "manifest",
      "badges",
      "sources",
      "settings",
      "about",
      "help",
      "explore",
    ]) {
      await h.go(route);
      assert(h.$("main h1").textContent);
      assert.equal(
        h.d.querySelectorAll("input[id]").length,
        new Set([...h.d.querySelectorAll("input[id]")].map((x) => x.id)).size,
      );
    }
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("settings save creator and output choices together and survive reload", async () => {
  const h=boot({hash:'settings'});
  try {
    assert.equal(h.$('#nav-page').value,'settings');
    h.value('#f-settingsName','横浜の候補者');h.value('#f-settingsVision','歩いて暮らせる街');h.value('#f-settingsYear',2030);
    h.value('#settings-budget',false);h.value('#settings-license','CC-BY-4.0');
    assert.equal(h.w.localStorage.getItem(KEY),null);
    assert.equal(h.$('#f-settingsName').value,'横浜の候補者');
    h.submit('#settings-form');
    const saved=h.saved();assert.equal(saved.workspace.profile.startYear,2030);assert.equal(saved.workspace.license,'CC-BY-4.0');
    assert.equal(saved.workspace.outputOptions.showBudget,false);
    const reload=boot({hash:'settings',raw:JSON.stringify(saved)});
    try {assert.equal(reload.$('#f-settingsName').value,'横浜の候補者');assert.equal(reload.$('#settings-budget').checked,false);} finally {reload.dom.window.close();}
    await h.go('dashboard');h.custom('公園のベンチ',1000000);await h.go('manifest');
    assert.equal(h.$('#output-budget').checked,false);assert(h.$('.document').textContent.includes('横浜の候補者のマニフェスト'));
    h.value('#output-budget',true);await h.go('settings');assert(h.$('#settings-budget').checked);
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("input reset confirms, retains saved settings, clears records and restores from backup", async () => {
  const h=boot();
  try {
    h.custom('公園のベンチ',1000000);h.click('[data-tab="mine"]');h.click('[data-action="dialogue"]');
    h.value('#f-body','木陰にも置いてほしい');h.submit('#small-form');h.click('[data-action="close-small"]');
    await h.go('requests');h.click('[data-action="new-request"]');h.value('#f-title','休憩場所が少ない');h.submit('#small-form');
    await h.go('requests');h.click('[data-action="answer"]');h.value('#f-reason','設置場所を検討する');h.submit('#small-form');
    await h.go('manifest');h.click('[data-action="freeze"]');h.submit('#small-form');
    await h.go('settings');h.value('#f-settingsName','殿');h.value('#settings-budget',false);h.value('#settings-license','CC-BY-4.0');h.submit('#settings-form');
    const original=h.saved();const backup=await h.download('export-backup');
    assert.equal(original.workspace.snapshots.length,1);assert.equal(original.workspace.requests.length,1);
    assert.equal(original.workspace.policies[0].comments.length,1);assert(Object.keys(original.workspace.responses).length);
    h.click('[data-action="reset"]');assert(h.$('#small-body').textContent.includes('作成者情報・出力設定'));
    assert.deepEqual(h.saved(),original);h.click('[data-action="close-small"]');assert.deepEqual(h.saved(),original);
    h.value('#f-settingsName','未保存の変更');h.click('[data-action="reset"]');h.click('[data-action="confirm"]');
    const cleared=h.saved();const ws=cleared.workspace;
    for(const key of ['policies','requests','snapshots','history']) assert.deepEqual(ws[key],[]);
    assert.deepEqual(ws.responses,{});assert.deepEqual(ws.profile,original.workspace.profile);
    assert.deepEqual(ws.outputOptions,original.workspace.outputOptions);assert.equal(ws.license,original.workspace.license);
    assert.equal(h.$('#f-settingsName').value,'殿');
    const reload=boot({hash:'settings',raw:JSON.stringify(cleared)});
    try {assert.equal(reload.$('#f-settingsName').value,'殿');assert(reload.$('.settings-reset').textContent.includes('政策 0件'));} finally {reload.dom.window.close();}
    await h.go('dashboard');assert(h.$('[data-action="undo-edit"]').disabled);
    assert.equal(h.w.MANIFELATOR_DATA.projects.length,393);await h.go('settings');
    Object.defineProperty(h.$('#import-file'),'files',{value:[{size:backup.length,text:async()=>backup}]});
    h.$('#import-file').dispatchEvent(new h.w.Event('change'));await tick();
    assert.equal(h.saved().workspace.policies.length,0);h.click('[data-action="confirm"]');
    assert.deepEqual(h.saved().workspace,original.workspace);assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("input reset write failure retains persisted and in-memory records", async () => {
  const h=boot();
  try {
    h.custom();const original=h.saved();await h.go('settings');
    h.w.Storage.prototype.setItem=function(){throw new Error('quota');};
    h.click('[data-action="reset"]');h.click('[data-action="confirm"]');
    assert.deepEqual(h.saved(),original);assert(h.$('#toast').textContent.includes('保持'));
    assert.deepEqual(JSON.parse(await h.download('export-backup')).workspace,original.workspace);
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("input reset blocks corrupt data and a cross-tab update during confirmation", async () => {
  const broken=boot({hash:'settings',raw:'{"broken":'});
  try {
    assert(broken.$('[data-action="reset"]').disabled);broken.click('[data-action="reset"]');assert.equal(broken.$('#small-dialog').open,false);
    assert.equal(await broken.download('recover-raw'),'{"broken":');assert.equal(broken.w.localStorage.getItem(KEY),'{"broken":');
    assert.equal(broken.errors.length,0);
  } finally {broken.dom.window.close();}
  const h=boot();
  try {
    h.custom();const original=h.saved();await h.go('settings');h.click('[data-action="reset"]');
    h.w.dispatchEvent(new h.w.StorageEvent('storage',{key:KEY}));h.click('[data-action="confirm"]');
    assert.deepEqual(h.saved(),original);assert(h.$('[data-action="reset"]').disabled);assert(h.$('#toast').textContent.includes('中止'));
    assert.equal(h.errors.length,0);
  } finally {h.dom.window.close();}
});
test("search, no results, category, reset and pagination", async () => {
  const h = boot();
  try {
    h.value("#search", "__no_matching_project__");
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(h.d.querySelectorAll(".policy-card").length, 0);
    h.click('[data-action="clear-filter"]');
    assert.equal(h.d.querySelectorAll(".policy-card").length, 12);
    h.click('[data-category="5"]');
    assert(h.$(".category-tag").textContent.includes("教育"));
    h.click('[data-category="all"]');
    h.click('[data-page="2"]');
    assert(h.$(".catalog-meta").textContent.includes("2 /"));
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("custom 3000-man policy, edit, save reload, print and exports", async () => {
  const h = boot();
  try {
    h.custom();
    assert.equal(h.saved().schemaVersion, 2);
    assert.equal(h.saved().workspace.schemaVersion, 2);
    assert.equal(h.saved().workspace.policies[0].scheduleType, "single");
    assert.equal(h.saved().workspace.policies[0].budget, 30000000);
    assert.equal(h.$("#editor-dialog").open, false);
    h.click('[data-tab="mine"]');
    h.click('[data-action="edit-policy"]');
    h.value("#f-budget", 1000);
    h.value("#f-evidenceUrl1", "https://candidate.example/policy");
    h.value("#f-evidenceUrl2", "https://party.example/manifesto");
    h.value("#f-evidenceUrl3", "https://candidate.example/record");
    assert.equal(h.d.querySelector("#f-priority"), null);
    h.submit("#policy-form");
    assert.equal(h.saved().workspace.policies[0].budget, 1000);
    assert.equal(h.saved().workspace.policies[0].evidenceUrls.length, 3);
    const reload = boot({ raw: JSON.stringify(h.saved()) });
    assert.equal(reload.$(".stat-value").textContent.trim(), "1件");
    reload.dom.window.close();
    await h.go("manifest");
    h.click('[data-action="profile"]');
    h.value("#f-name", "林文子");
    h.submit("#small-form");
    assert.equal(h.$(".document h1").textContent, "林文子のマニフェスト");
    assert(h.$(".document").textContent.includes("独自政策"));
    assert.equal(
      h.d.querySelectorAll('.document-policy a[href^="https://candidate.example"], .document-policy a[href^="https://party.example"]').length,
      3,
    );
    const exported = JSON.parse(await h.download("export-json"));
    assert.equal(exported.schemaVersion, 2);
    assert.equal(exported.policies[0].budget, 1000);
    assert.equal(exported.policies[0].periodProposedJpy, 1000);
    assert.equal(exported.profile.title, "林文子のマニフェスト");
    assert.equal(exported.policies[0].policyOrigin, "custom_policy");
    assert.equal(exported.policies[0].policyOriginLabel, "独自政策");
    assert.equal(exported.policies[0].sourceUrls.length, 3);
    assert.equal(exported.totals.total.gap, 1000);
    const csv = await h.download("export-csv");
    assert(csv.includes("クマ対策"));
    assert(csv.includes('"policy_origin"'));
    assert(csv.includes('"custom_policy"'));
    assert(csv.includes('"独自政策"'));
    assert(csv.includes('"evidence_url_3"'));
    assert(csv.includes('"https://party.example/manifesto"'));
    assert(csv.includes('"1000"'));
    const ld = JSON.parse(await h.download("export-ld"));
    assert.equal(ld["@type"], "CreativeWork");
    assert.equal(ld.name, "林文子のマニフェスト");
    assert.equal(ld.hasPart[0]["mf:policyOrigin"], "custom_policy");
    assert.equal(ld.hasPart[0].citation.length, 3);
    assert(!("license" in ld));
    h.value("#license-select", "CC-BY-4.0");
    const licensed = JSON.parse(await h.download("export-ld"));
    assert.equal(
      licensed.license,
      "https://creativecommons.org/licenses/by/4.0/",
    );
    h.click('[data-action="print"]');
    assert(h.w.printed);
    assert.equal(h.d.title, "林文子のマニフェスト - YOKOHAMA-SHIGI");
    assert(h.$("#print-content").textContent.includes("1,000円"));
    assert(h.$("#print-content").textContent.includes("独自政策"));
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("official selection, 10m quick amount, change action, and exact delta", async () => {
  const h = boot();
  try {
    const base = h.w.MANIFELATOR_DATA.projects[0].budget;
    h.click('[data-action="choose"]');
    h.value("#f-action", "expand");
    h.click('[data-amount="10000000"]');
    h.submit("#policy-form");
    const s = h.saved().workspace;
    assert.equal(s.policies[0].budget, base + 10000000);
    assert.equal(
      h.w.ManifelatorModel.delta(s.policies[0], h.w.MANIFELATOR_DATA.projects),
      10000000,
    );
    await h.go("manifest");
    assert(h.$(".document").textContent.includes("公式事業参照"));
    const exported = JSON.parse(await h.download("export-json"));
    assert.equal(exported.policies[0].policyOrigin, "official_reference");
    assert.equal(
      exported.policies[0].policyOriginLabel,
      "横浜市公式事業を参照",
    );
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("recurring schedule repeats only across the selected fiscal years", async () => {
  const h = boot();
  try {
    h.click('[data-action="new-policy"]');
    h.value("#f-title", "継続支援");
    h.value("#f-uncosted", false);
    h.value("#f-budget", 1000);
    h.value("#f-schedule-type", "recurring");
    h.value("#f-start", 2);
    h.value("#f-years", 2);
    h.submit("#policy-form");
    const p = h.saved().workspace.policies[0];
    assert.equal(p.scheduleType, "recurring");
    assert.equal(p.start, 2);
    assert.equal(p.years, 2);
    await h.go("manifest");
    const exported = JSON.parse(await h.download("export-json"));
    assert.deepEqual(exported.policies[0].yearlyProposedJpy, [
      null,
      1000,
      1000,
      null,
    ]);
    assert.equal(exported.policies[0].periodProposedJpy, 2000);
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("year-specific schedule accepts different amounts and blank fiscal years", async () => {
  const h = boot();
  try {
    h.click('[data-action="new-policy"]');
    h.value("#f-title", "段階整備");
    h.value("#f-schedule-type", "phased");
    h.value("#f-budget-y1", 1000);
    h.value("#f-budget-y3", 3000);
    h.value("#f-budget-y4", 0);
    h.submit("#policy-form");
    const p = h.saved().workspace.policies[0];
    assert.equal(p.scheduleType, "phased");
    assert.deepEqual(p.annualBudgets, [1000, null, 3000, 0]);
    await h.go("manifest");
    const exported = JSON.parse(await h.download("export-json"));
    assert.equal(exported.policies[0].periodProposedJpy, 4000);
    assert(h.$(".document").textContent.includes("年度別に設定"));
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("legacy four-year drafts load as recurring schedules", async () => {
  const source = boot();
  source.custom("旧版政策", 1000);
  const legacy = source.saved();
  legacy.schemaVersion = 1;
  legacy.workspace.schemaVersion = 1;
  legacy.workspace.policies[0].years = 4;
  delete legacy.workspace.policies[0].scheduleType;
  delete legacy.workspace.policies[0].annualBudgets;
  source.dom.window.close();
  const h = boot({ raw: JSON.stringify(legacy) });
  try {
    await h.go("manifest");
    const migrated = JSON.parse(await h.download("export-backup"));
    assert.equal(migrated.schemaVersion, 2);
    assert.equal(migrated.workspace.schemaVersion, 2);
    assert.equal(migrated.workspace.policies[0].scheduleType, "recurring");
    assert.equal(
      migrated.workspace.policies[0].budget *
        migrated.workspace.policies[0].years,
      4000,
    );
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("request link, mock comment and author reply are retained without external effects", async () => {
  const h = boot();
  try {
    h.custom();
    h.click('[data-tab="mine"]');
    h.click('[data-action="dialogue"]');
    h.value("#f-body", "根拠資料を確認したい");
    h.submit("#small-form");
    h.click('[data-action="reply"]');
    h.value("#f-status", "検討中");
    h.value("#f-response", "事業資料を追加する");
    h.submit("#small-form");
    h.click('[data-action="close-small"]');
    await h.go("requests");
    h.click('[data-action="answer"]');
    h.value("#f-stance", "一部賛同");
    h.value("#f-reason", "公開して説明する");
    h.value('input[name="policyIds"]', true);
    h.submit("#small-form");
    const s = h.saved().workspace;
    assert.equal(s.policies[0].comments[0].status, "検討中");
    assert.equal(s.responses["req-dialogue"].policyIds[0], s.policies[0].id);
    assert.equal(s.responses["req-dialogue"].reason, "公開して説明する");
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("snapshot remains unchanged, deletion confirms and removes response links", async () => {
  const h = boot();
  try {
    h.custom();
    await h.go("manifest");
    h.click('[data-action="freeze"]');
    h.value("#f-label", "テスト初版");
    h.submit("#small-form");
    assert.equal(h.saved().workspace.snapshots.length, 1);
    await h.go("explore");
    h.click('[data-tab="mine"]');
    h.click('[data-action="edit-policy"]');
    h.click('[data-action="delete-policy"]');
    assert.equal(h.saved().workspace.policies.length, 1);
    h.click('[data-action="confirm"]');
    const s = h.saved().workspace;
    assert.equal(s.policies.length, 0);
    assert.equal(s.snapshots[0].workspace.policies.length, 1);
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("user markup is escaped in policy cards, dialogs and manifesto", async () => {
  const h = boot();
  try {
    h.custom("<img src=x onerror=alert(1)>", 1000);
    h.click('[data-tab="mine"]');
    assert.equal(h.d.querySelectorAll("img").length, 0);
    await h.go("manifest");
    assert.equal(h.d.querySelectorAll("img").length, 0);
    assert(h.$(".document").textContent.includes("<img"));
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("quota failure retains draft in memory and allows a backup", async () => {
  const h = boot({ denyStorage: true });
  try {
    h.custom();
    assert(h.$("#save-status").textContent.includes("未保存"));
    const b = JSON.parse(await h.download("export-backup"));
    assert.equal(b.workspace.policies[0].title, "クマ対策");
    assert.equal(h.w.localStorage.getItem(KEY), null);
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("corrupt saved data cannot be overwritten and original can be downloaded", async () => {
  const h = boot({ raw: '{"corrupt":' });
  try {
    h.custom();
    assert.equal(h.w.localStorage.getItem(KEY), '{"corrupt":');
    h.click('[data-action="close-editor"]');
    await h.go("settings");
    assert.equal(await h.download("recover-raw"), '{"corrupt":');
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("cross-tab conflict blocks a stale overwrite", async () => {
  const h = boot();
  try {
    h.custom();
    const first = h.w.localStorage.getItem(KEY);
    h.w.dispatchEvent(new h.w.StorageEvent("storage", { key: KEY }));
    h.custom("別案", 1000);
    assert.equal(h.w.localStorage.getItem(KEY), first);
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("backup import requires confirmation and then restores exactly", async () => {
  const a = boot();
  a.custom();
  const raw = JSON.stringify(a.saved());
  a.dom.window.close();
  const h = boot();
  try {
    const file = { size: raw.length, text: async () => raw };
    Object.defineProperty(h.$("#import-file"), "files", { value: [file] });
    h.$("#import-file").dispatchEvent(new h.w.Event("change"));
    await tick();
    assert.equal(h.w.localStorage.getItem(KEY), null);
    h.click('[data-action="confirm"]');
    assert.equal(h.saved().workspace.policies[0].title, "クマ対策");
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});
test("WebMCP read tools same-state success and invalid-argument path via feature stub", () => {
  const h = boot({ webmcp: true });
  try {
    assert.equal(h.registered.length, 2);
    const search = h.registered.find(
      (t) => t.name === "search_official_projects",
    );
    assert(search.execute({ query: "学校" }).length);
    assert.throws(() => search.execute({ category: "5" }));
    assert.throws(() => search.execute({ unexpected: true }));
    const summary = h.registered.find(
      (t) => t.name === "read_manifest_summary",
    );
    assert.equal(summary.execute({}).count, 0);
    h.custom();
    assert.equal(summary.execute({}).count, 1);
    assert.throws(() => summary.execute([]));
    assert.throws(() => summary.execute({ write: true }));
    assert.deepEqual(h.errors, []);
  } finally {
    h.dom.window.close();
  }
});

test("formatted yen supports paste, caret, funding and invalid input without losing exact values", () => {
  const h=boot();
  try {
    h.click('[data-action="new-policy"]');h.value('#f-title','入力確認');h.value('#f-uncosted',false);
    h.value('#f-budget','３０，０００，０００');
    assert.equal(h.$('#f-budget').value,'30,000,000');assert.equal(h.$('#f-budget-yen').textContent,'3,000万円');
    const input=h.$('#f-budget');input.value='35,000,000';input.setSelectionRange(2,2);input.dispatchEvent(new h.w.Event('input',{bubbles:true}));assert.equal(input.selectionStart,2);
    h.value('#f-fund_general','35,000,000');h.submit('#policy-form');
    assert.equal(h.saved().workspace.policies[0].budget,35000000);assert.equal(h.saved().workspace.policies[0].funding.general,35000000);
    h.click('[data-tab="mine"]');h.click('[data-action="edit-policy"]');h.value('#f-budget','-100');h.submit('#policy-form');assert.equal(h.$('#editor-dialog').open,true);assert.equal(h.saved().workspace.policies[0].budget,35000000);
    h.value('#f-budget','0');h.submit('#policy-form');assert.equal(h.saved().workspace.policies[0].budget,0);
    h.click('[data-action="edit-policy"]');h.value('#f-budget','');h.submit('#policy-form');assert.equal(h.saved().workspace.policies[0].budget,null);
    assert.deepEqual(h.errors,[]);
  } finally {h.dom.window.close();}
});
test("reorder persists through exports and reload; delete undo restores comments and response links", async () => {
  const h=boot();
  try {
    h.custom('政策A',1000);h.custom('政策B',2000);h.click('[data-tab="mine"]');
    const [a,b]=h.saved().workspace.policies.map(p=>p.id);
    h.click(`[data-action="move-up"][data-id="${b}"]`);
    assert.deepEqual(h.saved().workspace.policies.map(p=>p.id),[b,a]);
    h.click('[data-action="undo-edit"]');assert.equal(h.saved().workspace.policies[0].id,a);
    h.click('[data-action="redo-edit"]');assert.equal(h.saved().workspace.policies[0].id,b);
    const reload=boot({raw:JSON.stringify(h.saved())});assert.equal(reload.$('[data-action="edit-policy"]').dataset.id,b);reload.dom.window.close();
    await h.go('manifest');const output=JSON.parse(await h.download('export-json'));assert.equal(output.policies[0].id,b);assert(!JSON.stringify(output).includes('priority'));
    await h.go('requests');h.click('[data-action="answer"]');h.value('#f-stance','賛同');h.value('#f-reason','確認');h.value(`input[name="policyIds"][value="${b}"]`,true);h.submit('#small-form');
    await h.go('explore');h.click('[data-tab="mine"]');
    h.click(`[data-action="dialogue"][data-id="${b}"]`);h.value('#f-author','市民');h.value('#f-body','確認する');h.submit('#small-form');h.click('[data-action="close-small"]');
    const before=h.saved().workspace;
    h.click(`[data-action="delete-policy"][data-id="${b}"]`);h.click('[data-action="confirm"]');assert.equal(h.saved().workspace.policies.length,1);
    h.click('[data-action="undo-edit"]');assert.deepEqual(h.saved().workspace.policies,before.policies);assert.deepEqual(h.saved().workspace.responses,before.responses);
    h.click('[data-action="redo-edit"]');assert.equal(h.saved().workspace.policies.length,1);
    assert.deepEqual(h.errors,[]);
  } finally {h.dom.window.close();}
});

const analysisAnswer = themes => JSON.stringify({format:'manifelator-sns-analysis',version:1,themes});
test('default entrance and citizen route preserve local drafts while paid submission is unavailable', async () => {
  const h=boot({hash:''});
  try {
    assert.equal(h.$('main h1').textContent,'何をしますか？');
    await h.go('requests');
    h.click('[data-action="new-request"]');h.value('#f-title','歩道が暗い');h.value('#f-detail','夜に歩きづらい');h.submit('#small-form');
    assert.equal(h.saved().workspace.requests[0].title,'歩道が暗い');
    assert(h.$('main').textContent.includes('相手へ送信されません'));
    await h.go('explore');h.click('[data-tab="catalog"]');assert.equal(h.d.querySelectorAll('.policy-card').length,12);
    h.custom('照明の改善',1000);await h.go('home');h.click('[data-action="resume-policies"]');await tick();
    assert(h.$('.policy-card').textContent.includes('照明の改善'));
    assert.equal(h.d.querySelector('#nav-page option[value=analysis]'),null);await h.go('home');
    assert.equal(h.d.querySelectorAll('main form').length,0);
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('SNS import requires selection and review, retains provenance through editing, exports and saved versions', async () => {
  const h=boot({hash:'sns'});
  try {
    h.value('#sns-answer',analysisAnswer([
      {title:'移動支援',category:9,statement:'通院の移動を楽にしたい',interpretation:'AIだけの推測',proposal:'乗合の実証',unknowns:'対象範囲を確認',evidence:[{url:'https://example.test/posts/1',date:'2026-09-01',quote:'<img src=x onerror=alert(1)>'}]},
      {title:'選ばない政策',category:5,statement:'学校の例'}
    ]));
    h.click('[data-action="sns-parse"]');assert.equal(h.d.querySelectorAll('.sns-theme').length,2);
    h.click('[data-action="sns-add"]');assert.equal(h.w.localStorage.getItem(KEY),null);
    h.value('[name="sns-select"][data-index="0"]',true);h.click('[data-action="sns-add"]');assert.equal(h.w.localStorage.getItem(KEY),null);
    h.value('#sns-title-0','見直した移動支援');h.value('#sns-target-0','通院する市民');
    h.value('#sns-reviewed',true);h.value('#sns-proposal-0','乗合の実証を検討');assert.equal(h.$('#sns-reviewed').checked,false);
    h.click('[data-action="sns-add"]');assert.equal(h.w.localStorage.getItem(KEY),null);
    h.value('#sns-reviewed',true);h.click('[data-action="sns-add"]');await tick();
    const p=h.saved().workspace.policies[0];
    assert.equal(h.saved().workspace.policies.length,1);assert.equal(p.title,'見直した移動支援');
    assert.equal(p.budget,null);assert.equal(p.officialId,null);assert.equal(p.target,'通院する市民');
    assert.equal(p.snsSource.interpretation,'AIだけの推測');assert(!p.rationale.includes('AIだけの推測'));
    assert(p.rationale.includes('乗合の実証を検討'));assert.deepEqual(p.evidenceUrls,['https://example.test/posts/1','','']);
    h.click('[data-action="edit-policy"]');h.value('#f-rationale','自分で編集した本文');h.submit('#policy-form');
    assert.deepEqual(h.saved().workspace.policies[0].snsSource,p.snsSource);
    await h.go('manifest');assert(h.$('.sns-source').open);assert.equal(h.d.querySelectorAll('img').length,0);
    assert.deepEqual(JSON.parse(await h.download('export-json')).policies[0].snsSource,p.snsSource);
    assert.deepEqual(JSON.parse(await h.download('export-ld')).hasPart[0]['mf:proposal'].snsSource,p.snsSource);
    h.click('[data-action="freeze"]');h.value('#f-label','分析に出す版');h.submit('#small-form');
    await h.go('explore');h.click('[data-action="edit-policy"]');h.value('#f-title','保存後に変更した政策');h.submit('#policy-form');
    await h.go('requests');h.click('[data-action="new-request"]');h.value('#f-title','保存後の提案');h.submit('#small-form');
    await h.go('manifest');const snapshot=JSON.parse(await h.download('export-snapshot'));
    assert.equal(snapshot.policies[0].title,'見直した移動支援');assert.equal(snapshot.version.label,'分析に出す版');
    assert(!snapshot.requests.some(r=>r.title==='保存後の提案'));
    assert.deepEqual(snapshot.policies[0].snsSource,p.snsSource);
    const reload=boot({raw:JSON.stringify(h.saved()),hash:'manifest'});
    assert(reload.$('.sns-source').textContent.includes('AIだけの推測'));reload.dom.window.close();
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('changing or failing to parse an SNS answer cannot import stale prior results', () => {
  const h=boot({hash:'sns'});
  try {
    h.value('#sns-answer',analysisAnswer([{title:'最初の回答'}]));h.click('[data-action="sns-parse"]');
    h.value('[name="sns-select"]',true);h.value('#sns-reviewed',true);
    h.value('#sns-answer','読み取れない別の回答');assert(h.$('[data-action="sns-add"]').disabled);
    h.click('[data-action="sns-add"]');assert.equal(h.w.localStorage.getItem(KEY),null);
    h.click('[data-action="sns-parse"]');assert(h.$('#sns-results').hidden);assert.equal(h.d.querySelectorAll('.sns-theme').length,0);
    assert(h.$('#sns-status').textContent.includes('JSON形式'));assert.equal(h.w.localStorage.getItem(KEY),null);
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('manual SNS organization supports sources, blocks unsafe URLs and clears volatile drafts on reset', async () => {
  const h=boot({hash:'sns'});
  try {
    h.value('#sns-answer','文章だけの分析');h.click('[data-action="sns-manual"]');
    h.value('#sns-title-0','夜の歩行支援');h.value('#sns-statement-0','道が暗い');h.value('#sns-proposal-0','照明を確認する');
    h.click('[data-action="sns-evidence-add"]');h.value('#sns-url-0-0','javascript:alert(1)');h.value('#sns-quote-0-0','投稿原文');
    h.value('[name="sns-select"]',true);h.value('#sns-reviewed',true);h.click('[data-action="sns-add"]');
    assert.equal(h.w.localStorage.getItem(KEY),null);assert(h.$('#toast').textContent.includes('http/https'));
    h.value('#sns-url-0-0','https://example.test/post');h.value('#sns-reviewed',true);h.click('[data-action="sns-add"]');await tick();
    assert.equal(h.saved().workspace.policies[0].snsSource.evidence[0].quote,'投稿原文');
    await h.go('sns');h.click('[data-action="sns-manual"]');h.click('[data-action="sns-evidence-add"]');
    h.click('[data-action="sns-evidence-remove"]');assert.equal(h.d.querySelectorAll('[data-sns-evidence]').length,0);
    await h.go('settings');h.click('[data-action="reset"]');h.click('[data-action="confirm"]');
    await h.go('sns');assert.equal(h.$('#sns-answer').value,'');assert(h.$('#sns-results').hidden);
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('SNS prompt is downloadable and stays accessible when clipboard permission is unavailable', async () => {
  const h=boot({hash:'sns'});
  try {
    const prompt=await h.download('sns-download');assert(prompt.includes('manifelator-sns-analysis'));
    assert(prompt.includes('推測で補わない'));h.click('[data-action="sns-copy"]');await tick();
    assert(h.$('#sns-prompt').closest('details').open);assert.equal(h.$('#sns-prompt').selectionStart,0);
    assert.equal(h.$('#sns-prompt').selectionEnd,prompt.length);assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});

test('budget visibility controls preview, print, JSON, CSV, JSON-LD and saved-version exports while backups retain all costs', async () => {
  const h=boot();
  try {
    assert(h.$('.editing-output-note').textContent.includes('非表示にしても編集用の金額は残ります'));
    h.custom('年度別の政策',31415926);h.click('[data-tab="mine"]');h.click('[data-action="edit-policy"]');
    h.value('#f-schedule-type','phased');h.value('#f-budget-y1','31415926');h.value('#f-budget-y2','');h.value('#f-budget-y3','27182818');h.value('#f-rationale','本文に100万円と書いた例');h.submit('#policy-form');
    h.click('[data-tab="catalog"]');h.click('[data-action="choose"]');h.submit('#policy-form');
    await h.go('manifest');h.click('[data-action="freeze"]');h.value('#f-label','金額のある保存版');h.submit('#small-form');
    const policies=h.saved().workspace.policies;
    h.value('#output-budget',false);assert.equal(h.saved().workspace.outputOptions.showBudget,false);assert.deepEqual(h.saved().workspace.policies,policies);
    const doc=h.$('.document').textContent;assert(!doc.includes('任期中提案額'));assert(!doc.includes('年度別事業費'));assert(!doc.includes('公式参照額'));assert(!doc.includes('追加財源'));
    assert(doc.includes('2027年度 / 2029年度'));assert(doc.includes('独自政策'));assert(doc.includes('本文に100万円'));
    h.click('[data-action="print"]');assert(!h.$('#print-content').textContent.includes('31,415,926'));
    const exported=JSON.parse(await h.download('export-json'));
    assert.equal(exported.outputOptions.showBudget,false);assert(!('totals' in exported));
    for(const p of exported.policies){for(const k of ['budget','annualBudgets','funding','fundingNote','periodProposedJpy'])assert(!(k in p));if(p.officialReference)assert(!('budget' in p.officialReference));}
    const csv=await h.download('export-csv');assert(!csv.split('\r\n')[0].includes('_jpy'));assert(!csv.includes('31415926'));
    const ld=JSON.parse(await h.download('export-ld'));assert(!('budget' in ld.hasPart[0]['mf:proposal']));
    const version=JSON.parse(await h.download('export-snapshot'));assert(!('budget' in version.policies[0]));
    const backup=JSON.parse(await h.download('export-backup'));assert.deepEqual(backup.workspace.policies,policies);assert.equal(backup.workspace.snapshots[0].workspace.policies[0].annualBudgets[0],31415926);
    const reload=boot({raw:JSON.stringify(backup),hash:'manifest'});assert.equal(reload.$('#output-budget').checked,false);reload.dom.window.close();
    h.value('#output-budget',true);assert.deepEqual(h.saved().workspace.policies,policies);assert('totals' in JSON.parse(await h.download('export-json')));
    assert(h.$('.document').textContent.includes('年度別事業費'));assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('image selection, full split output and graph respect budget visibility and prepare one download', async () => {
  const h=boot({canvas:true});
  try {
    h.custom('政策A',31415926);h.custom('政策B',27182818);await h.go('manifest');h.value('#output-budget',false);
    h.click('[data-action="image-open"]');await tick();assert(h.$('#image-error').textContent.includes('政策を選んで'));
    h.value('[name="image-policy"]',true);
    const alt=h.$('#image-alt').value;assert(alt.includes('政策A'));assert(!alt.includes('政策B'));assert(!alt.includes('任期中の提案額'));assert(alt.includes('独自政策'));
    assert.equal(h.$('#image-preview').width,1080);h.click('[data-action="image-generate"]');await tick();
    const link=h.$('#image-download a');assert(link.download.endsWith('.png')||link.download.endsWith('.zip'));
    h.value('#image-scope','all');assert.equal(h.d.querySelector('#image-download a'),null);assert(h.d.querySelectorAll('#image-page option').length>=3);
    h.value('#image-page','2');assert(h.$('#image-alt').value.includes('政策B'));
    h.click('[data-action="image-generate"]');await tick();assert.equal(h.$('#image-download a').download,'manifelator-yokohama-shigi-images.zip');
    h.value('#image-scope','chart');assert(h.$('#image-alt').value.includes('分野別の政策数'));assert(!h.$('#image-alt').value.includes('31,415,926'));
    h.click('[data-action="image-alt-copy"]');await tick();assert(h.$('#image-alt').closest('details').open);
    h.click('[data-action="close-small"]');h.value('#output-budget',true);h.click('[data-action="image-open"]');await tick();h.value('#image-scope','chart');
    assert(h.$('#image-alt').value.includes('分野別の提案額'));
    h.click('[data-action="close-small"]');assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('policy text sharing previews the exact redacted payload, supports cancellation and copy fallback', async () => {
  const h=boot();
  try {
    const sent=[];Object.defineProperty(h.dom.window.navigator,'share',{configurable:true,value:async payload=>{sent.push(payload);}});
    h.custom('送る政策',31415926);await h.go('manifest');h.value('#output-budget',false);
    h.click('[data-action="policy-share-open"]');const preview=h.$('#share-text').value;
    assert(preview.includes('送る政策'));assert(preview.includes('独自政策'));assert(!preview.includes('31,415,926'));assert(!preview.includes('任期中の提案額'));
    h.click('[data-action="policy-send"]');await tick();assert.deepEqual(sent[0].text,preview);assert(!('url' in sent[0]));assert(h.$('#share-status').textContent.includes('送達は確認していません'));
    Object.defineProperty(h.dom.window.navigator,'share',{configurable:true,value:async()=>{throw new h.dom.window.DOMException('cancel','AbortError');}});
    h.click('[data-action="policy-send"]');await tick();assert(h.$('#share-status').textContent.includes('キャンセル'));
    h.click('[data-action="policy-copy"]');await tick();assert(h.$('#share-status').textContent.includes('全文を選択'));
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('image sharing uses a prepared single PNG, resets stale selection and handles unsupported devices', async () => {
  const h=boot({canvas:true});
  try {
    const sent=[];Object.defineProperty(h.dom.window.navigator,'canShare',{configurable:true,value:payload=>payload.files.length===1});
    Object.defineProperty(h.dom.window.navigator,'share',{configurable:true,value:payload=>{sent.push(payload);return Promise.resolve();}});
    h.custom('共有画像',31415926);await h.go('manifest');h.value('#output-budget',false);h.click('[data-action="image-open"]');await tick();
    h.value('[name="image-policy"]',true);await tick();assert.equal(h.$('#image-send').disabled,false);
    h.click('[data-action="image-send"]');assert.equal(sent.length,1);await tick();assert.equal(sent[0].files.length,1);assert.equal(sent[0].files[0].type,'image/png');assert(h.$('#image-share-note').textContent.includes('送達は確認していません'));
    h.value('[name="image-policy"]',false);assert.equal(h.$('#image-send').disabled,true);
    Object.defineProperty(h.dom.window.navigator,'canShare',{configurable:true,value:()=>false});h.value('[name="image-policy"]',true);await tick();assert.equal(h.$('#image-send').disabled,true);assert(h.$('#image-share-note').textContent.includes('非対応'));
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('dashboard manages three policies with explicit tag links, filtering, exports and preserved saved versions', async () => {
  const h=boot({canvas:true});
  try {
    for(const title of ['政策A','政策B','政策C'])h.custom(title,1000);
    await h.go('dashboard');assert.equal(h.d.querySelectorAll('.dashboard-policy').length,3);
    const ids=h.saved().workspace.policies.map(p=>p.id);
    for(const [i,tags] of [[0,'防災, 居場所'],[1,'防災'],[2,'交通']]){
      h.click(`[data-action="edit-policy"][data-id="${ids[i]}"]`);h.value('#f-tags',tags);h.submit('#policy-form');
    }
    assert.deepEqual(h.saved().workspace.policies[0].tags,['防災','居場所']);
    h.value('#dashboard-tag','防災');assert.equal(h.d.querySelectorAll('.dashboard-policy').length,2);
    h.value('#dashboard-query','政策B');assert.equal(h.d.querySelectorAll('.dashboard-policy').length,1);
    h.click('[data-action="dashboard-reset"]');h.click(`[data-action="related-policies"][data-id="${ids[0]}"]`);
    assert(h.$('#small-dialog').textContent.includes('政策B'));assert(!h.$('#small-dialog').textContent.includes('政策C'));
    h.click('[data-action="related-edit"]');assert.equal(h.$('#f-title').value,'政策B');h.click('[data-action="close-editor"]');
    h.click(`[data-action="move-up"][data-id="${ids[1]}"]`);assert.equal(h.saved().workspace.policies[0].id,ids[1]);
    h.click('[data-action="undo-edit"]');assert.equal(h.saved().workspace.policies[0].id,ids[0]);
    h.value('#dashboard-status','comments');assert.equal(h.d.querySelectorAll('.dashboard-policy').length,0);h.click('[data-action="dashboard-reset"]');
    await h.go('manifest');assert(h.$('.document').textContent.includes('居場所'));
    h.click(`[data-document-policy="${ids[0]}"] [data-action="document-policy"]`);assert.equal(h.d.activeElement.dataset.documentPolicy,ids[1]);
    h.click('[data-action="freeze"]');h.value('#f-label','関連タグの版');h.submit('#small-form');h.value('#output-budget',false);
    const json=JSON.parse(await h.download('export-json'));assert.deepEqual(json.policies[0].tags,['防災','居場所']);assert(!('budget' in json.policies[0]));
    const csv=await h.download('export-csv');assert(csv.includes('"tags"'));assert(csv.includes('防災 | 居場所'));
    const ld=JSON.parse(await h.download('export-ld'));assert.deepEqual(ld.hasPart[0].keywords,['防災','居場所']);
    h.click('[data-action="image-open"]');await tick();h.value('[name="image-policy"]',true);assert(h.$('#image-alt').value.includes('関連付け用タグ'));h.click('[data-action="close-small"]');
    const backup=await h.download('export-backup');const reload=boot({raw:backup,hash:'dashboard'});
    assert.equal(reload.d.querySelectorAll('.dashboard-policy').length,3);assert.deepEqual(reload.saved().workspace.snapshots[0].workspace.policies[0].tags,['防災','居場所']);reload.dom.window.close();
    await h.go('dashboard');h.click(`[data-action="edit-policy"][data-id="${ids[0]}"]`);h.value('#f-tags','x'.repeat(41));h.submit('#policy-form');assert(h.$('#editor-error').textContent.includes('タグ'));h.click('[data-action="close-editor"]');
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('budget pages connect manual policies and matched official rows, survive output and keep ambiguous projects unmapped', async () => {
  const h=boot({canvas:true});
  try {
    h.custom('独自の居場所政策',31415926);h.click('[data-tab="mine"]');h.click('[data-action="edit-policy"]');h.value('#f-tags','居場所');h.value('#f-referencePages','１, 33');h.submit('#policy-form');
    await h.go('dashboard');h.click('[data-action="budget-pages"]');assert(h.$('#budget-reference-results').textContent.includes('独自の居場所政策'));
    const link=h.$('#budget-reference-results a');assert(link.href.endsWith('#page=3'));assert(h.$('#budget-reference-results').textContent.includes('作成者が選択'));
    h.value('#budget-reference-page','33');assert(h.$('#budget-reference-results a').href.endsWith('#page=35'));assert(h.$('#budget-reference-results').textContent.includes('独自の居場所政策'));
    h.value('#budget-reference-page','1');h.click('[data-action="budget-reference-choose"]');h.submit('#policy-form');assert.equal(h.saved().workspace.policies.length,2);
    h.click('[data-action="budget-pages"]');assert(h.$('#budget-reference-results').textContent.includes('事業名・当年度額一致'));h.value('#budget-reference-tag','居場所');assert(h.$('#budget-reference-results').textContent.includes('自分の政策 1件'));h.click('[data-action="close-small"]');
    await h.go('manifest');h.value('#output-budget',false);assert(h.$('.document').textContent.includes('本文33ページ'));assert(!h.$('.document').textContent.includes('31,415,926'));
    const exported=JSON.parse(await h.download('export-json'));assert.deepEqual(exported.policies[0].referencePages,[1,33]);assert.equal(exported.policies[1].budgetReferences[0].kind,'official_row_match');assert.equal(exported.budgetReferenceSource.pdfPages,62);
    assert((await h.download('export-csv')).includes('"reference_pages"'));
    const ld=JSON.parse(await h.download('export-ld'));assert(ld.hasPart[0].citation.some(url=>url.endsWith('#page=35')));
    h.click('[data-action="image-open"]');await tick();h.value('[name="image-policy"]',true);assert(h.$('#image-alt').value.includes('本文33ページ'));h.click('[data-action="close-small"]');
    const restored=boot({raw:await h.download('export-backup'),hash:'dashboard'});assert.deepEqual(restored.saved().workspace.policies[0].referencePages,[1,33]);restored.dom.window.close();
    await h.go('dashboard');h.click('[data-action="edit-policy"]');h.value('#f-title','保存前の編集');h.click('[data-action="budget-pages"]');assert(h.$('[data-action="budget-reference-choose"]').disabled);h.click('[data-action="budget-reference-choose"]');assert.equal(h.$('#f-title').value,'保存前の編集');h.click('[data-action="close-small"]');h.value('#f-referencePages','61');h.submit('#policy-form');assert(h.$('#editor-error').textContent.includes('参考ページ'));h.click('[data-action="close-editor"]');
    const B=h.dom.window.ManifelatorBudgetPages;B.catalogHash='different';h.click('[data-action="budget-pages"]');assert(h.$('#budget-reference-results').textContent.includes('対応表を利用できません'));assert.equal(h.d.querySelectorAll('[data-action="budget-reference-choose"]').length,0);
    assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('tag matrix exposes all policy and tag pages, opens exact filtered policies and keeps hostile labels as text', async () => {
  const M=require('../dist/model.js'),D=require('../dist/data/catalog.json'),s=M.fresh();
  s.policies=Array.from({length:21},(_,i)=>Object.assign(M.newPolicy(),{title:'政策'+(i+1),tags:[i<2?'共通':'タグ'+i],referencePages:i===0?[33]:[]}));
  s.policies[2].tags=['<img src=x onerror=alert(1)>'];
  const h=boot({raw:JSON.stringify({format:'manifelator-backup',schemaVersion:2,datasetHash:D.metadata.sha256,workspace:s}),hash:'insights'});
  try {
    assert.equal(h.d.querySelectorAll('[data-matrix-policy]').length,20);
    assert.equal(h.d.querySelectorAll('.matrix-tag-link').length,12);assert(h.$('#tag-matrix').textContent.includes('共通'));assert(h.$('#tag-matrix').textContent.includes('あり'));assert(h.$('#tag-matrix').textContent.includes('なし'));assert.equal(h.d.querySelector('#tag-matrix img'),null);
    const table=h.$('.tag-matrix');assert(table.querySelector('caption'));assert.equal(table.querySelector('th').scope,'col');
    h.value('#matrix-policy-page','2');assert.equal(h.d.querySelectorAll('[data-matrix-policy]').length,1);assert(h.$('#tag-matrix').textContent.includes('政策21'));
    h.value('#matrix-tag-page','2');assert.equal(h.d.querySelectorAll('.matrix-tag-link').length,8);h.value('#matrix-tag-page','1');
    h.click('[data-action="matrix-tag"][data-tag="共通"]');await tick();assert.equal(h.dom.window.location.hash,'#dashboard');assert.equal(h.$('#dashboard-tag').value,'共通');assert.equal(h.d.querySelectorAll('.dashboard-policy').length,2);
    await h.go('insights');h.value('#matrix-policy-page','1');h.click('[data-action="budget-pages"][data-budget-page="33"]');assert.equal(h.$('#budget-reference-page').value,'33');h.click('[data-action="close-small"]');
    h.click('[data-action="edit-policy"]');assert.equal(h.$('#f-title').value,'政策1');h.click('[data-action="close-editor"]');assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});
test('cover and responses images exclude selected policy bodies, retain output settings and handle no responses', async () => {
  const h=boot({canvas:true});
  try {
    h.custom('選択した政策の本文',31415926);await h.go('manifest');h.value('#output-budget',false);h.click('[data-action="image-open"]');await tick();h.value('[name="image-policy"]',true);
    h.value('#image-scope','cover');let alt=h.$('#image-alt').value;assert(alt.includes('表紙'));assert(!alt.includes('選択した政策の本文'));assert(!alt.includes('31,415,926'));assert(h.$('#image-policy-list').hidden);
    h.click('[data-action="image-generate"]');await tick();assert(h.$('#image-download a'));
    h.value('#image-scope','responses');assert(h.$('#image-error').textContent.includes('回答がありません'));assert(h.$('#image-generate').disabled);assert(h.$('#image-send').disabled);assert.equal(h.d.querySelector('#image-download a'),null);
    h.click('[data-action="close-small"]');await h.go('requests');h.click('[data-action="answer"]');h.value('#f-reason','意見への回答記録だけを掲載');h.submit('#small-form');
    await h.go('manifest');h.click('[data-action="image-open"]');await tick();h.value('[name="image-policy"]',true);h.value('#image-scope','responses');alt=h.$('#image-alt').value;assert(alt.includes('意見への回答記録だけを掲載'));assert(alt.includes('この端末'));assert(!alt.includes('選択した政策の本文'));assert(!alt.includes('任期中の提案額'));
    h.click('[data-action="image-generate"]');await tick();assert(h.$('#image-download a'));assert.deepEqual(h.errors,[]);
  }finally{h.dom.window.close();}
});

test('tutorials load only the selected local video, never autoplay, stop on close and preserve workspace', async () => {
  const h=boot({hash:'help'});
  try {
    const before=h.w.localStorage.getItem(KEY);
    const lessons=[...h.d.querySelectorAll('#help-videos [data-video]')];
    assert.equal(lessons.length,24);
    assert.equal(h.d.querySelectorAll('#help-videos .video-group').length,5);
    assert.equal(h.d.querySelector('video'),null);
    for(const button of lessons) {
      h.click(`[data-video="${button.dataset.video}"]`);
      const player=h.$('#tutorial-player');
      assert.equal(h.d.querySelectorAll('video').length,1);
      assert.equal(player.preload,'none');
      if(['24','25'].includes(button.dataset.video)){assert(h.$('#small-dialog a[href="https://www.wikidata.org/wiki/Wikidata:Data_access"]'));const duration='約48秒';assert(button.textContent.includes(duration));assert(h.$('#small-dialog').textContent.includes(duration));}
      if(button.dataset.video==='23'){assert.match(button.textContent,/約48秒/);assert.match(h.$('#small-dialog').textContent,/約48秒/);}
      assert(player.controls);assert(player.hasAttribute('playsinline'));
      assert(!player.autoplay);assert(!player.hasAttribute('autoplay'));
      assert.equal(player.getAttribute('controlslist'),'nodownload');
      assert.equal(h.d.querySelector('#small-dialog a[download]'),null);
      for(const attr of ['src','poster'])assert(fs.existsSync(path.join(root,player.getAttribute(attr).split("?")[0])));
      let paused=false;player.pause=()=>{paused=true;};
      player.dispatchEvent(new h.w.Event('error'));
      assert.match(h.$('#video-status').textContent,/再生できません/);
      h.click('[data-action="close-small"]');assert(paused);
      assert.equal(h.d.querySelector('video'),null);
      assert.equal(h.w.localStorage.getItem(KEY),before);
    }
    await h.go('dashboard');
    assert(h.$('.video-context').textContent.includes('この画面の動画解説'));
    assert.equal(h.d.querySelector('video'),null);
    h.click('[data-video="1"]');
    assert.match(h.$('#tutorial-player').getAttribute('src'),/policy-one.mp4\?v=0\.30\.0$/);
    let paused=false;h.$('#tutorial-player').pause=()=>{paused=true;};
    h.$('#small-dialog').close();
    h.$('#small-dialog').dispatchEvent(new h.w.Event('close'));
    assert(paused);assert.equal(h.d.querySelector('video'),null);
    assert.deepEqual(h.errors,[]);
  } finally {h.dom.window.close();}
});

test('ヘルプ・参考資料に動画DL導線がなく、アプリ内再生は保持する',async()=>{
 const h=boot({hash:'help'});
 try {
  for(const page of ['help','sources']){
   await h.go(page);
   assert.equal(h.d.querySelectorAll('[data-action="video-pack"], [data-pack], a[download][href$=".mp4"], a[download][href*="videos"]').length,0);
   assert(!h.d.body.textContent.includes('動画セット'));
  }
  await h.go('help');h.click('[data-action="video-open"]');
  assert(h.$('#tutorial-player'));assert.equal(h.$('#tutorial-player').getAttribute('controlslist'),'nodownload');
  assert.equal(h.downloads.length,0);assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});

test('infographics preserve exact amounts, unknown costs and per-policy funding gaps, with count toggle and editable links',async()=>{
 const M=require('../dist/model.js'),D=require('../dist/data/catalog.json'),s=M.fresh();
 const a=Object.assign(M.newPolicy(),{title:'積算した政策',category:1,budget:100,tags:['共通']});a.funding.general=40;
 const b=Object.assign(M.newPolicy(),{title:'未積算の政策',category:1,budget:null,tags:['共通']});
 const z=Object.assign(M.newPolicy(),{title:'ゼロ円の政策',category:2,budget:0});z.funding.general=20;
 s.policies=[a,b,z];
 const raw=JSON.stringify({format:'manifelator-backup',schemaVersion:2,datasetHash:D.metadata.sha256,workspace:s});
 const h=boot({raw,hash:'insights'});
 try {
  assert.equal(h.$('.viz-fund-track').dataset.covered,'40');assert.equal(h.$('.viz-fund-track').dataset.gap,'60');
  assert.equal([...h.d.querySelectorAll('.viz-legend-item')].reduce((n,e)=>n+Number(e.dataset.value),0),100);
  assert.deepEqual([...h.d.querySelectorAll('[data-year-value]')].map(e=>Number(e.dataset.yearValue)),[100,0,0,0]);
  assert.match(h.$('.viz-cost-status').textContent,/未積算・時期未定/);
  assert.equal(h.d.querySelectorAll('.viz-network-scroll path').length,2);
  h.click('[data-action="visual-metric"][data-metric="count"]');
  assert.equal([...h.d.querySelectorAll('.viz-legend-item')].reduce((n,e)=>n+Number(e.dataset.value),0),3);
  assert.equal(h.$('[data-metric="count"]').getAttribute('aria-pressed'),'true');
  h.click('[data-action="visual-category"][data-category-id="1"]');
  assert.equal(h.d.querySelectorAll('[data-action="visual-edit"]').length,2);
  h.click('[data-action="visual-edit"]');assert(h.$('#editor-dialog').open);assert.equal(h.$('#f-title').value,a.title);
  h.click('[data-action="close-editor"]');
  h.click('.viz-network-scroll [data-action="matrix-tag"]');await tick();assert.equal(h.$('#nav-page').value,'dashboard');
  assert.equal(h.w.localStorage.getItem(KEY),raw);assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});
test('operator links use the supplied HTTPS addresses and visualization empty/zero states contain no invalid proportions',async()=>{
 const h=boot({hash:'about'});
 try {
  assert.deepEqual([...h.d.querySelectorAll('.about-url')].map(e=>e.href),['https://sbc.yokohama/','https://sites.google.com/view/ict-and-green','https://note.com/shidamasonry']);
  assert([...h.d.querySelectorAll('.about-url')].every(e=>e.target==='_blank'&&e.rel.includes('noopener')));
  await h.go('insights');assert.equal(h.d.querySelector('.viz-fund-track'),null);
  await h.go('dashboard');h.custom('0円の政策',0);await h.go('insights');
  assert(h.$('.viz-fund-track').classList.contains('is-zero'));
  assert(!/NaN|Infinity/.test(h.$('#main').innerHTML));assert.match(h.$('.viz-composition').textContent,/政策数/);
 } finally {h.dom.window.close();}
});

test('home prioritizes two direct actions, unifies guidance and preserves local drafts and other creation routes',async()=>{
 const h=boot({hash:'home'});
 try {
  const before=h.w.localStorage.getItem(KEY);
  assert.equal(h.$('#main').firstElementChild.className,'home-start');
  assert.deepEqual([...h.d.querySelectorAll('.home-actions button')].map(e=>e.textContent),['政策をつくる','編集を続ける']);
  assert(h.$('.workspace-notice').hidden);assert(h.$('.storage-location-note').hidden);
  assert.equal(h.d.querySelectorAll('.video-context,.entry-card').length,0);
  assert.equal(h.$('.home-storage details').open,false);
  assert.match(h.$('.home-storage').textContent,/申請内容の送信と運営確認/);
  h.click('.home-actions [data-nav="dashboard"]');await tick();
  assert(!h.$('.workspace-notice').hidden);assert(!h.$('.storage-location-note').hidden);
  assert(h.$('.policy-add-panel [data-action="browse-official"]'));assert(h.$('.policy-add-options [data-nav="document-import"]'));
  assert.equal(h.w.localStorage.getItem(KEY),before);
  await h.go('home');h.click('.home-actions [data-nav="requests"]');await tick();assert.equal(h.$('#nav-page').value,'requests');
  assert.equal(h.$('#main h1').textContent,'寄せられた意見を管理');
  assert.match(h.$('#main').textContent,/操作練習用の提案例/);
  assert.match(h.$('#main .note').textContent,/この端末/);
  assert(h.$('#main .page-heading [data-nav="dashboard"]'));
  assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});


test('市民の提案の表記と入力・回答・出力を統一し、旧データの本文と関連を保持する',async()=>{
 const M=require('../dist/model.js'),D=require('../dist/data/catalog.json'),state=M.fresh();
 const policy=Object.assign(M.newPolicy(),{title:'利用者が書いた困りごとの政策',budget:0});state.policies=[policy];
 state.requests=[{id:'req-legacy-local',title:'利用者が書いた困りごと',detail:'原文の市民要求は書き換えない',criterion:'ベンチが設置される',category:'独自の市民要求',origin:'この端末で作成した要求（未公開）'}];
 state.responses['req-legacy-local']={stance:'賛同',reason:'対応します',policyIds:[policy.id]};
 const h=boot({raw:JSON.stringify({format:'manifelator-backup',schemaVersion:2,datasetHash:D.metadata.sha256,workspace:state}),hash:'requests'});
 try {
  assert.equal(h.$('#main h1').textContent,'寄せられた意見を管理');
  assert.match(h.$('#main').textContent,/自分の提案（下書き）/);assert.match(h.$('#main').textContent,/未送信・未公開/);
  assert.match(h.$('#main').textContent,/利用者が書いた困りごと/);
  h.click('[data-action="new-request"]');assert.equal(h.$('#small-title').textContent,'受け取った意見を登録');
  assert.equal(h.$('label[for="f-title"]').textContent,'意見の件名');assert.equal(h.$('label[for="f-detail"]').textContent,'背景・解決したい課題');
  assert.match(h.$('#small-body').textContent,/受け取った意見の要点/);
  h.value('#f-title','公園に休める場所を増やしたい');h.submit('#small-form');
  const saved=h.saved().workspace,old=saved.requests.find(r=>r.id==='req-legacy-local');
  assert.equal(old.title,state.requests[0].title);assert.equal(old.detail,state.requests[0].detail);assert.deepEqual(saved.responses, Object.fromEntries(Object.entries(state.responses).map(([id,a])=>[id,{...a,workflow:"未読",deliveredAt:""}])));
  await h.go('manifest');assert.match(h.$('#main').textContent,/意見への回答記録/);
  const data=JSON.parse(await h.download('export-json'));assert.equal(data.requests.find(r=>r.id==='req-legacy-local').id,'req-legacy-local');
  assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});


test('全画面の既定表示と全動画の台本に旧用語を残さない',async()=>{
 const h=boot({hash:'home'});
 try {
  for(const route of ['home','sns','dashboard','explore','requests','insights','manifest','badges','sources','settings','about','help']) {
   await h.go(route);assert(!/困りごと|市民要求|仮想要求/.test(h.$('#main').textContent),route);
  }
  const lessons=require('../scripts/tutorial-lessons.json');assert.equal(lessons.length,26);
  assert(!/困りごと|市民要求|仮想要求/.test(JSON.stringify(lessons)));
  assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});

test('本人原稿・政党公約の取り込みを確認して追加し出典を編集・出力・復元に保持する',async()=>{
 const h=boot();try{
  h.custom('既存政策');await h.go('document-import');
  h.value('#doc-0-title','本人原稿');h.value('#doc-0-text','公園を整備する\n対象は子育て世帯。');
  h.value('#doc-1-title','政党公約');h.value('#doc-1-text','公園を整備する\n条件は住民合意。');
  h.click('[data-import="split"]');assert.equal(h.d.querySelectorAll('.import-candidate').length,2);
  h.value('[data-item="0"][data-key="selected"]',true);h.value('[data-item="1"][data-key="selected"]',true);
  h.click('[data-import="add"]');assert.match(h.$('#document-import-status').textContent,/確認/);assert.equal(h.saved().workspace.policies.length,1);
  h.click('[data-import="merge"]');assert.equal(h.d.querySelectorAll('.import-candidate').length,1);
  h.value('[data-item="0"][data-key="reviewed"]',true);h.value('#candidate-0-title','合意に基づく公園整備');assert(!h.$('[data-key="reviewed"]').checked);
  h.value('[data-item="0"][data-key="reviewed"]',true);h.click('[data-import="add"]');await tick();await h.go('dashboard');
  const policies=h.saved().workspace.policies;assert.equal(policies.length,2);assert.equal(policies[0].title,'既存政策');assert.equal(policies[1].budget,null);assert.equal(policies[1].documentSources.length,2);
  h.click(`[data-action="edit-policy"][data-id="${policies[1].id}"]`);h.value('#f-title','公園の整備');h.submit('#policy-form');
  await h.go('manifest');assert(h.$('.document').textContent.includes('政党公約'));
  const exported=JSON.parse(await h.download('export-json'));assert.deepEqual(exported.policies[1].documentSources,policies[1].documentSources);
  assert((await h.download('export-csv')).includes('document_sources_json'));
  const reload=boot({raw:h.w.localStorage.getItem(KEY),hash:'manifest'});try{assert.equal(reload.saved().workspace.policies[1].documentSources.length,2);}finally{reload.dom.window.close();}
  assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('原稿やAI回答の変更・失敗で古い候補を採用できない',async()=>{const h=boot();try{await h.go('document-import');h.value('#doc-0-title','原稿');h.value('#doc-0-text','政策の原文');h.click('[data-import="split"]');h.value('#doc-0-text','変更後の原文');assert.equal(h.d.querySelectorAll('.import-candidate').length,0);h.click('[data-import="split"]');h.value('#document-answer','invalid');h.click('[data-import="parse"]');assert.equal(h.d.querySelectorAll('.import-candidate').length,0);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('URL取り込みは原稿を候補化し、出典を残して編集・原案保持の試算へつなぐ',async()=>{const h=boot();try{await h.go('document-import');h.w.fetch=async(u,o)=>{assert.equal(u,'/api/import-source');assert.equal(JSON.parse(o.body).url,'https://candidate.org/policy');return {ok:true,json:async()=>({title:'本人の公約',text:'防災拠点を整備する。',url:'https://candidate.org/policy',sourceType:'website',importedAt:'2026-10-16T00:00:00.000Z',extraction:'text',notice:'原サイトと照合してください。'})};};h.click('[data-mode=url]');h.value('#import-url-0','https://candidate.org/policy');h.click('[data-media-url]');await tick();assert.equal(h.$('#doc-0-text').value,'防災拠点を整備する。');h.click('[data-import=split]');h.value('[data-key=selected]',true);h.value('[data-key=reviewed]',true);h.click('[data-import=add]');await tick();assert(h.$('.import-next [data-action=edit-policy]'));const p=h.saved().workspace.policies[0];assert.equal(p.documentSources[0].sourceType,'website');h.click('.import-next [data-action=simulation-create]');h.value('#f-simulation-reason','実施時期を比較する');h.submit('#small-form');await tick();h.value('#f-target','市内の児童');h.submit('#policy-form');assert.equal(h.saved().workspace.policies[0].target,'');assert.equal(h.saved().workspace.simulations[0].baseline.documentSources[0].url,'https://candidate.org/policy');assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('ファイル取り込みの読み取り結果・中止・取得失敗は原稿を失わせない',async()=>{const h=boot();try{await h.go('document-import');h.w.ManifelatorImportReader={fileKind:()=> 'image',readFile:async()=>({text:'通学路を整備する。',fileName:'ビラ.png',sourceType:'scan',sha256:'b'.repeat(64),importedAt:'2026-10-16T00:00:00.000Z',extraction:'ocr',pages:[{page:1}],totalPages:1})};const picker=h.$('#import-file-0');Object.defineProperty(picker,'files',{value:[{name:'ビラ.png',size:10}]});h.click('[data-media-file]');await tick();assert.equal(h.$('#doc-0-text').value,'通学路を整備する。');h.click('[data-import=split]');assert.match(h.$('.document-source').textContent,/OCR/);const raw=h.w.sessionStorage.getItem('manifelator.import.YOKOHAMA-SHIGI');assert(raw.includes('通学路'));h.w.fetch=async()=>({ok:false,json:async()=>({error:'貼り付けを利用してください。'})});h.value('#import-url-0','https://candidate.org');h.click('[data-media-url]');await tick();assert.equal(h.$('#doc-0-text').value,'通学路を整備する。');assert.match(h.$('#document-import-status').textContent,/貼り付け/);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('同じタブの取り込み候補は再読み込みで復元し採用確認をやり直す',async()=>{const h=boot();try{await h.go('document-import');h.value('#doc-0-title','原稿');h.value('#doc-0-text','公園整備');h.click('[data-import=split]');h.value('[data-key=selected]',true);h.value('[data-key=reviewed]',true);h.w.eval(fs.readFileSync(path.join(root,'document-import.js'),'utf8'));h.w.eval(fs.readFileSync(path.join(root,'import-workspace.js'),'utf8'));const host=h.$('#document-import');h.w.ManifelatorDocumentImport.mount(host,{categories:{8:'暮らし'},policies:[],onImport:()=>true});assert.equal(h.$('#doc-0-text').value,'公園整備');assert(h.$('[data-key=selected]').checked);assert(!h.$('[data-key=reviewed]').checked);assert.match(h.$('#document-import-status').textContent,/復元/);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('読み取りを中止すると元の文章を維持し、ボタンを再操作できる',async()=>{const h=boot();try{await h.go('document-import');h.value('#doc-0-title','原稿');h.value('#doc-0-text','変更しない原稿');h.w.ManifelatorImportReader={fileKind:()=> 'image',readFile:(_f,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('中止')),{once:true}))};Object.defineProperty(h.$('#import-file-0'),'files',{value:[{name:'ビラ.png',size:10}]});h.click('[data-media-file]');assert.equal(h.$('#document-import').getAttribute('aria-busy'),'true');h.click('[data-media-cancel]');await tick();assert.equal(h.$('#doc-0-text').value,'変更しない原稿');assert.equal(h.$('[data-import=split]').disabled,false);assert.match(h.$('#document-import-status').textContent,/中止/);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('目次の案内先は選択時だけ取得し、本文を見出しごとの政策候補にする',async()=>{const h=boot();try{await h.go('document-import');const calls=[],index='https://candidate.org/ideas/',next='https://new-candidate.org/policy/',blocks=[{title:'防災',text:'防災\n\n避難所を整備する。\n\n住民との合意を前提にする。'},{title:'交通',text:'交通\n\n交通の不便な地域を支援する。\n\n利用者の声を確認する。'}];h.w.fetch=async(u,o)=>{const url=JSON.parse(o.body).url;calls.push(url);return {ok:true,json:async()=>url===index?{title:'政策目次',text:'現在の政策は別ページにあります。',url:index,indexPage:true,blocks:[],links:[{title:'現在の政策の案内先',url:next,current:true}],sourceType:'website',notice:'目次です。関連ページを選んでください。'}:{title:'政策本文',text:blocks.map(b=>b.text).join('\n\n'),url:next,indexPage:false,blocks,links:[],sourceType:'website',notice:'見出しで確認してください。'}};};h.value('#import-url-0',index);h.click('[data-media-url]');await tick();assert.deepEqual(calls,[index]);assert(h.$('[data-linked-page]'));h.click('[data-import=split]');assert.match(h.$('#document-import-status').textContent,/関連ページ/);h.click('[data-linked-page]');await tick();assert.deepEqual(calls,[index,next]);assert.equal(h.$('#doc-0-url').value,next);h.click('[data-import=split]');assert.equal(h.d.querySelectorAll('.import-candidate').length,2);assert.equal(h.$('#candidate-0-title').value,'防災');assert(h.$('#candidate-0-summary').value.includes('合意を前提'));assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('URL本文を手動修正したら古い見出し候補を使わず再整理する',async()=>{const h=boot();try{await h.go('document-import');h.w.fetch=async()=>({ok:true,json:async()=>({title:'本文',url:'https://candidate.org/policy/',text:'元の見出し\n\n元の説明。',blocks:[{title:'元の見出し',text:'元の見出し\n\n元の説明。'}],links:[],indexPage:false,sourceType:'website'})});h.value('#import-url-0','https://candidate.org/policy/');h.click('[data-media-url]');await tick();h.click('[data-import=split]');h.value('#doc-0-text','変更後の政策の文章。');h.click('[data-import=split]');assert.equal(h.d.querySelectorAll('.import-candidate').length,1);assert.equal(h.$('#candidate-0-summary').value,'変更後の政策の文章。');assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('インポートの入口は1つで、SNS本文を同じ画面から確認・確定できる',async()=>{const h=boot({hash:'dashboard'});try{assert.equal(h.d.querySelectorAll('.policy-add-options [data-nav=document-import]').length,1);assert.equal(h.d.querySelectorAll('.policy-add-options [data-nav=sns]').length,0);h.click('.policy-add-options [data-nav=document-import]');await tick();assert.equal(h.$('#main h1').textContent,'インポート');assert.equal(h.d.querySelectorAll('.import-source-card').length,4);assert.equal(h.$('[data-mode-panel=url]').hidden,false);assert.equal(h.$('[data-mode-panel=file]').hidden,true);assert.equal(h.$('[data-media-url]').textContent,'インポート内容を確認');h.click('[data-mode=sns]');assert.equal(h.$('[data-mode-panel=sns]').hidden,false);assert(h.$('#import-sns-workspace #sns-answer'));h.value('#doc-0-text','通学路の安全対策を進める。');h.click('[data-import=split]');assert.equal(h.d.querySelectorAll('.import-candidate').length,1);assert.equal(h.w.localStorage.getItem(KEY),null);h.value('[data-key=selected]',true);h.value('[data-key=reviewed]',true);h.click('[data-import=add]');await tick();const p=h.saved().workspace.policies[0];assert.equal(p.title,'通学路の安全対策を進める。');assert.equal(p.documentSources[0].sourceType,'sns');assert.equal(p.budget,null);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('ウェブとファイルのインポートは1回の操作で確認候補へ進み、まだ保存しない',async()=>{const h=boot();try{await h.go('document-import');h.click('[data-mode=file]');h.w.ManifelatorImportReader={fileKind:()=> 'pdf',readFile:async()=>({text:'避難所を整備する。',fileName:'ビラ.pdf',sourceType:'pdf',extraction:'text',pages:[{page:1}],totalPages:1})};Object.defineProperty(h.$('#import-file-0'),'files',{value:[{name:'ビラ.pdf',size:100}]});h.click('[data-media-file]');await tick();assert.equal(h.d.querySelectorAll('.import-candidate').length,1);assert.equal(h.w.localStorage.getItem(KEY),null);assert.match(h.$('[data-import=add]').textContent,/インポートを確定/);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('URL失敗は診断番号を表示し、原稿を保って文章インポートへ切り替えられる',async()=>{const h=boot();try{await h.go('document-import');h.w.fetch=async()=>({ok:false,json:async()=>({error:'URLからインポートできません。',code:'IMPORT_DNS',reference:'test1234'})});h.value('#import-url-0','https://candidate.org/policy/');h.click('[data-media-url]');await tick();assert.equal(h.$('#import-diagnostic').hidden,false);assert.match(h.$('#import-diagnostic').textContent,/test1234/);h.click('[data-mode=text]');h.value('#doc-0-text','文章から確認する政策。');h.click('[data-import=split]');assert.equal(h.d.querySelectorAll('.import-candidate').length,1);assert.equal(h.w.localStorage.getItem(KEY),null);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('画像読み取りの途中失敗で、原稿と照合画像の組み合わせを崩さない',async()=>{const h=boot();try{await h.go('document-import');h.click('[data-mode=file]');let fail=false;h.w.ManifelatorImportReader={fileKind:()=> 'image',readFile:async(_file,{onPreview})=>{onPreview(fail?'data:image/png;base64,bmV3':'data:image/png;base64,b2xk',1);if(fail)throw Error('読み取り失敗');return {text:'変更しない政策の原稿。',fileName:'元資料.png',sourceType:'scan',extraction:'ocr',pages:[{page:1}],totalPages:1};}};const select=()=>Object.defineProperty(h.$('#import-file-0'),'files',{value:[{name:'資料.png',size:100}]});select();h.click('[data-media-file]');await tick();assert.equal(h.$('.import-previews img').getAttribute('src'),'data:image/png;base64,b2xk');fail=true;select();h.click('[data-media-file]');await tick();h.click('[data-mode=text]');assert.equal(h.$('#doc-0-text').value,'変更しない政策の原稿。');assert.equal(h.$('.import-previews img').getAttribute('src'),'data:image/png;base64,b2xk');assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

function activityApi(h){let data={themes:[],tasks:[],records:[],history:[]},revision=0,fail=false;h.w.fetch=async(url,opts={})=>{if(String(url).startsWith('/api/dialogue'))return {ok:true,json:async()=>({office:null,owner:false,members:[],threads:[],visits:[],availableThemes:[]})};assert.equal(url,'/api/activity');if(opts.method==='PUT'){if(fail)return {ok:false,json:async()=>({error:'別のタブで更新されています。'})};const input=JSON.parse(opts.body);assert.equal(input.revision,revision);data=input.data;revision++;}return {ok:true,json:async()=>({data:structuredClone(data),revision})};};return {read:()=>structuredClone(data),fail:()=>{fail=true}};}
test('議員活動は政策を控えとして引き継ぎ、3重点・新規テーマ・タスク・報告の公開選択を管理する',async()=>{
 const h=boot();try{h.custom('通学路の安全対策');const api=activityApi(h);await h.go('activity');await tick();
 h.click('[data-activity="theme"]');h.value('#act-policy',h.saved().workspace.policies[0].id);h.value('[name="public"]',true);h.submit('#activity-form');await tick();
 assert.equal(api.read().themes[0].policyTitle,'通学路の安全対策');const theme=api.read().themes[0];
 for(let i=0;i<2;i++){h.click('[data-activity="theme"]');h.value('#act-title','委員会の課題'+i);h.value('#act-origin','committee');h.submit('#activity-form');await tick();}
 assert.equal(api.read().themes.filter(t=>t.active).length,3);h.click('[data-activity="theme"]');h.value('#act-title','4件目');assert.equal(h.$('[name=active]').checked,false);h.value('[name=active]',true);h.submit('#activity-form');await tick();assert.match(h.$('#activity-status').textContent,/3件/);assert.equal(api.read().themes.length,3);h.click('[data-activity="cancel"]');
 h.click(`[data-activity="theme"][data-id="${theme.id}"]`);h.value('[name="active"]',false);h.value('#act-reason','委員会の調査を先行');h.submit('#activity-form');await tick();assert.equal(api.read().themes[0].active,false);assert.equal(api.read().themes[0].policyTitle,'通学路の安全対策');
 h.click(`[data-activity="task"][data-theme="${theme.id}"]`);h.value('#act-title','行政に回答を確認');h.value('#act-due','2026-10-01');h.value('#act-status','waiting');h.value('[name="public"]',true);h.submit('#activity-form');await tick();assert.equal(api.read().tasks.length,1);
 h.click(`[data-activity="record"][data-theme="${theme.id}"]`);h.value('#act-title','行政との確認');h.value('#act-date','2026-10-15');h.value('#act-body','公開してよい活動');h.value('[name="public"]',true);h.submit('#activity-form');await tick();
 h.click(`[data-activity="record"][data-theme="${theme.id}"]`);h.value('#act-title','内部メモ');h.value('#act-date','2026-10-15');h.value('#act-body','非公開の内容');h.submit('#activity-form');await tick();
 h.value('#act-month','2026-10');h.click('[data-activity="report"]');assert(h.$('#activity-report').value.includes('公開してよい活動'));assert(!h.$('#activity-report').value.includes('非公開の内容'));
 h.click('[data-activity="prompt"]');assert(!h.$('#activity-prompt').value.includes('非公開の内容'));
 h.click('[data-activity="backup"]');const backup=JSON.parse(await h.downloads.at(-1).blob.text());assert.equal(backup.data.records.length,2);assert.equal(backup.format,'manifelator-activity');
 await h.go('manifest');const manifest=JSON.parse(await h.download('export-json'));assert(!JSON.stringify(manifest).includes('非公開の内容'));assert.equal(h.saved().workspace.activity,undefined);
 await h.go('activity');await tick();assert(h.$('#activity-workspace').textContent.includes('行政に回答を確認'));const operator=h.$('#activity-service-about [data-nav=about]');assert.equal(operator.getAttribute('href'),'#about');assert.equal(operator.hasAttribute('target'),false);assert.match(h.$('#activity-service-about').textContent,/無料の試用版/);assert(!h.$('#activity-service-about').textContent.includes('未接続'));h.click('#activity-service-about [data-nav=about]');await tick();assert.equal(h.d.body.dataset.page,'about');assert(h.$('#about-roles a[href="https://sbc.yokohama"]').target==='_blank');assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('活動サービスの保存競合時にフォーム入力を残し、データを上書きしない',async()=>{const h=boot();try{const api=activityApi(h);await h.go('activity');await tick();h.click('[data-activity="theme"]');h.value('#act-title','保存したいテーマ');api.fail();h.submit('#activity-form');await tick();assert.match(h.$('#activity-status').textContent,/別のタブ/);assert.equal(h.$('#act-title').value,'保存したいテーマ');assert.equal(api.read().themes.length,0);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('原案を残した修正案の編集・比較・採用を行い、採用前は通常出力と集計へ混入しない',async()=>{
 const h=boot();try{h.custom('原案の政策',30000000);const original=structuredClone(h.saved().workspace.policies[0]);await h.go('dashboard');h.click('[data-action="simulation-create"]');h.value('#f-simulationLabel','段階導入');h.value('#f-simulation-reason','行政の答弁を受け、重点地域から試す');h.submit('#small-form');await tick();
 assert(h.$('#editor-title').textContent.includes('修正案'));assert.match(h.$('.simulation-safety').textContent,/原案は変更されません/);assert.equal(h.$('#policy-form button[type=submit]').textContent.trim(),'試算案として保存');assert(!h.d.querySelector('#policy-form [data-action="delete-policy"]'));
 h.value('#f-budget',20000000);h.value('#f-target','重点地域の児童');h.value('#f-kpi','危険箇所の改善を確認');h.submit('#policy-form');await tick();await h.go('simulations');
 for(const table of h.d.querySelectorAll('.simulation-table')){
  assert.equal(table.getAttribute('role'),'table');
  const labels=[...table.querySelectorAll('thead th')].slice(1).map(x=>x.textContent);
  for(const row of table.querySelectorAll('tbody tr')){
   assert.equal(row.querySelector('th').getAttribute('scope'),'row');
   assert.deepEqual([...row.querySelectorAll('td')].map(x=>x.dataset.label),labels);
  }
 }
 let state=h.saved().workspace;assert.deepEqual(state.policies[0],original);assert.equal(state.simulations[0].baseline.budget,30000000);assert.equal(state.simulations[0].draft.budget,20000000);assert(h.$('#main').textContent.includes('-10,000,000'));assert(!h.$('#main').textContent.includes('入力中'));assert(!h.$('#main').textContent.includes('NaN'));assert(h.$('.simulation-changed').textContent.includes('変更あり'));
 await h.go('manifest');const exported=JSON.parse(await h.download('export-json'));assert.equal(exported.policies[0].budget,30000000);assert(!JSON.stringify(exported).includes('重点地域の児童'));
 const backup=JSON.parse(await h.download('export-backup'));assert.equal(backup.workspace.simulations[0].draft.target,'重点地域の児童');
 await h.go('simulations');h.click('[data-action="simulation-adopt"]');assert.equal(h.saved().workspace.policies[0].budget,30000000);h.click('[data-action="confirm"]');await tick();state=h.saved().workspace;assert.equal(state.policies[0].budget,20000000);assert.deepEqual(state.simulations[0].baseline,original);assert.equal(state.simulations[0].status,'adopted');
 const reload=boot({raw:h.w.localStorage.getItem(KEY),hash:'simulations'});try{assert.equal(reload.saved().workspace.simulations[0].baseline.budget,30000000);assert.equal(reload.d.body.dataset.page,'simulations');}finally{reload.dom.window.close();}assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('試算開始後の原案変更を検知し、削除しても現在の政策は残る',async()=>{const h=boot();try{h.custom('原案');await h.go('dashboard');h.click('[data-action="simulation-create"]');h.value('#f-simulation-reason','変更理由');h.submit('#small-form');await tick();h.value('#f-target','修正対象');h.submit('#policy-form');await tick();await h.go('dashboard');h.click('[data-action="edit-policy"]');h.value('#f-rationale','原案側の追加情報');h.submit('#policy-form');await h.go('simulations');assert(h.$('[data-action="simulation-adopt"]').disabled);assert.match(h.$('#main').textContent,/元の政策が試算開始後に変更/);h.click('[data-action="simulation-delete"]');h.click('[data-action="confirm"]');assert.equal(h.saved().workspace.simulations.length,0);assert.equal(h.saved().workspace.policies[0].rationale,'原案側の追加情報');assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

 test('政策から活動テーマを開き、確認保存・既存テーマ再利用で原案を守る',async()=>{const h=boot();try{h.custom('通学路の安全');const original=structuredClone(h.saved().workspace.policies[0]);const api=activityApi(h);await h.go('dashboard');h.click('[data-action="start-activity"]');h.submit('#small-form');await tick();await tick();assert.equal(h.d.body.dataset.page,'activity');assert.equal(h.$('#act-title').value,original.title);assert.equal(h.$('#act-policy').value,original.id);assert.equal(api.read().themes.length,0);assert.match(h.$('#activity-form').textContent,/市民の意見や予算は自動で引き継ぎません/);h.value('#act-title','通学路の改善に取り組む');h.submit('#activity-form');await tick();assert.equal(api.read().themes.length,1);assert.equal(api.read().themes[0].policyId,original.id);assert.deepEqual(h.saved().workspace.policies[0],original);await h.go('dashboard');h.click('[data-action="start-activity"]');h.submit('#small-form');await tick();await tick();assert.equal(h.$('#act-title').value,'通学路の改善に取り組む');h.submit('#activity-form');await tick();assert.equal(api.read().themes.length,1);assert.match(h.$('#activity-workspace').textContent,/この操作ではWeb公開・送信されません/);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('認証案内は手動確認と支払い・認証の区別を示し、受付を開始しない',async()=>{const h=boot({paidPreview:true});try{const before=h.w.localStorage.getItem(KEY);await h.go('analysis');assert.match(h.$('#certification-guide').textContent,/SBC.による手動確認/);assert.match(h.$('#certification-guide').textContent,/支払い済みでも/);assert.match(h.$('#certification-guide').textContent,/対応するウォレット/);assert.match(h.$('#certification-guide').textContent,/未接続/);h.click('[data-video="22"]');assert.match(h.$('#tutorial-player').src,/open-manifest-certification.mp4/);h.$('#tutorial-player').pause=()=>{};h.click('[data-action="close-small"]');assert.equal(h.w.localStorage.getItem(KEY),before);await h.go('badges');h.click('[data-nav="analysis"]');await tick();assert.equal(h.d.body.dataset.page,'analysis');assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('法定表記の案内は全導線から到達し、未確定の条件で契約を受け付けない',async()=>{const h=boot({paidPreview:true});try{const before=h.w.localStorage.getItem(KEY);h.click('.footer [data-nav=legal]');await tick();assert.equal(h.d.body.dataset.page,'legal');assert.equal(h.$('#nav-page').value,'legal');assert.match(h.$('#main').textContent,/045-900-6054/);assert.match(h.$('#legal-disclosure').textContent,/泰生ビル2F/);for(const term of ['販売価格','支払時期','解約','返金','動作環境','代表者'])assert(h.$('#legal-disclosure').textContent.includes(term));assert.match(h.$('#legal-confirmation').textContent,/契約は成立しません/);assert.match(h.$('#legal-data').textContent,/プライバシーポリシー/);assert.equal(h.d.querySelector('form[action]'),null);assert.equal(h.d.querySelector('a[href*="buy.stripe"]'),null);for(const route of ['analysis','about','help']){await h.go(route);h.click('#main [data-nav=legal]');await tick();assert.equal(h.d.body.dataset.page,'legal');}assert.equal(h.w.localStorage.getItem(KEY),before);const reload=boot({paidPreview:true,hash:'legal'});assert.equal(reload.d.body.dataset.page,'legal');reload.dom.window.close();assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('応募表示では有料案内・申請・関連動画を隠し、無料の政策と議員活動を保持する',async()=>{const h=boot();try{h.custom('応募用政策');const before=h.w.localStorage.getItem(KEY);for(const route of ['home','dashboard','manifest','help','sources','about','badges']){await h.go(route);assert.equal(h.d.querySelector('[data-nav=analysis]'),null);assert.equal(h.d.querySelector('[data-nav=legal]'),null);assert.equal(h.d.querySelector('[data-video="22"]'),null);assert(!/有料|月額サービス|Stripe|サブスク/.test(h.$('#main').textContent));}const api=activityApi(h);await h.go('activity');await tick();assert(!/有料|月額サービス|Stripe/.test(h.$('#main').textContent));assert(h.$('[data-activity=theme]'));assert.equal(api.read().themes.length,0);assert.equal(h.w.localStorage.getItem(KEY),before);for(const route of ['analysis','legal']){const reload=boot({hash:route});assert.equal(reload.d.body.dataset.page,'home');reload.dom.window.close();}assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('公開体験は保存済み原案を変更せず、確認後だけ独立した学習用政策と試算を追加',async()=>{
 const h=boot();try{h.custom('既存の政策',30000000);const before=h.w.localStorage.getItem(KEY);await h.go('open-data');h.value('#lod-ratio','75');assert.equal(h.w.localStorage.getItem(KEY),before);assert.match(h.$('#lod-comparison').textContent,/150,000,000/);h.click('[data-action="lod-copy"]');h.click('[data-action="close-small"]');assert.equal(h.w.localStorage.getItem(KEY),before);h.click('[data-action="lod-copy"]');h.click('[data-action="confirm"]');await tick();const saved=h.saved().workspace;assert.equal(saved.policies.length,2);assert.equal(saved.policies[0].title,'既存の政策');assert.equal(saved.simulations.length,1);assert.equal(saved.simulations[0].baseline.annualBudgets[0],100000000);assert.equal(saved.simulations[0].draft.annualBudgets[0],150000000);const reloaded=boot({raw:h.w.localStorage.getItem(KEY),hash:'open-data'});try{assert.equal(reloaded.saved().workspace.policies.length,2);assert.deepEqual(reloaded.errors,[]);}finally{reloaded.dom.window.close();}assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('公開用ZIPは利用条件・公開範囲の確認を要求し、元データを保存し直さない',async()=>{
 const h=boot();try{h.custom('公開する案',30000000);const before=h.w.localStorage.getItem(KEY);await h.go('open-data');h.value('[name="policy"]',true);h.value('#lod-base','https://example.org/policy/');h.value('#lod-credit','公開名');h.value('#lod-rights',true);h.submit('#lod-form');assert.match(h.$('#lod-status').textContent,/利用条件/);assert.equal(h.downloads.length,0);assert.equal(h.w.localStorage.getItem(KEY),before);await h.go('manifest');h.value('#license-select','CC-BY-4.0');await h.go('open-data');const prior=h.w.localStorage.getItem(KEY);h.value('[name="policy"]',true);h.value('#lod-base','https://example.org/policy/');h.value('#lod-credit','公開名');h.value('#lod-rights',true);h.submit('#lod-form');assert.equal(h.downloads.at(-1).name,'manifelator-yokohama-shigi-publication.zip');assert.match(h.$('#lod-status').textContent,/公開はまだ/);assert.equal(h.w.localStorage.getItem(KEY),prior);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('実証シートは送信せずCSVで保存し、ページ移動で入力を失わない',async()=>{
 const h=boot({hash:'impact'});try{const before=h.w.localStorage.getItem(KEY);h.value('#impact-theme','=SUM(A1)');h.value('#impact-hypothesis','根拠の明確化');await h.go('home');await h.go('impact');assert.equal(h.$('#impact-theme').value,'=SUM(A1)');h.submit('#impact-form');assert.equal(h.downloads.at(-1).name,'manifelator-yokohama-shigi-impact-record.csv');assert.match(await h.downloads.at(-1).blob.text(),/'=SUM/);assert.match(h.$('#impact-message').textContent,/送信はしていません/);assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('LOD公開用の個別出力は外部URIを保持し、非公開データと非表示予算を含まない',async()=>{
 const h=boot();try{
  h.custom('LOD出力の政策',30000000);await h.go('manifest');h.value('#license-select','CC-BY-4.0');h.value('#output-budget',false);await h.go('open-data');
  h.value('[name="policy"]',true);h.value('#lod-base','https://example.org/manifest/');h.value('#lod-credit','公開名');h.value('#lod-rights',true);h.value('[data-link-relation="region"]','https://example.org/id/region');
  const before=h.w.localStorage.getItem(KEY);
  for(const [format,name] of [['jsonld','data.jsonld'],['ttl','data.ttl'],['csv','policies.csv']]){
   h.value('#lod-format',format);h.submit('#lod-form');assert.equal(h.downloads.at(-1).name,name);const text=await h.downloads.at(-1).blob.text();assert(text.includes('https://example.org/id/region'));assert(text.includes('https://example.org/manifest/#policy-'));assert(!text.includes('30000000'));
  }
  assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('ページ下部から対応するヘルプだけを開き、折りたたみ・表示位置・下書きを保持する',async()=>{
 const h=boot();try{
  h.custom('保持する政策',10000000);const before=h.w.localStorage.getItem(KEY);
  let scrolled='';h.w.HTMLElement.prototype.scrollIntoView=function(){scrolled=this.id;};h.w.scrollTo=()=>{scrolled='top';};
  for(const [page,target] of [['dashboard','help-step-1'],['manifest','help-step-4'],['simulations','help-simulations'],['open-data','help-lod'],['settings','help-settings']]){
   await h.go(page);assert.equal(h.d.querySelectorAll('.footer [data-nav]').length,0);assert.equal(h.d.querySelectorAll('#page-help a').length,2);
   assert.equal(h.$('#page-help a').dataset.helpTarget,target);h.click('#page-help a');await tick();
   assert.equal(h.d.body.dataset.page,'help');assert.equal(h.d.activeElement.id,target);assert.equal(scrolled,target);assert(h.$('#help-manual').open);
  }
  await h.go('help');assert(h.$('#page-help').hidden);
  for(const route of ['sources','about']){assert(h.$(`#app-menu [data-nav="${route}"]`));assert(h.$(`#nav-page option[value="${route}"]`));}
  assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});

test('GitHub公開は手入力URLを要求せず、選択した政策だけを確認・同意後に送信し原案を保持',async()=>{
 const h=boot();try{
  h.custom('公開する政策',10000000);h.custom('送信しない政策',20000000);await h.go('manifest');h.value('#license-select','CC-BY-4.0');h.value('#output-budget',false);
  const calls=[];h.w.fetch=async(url,opts={})=>{assert.equal(url,'/api/github');const b=opts.body?JSON.parse(opts.body):undefined;calls.push(b);return {ok:true,json:async()=>b?.action==='publish'?{configured:true,state:'pending',prURL:'https://github.com/example/policies/pull/7'}:{configured:true,state:'ready',publicationURL:'https://example.github.io/policies/manifests/opaque/',repositoryURL:'https://github.com/example/policies'}};};
  await h.go('open-data');await tick();const before=h.w.localStorage.getItem(KEY);h.value('[name="policy"]',true);h.value('#lod-credit','公開名');h.value('#lod-rights',true);
  assert.equal(h.$('#lod-base').value,'');h.click('#github-preview');await tick();await tick();assert(!h.$('#github-preview-content').hidden);assert.match(h.$('#github-preview-content').textContent,/独自政策/);assert(h.$('#github-submit').disabled);h.value('#github-consent',true);h.click('#github-submit');await tick();await tick();
  const sent=calls.find(b=>b?.action==='publish');assert(sent);assert.equal(sent.graph['@graph'].length,2);assert.equal(sent.graph['@graph'][1].name,'公開する政策');assert(!('mf:year1Jpy' in sent.graph['@graph'][1]));assert(!('profile' in sent));assert.match(h.$('#github-status').textContent,/承認後/);assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});

test('政策管理の公式事業入口は前回の一覧タブに関わらず公式一覧を開く', async () => {
 const h=boot({hash:'dashboard'});
 try {
  assert(h.$('.policy-add-panel [data-action="new-policy"]'));
  h.click('.policy-add-panel [data-action="browse-official"]');await tick();
  assert(h.$('#catalog-results'));
  h.click('[data-tab="mine"]');await h.go('dashboard');
  h.click('.policy-add-panel [data-action="browse-official"]');await tick();
  assert(h.$('#catalog-results'));
  const choose=h.d.querySelector('#catalog-results [data-action="choose"]');
  assert(choose);choose.dispatchEvent(new h.w.MouseEvent('click',{bubbles:true,cancelable:true}));
  h.value('#f-title','既存事業の見直しテスト');h.submit('#policy-form');await h.go('dashboard');
  assert(h.saved().workspace.policies.some(p=>p.title==='既存事業の見直しテスト'&&p.officialId));
  assert(h.$('.policy-primary-actions [data-action="edit-policy"]'));
  assert(!h.$('.policy-primary-actions').closest('details'));
  assert(h.$('[data-action="delete-policy"]').closest('details.policy-management'));
  assert.deepEqual(h.errors,[]);
 } finally {h.dom.window.close();}
});

test('政策作成者の意見管理は市民投稿入口を持たず、手動記録を保存する',async()=>{
 const h=boot({hash:'citizen'});
 try {
  assert.equal(h.$('#nav-page').value,'requests');
  assert(!h.d.querySelector('#nav-page option[value="citizen"]'));
  assert(h.$('.request-examples'));assert.equal(h.$('.request-examples').open,false);
  assert(!h.d.querySelector('.request-card:not(.request-examples .request-card)'));
  h.click('[data-action="new-request"]');h.value('#f-title','面談で受け取った通学路の意見');h.value('#f-detail','横断歩道の安全対策');h.submit('#small-form');
  const saved=h.saved();assert.equal(saved.workspace.requests[0].category,'手動登録した意見');
  h.click('.request-card [data-action="answer"]');h.value('#f-reason','現地確認を行う');h.submit('#small-form');
  const data=h.w.localStorage.getItem(KEY),reload=boot({raw:data,hash:'requests'});
  try {assert.match(reload.$('#main').textContent,/現地確認を行う/);assert.equal(reload.$('.request-examples').open,false);}finally{reload.dom.window.close();}
  assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});

test('部品選択は文章と共通タグを一度だけ追加し、未保存の終了を取り消せる',async()=>{const h=boot();try{h.click('[data-action=new-policy]');h.value('#f-title','ブロックで作る防災政策');h.click('[data-block=disaster]');h.click('[data-block=disaster]');assert.equal(h.$('#f-rationale').value,'災害への備えを強める');assert.equal(h.$('#f-tags').value,'防災');assert.equal(h.$('#f-category').value,'2');assert.match(h.$('#save-status').textContent,/まだ保存/);h.w.confirm=()=>{throw Error('Native confirm must not be used');};h.click('[data-action=close-editor]');assert(h.$('#editor-dialog').open);assert(h.$('#editor-discard-dialog').open);h.click('[data-action=editor-continue]');h.value('#f-uncosted',false);h.value('#f-budget','1.5億円');assert.equal(h.$('#f-budget').value,'150,000,000');h.submit('#policy-form');assert.equal(h.saved().workspace.policies[0].budget,150000000);assert.deepEqual(Array.from(h.saved().workspace.policies[0].tags),['防災']);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('保存を1クリックで実行し、入力欄がフォーカス中でも現在の値を保存する',()=>{const h=boot();try{h.click('[data-action=new-policy]');h.value('#f-title','1クリック保存');h.$('#f-rationale').focus();h.value('#f-rationale','入力中の内容');h.$('#policy-form button[type=submit]').click();assert.equal(h.saved().workspace.policies.length,1);assert.equal(h.saved().workspace.policies[0].rationale,'入力中の内容');assert(!h.$('#editor-dialog').open);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});
test('保存を1タップで実行し、クリックイベントが来なくても保存、取り消したジェスチャーでは保存しない',()=>{const h=boot();const pointer=(el,type,extra={})=>{const e=new h.w.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{pointerId:1,pointerType:'touch',isPrimary:true,clientX:100,clientY:100,...extra});el.dispatchEvent(e);};try{h.click('[data-action=new-policy]');h.value('#f-title','タッチ保存');const b=h.$('#policy-form button[type=submit]');pointer(b,'pointerdown');pointer(b,'pointercancel');pointer(b,'pointerup');assert(h.$('#editor-dialog').open);pointer(b,'pointerdown');pointer(b,'pointerup',{clientY:150});assert(h.$('#editor-dialog').open);h.$('#f-title').focus();pointer(b,'pointerdown');pointer(b,'pointerup');assert.equal(h.saved().workspace.policies.length,1);assert.equal(h.saved().workspace.policies[0].title,'タッチ保存');assert(!h.$('#editor-dialog').open);b.click();assert.equal(h.saved().workspace.policies.length,1);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('マニフェストのAI分析資料を確認・選択・TXT保存し、原案と保存状態を変えない',async()=>{const h=boot();try{h.custom('AI確認用の政策',30000000);await h.go('manifest');const before=h.w.localStorage.getItem(KEY);h.click('[data-action=manifest-ai]');assert.match(h.$('#small-title').textContent,/自分のAI/);assert.equal(h.$('#manifest-ai-creator').checked,false);assert(h.$('#manifest-ai-preview').value.includes('30000000'));h.value('#manifest-ai-question','対象者の説明を確認');assert(h.$('#manifest-ai-preview').value.includes('対象者の説明を確認'));h.click('#manifest-ai-download');const output=h.downloads.at(-1);assert.equal(output.name,'manifelator-yokohama-shigi-ai-analysis.txt');assert((await output.blob.text()).includes('AI確認用の政策'));h.click('#manifest-ai-copy');await tick();assert.match(h.$('#manifest-ai-status').textContent,/手動でコピー/);assert.equal(h.w.localStorage.getItem(KEY),before);h.click('[data-action=close-small]');h.value('#output-budget',false);const hidden=h.w.localStorage.getItem(KEY);h.click('[data-action=manifest-ai]');assert(!h.$('#manifest-ai-preview').value.includes('30000000'));assert.match(h.$('#manifest-ai-preview').value,/財務評価を保留/);assert.equal(h.w.localStorage.getItem(KEY),hidden);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});
test('AI visual handoff exports separate source and prompt, changes guidance and does not mutate policies',async()=>{const h=boot();try{h.custom('図解用の公約',5000000);await h.go('manifest');const before=h.w.localStorage.getItem(KEY);h.click('[data-action=manifest-ai]');assert.equal(h.$('#manifest-ai-target').value,'notebooklm');assert.equal(h.$('#manifest-ai-purpose').value,'infographic');assert.match(h.$('#manifest-ai-guidance').textContent,/Studioのインフォグラフィック/);h.click('#manifest-ai-source-download');assert.equal(h.downloads.at(-1).name,'manifelator-yokohama-shigi-policy-source.txt');assert.match(await h.downloads.at(-1).blob.text(),/図解用の公約/);assert(!h.$('#manifest-ai-instruction').value.includes('5000000'));h.value('#manifest-ai-purpose','slides');assert.match(h.$('#manifest-ai-guidance').textContent,/スライド資料/);h.value('#manifest-ai-target','gemini');h.click('#manifest-ai-prompt-download');assert.equal(h.downloads.at(-1).name,'manifelator-yokohama-shigi-gemini-slides-prompt.txt');assert.match(await h.downloads.at(-1).blob.text(),/スライド/);h.click('#manifest-ai-prompt-copy');await tick();assert.match(h.$('#manifest-ai-status').textContent,/手動でコピー/);assert.equal(h.w.localStorage.getItem(KEY),before);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}});

test('visual workflow keeps labeled actions and every route reachable without changing drafts',async()=>{
 const h=boot({hash:'home'});try{
 const before=h.w.localStorage.getItem(KEY);
 assert.equal(h.d.querySelectorAll('.main-nav a svg[aria-hidden=true]').length,5);
 assert.deepEqual([...h.d.querySelectorAll('.task-journey a')].map(x=>x.dataset.nav),['dashboard','insights','manifest']);
 h.click('.task-journey [data-nav=dashboard]');await tick();
 assert.equal(h.$('.task-journey [aria-current=step]').dataset.nav,'dashboard');
 assert(h.$('[data-action=new-policy] svg'));
 assert.equal(h.w.localStorage.getItem(KEY),before);
 await h.go('manifest');assert.equal(h.$('.technical-export').open,false);
 assert(h.$('.technical-export [data-action=export-json]'));assert(!h.$('[data-action=print]').closest('details'));
 assert.match(h.$('#main').textContent,/掲載申請は別の確認操作/);
 assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('basic policy input precedes optional blocks and source explanations, preserves save behavior',async()=>{
 const h=boot({hash:'dashboard'});try{
 h.click('[data-action=new-policy]');
 const content=h.$('#policy-form .dialog-content');
 assert.equal(content.firstElementChild.tagName,'H3');
 assert.equal(content.children[1].querySelector('input').name,'title');
 assert.equal(h.$('.editor-reference').open,false);
 assert(!h.$('#f-uncosted').closest('details'));
 assert(!h.$('#f-rationale').closest('details'));
 assert(h.$('.policy-blocks').compareDocumentPosition(h.$('.editor-reference')) & h.w.Node.DOCUMENT_POSITION_FOLLOWING);
 h.value('#f-title','視覚操作の確認');h.value('#f-rationale','入力を短い手順にする');
 h.click('#policy-form button[type=submit]');await tick();
 const state=h.saved().workspace;assert.equal(state.policies.length,1);assert.equal(state.policies[0].title,'視覚操作の確認');
 assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});

test('policy geography saves once, appears in district filters, survives reload and obeys global/per-policy map output',async()=>{
 const h=boot({hash:'dashboard'});try{
 h.click('[data-action=new-policy]');h.value('#f-title','西区の施設整備');
 const ward=h.$('[data-ward=nishi]');ward.checked=true;ward.dispatchEvent(new h.w.Event('change',{bubbles:true}));
 h.value('[data-place-label]','西区の登録地点');h.value('[data-place-lat]',35.45);h.value('[data-place-lon]',139.62);h.click('[data-add-coordinate]');h.click('[data-save-place]');
 h.click('#policy-form button[type=submit]');await tick();assert.equal(h.saved().workspace.policies[0].geography.places.length,1);
 assert(h.$('#dashboard-tag option').parentElement.textContent.includes('西区'));assert.match(h.$('#dashboard-results').textContent,/西区/);
 h.click('[data-action=policy-map]');assert(h.$('#own-policy-map'));h.click('[data-action=close-small]');
 await h.go('manifest');assert.equal(h.d.querySelector('.document .manifest-policy-map'),null);
 h.value('#output-map',true);assert(h.$('.document .manifest-policy-map svg'));h.click('[data-action=export-json]');const out=JSON.parse(await h.downloads.at(-1).blob.text());assert.equal(out.policies[0].geography.places.length,1);
 const reload=boot({raw:h.w.localStorage.getItem(KEY),hash:'manifest'});try{assert(reload.$('.manifest-policy-map svg'));}finally{reload.dom.window.close();}
 await h.go('dashboard');h.click('[data-action=edit-policy]');const shown=h.$('[data-map-export]');shown.checked=false;shown.dispatchEvent(new h.w.Event('change',{bubbles:true}));h.click('#policy-form button[type=submit]');await tick();
 await h.go('manifest');assert.equal(h.d.querySelector('.document .manifest-policy-map'),null);assert.equal(h.saved().workspace.policies[0].geography.places.length,1);
 assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});


test('一括選択と確認は個別操作・変更に追従し、未確認の一括登録を防ぐ',async()=>{
 const h=boot();try{
 await h.go('document-import');h.value('#doc-0-text','公園を整備する。\n\n通学路を改善する。');h.click('[data-import=split]');
 assert.equal(h.d.querySelectorAll('.import-candidate').length,2);assert(h.$('#import-review-selected').disabled);
 h.value('#import-select-all',true);assert(h.$('#import-select-all').checked);assert.equal(h.d.querySelectorAll('[data-key=selected]:checked').length,2);
 h.click('[data-import=add]');assert.match(h.$('#document-import-status').textContent,/確認/);assert.equal(h.w.localStorage.getItem(KEY),null);
 h.value('#import-review-selected',true);assert.equal(h.d.querySelectorAll('[data-key=reviewed]:checked').length,2);
 h.value('#candidate-1-title','修正した通学路の政策');assert(!h.$('#import-review-selected').checked);assert(h.$('#import-review-selected').indeterminate);
 h.click('[data-import=add]');assert.equal(h.w.localStorage.getItem(KEY),null);
 h.value('[data-item="1"][data-key=selected]',false);assert(h.$('#import-select-all').indeterminate);assert(h.$('#import-review-selected').checked);
 h.value('#import-select-all',false);assert(!h.$('#import-select-all').indeterminate);assert(h.$('#import-review-selected').disabled);
 h.value('#import-select-all',true);assert(!h.$('#import-review-selected').checked);h.value('#import-review-selected',true);
 assert.match(h.$('[data-import=add]').textContent,/2件を一括登録/);h.click('[data-import=add]');await tick();
 const policies=h.saved().workspace.policies;assert.equal(policies.length,2);assert(policies.every(p=>p.budget===null&&p.documentSources.length===1));
 assert.match(h.$('.import-next h2').textContent,/2件/);assert(!h.$('.import-next details').open);
 h.click('.import-next [data-action=import-manifest]');await tick();assert.equal(h.w.location.hash,'#manifest');assert(h.$('.document').textContent.includes('修正した通学路の政策'));assert(h.$('.document').textContent.includes('公園を整備する。'));assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('インポート後のマニフェストを見るは以前の1政策絞り込みを解除する',async()=>{
 const h=boot();try{h.custom('既存の政策');await h.go('manifest');h.value('#output-policy-scope',h.saved().workspace.policies[0].id);
 await h.go('document-import');h.value('#doc-0-text','追加する防災政策');h.click('[data-import=split]');h.value('#import-select-all',true);h.value('#import-review-selected',true);h.click('[data-import=add]');await tick();
 h.click('.import-next [data-action=import-manifest]');await tick();assert.equal(h.$('#output-policy-scope').value,'');assert(h.$('.document').textContent.includes('既存の政策'));assert(h.$('.document').textContent.includes('追加する防災政策'));assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});


test('19件未確認の登録タップはボタン直近に理由を出し、まとめて確認後は1回で保存する',async()=>{
 const h=boot();try{await h.go('document-import');h.value('#doc-0-text',Array.from({length:19},(_,i)=>'政策'+(i+1)+'の説明を記載する。').join('\n\n'));h.click('[data-import=split]');h.value('#import-select-all',true);
 const local=h.$('#import-registration-status'),review=h.$('#import-review-selected'),button=h.$('[data-import=add]');
 assert.equal(local.closest('.import-confirm-bar'),button.closest('.import-confirm-bar'));assert.equal(review.closest('.import-confirm-bar'),button.closest('.import-confirm-bar'));assert.match(local.textContent,/あと19件/);assert(!button.disabled);
 let scrolled=0;local.scrollIntoView=()=>scrolled++;h.click('[data-import=add]');assert.match(local.textContent,/まだ登録されていません/);assert(local.classList.contains('import-error'));assert.equal(review.getAttribute('aria-invalid'),'true');assert.equal(h.d.activeElement,review);assert.equal(scrolled,1);assert.equal(h.w.localStorage.getItem(KEY),null);
 h.value('#import-review-selected',true);assert.match(local.textContent,/19件を登録できます/);assert(!local.classList.contains('import-error'));assert(!review.hasAttribute('aria-invalid'));h.click('[data-import=add]');await tick();assert.equal(h.saved().workspace.policies.length,19);assert(h.$('.import-next [data-action=import-manifest]'));assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('登録対象なし・保存拒否も登録欄に表示して候補を失わせない',async()=>{
 const h=boot();try{await h.go('document-import');h.value('#doc-0-text','保存失敗を確認する政策。');h.click('[data-import=split]');h.click('[data-import=add]');assert.match(h.$('#import-registration-status').textContent,/政策を選んで/);
 h.value('#import-select-all',true);h.value('#import-review-selected',true);h.w.ManifelatorDocumentImport.mount(h.$('#document-import'),{categories:{8:'暮らし'},policies:[],onImport:()=>false});h.click('[data-import=add]');assert.match(h.$('#import-registration-status').textContent,/保存できませんでした/);assert.equal(h.d.querySelectorAll('.import-candidate').length,1);assert.equal(h.w.localStorage.getItem(KEY),null);assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});


test('バックアップの経過日数と変更を表示し、配布用出力はバックアップとして扱わない',async()=>{
 const C=require('../dist/workspace-care.js'),h=boot({hash:'dashboard'});try{
 h.custom('バックアップ対象');await tick();assert.equal(h.$('#backup-status').dataset.changed,'true');assert.match(h.$('#backup-status').textContent,/書き出し記録がありません/);
 await h.download('export-backup');for(let i=0;i<20&&!h.w.localStorage.getItem(C.KEY);i++)await tick();await tick();assert.equal(h.$('#backup-status').dataset.changed,'false');assert.equal(h.$('#backup-status').dataset.due,'false');
 const receipt=JSON.parse(h.w.localStorage.getItem(C.KEY)),raw=h.w.localStorage.getItem(KEY);assert.equal(receipt.workspaceId,h.saved().workspace.id);assert.equal(receipt.digest,await C.digest(C.serialize(h.saved().workspace)));
 const reload=boot({raw,backupReceipt:JSON.stringify(receipt),hash:'dashboard'});try{await tick();assert.equal(reload.$('#backup-status').dataset.changed,'false');assert.match(reload.$('#backup-status').textContent,/0日前/);}finally{reload.dom.window.close();}
 h.click('[data-action=edit-policy]');h.value('#f-title','書き出し後の変更');h.submit('#policy-form');await tick();assert.equal(h.$('#backup-status').dataset.changed,'true');assert.equal(h.w.localStorage.getItem(C.KEY),JSON.stringify(receipt));
 await h.go('manifest');await h.download('export-json');assert.equal(h.w.localStorage.getItem(C.KEY),JSON.stringify(receipt));await tick();assert.equal(h.$('#backup-status').dataset.changed,'true');
 await h.go('settings');h.value('#f-settingsName','入力中の名前');const old={...receipt,at:new Date(Date.now()-8*86400000).toISOString()};h.w.localStorage.setItem(C.KEY,JSON.stringify(old));h.w.dispatchEvent(new h.w.StorageEvent('storage',{key:C.KEY}));await tick();assert.equal(h.$('#backup-status').dataset.due,'true');assert.match(h.$('#backup-status').textContent,/8日前/);assert.equal(h.$('#f-settingsName').value,'入力中の名前');assert.deepEqual(h.errors,[]);
 }finally{h.dom.window.close();}
});
test('書き出し開始に失敗した場合は履歴を更新しない',async()=>{
 const C=require('../dist/workspace-care.js'),h=boot({hash:'dashboard'});try{h.custom('書き出し失敗');await tick();h.w.URL.createObjectURL=()=>{throw Error('download unavailable');};h.click('[data-action=export-backup]');await tick();assert.equal(h.w.localStorage.getItem(C.KEY),null);assert.equal(h.$('#backup-status').dataset.changed,'true');assert.match(h.$('#toast').textContent,/開始できません/);assert.equal(h.saved().workspace.policies.length,1);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('機能検索で日本語・SPARQL・別名を絞り込み、空結果でも作業を変えない',async()=>{
 const h=boot({hash:'settings'});try{const raw=h.w.localStorage.getItem(KEY);h.value('#f-settingsName','保存前の設定');h.$('#nav-more').open=true;h.value('#nav-search','試算');assert.equal(h.$('#nav-page').querySelectorAll('option[value=simulations]').length,1);assert.equal(h.$('#nav-page').querySelectorAll('optgroup option').length,1);h.value('#nav-search','ＳＰＡＲＱＬ');assert(h.$('#nav-page option[value=open-data]'));h.value('#nav-search','存在しない機能');assert(h.$('#nav-page').hidden);assert.match(h.$('#nav-search-result').textContent,/ありません/);assert.equal(h.$('#f-settingsName').value,'保存前の設定');assert.equal(h.w.localStorage.getItem(KEY),raw);h.value('#nav-search','');assert.equal(h.$('#nav-page').options.length,18);h.value('#nav-search','試算');h.value('#nav-page','simulations');await tick();assert.equal(h.d.body.dataset.page,'simulations');assert.equal(h.d.querySelectorAll('.main-nav a').length,5);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
test('登録0件では15分野のひな形と編集用サンプルを提示し、保存した時だけ追加する',async()=>{
 const h=boot({hash:'dashboard'});try{assert.equal(h.$('#starter-template').options.length,15);assert.equal(h.w.localStorage.getItem(KEY),null);h.value('#starter-template','13');h.click('[data-action=starter-template]');assert.equal(h.$('#f-category').value,'13');assert.match(h.$('#f-title').value,/脱炭素/);assert(h.$('#f-uncosted').checked);assert.equal(h.w.localStorage.getItem(KEY),null);h.click('[data-action=close-editor]');h.click('[data-action=editor-discard]');assert(h.$('.onboarding'));h.click('[data-action=starter-sample]');assert.match(h.$('#f-title').value,/通学路/);h.value('#f-title','自分の通学路政策');h.submit('#policy-form');await tick();assert.equal(h.saved().workspace.policies.length,1);assert.equal(h.saved().workspace.policies[0].budget,null);assert.equal(h.saved().workspace.policies[0].officialId,null);assert.equal(h.d.querySelector('.onboarding'),null);assert.deepEqual(h.errors,[]);}finally{h.dom.window.close();}
});
