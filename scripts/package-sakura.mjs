import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, "..");
// Publication view excludes deferred commercial explanations; source documents retain the plan.
const paidVisible = fs.readFileSync(path.join(root,"dist/app.js"),"utf8").includes("const paidServiceVisible = true;");
function publicDoc(text) {
 if(paidVisible)return text;
 let skippedLevel=0;
 return text.split("\n").filter(line=>{
  const heading=line.match(/^(#{1,6}) /);
  if(heading && skippedLevel && heading[1].length<=skippedLevel)skippedLevel=0;
  if(heading && !line.includes("GitHub") && /有料|認証|申請|サービス説明|0\.26\.[45]/.test(line)){skippedLevel=heading[1].length;return false;}
  return !skippedLevel && !/有料|月額|課金|Stripe|サブスク|オープンバッジ|AI OF STACUL|分析・認証|申請資料|認証発行/.test(line);
 }).join("\n");
}
for (const name of ["README.md", "QA.md", "AUDIT.md", "MANUAL.md"])
 fs.writeFileSync(path.join(root,"dist",name),publicDoc(fs.readFileSync(path.join(root,name),"utf8")));
fs.copyFileSync(path.join(root,"worker/sparql-bundle.mjs.LEGAL.txt"),path.join(root,"dist/sparql-notices.txt"));
const target = path.join(root, "dist/downloads/manifelator-sakura.zip");
fs.mkdirSync(path.dirname(target), { recursive: true });
// Package a fixed allowlist; no credentials, git internals, private data, or recursive ZIP inclusion.
const files = [
  "README.md",
  "REFRESH.md",
  "QA.md",
  "AUDIT.md",
  "MANUAL.md",
  "package.json",
  "dist/workflow-ui.js",
  "dist/workspace-care.js",
  "tests/workspace-care.test.cjs",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "scripts/build-import-assets.mjs",
  "dist/import-reader.js",
  "dist/import-workspace.js",
  "worker/import-source.mjs",
  "tests/import-source.test.mjs",
  "tests/import-worker.test.mjs",
  "tests/import-reader.test.cjs",
  "tests/import-engines.test.mjs",
  "scripts/import-data.mjs",
  "scripts/map-budget-pages.mjs",
  "scripts/package-sakura.mjs",
  "scripts/create-beginner-guide.py",
  "scripts/tutorial-lessons.json",
  "scripts/render-tutorials.py",
  "tests/model.test.cjs",
  "tests/dom.test.cjs",
  "tests/document-import.test.cjs",
  "tests/activity.test.cjs",
  "tests/simulations.test.cjs",
  "tests/activity-server.test.mjs",
  "tests/dialogue-server.test.mjs",
  "tests/dialogue-dom.test.cjs",
  "db/schema.ts",
  "drizzle.config.ts",
  "worker/index.mjs",
  "worker/dialogue.mjs",
  "worker/github.mjs",
  "dist/github-publication.js",
  "GITHUB_SETUP.md",
  ".env.example",
  "tests/github-server.test.mjs",
  "tests/github-dom.test.cjs",
  "tests/lod-package.test.cjs",
  "tests/validate-lod.py",
  "scripts/build-activity.mjs",
  "scripts/build-sparql.mjs",
  "dist/index.html",
  "dist/styles.css",
  "dist/screen-guide/index.html",
  "dist/screen-guide/styles.css",
  "dist/screen-guide/guide.js",
  "dist/app.js",
  "dist/manifest-ai.js",
  "tests/manifest-ai.test.cjs",
  "dist/blocks.js",
  "dist/geography.js",
  "dist/policy-map.js",
  "dist/maps/index.html",
  "dist/maps/maps.js",
  "dist/vendor/leaflet/leaflet.js",
  "dist/vendor/leaflet/leaflet.css",
  "dist/vendor/leaflet/LICENSE",
  "tests/geography.test.cjs",
  "tests/geography-dom.test.cjs",
  "dist/registry-model.js",
  "dist/registry.js",
  "dist/citizens/index.html",
  "dist/manifestos/vocab.html",
  "dist/citizens/citizens.js",
  "worker/registry.mjs",
  "worker/map-submissions.mjs",
  "worker/sparql-source.mjs",
  "worker/sparql-bundle.mjs",
  "worker/sparql-bundle.mjs.LEGAL.txt",
  "dist/sparql-notices.txt",
  "tests/registry.test.cjs",
  "tests/registry-server.test.mjs",
  "tests/worker-runtime.test.mjs",
  "tests/registry-dom.test.cjs",
  "dist/version.json",
  "dist/open-data.js",
  "dist/LICENSE",
  "LICENSE",
  "scripts/build-open-data.mjs",
  "dist/municipality.js",
  "MUNICIPALITY_ADAPTER.md",
  "tests/municipality.test.cjs",
  "dist/model.js",
  "dist/visualizations.js",
  "dist/knowledge.js",
  "dist/knowledge.css",
  "tests/knowledge.test.cjs",
  "tests/knowledge-dom.test.cjs",
  "dist/sns.js",
  "dist/document-import.js",
  "dist/activity.js",
  "dist/dialogue.js",
  "dist/simulations.js",
  "dist/output.js",
  "dist/budget-pages.js",
  "dist/data.js",
  "dist/data/catalog.json",
  "dist/data/official-source.csv",
  "dist/README.md",
  "dist/QA.md",
  "dist/AUDIT.md",
  "dist/MANUAL.md",
  "dist/downloads/manifelator-first-steps.pdf",
  "dist/downloads/NotoSansJP-OFL.txt",
];
fs.copyFileSync(path.join(root,"REFRESH.md"),path.join(root,"dist/REFRESH.md"));
files.push("dist/REFRESH.md");
for(const name of fs.readdirSync(path.join(root,"dist/vendor/import"),{recursive:true})){const relative=path.join("dist/vendor/import",name);if(fs.statSync(path.join(root,relative)).isFile())files.push(relative);}
for(const name of fs.readdirSync(path.join(root,"dist/open-data"),{recursive:true})){const relative=path.join("dist/open-data",name);if(fs.statSync(path.join(root,relative)).isFile())files.push(relative);}
for (const name of fs.readdirSync(path.join(root,"drizzle"))) if(name.endsWith(".sql"))files.push("drizzle/"+name);
for (const name of fs.readdirSync(path.join(root,"dist/videos")).filter(name=>name.endsWith(".jpg") && (paidVisible || name!=="open-manifest-certification.jpg"))) files.push("dist/videos/"+name);
execFileSync(
  "python3",
  [
    "-c",
    'import json,sys,zipfile,pathlib\nr=pathlib.Path(sys.argv[1]); t=pathlib.Path(sys.argv[2]); files=json.loads(sys.argv[3])\nwith zipfile.ZipFile(t,"w",zipfile.ZIP_DEFLATED) as z:\n for f in files:\n  p=r/f\n  if f=="dist/index.html": z.writestr("manifelator/"+f,p.read_text().replace(\'<html lang="ja">\',\'<html lang="ja" data-packaged="true">\'))\n  elif f in ("README.md","MANUAL.md","QA.md","AUDIT.md"): z.writestr("manifelator/"+f,(r/"dist"/f).read_text())\n  elif p.exists(): z.write(p,"manifelator/"+f)\nwith zipfile.ZipFile(t) as z:\n assert z.testzip() is None\n print(str(t)+" — "+str(len(z.namelist()))+" files")',
    root,
    target,
    JSON.stringify(files),
  ],
  { stdio: "inherit" },
);
