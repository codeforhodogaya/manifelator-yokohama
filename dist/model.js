(function (root) {
  "use strict";
  const municipality=(root.ManifelatorMunicipality || (typeof module==='object'?require('./municipality.js'):null)).current;
  const CATEGORIES = {
    1: "毎日の安心・安全",
    2: "防災・減災",
    3: "医療・保健",
    4: "こども・子育て",
    5: "教育",
    6: "高齢・長寿",
    7: "障害児・者",
    8: "暮らし・コミュニティ",
    9: "交通",
    10: "にぎわい・スポーツ・文化",
    11: "産業",
    12: "まちづくり",
    13: "環境との共生",
    14: "みどり",
    99: "行政運営・共通経費",
  };
  const ACTIONS = {
    expand: "拡充",
    maintain: "継続",
    reduce: "縮小",
    reorganize: "再編",
    abolish: "廃止",
    new: "新設",
  };
  const SCHEDULES = {
    single: "単年度実施",
    recurring: "毎年度継続",
    phased: "年度別に設定",
    undecided: "時期・金額未定",
  };
  const FUNDS = {
    general: "一般財源の追加確保",
    reallocation: "他事業の見直し",
    grant: "国・県補助（未確定）",
    reserve: "基金の取崩し（案）",
    bond: "市債の発行（案）",
  };
  const AUTHORITIES = [
    "未確認",
    "市長部局での執行を想定",
    "予算案・市会議決が必要",
    "条例制定・改正が必要",
    "教育委員会等との調整が必要",
    "国・県・民間等との協議が必要",
  ];
  const STANCES = ["賛同", "一部賛同", "別案を提案", "賛同しない", "判断保留"];
  const LICENSES = {
    private: { name: "非公開・二次利用を許可しない", url: null, open: false },
    "CC-BY-4.0": {
      name: "CC BY 4.0（表示）",
      url: "https://creativecommons.org/licenses/by/4.0/",
      open: true,
    },
    "CC-BY-SA-4.0": {
      name: "CC BY-SA 4.0（表示・継承）",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
      open: true,
    },
    "CC0-1.0": {
      name: "CC0 1.0（権利放棄）",
      url: "https://creativecommons.org/publicdomain/zero/1.0/",
      open: true,
    },
    "CC-BY-NC-4.0": {
      name: "CC BY-NC 4.0（表示・非営利）",
      url: "https://creativecommons.org/licenses/by-nc/4.0/",
      open: false,
    },
  };
  const REQUESTS = [
    {
      id: "req-dialogue",
      title: "市民の意見が政策にどう反映されたか知りたい",
      category: "対話・説明責任",
      detail:
        "意見を受け取った後、採用・保留・不採用とその理由を確認できる方法を提案してください。",
      criterion: "意見ごとの対応状況と理由を確認できること。",
    },
    {
      id: "req-access",
      title: "スマートフォンを使わなくても参加できるようにしたい",
      category: "参加のしやすさ",
      detail:
        "紙・電話・対面の相談を残し、オンラインの意見と同じように扱う方法を示してください。",
      criterion: "オンライン以外の受付方法と担当窓口を示すこと。",
    },
    {
      id: "req-money",
      title: "新しい政策の財源と維持費を知りたい",
      category: "財政・透明性",
      detail:
        "初年度だけでなく、継続的に必要な費用、財源の見込み、不確実な部分を説明してください。",
      criterion: "期間・費用・財源と、未確定の条件が明記されること。",
    },
    {
      id: "req-progress",
      title: "公約の進み具合を選挙後も確認したい",
      category: "実績の検証",
      detail:
        "着手・実施中・見直し等の状況を、証拠資料とともに定期的に報告する方法を示してください。",
      criterion: "報告頻度、公開場所、確認する指標を決めること。",
    },
    {
      id: "req-minority",
      title: "声を届けにくい人の身近な課題も聞いてほしい",
      category: "参加のしやすさ",
      detail:
        "投稿数や賛同数だけで優先順位を決めず、当事者の事情を把握する方法を考えてください。",
      criterion: "意見が少ない層への聞き取り方法を示すこと。",
    },
    {
      id: "req-evidence",
      title: "政策の根拠を自分でも確かめたい",
      category: "データ・透明性",
      detail:
        "統計や予算の出典と対象年度を明らかにし、推測・提案・公式情報を区別してください。",
      criterion: "根拠資料にアクセスでき、提案との区別がつくこと。",
    },
    {
      id: "req-workplace",
      title: "職員が安心して意見を言える市役所にしたい",
      category: "組織運営",
      detail:
        "相談・通報への対応、組織の課題の把握、改善結果の確認方法を提案してください。",
      criterion: "相談経路と、個人を特定しない改善の検証方法を示すこと。",
    },
    {
      id: "req-longterm",
      title: "任期を超える負担を次の世代に説明してほしい",
      category: "長期視点",
      detail:
        "施設の維持更新や返済など、任期中だけでは完結しない負担と選択肢を説明してください。",
      criterion: "任期後の費用や引継ぎ事項を整理すること。",
    },
    {
      id: "req-review",
      title: "政策を変更するときは経緯と理由を残してほしい",
      category: "改定・説明責任",
      detail:
        "事情が変わったとき、以前の約束と新しい方針の違い、変更理由を追跡できるようにしてください。",
      criterion: "選挙時の版と改定版の両方を参照できること。",
    },
    {
      id: "req-rights",
      title: "事業を進めるうえで守る条件を先に示してほしい",
      category: "実施条件",
      detail:
        "個人情報の保護、対象者への配慮、関係者との協議など、守るべき条件を政策ごとに示してください。",
      criterion: "前提条件、必要な合意、想定するリスクを明記すること。",
    },
  ].map((r) => ({
    ...r,
    origin: "運営作成の提案の例（実在する投稿ではありません）",
  }));
  const MAX = 1_000_000_000_000;
  const uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = Math.floor(Math.random() * 16);
      return (c === "x" ? r : (r & 3) | 8).toString(16);
    });
  const date = () => new Date().toISOString();
  const manifestTitle = (profile = {}) => {
    const name = String(profile.name || "").trim();
    return `${name || "名前未設定"}のマニフェスト`;
  };
  const VISUALIZATION_KEYS = ['categories','timeline','histogram','wordCloud','origin'];
  const fresh = () => ({
    schemaVersion: 2,
    id: uid(),
    createdAt: date(),
    updatedAt: date(),
    revision: 0,
    profile: {
      name: "",
      title: "名前未設定のマニフェスト",
      vision: "",
      electionName: "", electoralDistrict: "", affiliation: "",
      startYear: municipality.defaultStartYear,
    },
    license: "private",
    outputOptions: { showBudget: true, showMap: false, visualizations: Object.fromEntries(VISUALIZATION_KEYS.map(k=>[k,false])) },
    policies: [],
    simulations: [],
    requests: [],
    responses: {},
    history: [],
    snapshots: [],
  });
  const newPolicy = (p = null) => ({
    id: uid(),
    officialId: p?.id || null,
    title: p?.title || "",
    category: p?.category || 4,
    action: p ? "maintain" : "new",
    budget: p?.budget ?? null,
    scheduleType: "single",
    annualBudgets: [null, null, null, null],
    start: 1,
    years: 1,
    area: municipality.defaultArea,
    target: "",
    rationale: "",
    tags: [],
    referencePages: [],
    geography: {districts:[],citywide:false,places:[]},
    mapInManifest: true,
    serviceRecordId: "",
    kpi: "",
    deadline: "",
    authority: "未確認",
    funding: Object.fromEntries(Object.keys(FUNDS).map((k) => [k, 0])),
    fundingNote: "",
    risks: "",
    snsSource: null,
    documentSources: [],
    evidenceUrl: "",
    evidenceUrls: ["", "", ""],
    comments: [],
    createdAt: date(),
    updatedAt: date(),
  });
  const base = (p, catalog) =>
    p.officialId
      ? (catalog.find((x) => x.id === p.officialId)?.budget ?? null)
      : 0;
  const delta = (p, catalog) =>
    p.budget === null || base(p, catalog) === null
      ? null
      : p.budget - base(p, catalog);
  const fundingTotal = (p) =>
    Object.keys(FUNDS).reduce((a, k) => a + p.funding[k], 0);
  const yearAmount = (p, index) => {
    if (p.scheduleType === "undecided") return undefined;
    if (p.scheduleType === "phased") {
      const value = p.annualBudgets?.[index];
      return value === null || value === undefined ? undefined : value;
    }
    const length = p.scheduleType === "single" ? 1 : p.years;
    return index >= p.start - 1 && index < p.start - 1 + length
      ? p.budget
      : undefined;
  };
  const yearAmounts = (p) =>
    Array.from({ length: 4 }, (_, index) => yearAmount(p, index));
  const activeYearCount = (p) =>
    yearAmounts(p).filter((value) => value !== undefined).length;
  const periodTotal = (p) => {
    const amounts = yearAmounts(p).filter((value) => value !== undefined);
    if (!amounts.length || amounts.some((value) => value === null)) return null;
    return amounts.reduce((sum, value) => sum + value, 0);
  };
  const referencePeriodTotal = (p, catalog) => {
    const b = base(p, catalog);
    return b === null ? null : b * activeYearCount(p);
  };
  const periodDelta = (p, catalog) => {
    const proposed = periodTotal(p),
      reference = referencePeriodTotal(p, catalog);
    return proposed === null || reference === null ? null : proposed - reference;
  };
  const fundingPeriodTotal = (p) => fundingTotal(p) * activeYearCount(p);
  const isUncosted = (p) => {
    if (p.scheduleType === "undecided") return true;
    const amounts = yearAmounts(p).filter((value) => value !== undefined);
    return !amounts.length || amounts.some((value) => value === null);
  };
  function calc(policies, catalog) {
    const years = Array.from({ length: 4 }, () => ({
      proposed: 0,
      reference: 0,
      increase: 0,
      savings: 0,
      funds: 0,
      gap: 0,
      over: 0,
      bond: 0,
      reallocation: 0,
      unknown: 0,
      active: 0,
    }));
    for (const p of policies) {
      const b = base(p, catalog),
        f = fundingTotal(p);
      for (let i = 0; i < 4; i++) {
        const amount = yearAmount(p, i);
        if (amount === undefined) continue;
        const y = years[i];
        const d = amount === null || b === null ? null : amount - b;
        y.active++;
        if (amount !== null) y.proposed += amount;
        if (b !== null) y.reference += b;
        y.funds += f;
        y.bond += p.funding.bond;
        y.reallocation += p.funding.reallocation;
        if (amount === null || d === null) {
          y.unknown++;
          continue;
        }
        y.increase += Math.max(d, 0);
        y.savings += Math.max(-d, 0);
        y.gap += Math.max(Math.max(d, 0) - f, 0);
        y.over += Math.max(f - Math.max(d, 0), 0);
      }
    }
    const total = years.reduce((a, y) => {
      for (const k of Object.keys(y)) a[k] = (a[k] || 0) + y[k];
      return a;
    }, {});
    return {
      years,
      total,
      count: policies.length,
      uncosted: policies.filter(isUncosted).length,
      unscheduled: policies.filter((p) => p.scheduleType === "undecided")
        .length,
    };
  }
  const money = (n) =>
    n === null
      ? "未積算"
      : n === undefined
        ? "計上なし"
        : !Number.isFinite(n)
          ? "入力中"
          : new Intl.NumberFormat("ja-JP").format(n) + "円";
  const compact = (n) => {
    if (n === null) return "未積算";
    if (n === undefined) return "計上なし";
    if (!Number.isFinite(n)) return "入力中";
    const a = Math.abs(n),
      sign = n < 0 ? "−" : "";
    return (
      sign +
      (a >= 1e8
        ? new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 }).format(
            a / 1e8,
          ) + "億円"
        : a >= 1e4
          ? new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 }).format(
              a / 1e4,
            ) + "万円"
          : new Intl.NumberFormat("ja-JP").format(a) + "円")
    );
  };
  function validatePolicy(p, state, catalog) {
    try {(root.ManifelatorGeography || require("./geography.js")).clean(p.geography);if(p.mapInManifest!==undefined && typeof p.mapInManifest!=="boolean")return "地図の掲載設定を確認してください。";}catch(e){return e.message;}
    try { (root.ManifelatorDocumentImport || require("./document-import.js")).cleanSources(p.documentSources ?? []); } catch(e) { return e.message; }
    if (typeof p.title !== "string" || !p.title.trim() || p.title.length > 200)
      return "政策名を200文字以内で入力してください。";
    if (p.tags !== undefined && (!Array.isArray(p.tags) || p.tags.length > 12 || p.tags.some(t => typeof t !== 'string' || !t.trim() || t.length > 40 || /[,、\n\r]/.test(t))))
      return "タグは1件40文字以内、12件までです。区切り文字はタグに含めないでください。";
    if(p.referencePages !== undefined && (!Array.isArray(p.referencePages) || p.referencePages.length>10 || p.referencePages.some(n=>!Number.isInteger(n) || n<1 || n>60)))
      return "参考ページは本文1〜60ページの整数で、10件までです。";
    if (
      !Object.hasOwn(CATEGORIES, p.category) ||
      !Object.hasOwn(ACTIONS, p.action) ||
      !Object.hasOwn(SCHEDULES, p.scheduleType) ||
      !AUTHORITIES.includes(p.authority)
    )
      return "政策分野・方針・権限を選び直してください。";
    if (
      !state.policies.some((x) => x.id === p.id) &&
      state.policies.length >= 200
    )
      return "この版では政策は200件までです。";
    if (
      p.budget !== null &&
      (!Number.isSafeInteger(p.budget) || p.budget < 0 || p.budget > MAX)
    )
      return "予算は0～1兆円の整数（円単位）か、未積算にしてください。";
    if (p.scheduleType === "single" || p.scheduleType === "recurring") {
      if (
        !Number.isInteger(p.start) ||
        !Number.isInteger(p.years) ||
        p.start < 1 ||
        p.start > 4 ||
        p.years < 1 ||
        p.start + p.years > 5 ||
        (p.scheduleType === "single" && p.years !== 1)
      )
        return "予算計上年度を任期4年間の中に指定してください。";
    }
    if (
      !Array.isArray(p.annualBudgets) ||
      p.annualBudgets.length !== 4 ||
      p.annualBudgets.some(
        (value) =>
          value !== null &&
          (!Number.isSafeInteger(value) || value < 0 || value > MAX),
      )
    )
      return "年度別事業費は0～1兆円の整数か空欄にしてください。";
    if (
      p.scheduleType === "phased" &&
      !p.annualBudgets.some((value) => value !== null)
    )
      return "年度別に設定する場合は、少なくとも1年度の事業費を入力してください。";
    if (
      p.officialId &&
      state.policies.some((x) => x.id !== p.id && x.officialId === p.officialId)
    )
      return "この公式事業はすでに選択されています。既存の政策を編集してください。";
    for (const k of Object.keys(FUNDS))
      if (
        !Number.isSafeInteger(p.funding[k]) ||
        p.funding[k] < 0 ||
        p.funding[k] > MAX
      )
        return "追加財源は0～1兆円の整数（円単位）で入力してください。";
    const b = base(p, catalog),
      amounts = yearAmounts(p).filter(
        (value) => value !== undefined && value !== null,
      );
    if (amounts.length && b !== null) {
      if (p.action === "expand" && amounts.some((value) => value <= b))
        return "「拡充」の各年度提案額は公式参照額より大きくしてください。";
      if (p.action === "reduce" && amounts.some((value) => value >= b))
        return "「縮小」の各年度提案額は公式参照額より小さくしてください。";
      if (p.action === "maintain" && amounts.some((value) => value !== b))
        return "「継続」の各年度提案額は公式参照額と同額です。変更する場合は拡充・縮小・再編を選んでください。";
      if (p.action === "abolish" && amounts.some((value) => value !== 0))
        return "「廃止」の提案額は0円です。整理費用がかかる場合は「再編」を選んでください。";
    }
    if (p.officialId === null && p.action !== "new")
      return "独自政策は「新設」として保存してください。";
    if (p.officialId !== null && p.action === "new")
      return "既存事業への提案は継続・拡充・縮小・再編・廃止から選んでください。";
    const urls = evidenceUrls(p);
    if (urls.length > 3) return "公開ソースURLは3件までです。";
    if (urls.some((url) => !/^https?:\/\//i.test(url)))
      return "公開ソースURLはhttpまたはhttpsで始めてください。";
    return "";
  }
  function evidenceUrls(p) {
    const values = Array.isArray(p?.evidenceUrls)
      ? p.evidenceUrls
      : [p?.evidenceUrl || ""];
    const cleaned = values
      .map((url) => String(url || "").trim())
      .filter(Boolean);
    const legacy = String(p?.evidenceUrl || "").trim();
    return cleaned.length ? cleaned : legacy ? [legacy] : [];
  }
  const tagKey = value => String(value).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  const parseReferencePages = value => [...new Set(String(value || '').normalize('NFKC').split(/[,、\s]+/).filter(Boolean).map(v=>/^\d+$/.test(v)?Number(v):NaN))].sort((a,b)=>a-b);
  function parseTags(value) {
    const seen=new Set();
    return String(value || '').split(/[,、\n\r]+/).map(t=>t.normalize('NFKC').trim().replace(/\s+/g,' ')).filter(t=>{
      const key=tagKey(t);if(!key || seen.has(key))return false;seen.add(key);return true;
    });
  }
  function relatedPolicies(policy, policies) {
    const keys=new Set((policy.tags || []).map(tagKey));
    return policies.filter(p=>p.id!==policy.id && (p.tags || []).some(t=>keys.has(tagKey(t))));
  }
  function policyChecks(p, catalog) {
    const totals = calc([p], catalog).total,
      costed = !isUncosted(p);
    return {
      cost: costed,
      funding:
        costed &&
        totals.unknown === 0 &&
        totals.gap === 0 &&
        totals.over === 0 &&
        (totals.increase === 0 || !!p.fundingNote.trim()),
      kpi: !!p.kpi.trim() && !!p.deadline,
      authority: p.authority !== "未確認",
      rationale: !!p.rationale.trim(),
      risk: !!p.risks.trim(),
    };
  }
  function validDeadline(value) {
    if(value === "") return true;
    if(typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000')) return false;
    const d=new Date(value+'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===value;
  }
  function allocateTermTotal(total) {
    if(!Number.isSafeInteger(total)||total<0||total>MAX*4)throw Error('任期総額は0〜4兆円の整数（円単位）で入力してください。');
    return Array.from({length:4},(_,i)=>Math.floor(total/4)+(i<total%4?1:0));
  }
  function missingPolicyFields(p,catalog) {
    const checks=policyChecks(p,catalog),meta=[],budget=[],outcomes=[],basic=[];
    if(!p.rationale.trim())basic.push('目的・解決したい課題');
    if(!p.area.trim())meta.push('対象地域');if(!p.target.trim())meta.push('対象者');
    if(!checks.cost)budget.push('事業費（積算）');
    if(!checks.funding)budget.push('追加財源の割り当て・根拠');
    if(!p.kpi.trim())outcomes.push('成果指標・確認方法');
    if(!p.deadline || !validDeadline(p.deadline))outcomes.push('成果を確認する期限');
    if(!checks.authority)outcomes.push('実施に必要な権限・手続');
    if(!checks.risk)outcomes.push('前提条件・リスク・任期後の負担');
    return {meta,budget,outcomes,basic,important:[...basic,...budget,...outcomes]};
  }
  function validateImport(input, catalog, hash) {
    if(input?.applicationEdition?.code && input.applicationEdition.code!==municipality.editionCode)throw Error('対象議会の版が異なります。'+municipality.editionCode+'のバックアップを選んでください。');
    const fail = (m) => {
      throw Error(m);
    };
    const text = (v, max = 2000) =>
      typeof v === "string" && v.length <= max
        ? v
        : fail("文字列の形式・長さが不正です。");
    const id = (v) =>
      /^[a-zA-Z0-9_-]{1,90}$/.test(text(v, 90)) ? v : fail("IDが不正です。");
    const integer = (v, min, max) =>
      Number.isSafeInteger(v) && v >= min && v <= max
        ? v
        : fail("数値の形式・範囲が不正です。");
    if (
      input?.format !== "manifelator-backup" ||
      ![1, 2].includes(input?.schemaVersion) ||
      input?.datasetHash !== hash
    )
      fail("この版のバックアップではないか、参照データの版が異なります。");
    const src = input.workspace;
    if (
      !src ||
      ![1, 2].includes(src.schemaVersion) ||
      !Array.isArray(src.policies) ||
      src.policies.length > 200
    )
      fail("政策データの形式または件数が不正です。");
    const s = fresh();
    s.id = id(src.id);
    s.createdAt = text(src.createdAt, 50);
    s.updatedAt = text(src.updatedAt, 50);
    s.revision = integer(src.revision, 0, 1000000);
    s.profile = {
      name: text(src.profile?.name, 100),
      title: "",
      vision: text(src.profile?.vision, 5000),
      electionName: text(src.profile?.electionName ?? "", 200),
      electoralDistrict: text(src.profile?.electoralDistrict ?? "", 200),
      affiliation: text(src.profile?.affiliation ?? "", 200),
      startYear: integer(src.profile?.startYear, 2026, 2100),
    };
    s.profile.title = manifestTitle(s.profile);
    if (src.outputOptions !== undefined && (
      !src.outputOptions || typeof src.outputOptions !== "object" || Array.isArray(src.outputOptions) ||
      (src.outputOptions.showBudget !== undefined && typeof src.outputOptions.showBudget !== "boolean") || (src.outputOptions.showMap !== undefined && typeof src.outputOptions.showMap !== "boolean")
    )) fail("予算の出力設定が不正です。");
    const visuals=src.outputOptions?.visualizations;
    if(visuals!==undefined && (!visuals || typeof visuals!=='object' || Array.isArray(visuals) || Object.entries(visuals).some(([k,v])=>!VISUALIZATION_KEYS.includes(k) || typeof v!=='boolean'))) fail('可視化の出力設定が不正です。');
    s.outputOptions = { showMap: src.outputOptions?.showMap === true, showBudget: src.outputOptions?.showBudget !== false, visualizations:Object.fromEntries(VISUALIZATION_KEYS.map(k=>[k,!!visuals && Object.hasOwn(visuals,k) && visuals[k]===true])) };
    if (!Object.hasOwn(LICENSES, src.license)) fail("ライセンスが不正です。");
    s.license = src.license;
    s.policies = src.policies.map((p) => {
      const q = newPolicy();
      q.id = id(p.id);
      q.officialId = p.officialId === null ? null : id(p.officialId);
      if (q.officialId && !catalog.some((x) => x.id === q.officialId))
        fail("参照先の公式事業がありません。");
      q.documentSources = (root.ManifelatorDocumentImport || (typeof require === "function" ? require("./document-import.js") : null)).cleanSources(p.documentSources ?? []);
      q.snsSource = p.snsSource == null ? null : (root.ManifelatorSNS || (typeof require === "function" ? require("./sns.js") : null)).cleanTheme(p.snsSource);
      q.category = integer(p.category, 1, 99);
      if (!CATEGORIES[q.category]) fail("政策分野が不正です。");
      if (
        q.officialId &&
        catalog.find((x) => x.id === q.officialId).category !== q.category
      )
        fail("公式分類が一致しません。");
      q.action = text(p.action, 20);
      if (!ACTIONS[q.action]) fail("政策方針が不正です。");
      for (const key of [
        "title",
        "area",
        "target",
        "rationale",
        "kpi",
        "deadline",
        "authority",
        "fundingNote",
        "risks",
        "evidenceUrl",
      ])
        q[key] = text(
          key === "evidenceUrl" ? p[key] || "" : p[key],
          key === "title" ? 200 : 3000,
        );
      const importedUrls =
        Array.isArray(p.evidenceUrls) && p.evidenceUrls.some(Boolean)
          ? p.evidenceUrls
          : [q.evidenceUrl];
      if (importedUrls.length > 3) fail("公開ソースURLは3件までです。");
      q.evidenceUrls = importedUrls.map((url) => text(url || "", 2000));
      while (q.evidenceUrls.length < 3) q.evidenceUrls.push("");
      q.evidenceUrl = q.evidenceUrls.find(Boolean) || "";
      if(p.tags !== undefined && (!Array.isArray(p.tags) || p.tags.length > 12 || p.tags.some(t=>typeof t !== 'string' || !t.trim() || t.length > 40 || /[,、\n\r]/.test(t))))fail("タグの形式・件数が不正です。");
      q.tags = parseTags((p.tags || []).join(','));
      if(p.referencePages !== undefined && (!Array.isArray(p.referencePages) || p.referencePages.length>10 || p.referencePages.some(n=>!Number.isInteger(n) || n<1 || n>60)))fail("参考ページの形式・範囲が不正です。");
      q.referencePages = [...new Set(p.referencePages || [])].sort((a,b)=>a-b);
      q.geography = (root.ManifelatorGeography || require("./geography.js")).clean(p.geography);
      if(p.mapInManifest!==undefined && typeof p.mapInManifest!=="boolean")fail("地図の掲載設定が不正です。");
      q.mapInManifest=p.mapInManifest!==false;
      q.serviceRecordId=p.serviceRecordId===undefined?"":text(p.serviceRecordId,100);
      if(q.serviceRecordId&&!/^[a-zA-Z0-9_-]+$/.test(q.serviceRecordId))fail("サービスの政策IDが不正です。");
      if (!AUTHORITIES.includes(q.authority)) fail("権限分類が不正です。");
      q.budget = p.budget === null ? null : integer(p.budget, 0, MAX);
      q.scheduleType =
        src.schemaVersion === 1
          ? integer(p.years, 1, 4) === 1
            ? "single"
            : "recurring"
          : text(p.scheduleType, 20);
      if (!Object.hasOwn(SCHEDULES, q.scheduleType))
        fail("予算計上方法が不正です。");
      q.annualBudgets =
        src.schemaVersion === 1
          ? [null, null, null, null]
          : Array.isArray(p.annualBudgets) && p.annualBudgets.length === 4
            ? p.annualBudgets.map((value) =>
                value === null ? null : integer(value, 0, MAX),
              )
            : fail("年度別事業費の形式が不正です。");
      q.start = integer(p.start, 1, 4);
      q.years = integer(p.years, 1, 4);
      if (q.scheduleType === "single") q.years = 1;
      if (["phased", "undecided"].includes(q.scheduleType)) q.budget = null;
      q.createdAt = text(p.createdAt, 50);
      q.updatedAt = text(p.updatedAt, 50);
      for (const k of Object.keys(FUNDS))
        q.funding[k] = integer(p.funding?.[k], 0, MAX);
      if (!Array.isArray(p.comments) || p.comments.length > 100)
        fail("コメント数が上限を超えています。");
      q.comments = p.comments.map((c) => ({
        id: id(c.id),
        author: text(c.author, 80),
        body: text(c.body, 3000),
        response: text(c.response, 3000),
        status: ["未回答", "採用", "一部採用", "検討中", "不採用"].includes(
          c.status,
        )
          ? c.status
          : fail("コメント状態が不正です。"),
        createdAt: text(c.createdAt, 50),
      }));
      return q;
    });
    if (new Set(s.policies.map((p) => p.id)).size !== s.policies.length)
      fail("政策IDが重複しています。");
    for (const p of s.policies) {
      const e = validatePolicy(p, s, catalog);
      if (e) fail(e);
    }
    if(src.simulations !== undefined && (!Array.isArray(src.simulations)||src.simulations.length>20))fail("政策の試算は20件までです。");
    s.simulations=(src.simulations||[]).map(v=>{
      if(!v||!['trial','adopted'].includes(v.status))fail('試算の状態が不正です。');
      const cleanPolicy=p=>validateImport({format:'manifelator-backup',schemaVersion:2,datasetHash:hash,workspace:{...fresh(),profile:s.profile,policies:[p],simulations:[]}},catalog,hash).policies[0];
      const baseline=cleanPolicy(v.baseline),draft=cleanPolicy(v.draft);
      const policyId=id(v.policyId);if(baseline.id!==policyId||draft.id!==policyId||baseline.officialId!==draft.officialId)fail('試算と原案の参照関係が不正です。');
      const label=text(v.label,100).trim(),reason=text(v.reason,2000).trim();if(!label||!reason)fail('試算名と条件・変更理由を入力してください。');
      return {id:id(v.id),policyId,label,reason,at:text(v.at,50),updatedAt:text(v.updatedAt,50),startYear:integer(v.startYear,2026,2100),baseline,draft,status:v.status,adoptedAt:text(v.adoptedAt,50)};
    });
    if(new Set(s.simulations.map(v=>v.id)).size!==s.simulations.length)fail('試算IDが重複しています。');
    if (!Array.isArray(src.requests) || src.requests.length > 100)
      fail("提案の形式・件数が不正です。");
    s.requests = src.requests.map((r) => ({
      id: id(r.id),
      title: text(r.title, 200),
      category: r.category === "手動登録した意見" ? "手動登録した意見" : "自分の提案（下書き）",
      detail: text(r.detail, 3000),
      criterion: text(r.criterion, 3000),
      receiptId:text(r.receiptId||"",100),receivedAt:text(r.receivedAt||"",50),channel:text(r.channel||"",100),
      origin: r.category === "手動登録した意見" ? "政策作成者による手動登録（端末内・未公開）" : "この端末の提案の下書き（未送信・未公開）",
    }));
    const reqs = [...REQUESTS, ...s.requests];
    if (s.requests.some((r) => !r.title.trim()))
      fail("提案のタイトルを入力してください。");
    if (new Set(reqs.map((r) => r.id)).size !== reqs.length)
      fail("提案IDが重複しています。");
    if (
      !src.responses ||
      typeof src.responses !== "object" ||
      Array.isArray(src.responses)
    )
      fail("回答形式が不正です。");
    for (const r of reqs) {
      const a = src.responses[r.id];
      if (!a) continue;
      if (
        !STANCES.includes(a.stance) ||
        !Array.isArray(a.policyIds) ||
        a.policyIds.length > 200
      )
        fail("回答形式が不正です。");
      s.responses[r.id] = {
        workflow:["未読","確認中","回答下書き","完了"].includes(a.workflow)?a.workflow:"未読",deliveredAt:text(a.deliveredAt||"",50),
        stance: a.stance,
        reason: text(a.reason, 3000),
        policyIds: [...new Set(a.policyIds.map(id))],
      };
      if (
        s.responses[r.id].policyIds.some(
          (x) => !s.policies.some((p) => p.id === x),
        )
      )
        fail("回答の関連政策がありません。");
    }
    if (!Array.isArray(src.history) || src.history.length > 200)
      fail("履歴が不正です。");
    s.history = src.history.map((h) => ({
      at: text(h.at, 50),
      message: text(h.message, 500),
    }));
    if (!Array.isArray(src.snapshots) || src.snapshots.length > 20)
      fail("保存版が不正です。");
    s.snapshots = src.snapshots.map((v) => {
      const clean = validateImport(
        {
          format: "manifelator-backup",
          schemaVersion: v.workspace?.schemaVersion || input.schemaVersion,
          datasetHash: hash,
          workspace: { ...v.workspace, history: [], snapshots: [] },
        },
        catalog,
        hash,
      );
      return {
        id: id(v.id),
        at: text(v.at, 50),
        label: text(v.label, 100),
        workspace: { ...clean, history: [], snapshots: [] },
      };
    });
    return s;
  }
  const csvCell = (v) =>
    '"' +
    String(
      typeof v === "string" && /^[\s]*[=+\-@]/.test(v) ? "'" + v : (v ?? ""),
    ).replaceAll('"', '""') +
    '"';
  root.ManifelatorModel = {
    VISUALIZATION_KEYS,
    CATEGORIES,
    ACTIONS,
    SCHEDULES,
    FUNDS,
    AUTHORITIES,
    STANCES,
    LICENSES,
    REQUESTS,
    MAX,
    uid,
    date,
    manifestTitle,
    evidenceUrls,
    tagKey,
    parseTags,
    parseReferencePages,
    relatedPolicies,
    fresh,
    newPolicy,
    base,
    delta,
    fundingTotal,
    yearAmount,
    yearAmounts,
    activeYearCount,
    periodTotal,
    referencePeriodTotal,
    periodDelta,
    fundingPeriodTotal,
    isUncosted,
    calc,
    money,
    compact,
    validatePolicy,
    validDeadline, allocateTermTotal, missingPolicyFields,
    policyChecks,
    validateImport,
    csvCell,
  };
  if (typeof module !== "undefined") module.exports = root.ManifelatorModel;
})(typeof window !== "undefined" ? window : globalThis);
