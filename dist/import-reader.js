(function(root){
'use strict';
const MAX_BYTES=15*1024*1024,MAX_TEXT=30000;
const scripts=new Map();
// Capture the classic script URL while it is evaluating. A lower-level page's
// document.baseURI must not move PDF/OCR workers, WASM or dictionaries.
const readerScriptURL=root.document?.currentScript?.src;
const readerBaseURL=readerScriptURL?new URL('.',readerScriptURL).href:null;
const asset=name=>new URL('vendor/import/'+name,readerBaseURL||root.document.baseURI).href;
function script(path,name){if(root[name])return Promise.resolve(root[name]);if(!scripts.has(path))scripts.set(path,new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=path;s.onload=()=>resolve(root[name]);s.onerror=()=>{scripts.delete(path);s.remove();reject(Error('読み取り部品を取得できません。通信を確認して再実行してください。'));};document.head.append(s);}));return scripts.get(path);}
function checkedText(text){if(typeof text!=='string'||!text.trim())throw Error('文字を読み取れませんでした。鮮明な画像か、文章の貼り付けでお試しください。');if(text.length>MAX_TEXT)throw Error('読み取り結果が3万文字を超えます。ページ範囲を小さくしてください。');return text.replace(/\u0000/g,'').trim();}
function fileKind(file){if(!file||!file.size||file.size>MAX_BYTES)throw Error('空のファイルは使えません。15MB以内のファイルを選んでください。');const ext=file.name.split('.').pop().toLowerCase();if(['txt','md','csv'].includes(ext))return 'text';if(ext==='pdf')return 'pdf';if(ext==='docx')return 'docx';if(['jpg','jpeg','png','webp'].includes(ext))return 'image';throw Error('TXT・PDF・Word（.docx）・JPEG・PNG・WebPに対応しています。古い.docやHEICは変換してください。');}
function range(start,end,total){if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>total||end-start>=10)throw Error('PDFは実在するページ範囲を、1回10ページ以内で指定してください。');return Array.from({length:end-start+1},(_,i)=>start+i);}
function checkDocx(bytes){const v=new DataView(bytes);let end=-1;for(let p=v.byteLength-22;p>=Math.max(0,v.byteLength-65557);p--)if(v.getUint32(p,true)===0x06054b50){end=p;break;}if(end<0)throw Error('Wordファイルの形式を確認してください。');const count=v.getUint16(end+10,true);let p=v.getUint32(end+16,true),total=0;if(count>2000)throw Error('Wordの内部ファイルが多すぎます。PDFか文章で取り込んでください。');for(let i=0;i<count;i++){if(p+46>v.byteLength||v.getUint32(p,true)!==0x02014b50)throw Error('Wordファイルが破損しているか未対応の形式です。');const size=v.getUint32(p+24,true);total+=size;if(size===0xffffffff||total>40*1024*1024)throw Error('展開後のWordが大きすぎます。必要な文章だけを貼り付けてください。');p+=46+v.getUint16(p+28,true)+v.getUint16(p+30,true)+v.getUint16(p+32,true);}return true;}
function pdfText(items){let out='',lastY=null;for(const x of items){if(typeof x.str!=='string')continue;const y=x.transform?.[5];if(lastY!==null&&Math.abs(y-lastY)>3&&!out.endsWith('\n'))out+='\n';out+=x.str;if(x.hasEOL)out+='\n';else if(x.str&&/^[\x20-\x7e]+$/.test(x.str))out+=' ';lastY=y;}return out.trim();}
async function sha(bytes){if(!root.crypto?.subtle)throw Error('ファイル読み取りにはHTTPSでアプリを開いてください。');return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function readFile(file,{start=1,end=1,vertical=false,forceOCR=false,onProgress=()=>{},onPreview=()=>{},signal}={}){
 const kind=fileKind(file),bytes=await file.arrayBuffer(),fingerprint=await sha(bytes),pages=[];let worker,loading,pdf,stopped=false;
 const check=()=>{if(stopped||signal?.aborted)throw Error('読み取りを中止しました。入力済みの文章は残っています。');};
 const abort=()=>{stopped=true;worker?.terminate().catch(()=>{});loading?.destroy().catch(()=>{});};signal?.addEventListener('abort',abort,{once:true});
 async function ocr(image){check();if(!worker){onProgress('文字読み取りを準備中（初回は時間がかかります）');const T=await script(asset('tesseract.min.js'),'Tesseract');check();worker=await T.createWorker('jpn+eng',1,{workerPath:asset('worker.min.js'),corePath:asset('core'),langPath:asset('lang'),workerBlobURL:false,logger:m=>{if(!stopped&&m.status==='recognizing text')onProgress('文字を読み取り中 '+Math.round((m.progress||0)*100)+'%');}});check();await worker.setParameters({tessedit_pageseg_mode:vertical?5:3});}const result=await worker.recognize(image);check();return result.data.text;}
 try{check();
 if(kind==='text'){let text=new TextDecoder('utf-8').decode(bytes);if(text.includes('\ufffd'))text=new TextDecoder('shift-jis').decode(bytes);pages.push({page:1,text,method:'text'});}
 if(kind==='docx'){checkDocx(bytes);onProgress('Wordの文章を読み取り中');const mammoth=await script(asset('mammoth.browser.min.js'),'mammoth');check();pages.push({page:1,text:(await mammoth.extractRawText({arrayBuffer:bytes},{externalFileAccess:false})).value,method:'docx'});}
 if(kind==='image'){
  const blob=new Blob([bytes],{type:file.type||'image/'+(file.name.endsWith('.png')?'png':'jpeg')}),uri=URL.createObjectURL(blob);try{const img=new Image();img.src=uri;await img.decode();check();if(img.naturalWidth*img.naturalHeight>40000000)throw Error('画像が大きすぎます。4000万画素以内に縮小してください。');const scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);onPreview(canvas.toDataURL('image/jpeg',0.8),1);pages.push({page:1,text:await ocr(canvas),method:'ocr'});}finally{URL.revokeObjectURL(uri);}
 }
 if(kind==='pdf'){
  const lib=await import(asset('pdf.mjs'));check();lib.GlobalWorkerOptions.workerSrc=asset('pdf.worker.mjs');
  loading=lib.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,enableXfa:false,useSystemFonts:true,cMapUrl:asset('cmaps/'),cMapPacked:true,standardFontDataUrl:asset('standard_fonts/'),wasmUrl:asset('pdf-wasm/')});pdf=await loading.promise;check();
  const selected=range(start,end,pdf.numPages);for(const page of selected){check();onProgress('PDF '+page+' / '+pdf.numPages+'ページを読み取り中');const p=await pdf.getPage(page),view=p.getViewport({scale:1}),scale=Math.min(2,2000/Math.max(view.width,view.height)),v=p.getViewport({scale}),canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);await p.render({canvasContext:canvas.getContext('2d'),viewport:v}).promise;check();onPreview(canvas.toDataURL('image/jpeg',0.8),page);let text=pdfText((await p.getTextContent()).items),method='pdf-text';if(forceOCR||text.replace(/\s/g,'').length<10){text=await ocr(canvas);method='ocr';}pages.push({page,text,method});if(pages.reduce((n,x)=>n+x.text.length,0)>MAX_TEXT)throw Error('文章が3万文字を超えます。ページ範囲を小さくしてください。');p.cleanup();}
 }
 check();const text=checkedText(pages.map(p=>p.text).join('\n\n'));
 return {text,pages,totalPages:pdf?.numPages||1,sourceType:kind==='image'?'scan':kind,fileName:file.name.slice(0,200),sha256:fingerprint,importedAt:new Date().toISOString(),extraction:pages.some(p=>p.method==='ocr')?'ocr':'text'};
 }catch(e){if(e.name==='PasswordException')throw Error('パスワード付きPDFは読み取れません。扱ってよい文章を貼り付けてください。');throw e;}finally{signal?.removeEventListener('abort',abort);if(worker)await worker.terminate().catch(()=>{});if(loading)await loading.destroy().catch(()=>{});}
}
const api={MAX_BYTES,MAX_TEXT,fileKind,range,checkDocx,pdfText,checkedText,readFile};root.ManifelatorImportReader=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
