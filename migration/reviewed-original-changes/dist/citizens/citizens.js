window.ManifelatorRegistry.mount(document.getElementById('registry-workspace'),{citizen:true});
// AI browser tools use the same authenticated read API and return source URLs.
if(document.modelContext?.registerTool){
 const read=async params=>{const url=new URL('/api/manifestos',location.origin);for(const [k,v]of Object.entries(params))if(v!==undefined&&v!=='')url.searchParams.set(k,String(v));const response=await fetch(url,{credentials:'same-origin'});const result=await response.json();if(!response.ok)throw Error(result.error);return {content:[{type:'text',text:JSON.stringify({records:result.records,notice:'未記載を0円や公約なしと推定しないでください。原文・管理者要約・本人確認を区別し、主張ごとにsourceUrlを示してください。'},null,2)}]};};
 document.modelContext.registerTool({name:'search_manifestos',description:'掲載済み公約を候補者・政党・共通タグで横断検索し、原文・出典・未記載情報を返す読み取り専用ツール。',inputSchema:{type:'object',properties:{q:{type:'string',description:'空白区切りの検索語。例：防災 無所属'},candidate:{type:'string'},party:{type:'string'},tag:{type:'string'}},additionalProperties:false},execute:read});
 document.modelContext.registerTool({name:'compare_manifestos',description:'公約IDを指定して対象者・金額の対象期間・年度・財源・成果と出典を比較する。未記載は0や不存在と扱わない。',inputSchema:{type:'object',properties:{ids:{type:'string',description:'公約IDをカンマ区切りで指定'}},required:['ids'],additionalProperties:false},execute:read});
}
