import fs from 'node:fs';import path from 'node:path';import {JSDOM} from 'jsdom';
const site=path.resolve('_site'),base=new URL(process.argv[2]||'http://127.0.0.1:4173/manifelator-yokohama/');
if(!base.pathname.endsWith('/manifelator-yokohama/'))throw Error('Run under the actual subpath');
const files=JSON.parse(fs.readFileSync('pages-reports/files.json')),requests=[],refs=[],bad=[],dynamicFixtures=[];
let cursor=0;await Promise.all(Array.from({length:12},async()=>{while(cursor<files.length){const f=files[cursor++],u=new URL(f.path,base);const r=await fetch(u,{method:'HEAD',redirect:'manual'});requests.push({path:f.path,status:r.status});if(r.status!==200)bad.push({path:f.path,status:r.status});}}));
function inspect(file,raw,required){if(!raw||/^(?:#|data:|blob:|mailto:|javascript:)/.test(raw))return;const url=new URL(raw,new URL(file,base));
 if(url.hostname==='codeforhodogaya.github.io'&&url.pathname.startsWith(base.pathname)){url.host=base.host;url.protocol=base.protocol;} // identity URL's local counterpart, not production verification
 if(url.origin!==base.origin)return;
 const ok=url.pathname.startsWith(base.pathname);let p=ok?path.join(site,decodeURIComponent(url.pathname.slice(base.pathname.length))):null;if(p&&fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
 const exists=!!p&&fs.existsSync(p);refs.push({file,raw,resolved:url.href,required,underBase:ok,exists});if(required&&!exists)bad.push({file,raw,reason:ok?'missing':'wrong-root'});
}
for(const f of files){const p=path.join(site,f.path);if(f.path.endsWith('.html')){const d=new JSDOM(fs.readFileSync(p,'utf8')).window.document;for(const el of d.querySelectorAll('[href],[src],[poster]'))for(const a of ['href','src','poster'])if(el.hasAttribute(a))inspect(f.path,el.getAttribute(a),['SCRIPT','IMG','SOURCE','VIDEO'].includes(el.tagName)||el.tagName==='LINK'&&el.rel==='stylesheet');}
 if(f.path.endsWith('.css'))for(const m of fs.readFileSync(p,'utf8').matchAll(/url\(\s*['"]?([^'"\)]+)['"]?\s*\)/g))inspect(f.path,m[1],true);
}
for(const name of ['standard_fonts/FoxitFixed.pfb','standard_fonts/LICENSE_FOXIT','pdf-wasm/LICENSE_JBIG2','lang/jpn.traineddata.gz','lang/eng.traineddata.gz','core/tesseract-core-lstm.wasm','core/tesseract-core-simd-lstm.wasm','pdf.worker.mjs']){
 const url=new URL('vendor/import/'+name,base),r=await fetch(url,{method:'HEAD'});dynamicFixtures.push({name,status:r.status});if(r.status!==200)bad.push({name,status:r.status});
}
const oldZip=refs.filter(x=>x.raw.includes('manifelator-sakura.zip'));
const unknown=await fetch(new URL('manifestos/id/policy/not-published',base),{method:'HEAD',redirect:'manual'});
const result={mode:'local HTTP under subpath; canonical URI counterparts only',filesChecked:requests.length,assetAndLinkReferences:refs.length,requiredReferences:refs.filter(x=>x.required).length,failures:bad,oldZipLinks:oldZip,unknownPolicyStatus:unknown.status,dynamicFixtures,requests,refs};
fs.writeFileSync('pages-reports/subpath-http.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,requests:undefined,refs:undefined}));
if(bad.length||oldZip.length||unknown.status!==404)process.exitCode=1;
