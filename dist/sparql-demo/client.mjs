import {timingSummary,memorySummary} from './metrics.mjs';
const $=id=>document.getElementById(id),key='manifelator.sparql-a.measurements.v1';
let worker=null,active=null,timer=null,serial=0,queries={},heartbeat=null,lastBeat=0,maxGap=0;
let saved={runs:[],memory:[]};try{const value=JSON.parse(localStorage.getItem(key));if(Array.isArray(value?.runs)&&Array.isArray(value?.memory))saved=value;}catch{}
let workersCreated=0,workersTerminated=0;
const context=()=>({device:$('device').value.trim()||'未記入',network:$('network').value.trim()||'未記入',cache:$('cache').value});
const state=()=>({task:'SPARQL-A-INTEGRATION',version:'0.35.1-static.1',mode:'A-browser-worker-candidate',releaseReady:false,at:new Date().toISOString(),userAgent:navigator.userAgent,...saved,timing:timingSummary(saved.runs),memory:memorySummary(saved.memory),memorySamples:saved.memory,workerLifecycle:{created:workersCreated,terminated:workersTerminated,alive:worker?1:0},physicalDeviceAcceptance:'unverified'});
function refresh(){const data=state();$('metrics').textContent=JSON.stringify({timing:data.timing,runs:saved.runs,workerLifecycle:data.workerLifecycle},null,2);$('memory-summary').textContent=JSON.stringify(memorySummary(saved.memory),null,2);}
function persist(){try{localStorage.setItem(key,JSON.stringify(saved));}catch{$('memory-status').textContent='保存領域を利用できません。この画面を閉じる前にJSONを保存してください。';}refresh();}
function controls(busy){$('run').disabled=busy||!queries.compare;$('startup').disabled=busy||!queries.compare;$('cancel').disabled=!busy;}
function terminate(){if(worker){worker.terminate();workersTerminated++;worker=null;}refresh();}
function stopClock(){clearTimeout(timer);clearInterval(heartbeat);timer=heartbeat=null;}
function fail(message,status='error'){
  if(active){saved.runs.push({...active,query:undefined,status,error:message,totalMs:performance.now()-active.started});saved.runs=saved.runs.slice(-250);}
  active=null;stopClock();terminate();controls(false);$('status').textContent=message;$('result').textContent=message;persist();
}
async function receive(event){
  const response=event.data,run=active;if(!run||response.id!==run.id)return;
  if(response.error){fail('検索できません：'+response.error);return;}
  $('result').textContent=JSON.stringify(response.result,null,2);
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(active!==run)return;
  const totalMs=performance.now()-run.started;
  saved.runs.push({...run,query:undefined,status:'success',totalMs,workerElapsedMs:response.workerElapsedMs,tripleCount:response.tripleCount,rows:response.result.results.bindings.length,maxMainThreadHeartbeatGapMs:maxGap,query:run.query});saved.runs=saved.runs.slice(-250);
  active=null;stopClock();controls(false);$('status').textContent=`実行完了：${response.result.results.bindings.length}件 / 結果描画まで ${totalMs.toFixed(1)} ms / Worker ${response.workerElapsedMs.toFixed(1)} ms`;persist();
}
function execute(fresh=false){
  if(active)return;const query=$('query').value;
  if(!query.trim()||query.length>65536){$('status').textContent='SELECTクエリを65536文字以内で入力してください。';return;}
  const started=performance.now();if(fresh)terminate();const kind=worker?'warm-query':'fresh-worker-startup';
  active={id:++serial,kind,started,at:new Date().toISOString(),...context(),query};
  controls(true);$('status').textContent='ブラウザ内で実行中。中止できます。';$('result').textContent='実行中';
  performance.mark('manifelator-sparql-start');maxGap=0;lastBeat=performance.now();heartbeat=setInterval(()=>{const now=performance.now();maxGap=Math.max(maxGap,now-lastBeat);lastBeat=now;},50);
  try{
    if(!worker){worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module',name:'manifelator-sparql-a'});workersCreated++;worker.onmessage=receive;worker.onerror=()=>fail('Workerを起動できません。案Bの事前計算結果を参照できます。');worker.onmessageerror=()=>fail('Workerからの結果を読み取れません。');}
    timer=setTimeout(()=>fail('10秒で中止しました。クエリを絞って再実行できます。','timeout'),10000);
    worker.postMessage({type:'query',id:active.id,query});
  }catch(error){fail('起動できません：'+error.message);}
}
$('run').onclick=()=>execute();$('startup').onclick=()=>execute(true);
$('cancel').onclick=()=>fail('中止しました。再実行できます。','cancelled');
$('release').onclick=()=>{if(active)fail('エンジンを終了しました。','cancelled');else{terminate();$('status').textContent='エンジンを終了しました。次回は新しく起動します。';}};
$('compare').onclick=()=>{$('query').value=queries.compare||'';};$('count').onclick=()=>{$('query').value=queries.count||'';};
$('add-memory').onclick=()=>{
  const text=$('memory').value,miB=Number(text),instrument=$('instrument').value.trim(),scope=$('scope').value.trim(),evidence=$('evidence').value.trim();
  if(!text||!Number.isFinite(miB)||miB<0||!instrument||!scope||!evidence){$('memory-status').textContent='計測器・測定範囲・MiB・証跡を入力してください。未取得値を0として扱わないでください。';return;}
  saved.memory.push({at:new Date().toISOString(),...context(),instrument,scope,evidence,miB,includesWorker:$('worker-scope').checked,phase:$('phase').value,cycle:Number($('cycle').value),source:'operator-transcribed-external-measurement'});persist();$('memory-status').textContent='記録しました。合格判定は実機の計測結果を確認して行います。';
};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='manifelator-sparql-a-measurements.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
addEventListener('pagehide',()=>{if(active)fail('ページを閉じたため中止しました。','cancelled');else terminate();});
try{for(const name of ['compare','count']){const response=await fetch(new URL(`./${name}.rq`,import.meta.url));if(!response.ok)throw Error('クエリ例が見つかりません。');queries[name]=await response.text();}$('query').value=queries.compare;controls(false);$('status').textContent='準備完了。実行ボタンでエンジンを起動します。';}catch(error){$('status').textContent='準備できません：'+error.message;}
refresh();
