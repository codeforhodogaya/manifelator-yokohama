const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const M = require("../dist/model.js");
const { metadata, projects: P } = require("../dist/data/catalog.json");
const make = (values = {}) =>
  Object.assign(M.newPolicy(), { title: "テスト政策" }, values);
const backup = (s) => ({
  format: "manifelator-backup",
  schemaVersion: 2,
  datasetHash: metadata.sha256,
  workspace: s,
});
const check = (s) => M.validateImport(backup(s), P, metadata.sha256);
const V=require('../dist/visualizations.js');
test('可視化の選択は旧データを移行し、保存版とバックアップに保持する',()=>{
 const s=M.fresh();delete s.outputOptions.visualizations;
 assert(Object.values(check(s).outputOptions.visualizations).every(v=>v===false));
 s.outputOptions.visualizations={wordCloud:true,histogram:true};
 s.snapshots=[{id:M.uid(),at:M.date(),label:'図あり',workspace:{...structuredClone(s),snapshots:[]}}];
 assert(check(s).snapshots[0].workspace.outputOptions.visualizations.wordCloud);
 for(const bad of [[],null,{wordCloud:1},{unknown:true},{__proto__:null,constructor:true}]){
  const broken=structuredClone(s);broken.outputOptions.visualizations=bad;
  assert.throws(()=>check(broken),/可視化/);
 }
});
test('ヒストグラムは等幅で境界値と0円を1回だけ数え、未知の金額を除外する',()=>{
 const ps=[0,20,40,60,80,100].map(budget=>make({budget}));ps.push(make(),make({budget:100,scheduleType:'undecided'}));
 const h=V.histogram(ps,M);assert.equal(h.excluded,2);assert.deepEqual(h.rows.map(r=>r.value),[1,1,1,1,2]);
 assert(h.rows.every(r=>r.high-r.low===20));assert.equal(h.rows.reduce((n,r)=>n+r.value,0),6);
 assert.deepEqual(V.histogram([make({budget:0})],M).rows.map(r=>r.value),[1]);
 assert.equal(V.histogram([make()],M).rows.length,0);
});
test('ワードクラウドは政策単位で語を数え、分割不能時はタグに限定する',()=>{
 const ps=[make({title:'防災 防災 防災',rationale:'防災を進める',tags:['防災']}),make({title:'防災',tags:['防災','公園']})];
 assert.equal(V.words(ps).rows.find(r=>r.label==='防災').value,2);
 assert.deepEqual(V.words(ps,false).rows.map(r=>[r.label,r.value]),[['防災',2],['公園',1]]);
 assert(!V.words([make({title:'2027年度 100万円 する'})]).rows.some(r=>/[0-9]/.test(r.label)));
});
test('選択した図だけを生成し、予算非表示では金額の図を含めない',()=>{
 const s=M.fresh();s.policies=[make({budget:500,title:'公園と防災',tags:['防災']})];
 assert.equal(V.selected(s,P,M).length,0);
 s.outputOptions.visualizations=Object.fromEntries(M.VISUALIZATION_KEYS.map(k=>[k,true]));
 assert.equal(V.selected(s,P,M).length,5);s.outputOptions.showBudget=false;
 assert.deepEqual(V.selected(s,P,M).map(c=>c.id),['categories','wordCloud','origin']);
 for(const c of V.selected(s,P,M))assert(!/NaN|Infinity/.test(V.svg(c,M)));
 const zero=M.fresh();zero.policies=[make({budget:0})];
 zero.outputOptions.visualizations.histogram=true;assert(!/NaN|Infinity/.test(V.markup(zero,P,M)));
});

