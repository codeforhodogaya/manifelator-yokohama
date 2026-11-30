// Verify the assembled overlay source package before doing any repository work.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const manifest=JSON.parse(fs.readFileSync('DELIVERY-INVENTORY.json'));const failures=[];
for(const f of manifest.files){if(!fs.existsSync(f.path)){failures.push({path:f.path,reason:'missing'});continue;}const bytes=fs.readFileSync(f.path);if(bytes.length!==f.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==f.sha256)failures.push({path:f.path,reason:'hash mismatch'});}
console.log(JSON.stringify({files:manifest.files.length,failures},null,2));if(failures.length)process.exitCode=1;
