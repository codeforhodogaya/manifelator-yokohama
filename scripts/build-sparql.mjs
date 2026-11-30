import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'worker/sparql-bundle.mjs');
const result=await build({entryPoints:[path.join(root,'worker/sparql-source.mjs')],bundle:true,platform:'browser',format:'esm',target:'es2022',minify:true,define:{global:'globalThis',self:'globalThis',window:'globalThis'},outfile:out,metafile:true,legalComments:'external'});
const packages=new Map();
for(const name of Object.keys(result.metafile.inputs)){let dir=path.dirname(path.resolve(root,name));while(dir.startsWith(root)&&dir!==root){const file=path.join(dir,'package.json');if(fs.existsSync(file)){const p=JSON.parse(fs.readFileSync(file,'utf8'));if(p.name&&name.includes('node_modules'))packages.set(p.name,{dir,p});break;}dir=path.dirname(dir);}}
let notices='Manifelator SPARQL engine: bundled third-party notices\n\n';
for(const [name,{dir,p}]of [...packages].sort()){notices+=`${name} ${p.version}\nLicense: ${typeof p.license==='string'?p.license:JSON.stringify(p.license)}\n`;for(const f of fs.readdirSync(dir).filter(f=>/^licen[cs]e(?:\..*)?$/i.test(f))){const file=path.join(dir,f);if(fs.statSync(file).isFile())notices+=fs.readFileSync(file,'utf8')+'\n';}notices+='\n';}
fs.writeFileSync(out+'.LEGAL.txt',notices);
console.log('Built browser-compatible, read-only SPARQL engine and '+packages.size+' dependency notices');