test('budget reference page index is pinned, bounded, tied to known projects and safely migrates manual references', () => {
  const B=require('../dist/budget-pages.js');assert.equal(B.catalogHash,metadata.sha256);assert.equal(B.url,metadata.pdf);assert.equal(B.pdfPages,62);assert.equal(B.printedPages,60);assert.match(B.pdfHash,/^[a-f0-9]{64}$/);
  assert.equal(Object.keys(B.mappings).length,320);assert.equal(B.mappings[P[0].id],1);
  for(const [id,page] of Object.entries(B.mappings)){assert(P.some(p=>p.id===id));assert(Number.isInteger(page) && page>=1 && page<=60);}
  assert.deepEqual(M.parseReferencePages('１, 33、60, 1'),[1,33,60]);assert(Number.isNaN(M.parseReferencePages('1.5')[0]));
  const s=M.fresh();s.policies=[make({referencePages:[33,1,1]})];assert.deepEqual(check(s).policies[0].referencePages,[1,33]);
  delete s.policies[0].referencePages;assert.deepEqual(check(s).policies[0].referencePages,[]);
  for(const referencePages of ['1',[0],[61],[1.5],['1'],Array.from({length:11},(_,i)=>i+1)]){s.policies[0].referencePages=referencePages;assert.throws(()=>check(s),/参考ページ/);}
});

test('tags normalize, migrate old data, preserve snapshots and link only explicit shared tags', () => {
  assert.deepEqual(M.parseTags(' 防災、居場所, ＡＩ, ai, 防災\n子育て'),['防災','居場所','AI','子育て']);
  const s=M.fresh(),a=make({tags:['防災','AI']}),b=make({title:'政策B',tags:['ai']}),c=make({title:'防災という本文のみ',rationale:'防災',tags:[]});s.policies=[a,b,c];
  assert.deepEqual(M.relatedPolicies(a,s.policies).map(p=>p.id),[b.id]);
  s.snapshots=[{id:M.uid(),at:M.date(),label:'タグあり',workspace:{...structuredClone(s),snapshots:[]}}];
  assert.deepEqual(check(s).snapshots[0].workspace.policies[0].tags,['防災','AI']);
  const legacy=structuredClone(s);delete legacy.policies[0].tags;assert.deepEqual(check(legacy).policies[0].tags,[]);
  for(const tags of ['防災',[1],['x'.repeat(41)],Array.from({length:13},(_,i)=>'t'+i),['a,b']]){
    const invalid=structuredClone(s);invalid.policies[0].tags=tags;assert.throws(()=>check(invalid),/タグ/);
  }
  const Output=require('../dist/output.js');assert.deepEqual(Output.publicManifest({policies:[a]},false).policies[0].tags,a.tags);
});

