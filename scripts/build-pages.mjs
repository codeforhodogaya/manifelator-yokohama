// Merged from preparation-kit extraction and phase1 static adaptation.
// Preserve baseline scan semantics, file hashes, source immutability and the evidence-based release gate.
// Static candidate extraction; source files are never rewritten here. Node >=22.
import {readReleaseRecord} from './release-gate.mjs';
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const root=process.cwd(),source=path.join(root,'dist'),out=path.join(root,'_site'),reports=path.join(root,'pages-reports');
if(Number(process.versions.node.split('.')[0])<22)throw Error('Node >=22 is required');
const cfg=JSON.parse(fs.readFileSync(path.join(source,'version.json'))),pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json')));
if(cfg.version!=='0.35.1-static.1'||pkg.version!==cfg.version||cfg.sourceVersion!=='0.35.0'||pkg.sourceVersion!==cfg.sourceVersion)throw Error('Unexpected static/source version');
const base='/manifelator-yokohama/',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const roots=new Set(['screen-guide','open-data','data','vendor','videos','downloads','maps','citizens','manifestos','sparql-demo']);
const exts=new Set(['.html','.css','.js','.mjs','.json','.jsonld','.ttl','.csv','.tsv','.rq','.md','.txt','.svg','.png','.jpg','.jpeg','.webp','.gif','.ico','.pdf','.mp4','.webm','.woff','.woff2','.ttf','.otf','.pfb','.wasm','.gz','.bcmap']);
const excluded=new Set(['README.md','MANUAL.md','QA.md','REFRESH.md','AUDIT.md']); // preserved under source, not misleading Sites instructions in runtime
let gate;
try { gate=readReleaseRecord(root,cfg); } catch(error) { gate={releaseReady:false,acceptanceComplete:false,error:error.message}; }
const rows=[],issues=[],skipped=[];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});fs.mkdirSync(reports,{recursive:true});
function visit(dir,rel=''){for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
 const name=rel?rel+'/'+entry.name:entry.name,full=path.join(dir,entry.name);
 if(entry.isSymbolicLink())throw Error('Symlink rejected: '+name);
 if(entry.name.startsWith('.')||['client','server','node_modules'].includes(entry.name))continue;
 if(entry.isDirectory()){if(roots.has(name.split('/')[0]))visit(full,name);continue;}
 if(!entry.isFile())continue;
 const allowed=!excluded.has(name)&&(exts.has(path.extname(name).toLowerCase())||/^(?:LICEN[CS]E(?:_|\.|$)|NOTICE)/i.test(entry.name)||name==='open-data/source-tools.zip');
 if(!allowed){skipped.push(name);continue;}
 const bytes=fs.readFileSync(full),target=path.join(out,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);rows.push({path:name,bytes:bytes.length,sha256:hash(bytes)});
 if(/\.(html|css|js|mjs|json|jsonld|ttl|csv)$/.test(name))for(const [kind,re] of [['api-reference',/\/api\//],['old-site-reference',/manifelator-yokohama\.chobery\.chatgpt\.site/],['root-reference',/(?:href|src|action)=["']\/(?!\/)|(?:fetch\(|url\()["']?\/(?!\/)/]])if(re.test(bytes.toString('utf8')))issues.push({path:name,kind});
}}
visit(source);if(!rows.some(r=>r.path==='index.html'))throw Error('Missing index.html');fs.writeFileSync(path.join(out,'.nojekyll'),'');rows.push({path:'.nojekyll',bytes:0,sha256:hash('')});rows.sort((a,b)=>a.path.localeCompare(b.path));
const counts=list=>Object.fromEntries(['api-reference','root-reference','old-site-reference'].map(k=>[k,list.filter(x=>x.kind===k).length]));
const baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/READINESS.json')));
const report={sourceVersion:cfg.sourceVersion,version:cfg.version,basePath:base,files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),digest:hash(JSON.stringify(rows)),issues,issueCounts:counts(issues),releaseReady:gate.releaseReady,acceptanceComplete:false,releaseRecord:gate.record||null,pendingAcceptance:gate.pendingAcceptance||[],gateError:gate.error||null,note:'Same advisory regex and file×kind counting as baseline. Correct subpath-absolute references also match root-reference; provenance/migration records may legitimately match old-site-reference. Runtime and role checks are separate.'};
for(const [name,value]of [['files.json',rows],['readiness.json',report],['readiness-diff.json',{baseline:counts(baseline.issues),candidate:counts(issues),delta:Object.fromEntries(Object.keys(report.issueCounts).map(k=>[k,report.issueCounts[k]-counts(baseline.issues)[k]])),baselineFiles:baseline.files,candidateFiles:rows.length,unit:'file × kind; same original regex, not unresolved runtime failures'}],['extraction-exclusions.json',skipped]])fs.writeFileSync(path.join(reports,name),JSON.stringify(value,null,2)+'\n');
fs.writeFileSync(path.join(reports,'files.tsv'),'path\tbytes\tsha256\n'+rows.map(r=>[r.path,r.bytes,r.sha256].join('\t')).join('\n')+'\n');
console.log(JSON.stringify({files:report.files,bytes:report.bytes,issues:report.issueCounts,releaseReady:gate.releaseReady,acceptanceComplete:false}));
if(process.argv.includes('--release')&&!gate.releaseReady)throw Error(gate.error||'Release blocked: release record invalid');
