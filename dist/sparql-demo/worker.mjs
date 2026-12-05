import {queryRegistry} from './engine.mjs';
let input;
const read = fetch.bind(globalThis);
// Engine queries use only the in-memory RDF store. No outgoing query fetches.
globalThis.fetch = async () => { throw Error('外部ネットワーク検索は利用できません。'); };
globalThis.onmessage = async ({data}) => {
  const start=performance.now();
  try {
    if(data?.type!=='query'||typeof data.query!=='string')throw Error('検索要求が不正です。');
    if(!input){const response=await read(new URL('./input.json',import.meta.url));if(!response.ok)throw Error('サンプルを読み込めません。');input=await response.json();if(input.triples?.length!==32)throw Error('サンプル件数が一致しません。');}
    const result=await queryRegistry(data.query,input.triples);
    postMessage({id:data.id,result,workerElapsedMs:performance.now()-start,tripleCount:32});
  }catch(error){postMessage({id:data?.id,error:error.message,workerElapsedMs:performance.now()-start});}
};