test("pinned official source integrity, 393 rows, unique IDs and safe yen", () => {
  const raw = fs.readFileSync(
    require.resolve("../dist/data/official-source.csv"),
  );
  assert.equal(
    crypto.createHash("sha256").update(raw).digest("hex"),
    metadata.sha256,
  );
  assert.equal(P.length, 393);
  assert.equal(new Set(P.map((x) => x.id)).size, 393);
  for (const p of P) {
    assert(Number.isSafeInteger(p.budget));
    assert(p.budget >= 0);
    assert(M.CATEGORIES[p.category]);
  }
  assert.equal(P[0].budget, 166000000);
  assert.equal(P[0].sourceRow, 2);
});
test("empty workspace has zero totals, not a default simulated budget", () => {
  const c = M.calc([], P);
  assert.equal(c.total.proposed, 0);
  assert.equal(c.total.gap, 0);
  assert.equal(c.priority, undefined);
});
test("manifest title is derived from the user name", () => {
  assert.equal(M.manifestTitle({ name: "林文子" }), "林文子のマニフェスト");
  assert.equal(M.manifestTitle({ name: "  林文子  " }), "林文子のマニフェスト");
  assert.equal(M.manifestTitle({ name: "" }), "名前未設定のマニフェスト");
});
test("zero yen and uncosted are distinct", () => {
  const s = M.fresh();
  s.policies = [make({ budget: 0 }), make({ budget: null })];
  assert.equal(M.calc(s.policies, P).uncosted, 1);
  assert.equal(M.money(null), "未積算");
  assert.equal(M.money(0), "0円");
  check(s);
});
test("new policies are single-year by default and never auto-multiplied", () => {
  const p = make({ budget: 1000 });
  const c = M.calc([p], P);
  assert.equal(p.scheduleType, "single");
  assert.equal(c.total.proposed, 1000);
  assert.equal(c.total.gap, 1000);
  assert.deepEqual(
    c.years.map((y) => y.proposed),
    [1000, 0, 0, 0],
  );
});
test("recurring policies repeat only when explicitly selected", () => {
  const p = make({
    budget: 1000,
    scheduleType: "recurring",
    start: 1,
    years: 4,
  });
  const c = M.calc([p], P);
  assert.equal(c.total.proposed, 4000);
  assert.equal(c.total.gap, 4000);
});
test("3000-man-yen independent proposal for years 2 and 3", () => {
  const p = make({
    title: "クマ対策",
    budget: 30000000,
    scheduleType: "recurring",
    start: 2,
    years: 2,
  });
  p.funding.grant = 10000000;
  p.funding.general = 5000000;
  const c = M.calc([p], P);
  assert.deepEqual(
    c.years.map((y) => y.proposed),
    [0, 30000000, 30000000, 0],
  );
  assert.equal(c.total.gap, 30000000);
  assert.equal(c.total.funds, 30000000);
});
test("existing programme expansion uses delta, not full cost", () => {
  const p = M.newPolicy(P[0]);
  p.action = "expand";
  p.budget += 10000000;
  p.funding.general = 4000000;
  const c = M.calc([p], P);
  assert.equal(c.total.increase, 10000000);
  assert.equal(c.total.gap, 6000000);
  assert.equal(c.total.reference, P[0].budget);
});
test("reductions do not automatically fill another policy funding gap", () => {
  const a = M.newPolicy(P[0]);
  a.action = "reduce";
  a.budget -= 10000000;
  const b = make({ budget: 10000000 });
  const c = M.calc([a, b], P);
  assert.equal(c.total.savings, 10000000);
  assert.equal(c.total.gap, 10000000);
});
test("overfunding is reported separately rather than netted against another deficit", () => {
  const a = make({ budget: 1000 });
  a.funding.general = 2000;
  const b = make({ budget: 1000 });
  const c = M.calc([a, b], P);
  assert.equal(c.total.over, 1000);
  assert.equal(c.total.gap, 1000);
});
test("funding entered before costing still appears in the funding composition", () => {
  const p = make();
  p.funding.bond = 3000;
  const c = M.calc([p], P);
  assert.equal(c.total.funds, 3000);
  assert.equal(c.total.bond, 3000);
  assert.equal(c.uncosted, 1);
  assert.equal(c.total.unknown, 1);
});
test("year-specific policies preserve each fiscal-year amount", () => {
  const p = make({
    scheduleType: "phased",
    budget: 1000,
    annualBudgets: [1000, null, 3000, 0],
  });
  const c = M.calc([p], P);
  assert.deepEqual(M.yearAmounts(p), [1000, undefined, 3000, 0]);
  assert.equal(M.activeYearCount(p), 3);
  assert.equal(M.periodTotal(p), 4000);
  assert.deepEqual(
    c.years.map((y) => y.proposed),
    [1000, 0, 3000, 0],
  );
});
test("undecided timing stays outside fiscal-year totals", () => {
  const p = make({ scheduleType: "undecided", budget: null });
  const c = M.calc([p], P);
  assert.equal(M.periodTotal(p), null);
  assert.equal(c.total.proposed, 0);
  assert.equal(c.unscheduled, 1);
  assert.equal(c.uncosted, 1);
});
test("negative, fractional, infinity, NaN and overflow costs are rejected", () => {
  for (const v of [-1, 0.1, Infinity, NaN, M.MAX + 1])
    assert(M.validatePolicy(make({ budget: v }), M.fresh(), P));
});
test("invalid periods are rejected", () => {
  for (const data of [
    { start: 0 },
    { start: 4, years: 2 },
    { start: 1.5 },
    { years: 2.5 },
  ])
    assert(M.validatePolicy(make(data), M.fresh(), P));
  const s = M.fresh();
  s.policies = [make({ priority: 80 })];
  assert.equal(M.validatePolicy(make({ priority: 21 }), s, P), "");
  assert.equal(M.validatePolicy(make({ priority: 20 }), s, P), "");
});
test("schedule type and year-specific budgets are validated", () => {
  assert(M.validatePolicy(make({ scheduleType: "always" }), M.fresh(), P));
  assert(
    M.validatePolicy(
      make({ scheduleType: "phased", annualBudgets: [null, null, null, null] }),
      M.fresh(),
      P,
    ),
  );
  assert(
    M.validatePolicy(
      make({ scheduleType: "phased", annualBudgets: [1000, -1, null, null] }),
      M.fresh(),
      P,
    ),
  );
});
test("duplicate official selection is rejected but editing it is allowed", () => {
  const s = M.fresh();
  s.policies = [M.newPolicy(P[0])];
  assert(M.validatePolicy(M.newPolicy(P[0]), s, P));
  assert.equal(M.validatePolicy(s.policies[0], s, P), "");
});
test("maintain, expand, reduce and abolish have consistent values", () => {
  for (const [action, budget] of [
    ["maintain", 1],
    ["expand", 0],
    ["reduce", P[0].budget],
    ["abolish", 1],
  ]) {
    const p = Object.assign(M.newPolicy(P[0]), { action, budget });
    assert(M.validatePolicy(p, M.fresh(), P));
  }
});
test("policy direction is checked against every year-specific amount", () => {
  const p = M.newPolicy(P[0]);
  p.scheduleType = "phased";
  p.action = "expand";
  p.annualBudgets = [P[0].budget + 1, P[0].budget, null, null];
  assert(M.validatePolicy(p, M.fresh(), P));
  p.annualBudgets[1] = P[0].budget + 2;
  assert.equal(M.validatePolicy(p, M.fresh(), P), "");
});
test("unknown values, dangerous links and empty titles are rejected", () => {
  for (const data of [
    { title: " " },
    { action: "constructor" },
    { category: 15 },
    { authority: "市公認" },
    { evidenceUrl: "javascript:alert(1)" },
  ])
    assert(M.validatePolicy(make(data), M.fresh(), P));
});
test("up to three public source URLs are accepted and a fourth is rejected", () => {
  const p = make({
    evidenceUrls: [
      "https://candidate.example/policy",
      "https://party.example/manifesto",
      "https://candidate.example/record",
    ],
  });
  assert.equal(M.validatePolicy(p, M.fresh(), P), "");
  p.evidenceUrls.push("https://example.test/fourth");
  assert(M.validatePolicy(p, M.fresh(), P));
  p.evidenceUrls = ["javascript:alert(1)"];
  assert(M.validatePolicy(p, M.fresh(), P));
});
test("complete workspace and immutable snapshot round-trip", () => {
  const s = M.fresh();
  s.policies = [make({ budget: 30000000 })];
  s.responses["req-money"] = {
    stance: "一部賛同",
    reason: "積算する",
    policyIds: [s.policies[0].id],
  };
  const frozen = structuredClone(s);
  s.snapshots.push({
    id: M.uid(),
    at: M.date(),
    label: "初版",
    workspace: frozen,
  });
  s.policies[0].budget = 1000;
  const imported = check(s);
  assert.equal(imported.policies[0].budget, 1000);
  assert.equal(imported.snapshots[0].workspace.policies[0].budget, 30000000);
});
test("wrong dataset, malformed object and unsupported schema are rejected", () => {
  const b = backup(M.fresh());
  b.datasetHash = "x";
  assert.throws(() => M.validateImport(b, P, metadata.sha256));
  assert.throws(() => M.validateImport(null, P, metadata.sha256));
  b.datasetHash = metadata.sha256;
  b.schemaVersion = 3;
  assert.throws(() => M.validateImport(b, P, metadata.sha256));
});
test("legacy one-year and multi-year workspaces migrate without losing totals", () => {
  const s = M.fresh();
  s.schemaVersion = 1;
  const one = make({ budget: 1000, start: 2, years: 1 });
  const recurring = make({ budget: 2000, start: 1, years: 3 });
  for (const p of [one, recurring]) {
    delete p.scheduleType;
    delete p.annualBudgets;
  }
  s.policies = [one, recurring];
  const migrated = M.validateImport(
    {
      format: "manifelator-backup",
      schemaVersion: 1,
      datasetHash: metadata.sha256,
      workspace: s,
    },
    P,
    metadata.sha256,
  );
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.policies[0].scheduleType, "single");
  assert.equal(migrated.policies[1].scheduleType, "recurring");
  assert.equal(M.calc(migrated.policies, P).total.proposed, 7000);
});
test("foreign source IDs, dangling response links, duplicate policy IDs are rejected", () => {
  const s = M.fresh();
  s.policies = [make()];
  s.policies[0].officialId = "not-present";
  assert.throws(() => check(s));
  s.policies[0].officialId = null;
  s.responses["req-money"] = {
    stance: "賛同",
    reason: "",
    policyIds: ["missing"],
  };
  assert.throws(() => check(s));
  s.responses = {};
  s.policies.push(structuredClone(s.policies[0]));
  assert.throws(() => check(s));
});
test("200 policy limit is enforced on import and editor", () => {
  const s = M.fresh();
  s.policies = Array.from({ length: 200 }, () => make());
  assert(M.validatePolicy(make(), s, P));
  check(s);
  s.policies.push(make());
  assert.throws(() => check(s));
});
test("CC NC is not marked open data; inherited license keys fail", () => {
  assert.equal(M.LICENSES["CC-BY-NC-4.0"].open, false);
  assert.equal(M.LICENSES["CC-BY-4.0"].open, true);
  const s = M.fresh();
  s.license = "constructor";
  assert.throws(() => check(s));
});
test("CSV output escapes formulas, commas, quotes, multiline text", () => {
  assert.equal(M.csvCell("=1+2"), '"\'=1+2"');
  assert.equal(M.csvCell(" +SUM(1)"), '"\' +SUM(1)"');
  assert.equal(M.csvCell('a,"b"\nc'), '"a,""b""\nc"');
  assert.equal(M.csvCell(-10), '"-10"');
});

