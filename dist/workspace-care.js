(function(root){
'use strict';
const KEY='manifelator.backup-receipt.YOKOHAMA-SHIGI.v1',DAY=86400000;
function receipt(value,now=Date.now()){
 if(!value||!Number.isFinite(Date.parse(value.at))||Date.parse(value.at)>now+60000||!/^[a-f0-9]{64}$/.test(value.digest||'')||typeof value.workspaceId!=='string')return null;
 return {at:value.at,digest:value.digest,workspaceId:value.workspaceId};
}
async function digest(text){
 if(!root.crypto?.subtle)throw Error('この環境では書き出し履歴を照合できません。');
 const bytes=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
function status(saved,currentDigest,workspaceId,now=Date.now()){
 const r=receipt(saved,now),matched=r&&r.workspaceId===workspaceId;
 const days=matched?Math.max(0,Math.floor((now-Date.parse(r.at))/DAY)):null;
 return {days,at:matched?r.at:null,changed:!matched||r.digest!==currentDigest,due:!matched||days>=7};
}
const serialize=value=>JSON.stringify(value,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const templates={
 1:['地域の危険箇所を点検する','地域の声を集め、危険箇所と対応の優先順位を整理する。','地域の住民'],
 2:['避難所の備えを見直す','避難所の設備や運営上の課題を確認し、改善を市へ提案する。','災害時に避難所を利用する人'],
 3:['健康相談につながる入口を整える','地域の相談先を分かりやすくし、必要な支援につなげる。','健康に不安のある住民'],
 4:['子育て相談を利用しやすくする','子育て世帯の困りごとと既存の相談先を確認し、利用しやすい案内を提案する。','子育て中の世帯'],
 5:['学びの支援につながりやすくする','子どもの学習環境の課題を把握し、既存の支援につながる仕組みを検討する。','児童・生徒と保護者'],
 6:['高齢者が外出しやすい地域をつくる','外出を妨げる課題を当事者と確認し、必要な改善を提案する。','高齢者と支援する人'],
 7:['障害のある人の地域生活を支える','当事者の声を聞き、情報提供や移動などの障壁の改善を提案する。','障害のある人と家族'],
 8:['地域でつながれる居場所を増やす','地域の居場所と利用上の課題を確認し、参加しやすい仕組みを検討する。','地域とのつながりを求める住民'],
 9:['地域の移動の困りごとを改善する','移動しにくい場所や時間帯を調べ、既存の交通と連携した改善を提案する。','移動に困りごとのある住民'],
 10:['文化やスポーツに参加しやすくする','参加の障壁を把握し、地域の施設や団体と改善策を検討する。','文化・スポーツ活動に関心のある住民'],
 11:['地域の事業者の相談を支える','地域の事業者の課題を聞き、既存の支援制度につながる案内を見直す。','市内の事業者'],
 12:['歩いて暮らしやすいまちをつくる','歩行環境の課題を地域で確認し、市へ改善を提案する。','地域を歩く人'],
 13:['地域の脱炭素の取組を広げる','既存の省エネや再生可能エネルギーの取組を確認し、参加しやすい支援を検討する。','地域の住民と事業者'],
 14:['身近な緑を守り育てる','地域の緑の利用・管理の課題を確認し、住民と継続できる取組を検討する。','地域の住民'],
 99:['行政の情報を分かりやすくする','市の案内や手続きで迷う箇所を把握し、改善を提案する。','市の情報や手続きを利用する人']
};
function templateDraft(category,M,sample=false){
 const entry=templates[category];if(!entry)throw Error('分野を選んでください。');
 const p=M.newPolicy();Object.assign(p,{category:Number(category),title:entry[0],rationale:entry[1],target:entry[2]});
 if(sample)Object.assign(p,{category:1,title:'通学路の危険箇所を点検する',rationale:'子どもや保護者の声を集め、通学路の危険箇所を点検し、対応の優先順位を市へ提案する。',target:'通学する子どもと保護者'});
 return p;
}
const api={KEY,receipt,digest,status,serialize,templates,templateDraft};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ManifelatorWorkspaceCare=api;
})(typeof globalThis!=='undefined'?globalThis:this);
