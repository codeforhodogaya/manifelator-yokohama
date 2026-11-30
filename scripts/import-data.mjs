import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
await import('../dist/municipality.js');
const profile=globalThis.ManifelatorMunicipality.current;
if(profile.id!=='yokohama'||profile.fiscalYear!==2026)throw Error('This CSV adapter supports only Yokohama FY2026. Provide a reviewed adapter for other datasets.');
const url=profile.sourceURL;
const raw = execFileSync(
  "curl",
  ["-fLsS", "--retry", "2", "--max-time", "45", url],
  { maxBuffer: 10 * 1024 * 1024 },
);
const source = new TextDecoder("shift_jis", { fatal: true }).decode(raw);
function csv(s) {
  const out = [];
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if (quoted && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" && !quoted) {
      row.push(cell.replace(/\r$/, ""));
      if (row.some(Boolean)) out.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ""));
    out.push(row);
  }
  if (quoted) throw Error("Unclosed CSV quote");
  return out;
}
const rows = csv(source),
  header = rows.shift();
if (
  header[6] !== "事業名" ||
  header[9] !== "８年度予算額" ||
  header[11] !== "７年度予算額"
)
  throw Error("Source schema changed. Manual review required.");
const number = (s) => {
  if (!s.trim() || s === "-" || s === "―") return null;
  const n = Number(s.replaceAll(",", ""));
  if (!Number.isFinite(n)) throw Error("Invalid budget " + s);
  return Math.round(n * 1000000);
};
const projects = rows.map((r, i) => ({
  id:
    "yk26-" +
    createHash("sha256")
      .update([r[1], r[3], r[5], r[6]].join("|"))
      .digest("hex")
      .slice(0, 14),
  sourceRow: i + 2,
  theme: r[0],
  category: Number(r[1]),
  categoryName: r[2],
  measure: r[3],
  measureName: r[4],
  department: r[5],
  title: r[6],
  status: r[7],
  budget: number(r[9]),
  previous: number(r[11]),
  withSupplement: number(r[8]),
  previousWithSupplement: number(r[10]),
  officialChange: number(r[13]),
}));
if (
  projects.length < 300 ||
  new Set(projects.map((p) => p.id)).size !== projects.length
)
  throw Error("Count or identity mismatch");
const metadata = {
  publisher: "横浜市 財政局",
  title: "令和8年度予算 資料編（主要事業一覧）",
  fiscalYear: 2026,
  retrievedAt: new Date().toISOString(),
  url,
  page: "https://www.city.yokohama.lg.jp/city-info/zaisei/jokyo/yosan/r8/r8yosan.html",
  dataset: "https://data.city.yokohama.lg.jp/dataset/zaisei_r8yosan",
  pdf: "https://www.city.yokohama.lg.jp/city-info/zaisei/jokyo/yosan/r8/r8yosan.files/R8yosan-shuyou.pdf",
  sourceEncoding: "CP932",
  sourceUnit: "百万円",
  normalizedUnit: "JPY",
  sha256: createHash("sha256").update(raw).digest("hex"),
  license: "横浜市の利用条件に従い出典表示。予算データセットはCC BY。",
  count: projects.length,
  notes: [
    "主要事業一覧であり横浜市の全予算ではありません。複数会計や包含関係があるため、市の総予算として合算しません。",
    "budget は CSV の「８年度予算額」列。withSupplement は「８年度予算額（補正額含む）」列。全ての最新補正を累積した現在額とみなしません。",
    "公式の百万円表示を円に換算。原資料の丸めにより公式増減と差額が一致しない場合があります。",
    "IDはアプリ独自IDであり、市が付与した永続的な事業IDではありません。",
  ],
};
fs.mkdirSync(path.join(root, "dist/data"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/data/official-source.csv"), raw);
fs.writeFileSync(
  path.join(root, "dist/data/catalog.json"),
  JSON.stringify({ metadata, projects }, null, 2),
);
fs.writeFileSync(
  path.join(root, "dist/data.js"),
  "window.MANIFELATOR_DATA = " +
    JSON.stringify({ metadata, projects }).replaceAll("<", "\\u003c") +
    ";\n",
);
console.log(
  JSON.stringify(
    {
      count: projects.length,
      categories: [...new Set(projects.map((p) => p.category))],
      sha256: metadata.sha256,
      example: projects[0],
    },
    null,
    2,
  ),
);