test("legacy priority is retired while old policies keep content and order", () => {
  const s = M.fresh();
  s.policies = [make({title:'旧政策A',priority:70}), make({title:'旧政策B',priority:30})];
  const loaded = check(s);
  assert.deepEqual(loaded.policies.map(p=>p.title), ['旧政策A','旧政策B']);
  assert(loaded.policies.every(p => !Object.hasOwn(p,'priority')));
  assert.equal(loaded.policies[0].budget, s.policies[0].budget);
  assert.deepEqual(check(loaded).policies,loaded.policies);
});

const SNS = require('../dist/sns.js');
const snsAnswer = themes => JSON.stringify({format:SNS.FORMAT,version:1,themes});
test('SNS results preserve distinct statements, interpretations and proposals without accepting costs', () => {
  const [theme] = SNS.parse('```json\n' + snsAnswer([{title:'移動を支える',category:9,
    statement:'通院の移動が難しい', experience:'バス停の現地確認',
    interpretation:'利用できる交通手段が少ないと推測', proposal:'移動支援の実証',
    budget:9999999, verified:true, evidence:[{url:'https://example.test/posts/1',date:'2026-09-01',quote:'通院に時間がかかる'}]}]) + '\n```');
  assert.equal(theme.statement,'通院の移動が難しい');
  assert.equal(theme.interpretation,'利用できる交通手段が少ないと推測');
  assert.equal(theme.proposal,'移動支援の実証');
  assert.equal(theme.budget,undefined);
  assert.equal(theme.verified,undefined);
  assert.equal(theme.evidence[0].date,'2026-09-01');
});
test('SNS input rejects malformed results and oversized themes, fields and sources', () => {
  for (const raw of ['text', '{}', snsAnswer([]), snsAnswer(Array(21).fill({title:'テーマ'})),
    snsAnswer([{title:'a'.repeat(201)}]), snsAnswer([{title:'テーマ',statement:'a'.repeat(1001)}]),
    snsAnswer([{title:'テーマ',category:100}]), snsAnswer([{title:'テーマ',evidence:Array(4).fill({})}]),
    'a'.repeat(100001)]) assert.throws(() => SNS.parse(raw));
  assert.equal(SNS.parse(snsAnswer(Array(20).fill({title:'テーマ'}))).length,20);
});
test('SNS source links reject executable schemes and embedded credentials, including in backups', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'file:///etc/passwd',
    'https://user:secret@example.test/post', '/relative-post']) {
    const source = {title:'テーマ',evidence:[{url}]};
    assert.throws(() => SNS.parse(snsAnswer([{title:'安全な先行テーマ'},source])));
    const s=M.fresh();s.policies=[make({snsSource:source})];
    assert.throws(() => check(s));
  }
});
test('SNS provenance survives workspace and snapshot round-trip while old drafts still load', () => {
  const s=M.fresh();
  const source=SNS.cleanTheme({title:'テーマ',statement:'本人の課題',interpretation:'AIの解釈',proposal:'提案',
    evidence:[{url:'https://example.test/posts/1',date:'2026-09-01',quote:'原文'}]});
  const old=make({title:'旧版の政策',budget:1000});delete old.snsSource;
  s.policies=[old,make({snsSource:source})];
  s.snapshots=[{id:M.uid(),at:M.date(),label:'確認する版',workspace:structuredClone(s)}];
  const loaded=check(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.policies[0].snsSource,null);
  assert.equal(loaded.policies[0].budget,1000);
  assert.deepEqual(loaded.policies[1].snsSource,source);
  assert.deepEqual(loaded.snapshots[0].workspace.policies[1].snsSource,source);
});

