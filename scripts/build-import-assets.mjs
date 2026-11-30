import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'dist/vendor/import');
fs.mkdirSync(out,{recursive:true});
const dir=name=>path.dirname(require.resolve(name+'/package.json'));
const copy=(from,to)=>{fs.mkdirSync(path.dirname(to),{recursive:true});fs.cpSync(from,to,{recursive:true});};
const pdf=dir('pdfjs-dist'),tess=dir('tesseract.js'),core=path.dirname(createRequire(path.join(tess,'package.json')).resolve('tesseract.js-core/package.json')),mammoth=dir('mammoth');
for(const n of ['pdf.mjs','pdf.worker.mjs'])copy(path.join(pdf,'legacy/build',n),path.join(out,n));
for(const [a,b]of [['cmaps','cmaps'],['standard_fonts','standard_fonts'],['wasm','pdf-wasm']])copy(path.join(pdf,a),path.join(out,b));
for(const n of ['tesseract.min.js','worker.min.js','tesseract.min.js.LICENSE.txt','worker.min.js.LICENSE.txt'])copy(path.join(tess,'dist',n),path.join(out,n));
for(const n of fs.readdirSync(core).filter(n=>n.includes('-lstm.wasm')))copy(path.join(core,n),path.join(out,'core',n));
for(const code of ['jpn','eng'])copy(path.join(dir('@tesseract.js-data/'+code),'4.0.0_best_int',code+'.traineddata.gz'),path.join(out,'lang',code+'.traineddata.gz'));
copy(path.join(mammoth,'mammoth.browser.min.js'),path.join(out,'mammoth.browser.min.js'));
let notices='Manifelator local document readers. Files are processed on the visitor device; no external OCR API.\n\n';
for(const base of [pdf,tess,core,mammoth,dir('@tesseract.js-data/jpn'),dir('@tesseract.js-data/eng')]){const p=JSON.parse(fs.readFileSync(path.join(base,'package.json')));notices+=p.name+' '+p.version+' / '+JSON.stringify(p.license)+'\n';for(const n of fs.readdirSync(base).filter(n=>/^licen[cs]e(?:\..*)?$/i.test(n)))if(fs.statSync(path.join(base,n)).isFile())notices+=fs.readFileSync(path.join(base,n),'utf8')+'\n';}
fs.writeFileSync(path.join(out,'NOTICES.txt'),notices);
console.log('Prepared same-origin PDF, Word and Japanese/English OCR assets');
