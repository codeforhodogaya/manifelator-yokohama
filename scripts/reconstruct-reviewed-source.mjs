// Reconstruct only the reviewed beta0.35.0 subset, without excluded hosting metadata/legacy ZIPs.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const target=path.resolve(process.argv[2]||'../reviewed-beta-0.35.0');
if(fs.existsSync(target))throw Error('Choose a new empty destination; nothing is overwritten');
const provenance=JSON.parse(fs.readFileSync('IMPORT-PROVENANCE.json'));
fs.mkdirSync(target,{recursive:true});let count=0;
for(const f of provenance.files){const saved=path.join('migration/reviewed-original-changes',f.source_path),source=fs.existsSync(saved)?saved:f.target_path,bytes=fs.readFileSync(source);if(crypto.createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('Original hash mismatch: '+f.source_path);const dest=path.join(target,f.source_path);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes);count++;}
console.log(JSON.stringify({files:count,sourceCommit:provenance.sourceCommit,destination:target,excluded:provenance.excluded,scope:'reviewed subset; not Git history or hosting identity'}));