const OUT=require('../dist/output.js');
test('budget output setting migrates old backups and round-trips without changing stored costs', () => {
  const s=M.fresh();s.policies=[make({budget:31415926})];delete s.outputOptions;
  assert.equal(check(s).outputOptions.showBudget,true);
  s.outputOptions={showBudget:false};assert.equal(check(s).policies[0].budget,31415926);
  assert.equal(check(s).outputOptions.showBudget,false);
  for(const value of [null,[],{showBudget:'false'},{showBudget:0}]){s.outputOptions=value;assert.throws(()=>check(s));}
});
test('nonfinancial policy exports omit costs, funding, totals and official financial payloads without mutating originals', () => {
  const input={totals:{total:{proposed:31415926}},policies:[{title:'政策',budget:31415926,annualBudgets:[31415926,null,0,null],funding:{bond:1000},fundingNote:'財源欄',
    officialReference:{id:'source',title:'公式事業',budget:166000000,withSupplement:999999,previousBudget:555555,sourceRow:2},
    rationale:'本文の100万円は本人の文章',snsSource:{statement:'引用の100万円'},implementationYears:[2027,2029]}]};
  const before=structuredClone(input),hidden=OUT.publicManifest(input,false);
  assert(!Object.hasOwn(hidden,'totals'));assert(!Object.hasOwn(hidden.policies[0],'budget'));
  assert(!Object.hasOwn(hidden.policies[0],'annualBudgets'));assert(!Object.hasOwn(hidden.policies[0],'funding'));assert(!Object.hasOwn(hidden.policies[0],'fundingNote'));
  assert.deepEqual(hidden.policies[0].officialReference,{id:'source',title:'公式事業',sourceRow:2});
  assert.deepEqual(hidden.policies[0].implementationYears,[2027,2029]);assert.equal(hidden.policies[0].rationale,input.policies[0].rationale);
  assert.deepEqual(input,before);assert.equal(OUT.publicManifest(input,true).policies[0].budget,31415926);
});
test('image layout splits long Japanese paragraphs and URLs without clipping or losing text', () => {
  const ctx={font:'',measureText(text){const size=Number(this.font.match(/([0-9]+)px/)[1]);return {width:Array.from(text).reduce((n,c)=>n+(c.charCodeAt(0)>255?size:size*0.6),0)};}};
  const long=('誰もが暮らしやすい地域をつくる。'.repeat(150))+'https://example.test/'+('path'.repeat(300))+'家族👨‍👩‍👧‍👦';
  const pages=OUT.layout([{label:'政策 01 / にぎわい・スポーツ・文化',title:'政策名'.repeat(60),blocks:[{label:'目的・具体策',text:long}]}],ctx,['作成者：'+('名前'.repeat(45)),'本人未認証']);
  assert(pages.length>1);
  const text=pages.flatMap(p=>p.body.filter(r=>r.kind==='text'&&!r.isLabel).map(r=>r.text)).join('');assert.equal(text,long);
  for(const p of pages){
    assert(p.height<=OUT.MAX_HEIGHT);const records=[];
    const drawCtx={...ctx,fillRect(){},fillText(text,x,y){records.push({text,x,y,font:this.font});}};
    const canvas={getContext:()=>drawCtx};OUT.draw(canvas,p);
    assert.equal(canvas.width,1080);
    for(const r of records){drawCtx.font=r.font;assert(r.x+drawCtx.measureText(r.text).width<=1080-40);assert(r.y>=0&&r.y+Number(r.font.match(/([0-9]+)px/)[1])<p.height);}
  }
});
test('image ZIP stores a valid standard CRC and independent file offsets', async () => {
  const bytes=new Uint8Array(await OUT.zip([{name:'first.png',bytes:new TextEncoder().encode('123456789')},{name:'alt-text.txt',bytes:new TextEncoder().encode('政策の説明')}]).arrayBuffer());
  const v=new DataView(bytes.buffer);assert.equal(v.getUint32(0,true),0x04034b50);assert.equal(v.getUint32(14,true),0xcbf43926);
  const end=bytes.length-22;assert.equal(v.getUint32(end,true),0x06054b50);assert.equal(v.getUint16(end+10,true),2);
  const directory=v.getUint32(end+16,true);assert.equal(v.getUint32(directory,true),0x02014b50);
  const second=directory+46+'first.png'.length;
  assert.equal(v.getUint32(v.getUint32(second+42,true),true),0x04034b50);
});

