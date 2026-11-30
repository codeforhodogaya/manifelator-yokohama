// Pin PDF/CSV correspondence only when a complete title and its FY2026 amount
// occur together in one table row on one page. Wrapped/ambiguous names stay unmapped.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
const input=process.argv[2];if(!input)throw Error('Pass the downloaded official PDF path.');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'dist/data/catalog.json'),'utf8'));
const pages=execFileSync('pdftotext',['-layout',input,'-'],{encoding:'utf8',maxBuffer:8*1024*1024}).split('\f');
if(!pages.at(-1).trim())pages.pop();
if(pages.length!==62)throw Error('PDF page structure changed. Review manually before updating.');
const normalize=s=>s.normalize('NFKC');
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const mappings={};
for(const p of catalog.projects){
  const title=Array.from(normalize(p.title)).map(escape).join('\\s*');
  const amount=p.budget/1e6;
  const amounts=amount===0?'(?:0|-)':escape(new Intl.NumberFormat('en-US',{maximumFractionDigits:9}).format(amount));
  const row=new RegExp('^\\s*(?:新規|拡充|継続)(?:・(?:新規|拡充|継続))*\\s+'+title+'\\s+'+amounts+'\\s+');
  const matches=[];
  pages.forEach((text,i)=>{
    if(i<2)return;
    const printed=i-1,lines=text.split('\n');
    if(!lines.some(line=>line.trim()===String(printed)))throw Error('Printed page numbering changed.');
    if(lines.some(line=>row.test(normalize(line))))matches.push(printed);
  });
  if(matches.length===1)mappings[p.id]=matches[0];
}
const data={sourceId:'yokohama-r8-major-projects',title:catalog.metadata.title,url:catalog.metadata.pdf,
  catalogHash:catalog.metadata.sha256,pdfHash:crypto.createHash('sha256').update(fs.readFileSync(input)).digest('hex'),
  checkedAt:new Date().toISOString(),pdfPages:62,printedPages:60,pdfPageOffset:2,
  matchMethod:'single table row: complete normalized title and FY2026 amount, unique PDF page',mappings};
fs.writeFileSync(path.join(root,'dist/budget-pages.js'),`/* Pinned official PDF page index. Not a policy endorsement. */\n(function(root){root.ManifelatorBudgetPages=${JSON.stringify(data)};if(typeof module!=='undefined')module.exports=root.ManifelatorBudgetPages;})(typeof window!=='undefined'?window:globalThis);\n`);
console.log(JSON.stringify({mapped:Object.keys(mappings).length,total:catalog.projects.length,pdfPages:62,printedPages:60}));
