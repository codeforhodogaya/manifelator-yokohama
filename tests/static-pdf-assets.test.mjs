import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),r=createRequire(require.resolve('pdfjs-dist/package.json')),canvas=r('@napi-rs/canvas');globalThis.DOMMatrix=canvas.DOMMatrix;globalThis.Path2D=canvas.Path2D;globalThis.ImageData=canvas.ImageData;
const lib=await import('../dist/vendor/import/pdf.mjs');
test('PDF Type1 standard font and packed Japanese CMap are actually consumed from extracted assets',async()=>{
 const seen={fonts:[],cmaps:[]};
 class Binary {constructor(options){Object.assign(this,options);} async fetch({kind,filename}){if(kind==='standardFontDataUrl')seen.fonts.push(filename);if(kind==='cMapUrl')seen.cmaps.push(filename);return new Uint8Array(fs.readFileSync(path.resolve(this[kind],filename)));}}
 for(const file of ['type1-courier.pdf','japanese-cmap.pdf']){const task=lib.getDocument({data:new Uint8Array(fs.readFileSync('tests/fixtures/'+file)),useSystemFonts:false,BinaryDataFactory:Binary,useWorkerFetch:false,standardFontDataUrl:path.resolve('_site/vendor/import/standard_fonts')+'/',cMapUrl:path.resolve('_site/vendor/import/cmaps')+'/',cMapPacked:true,isEvalSupported:false});try{const pdf=await task.promise,page=await pdf.getPage(1);await page.getOperatorList();const text=(await page.getTextContent()).items.map(x=>x.str).join('');assert(text.length>0);}finally{await task.destroy();}}
 assert(seen.fonts.includes('FoxitFixed.pfb'),JSON.stringify(seen));assert(seen.cmaps.length>0,JSON.stringify(seen));
 fs.writeFileSync('pages-reports/pdf-special-assets-proof.json',JSON.stringify(seen,null,2));
});