test('カーボンニュートラルと政策複合語を端末の分割辞書に依存せず保持する',()=>{
 const original=Intl.Segmenter;
 try{
  Intl.Segmenter=class{segment(text){return (text.match(/[ァ-ヺー]+|[\p{Script=Han}]+|[a-z]+/gu)||[]).flatMap(word=>(word==='カーボンニュートラル'?['カーボン','ニュー','トラ']:word==='モビリティマネジメント'?['モビリティ','マネジメント']:[word]).map(segment=>({segment,isWordLike:true})));}};
  const ps=[make({title:'カーボンニュートラルの推進',rationale:'カーボンニュートラルと再生可能エネルギー、地域公共交通',tags:['カーボンニュートラル']}),make({title:'ｶｰﾎﾞﾝﾆｭｰﾄﾗﾙとモビリティマネジメント',tags:[]})];
  const rows=V.words(ps).rows;
  assert.equal(rows.find(r=>r.label==='カーボンニュートラル').value,2);
  for(const part of ['カーボン','ニュー','トラ','モビリティ','マネジメント'])assert(!rows.some(r=>r.label===part),part);
  for(const term of ['再生可能エネルギー','地域公共交通','モビリティマネジメント'])assert(rows.some(r=>r.label===term),term);
 }finally{Intl.Segmenter=original;}
});
test('明示したタグは複合語として保護し、正規表現記号を含んでも実行せず文字として扱う',()=>{
 const rows=V.words([make({title:'こどもの居場所づくり A+B[地域]の支援',tags:['こどもの居場所づくり','A+B[地域]','CO2']})]).rows;
 for(const term of ['こどもの居場所づくり','a+b[地域]','co2'])assert.equal(rows.find(r=>r.label===term)?.value,1,term);
});
