(function(root){
'use strict';
const groups=[
 {key:'problem',label:'解決する課題',field:'rationale',items:[['childcare','子育ての負担を減らす','4','子育て'],['disaster','災害への備えを強める','2','防災'],['mobility','移動の不便を減らす','9','交通'],['climate','環境への負荷を減らす','13','環境']]},
 {key:'target',label:'届けたい相手',field:'target',items:[['children','こども・子育て世帯','','子育て'],['seniors','高齢者','','高齢者'],['residents','地域住民','','地域']]},
 {key:'action',label:'取り組み',field:'rationale',items:[['support','支援制度を整える','','支援'],['facility','施設・設備を整える','','施設整備'],['consult','相談・情報提供を充実させる','','相談'],['participation','市民と一緒に実施する','','市民参加']]},
 {key:'goal',label:'成果を確かめる',field:'kpi',items:[['users','利用者数と満足度を公開する','','利用者数'],['access','利用できない人の割合を確認する','','アクセス'],['progress','年度ごとに実施状況を公開する','','進捗公開']]}
];
function mount(form){
 const panel=document.createElement('section');panel.className='policy-blocks';panel.innerHTML='<details><summary>部品を選んで組み立てる</summary><p>押すだけで文章と共通タグを追加します。追加後も文章を自由に編集できます。もう一度押しても重複しません。</p>'+groups.map(g=>'<fieldset><legend>'+g.label+'</legend><div class="block-options">'+g.items.map(i=>'<button class="button" type="button" data-block="'+i[0]+'" aria-pressed="false">＋ '+i[1]+'</button>').join('')+'</div></fieldset>').join('')+'<p class="tiny">タグは比較の分類に使います。政策の実現性を保証するものではありません。</p></details>';
 form.querySelector('.dialog-content').prepend(panel);
 panel.onclick=e=>{const b=e.target.closest('[data-block]');if(!b||b.getAttribute('aria-pressed')==='true')return;
 const g=groups.find(g=>g.items.some(i=>i[0]===b.dataset.block)),item=g.items.find(i=>i[0]===b.dataset.block),input=form.elements[g.field];
 if(!input.value.includes(item[1]))input.value+=(input.value?'\n':'')+item[1];
 const tags=form.elements.tags,values=tags.value.split(/[,、\n]/).map(v=>v.trim()).filter(Boolean);if(!values.includes(item[3])&&values.length<12)values.push(item[3]);tags.value=values.join(', ');
 const cat=form.elements.category;if(item[2]&&!cat.disabled)cat.value=item[2];b.setAttribute('aria-pressed','true');b.textContent='追加済み '+item[1];input.dispatchEvent(new Event('input',{bubbles:true}));};
}
const api={groups,mount};root.ManifelatorBlocks=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
