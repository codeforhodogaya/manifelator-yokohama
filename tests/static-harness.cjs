/* DOM verification only. Real browsers and physical devices have separate evidence. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'../_site'),KEY='manifelator.yokohama.workspace.v1',tick=()=>new Promise(r=>setTimeout(r,20));
function boot({ backupReceipt, displaySizePreference, paidPreview=false, raw, denyStorage = false, webmcp = false, hash = "explore", canvas = false } = {}) {
  const errors = [],
    downloads = [],
    registered = [];
  const console = new VirtualConsole();
  console.on("jsdomError", (e) => errors.push(e));
  const dom = new JSDOM(
    fs.readFileSync(path.join(root, "index.html"), "utf8"),
    {
      url: "https://example.test/manifelator-yokohama/" + (hash ? "#" + hash : ""),
      runScripts: "outside-only",
      virtualConsole: console,
    },
  );
  const w = dom.window,
    d = w.document;
  w.structuredClone = structuredClone;
 w.requests=[];w.fetch=async(input)=>{const url=new URL(typeof input==='string'?input:input.url,w.location.href).href;w.requests.push(url);if(new URL(url).pathname.includes('/api/'))throw Error('Stopped API attempted: '+url);return {ok:true,json:async()=>({version:'0.35.1-static.1'})};};
 const record=(kind,input)=>{const url=new URL(String(input),w.location.href).href;w.requests.push(url);if(new URL(url).pathname.includes('/api/'))throw Error('Stopped '+kind+' attempted: '+url);};
 const xhrOpen=w.XMLHttpRequest.prototype.open;w.XMLHttpRequest.prototype.open=function(method,url,...args){record('XHR',url);return xhrOpen.call(this,method,url,...args);};
 w.navigator.sendBeacon=(url)=>{record('beacon',url);return true;};
 w.WebSocket=class {constructor(url){record('WebSocket',url);throw Error('Unexpected WebSocket in static app');}};
 w.Worker=class {constructor(url){record('Worker',url);throw Error('Unexpected Worker in DOM-only normal-flow test; import engines have separate real browser tests');}};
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
  for (const file of ["static-config.js", "municipality.js", "data.js", "sns.js", "document-import.js", "import-reader.js", "import-workspace.js", "dialogue.js", "activity.js", "simulations.js", "model.js", "visualizations.js", "knowledge.js", "output.js", "budget-pages.js", "open-data.js", "github-publication.js", "blocks.js", "geography.js", "policy-map.js", "manifest-ai.js", "workflow-ui.js", "workspace-care.js", "app.js"])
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

module.exports={boot,KEY,tick};
