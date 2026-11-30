/* Manifest-only visualizations. No network, AI inference, or third-party text. */
(function(root){
  'use strict';
  const TYPES={categories:'分野別の政策数',timeline:'年度別の提案額',histogram:'提案額の分布（ヒストグラム）',wordCloud:'政策文のワードクラウド',origin:'政策の構成（独自・公式事業参照）'};
  const FINANCIAL=new Set(['timeline','histogram']);
  const COLORS=['#3157d8','#008578','#b25008','#8054ae','#a52f67','#166a9d','#6d7311','#ba3b2e','#147453','#5267a8','#935c22','#69459b','#8f3558','#257c88','#54616c'];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stop=new Set(['する','した','して','できる','ため','こと','もの','よう','ある','いる','なる','ない','ます','です','政策','実施','検討','推進','取り組み','取組','強化','実現','整備','支援','必要','目的','目標','今回','自分','年度','万円','億円','円','年度別']);
  // Keep policy compounds and continuous katakana before the browser's ICU word splitter.
  // Browser dictionaries differ; user tags are also explicit phrase boundaries.
  const POLICY_TERMS=[
    'カーボンニュートラル','カーボン・ニュートラル','ゼロカーボン','ゼロエミッション',
    '地球温暖化対策','気候変動対策','再生可能エネルギー','温室効果ガス','脱炭素社会','脱炭素化','省エネルギー','循環型社会','生物多様性','自然環境保全',
    '地域公共交通','公共交通','路線バス','コミュニティバス','オンデマンド交通','交通安全','通学路','バリアフリー','ユニバーサルデザイン',
    '子育て支援','子育て世帯','待機児童','保育所','放課後児童クラブ','児童虐待','こども食堂','教育格差','不登校','特別支援教育',
    '地域包括ケア','介護予防','高齢者福祉','障害者福祉','医療提供体制','健康寿命','生活困窮者','生活保護','住宅確保',
    '防災・減災','地震防災','災害対策','避難所','耐震化','自主防災組織','防災拠点','事業継続計画','地域コミュニティ',
    '中小企業','創業支援','地域経済','雇用創出','固定資産税','住民税','地方交付税','一般財源','財政健全化','デジタル化','オープンデータ','co2','sdgs'
  ];
  const normalized=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
  const termSet=new Set(POLICY_TERMS.map(normalized));
  const regexEscape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function policyTokens(text,parser,tags){
    const phrases=[...new Set([...termSet,...tags])].filter(Boolean).sort((a,b)=>b.length-a.length);
    const protectedWords=new RegExp(phrases.map(regexEscape).join('|')+'|[ァ-ヺー]+(?:・[ァ-ヺー]+)*','gu');
    const tokens=[];let cursor=0;
    const addPlain=part=>{for(const item of parser.segment(part))if(item.isWordLike)tokens.push(item.segment);};
    for(const match of text.matchAll(protectedWords)){
      // Latin abbreviations must not match inside unrelated English words.
      const word=match[0],latin=/^[a-z0-9]+$/i.test(word);
      if(latin&&(/[a-z0-9]/i.test(text[match.index-1]||'')||/[a-z0-9]/i.test(text[match.index+word.length]||'')))continue;
      addPlain(text.slice(cursor,match.index));tokens.push(word);cursor=match.index+word.length;
    }
    addPlain(text.slice(cursor));return tokens;
  }
  function words(policies,segmenter=true){
    const map=new Map();let parser=null;
    if(segmenter && typeof Intl.Segmenter==='function')parser=new Intl.Segmenter('ja',{granularity:'word'});
    for(const p of policies){
      const tags=(p.tags||[]).map(normalized),tagSet=new Set(tags),tokens=[...tags];
      if(parser)tokens.push(...policyTokens(normalized(`${p.title||''} ${p.rationale||''}`),parser,tags));
      const unique=new Set(tokens.map(normalized).filter(t=>Array.from(t).length>=2 && Array.from(t).length<=40 && /[\p{L}]/u.test(t) && (!/[\d]/u.test(t)||termSet.has(t)||tagSet.has(t)) && !/^[\p{Script=Hiragana}]+$/u.test(t) && !stop.has(t)));
      for(const text of unique)map.set(text,(map.get(text)||0)+1);
    }
    return {rows:[...map].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label,'ja')).slice(0,30),fallback:!parser};
  }
  function histogram(policies,M){
    const amounts=policies.filter(p=>!M.isUncosted(p)).map(p=>M.periodTotal(p)).filter(v=>v!==null && Number.isFinite(v));
    if(!amounts.length)return {rows:[],excluded:policies.length};
    const max=Math.max(...amounts);
    if(max===0)return {rows:[{label:'0円',value:amounts.length,low:0,high:0}],excluded:policies.length-amounts.length};
    const width=Math.ceil(max/5);
    const rows=Array.from({length:5},(_,i)=>({low:i*width,high:(i+1)*width,value:0,label:`${M.money(i*width)}以上・${M.money((i+1)*width)}${i===4?'以下':'未満'}`}));
    amounts.forEach(v=>rows[Math.min(4,Math.floor(v/width))].value++);
    return {rows,excluded:policies.length-amounts.length};
  }
  function build(s,catalog,M,keys=new Set(Object.keys(TYPES))){
    const calc=M.calc(s.policies,catalog),word=keys.has('wordCloud')?words(s.policies):{rows:[],fallback:false},hist=keys.has('histogram')?histogram(s.policies,M):{rows:[],excluded:0};
    return [
      {id:'categories',kind:'donut',title:TYPES.categories,rows:Object.entries(M.CATEGORIES).map(([id,label])=>({label,value:s.policies.filter(p=>p.category===Number(id)).length})).filter(r=>r.value).sort((a,b)=>b.value-a.value),note:'登録した政策の件数です。未積算も1件として数えます。政策の重要度や効果の評価ではありません。'},
      {id:'timeline',kind:'columns',money:true,title:TYPES.timeline,rows:calc.years.map((y,i)=>({label:`${s.profile.startYear+i}年度`,value:y.proposed})),note:`積算済みの年度別提案額。未積算の金額は含めません。時期未定 ${calc.unscheduled}件は対象外です。市の予算案・将来予測ではなく、重複は未調整です。`},
      {id:'histogram',kind:'histogram',title:TYPES.histogram,rows:hist.rows,note:`政策1件ごとの任期中提案額を同じ幅の区間に分けた件数です。未積算・一部未積算・時期未定 ${hist.excluded}件を除きます。0円は含みます。金額の大小は政策の良し悪しを示しません。`},
      {id:'wordCloud',kind:'cloud',title:TYPES.wordCloud,rows:word.rows,note:`政策名・目的の文章・タグに現れる語を、含まれる政策数で集計（1政策につき1回）。上位30語。政策用語・連続したカタカナ語・登録タグをひとまとまりで扱い、助詞などと数字だけの語を除外します。図に収まらない語や省略した語の全文は一覧で確認できます。文字の大きさは頻度であり、重要度や世論ではありません。${word.fallback?'このブラウザでは単語分割が使えないため、タグのみ集計しています。':''}`},
      {id:'origin',kind:'bars',title:TYPES.origin,rows:[{label:'独自政策',value:s.policies.filter(p=>!p.officialId).length},{label:'公式事業を参照した提案',value:s.policies.filter(p=>p.officialId).length}],note:'参照元の有無による分類です。公式事業を参照していても、作成者の提案は市の公式決定ではありません。'}
    ];
  }
  function selected(s,catalog,M){
    const choices=s.outputOptions?.visualizations||{};
    const keys=new Set(Object.keys(TYPES).filter(id=>Object.hasOwn(choices,id) && choices[id]===true && (s.outputOptions.showBudget!==false || !FINANCIAL.has(id))));
    if(!keys.size)return [];
    return build(s,catalog,M,keys).filter(c=>keys.has(c.id));
  }
  function scene(c,M){
    const shapes=[],add=(kind,data)=>shapes.push({kind,...data});
    const label=(text,x,y,size=28,color='#172b4d',anchor='start')=>add('text',{text,x,y,size,color,anchor});
    if(!c.rows.length){label(c.kind==='cloud'?'集計できる語がありません':'積算済みの政策がありません',40,80);return {width:800,height:150,shapes};}
    if(c.kind==='cloud'){
      const max=Math.max(...c.rows.map(r=>r.value)),min=Math.min(...c.rows.map(r=>r.value));let x=24,y=24,lineHeight=0;
      c.rows.forEach((r,i)=>{
        const size=min===max?32:26+(r.value-min)/(max-min)*24;
        const text=Array.from(r.label).slice(0,12).join('')+(Array.from(r.label).length>12?'…':'');
        const width=Array.from(text).reduce((n,char)=>n+size*(char.charCodeAt(0)>255?1:.65),0);
        if(x+width>776){x=24;y+=lineHeight+20;lineHeight=0;}
        if(y+size*1.5>650)return;
        label(text,x,y,size,COLORS[i%COLORS.length]);x+=width+24;lineHeight=Math.max(lineHeight,size*1.5);
      });
      return {width:800,height:y+lineHeight+30,shapes};
    }
    if(c.kind==='donut'){
      const total=c.rows.reduce((n,r)=>n+r.value,0);let start=-Math.PI/2;
      add('ring',{x:400,y:150,r:102,start:0,end:Math.PI*2,color:'#e1e6ef'});
      c.rows.forEach((r,i)=>{const end=start+r.value/total*Math.PI*2;add('ring',{x:400,y:150,r:102,start,end,color:COLORS[i%COLORS.length]});start=end;});
      label(`${total}政策`,400,120,42,'#172b4d','middle');label('分野別の件数',400,176,26,'#566580','middle');
      return {width:800,height:310,shapes};
    }
    if(c.kind==='bars'){
      const max=Math.max(...c.rows.map(r=>r.value),1);
      c.rows.forEach((r,i)=>{const y=20+i*110;label(r.label,24,y,28);label(`${r.value}件`,776,y,28,'#172b4d','end');add('rect',{x:24,y:y+50,width:752,height:25,color:'#edf2ff'});add('rect',{x:24,y:y+50,width:752*r.value/max,height:25,color:COLORS[i%COLORS.length]});});
      return {width:800,height:c.rows.length*110+20,shapes};
    }
    const rawMax=Math.max(...c.rows.map(r=>r.value),1),max=c.money?rawMax:Math.ceil(rawMax/4)*4,left=c.money?180:60,plotWidth=760-left,bottom=310,width=plotWidth/c.rows.length;
    add('rect',{x:left,y:bottom,width:plotWidth,height:2,color:'#566580'});
    for(let tick=0;tick<=4;tick++){
      const v=max*tick/4,y=bottom-220*tick/4;
      add('rect',{x:left,y,width:plotWidth,height:1,color:'#e1e6ef'});
      label(c.money?M.compact(v):String(Math.round(v)),left-12,y-14,18,'#566580','end');
    }
    c.rows.forEach((r,i)=>{
      const x=left+i*width,h=r.value/max*220;
      add('rect',{x:x+(c.kind==='histogram'?0:width*.2),y:bottom-h,width:c.kind==='histogram'?width:width*.6,height:h,color:COLORS[c.kind==='histogram'?0:i%COLORS.length]});
      const value=c.money?M.compact(r.value):`${r.value}件`,textWidth=Array.from(value).reduce((n,t)=>n+24*(t.charCodeAt(0)>255?1:.65),0);
      label(textWidth>width-8?'詳細は下記':value,x+width/2,bottom-h-30,textWidth>width-8?18:24,'#172b4d','middle');
      label(c.kind==='histogram'?String(i+1):r.label,x+width/2,330,24,'#172b4d','middle');
    });
    label(c.kind==='histogram'?'横軸：提案額の区間番号（範囲は下記）':'横軸：年度 / 縦軸：円',400,380,22,'#566580','middle');
    if(c.kind==='histogram')label('縦軸：政策数（件）',left,15,22,'#566580');
    return {width:800,height:430,shapes};
  }
  function svg(c,M){
    const s=scene(c,M);
    const shapes=s.shapes.map(p=>{
      if(p.kind==='text')return `<text x="${p.x}" y="${p.y+p.size}" font-size="${p.size}" text-anchor="${p.anchor}" fill="${p.color}">${esc(p.text)}</text>`;
      if(p.kind==='rect')return `<rect x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}" fill="${p.color}"/>`;
      const circumference=2*Math.PI*p.r,arc=(p.end-p.start)*p.r;
      return `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="none" stroke="${p.color}" stroke-width="28" stroke-dasharray="${arc} ${Math.max(0,circumference-arc)}" transform="rotate(${p.start*180/Math.PI} ${p.x} ${p.y})"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.width} ${s.height}" role="img" aria-label="${esc(c.title)}"><title>${esc(c.title)}</title>${shapes}</svg>`;
  }
  function canvas(ctx,c,M,x,y,width){
    const s=scene(c,M),scale=width/s.width;
    for(const p of s.shapes){
      if(p.kind==='text'){ctx.font=`600 ${p.size*scale}px "Noto Sans JP",sans-serif`;ctx.fillStyle=p.color;ctx.textAlign=p.anchor==='middle'?'center':p.anchor==='end'?'right':'left';ctx.fillText(p.text,x+p.x*scale,y+p.y*scale);ctx.textAlign='left';}
      if(p.kind==='rect'){ctx.fillStyle=p.color;ctx.fillRect(x+p.x*scale,y+p.y*scale,p.width*scale,p.height*scale);}
      if(p.kind==='ring'){ctx.beginPath();ctx.strokeStyle=p.color;ctx.lineWidth=28*scale;ctx.arc(x+p.x*scale,y+p.y*scale,p.r*scale,p.start,p.end);ctx.stroke();}
    }
    return s.height*scale;
  }
  function markup(s,catalog,M){
    const charts=selected(s,catalog,M);
    if(!charts.length || !s.policies.length)return '';
    return `<section class="manifest-visualizations" aria-label="作成者が選んだ政策の可視化"><h2>政策の全体像</h2>${charts.map(c=>`<figure class="manifest-viz" data-manifest-viz="${c.id}"><h3>${esc(c.title)}</h3><div class="manifest-viz-graphic">${svg(c,M)}</div><figcaption>${esc(c.note)}</figcaption><dl class="manifest-viz-values">${c.rows.map((r,i)=>`<div><dt>${c.kind==='donut'?`<span class="manifest-viz-key" style="background:${COLORS[i%COLORS.length]}" aria-hidden="true"></span>`:''}${c.kind==='histogram'?`${i+1}：`:''}${esc(r.label)}</dt><dd>${esc(c.money?M.money(r.value):`${r.value}件${c.kind==='cloud'?'の政策に出現':''}`)}</dd></div>`).join('')}</dl></figure>`).join('')}</section>`;
  }
  root.ManifelatorVisualizations={TYPES,FINANCIAL,POLICY_TERMS,words,histogram,build,selected,scene,svg,canvas,markup};
  if(typeof module!=='undefined')module.exports=root.ManifelatorVisualizations;
})(typeof window!=='undefined'?window:globalThis);
