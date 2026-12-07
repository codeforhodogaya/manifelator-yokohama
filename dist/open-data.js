/* MIT License. Public data tools; private workspaces are never uploaded. */
(function(root){
  'use strict';
  const R=root.ManifelatorMunicipality || (typeof module==='object'?require('./municipality.js'):null);
  const BASE=R.current.catalogBase;
  const CC='https://creativecommons.org/licenses/by/4.0/';
  const NS={schema:'https://schema.org/',mf:R.current.vocabularyBase+'vocab/#',prov:'http://www.w3.org/ns/prov#',skos:'http://www.w3.org/2004/02/skos/core#',rdfs:'http://www.w3.org/2000/01/rdf-schema#',dcat:'http://www.w3.org/ns/dcat#',dct:'http://purl.org/dc/terms/'};
  const context={...NS,'@vocab':NS.schema};
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ref=id=>({'@id':id});
  const csv=rows=> '\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const safeCSV=v=>/^[=+\-@\t\r]/.test(String(v??''))?"'"+v:v;
  function url(v){try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
  function rdf(graph){
    const expand=k=>k.includes(':')?(NS[k.split(':')[0]]?NS[k.split(':')[0]]+k.split(':').slice(1).join(':'):k):NS.schema+k;
    const lines=[];
    for(const n of graph['@graph'])for(const [k,v] of Object.entries(n)){
      if(k==='@id'||v===undefined||v===null)continue;
      const predicate=k==='@type'?'http://www.w3.org/1999/02/22-rdf-syntax-ns#type':expand(k);
      for(const item of Array.isArray(v)?v:[v]){
        const object=k==='@type'?'<'+expand(item)+'>':item&&typeof item==='object'&&item['@id']?'<'+item['@id']+'>':typeof item==='number'?JSON.stringify(String(item))+'^^<http://www.w3.org/2001/XMLSchema#'+(Number.isInteger(item)?'integer':'double')+'>':JSON.stringify(String(item));
        lines.push('<'+n['@id']+'> <'+predicate+'> '+object+' .');
      }
    }
    return lines.join('\n')+'\n';
  }
  function officialGraph(data,pages,profile=R.current){
    R.assertDataset(data,profile);
    const BASE=profile.catalogBase,m=data.metadata, id=BASE;
    const nodes=[{'@id':id,'@type':'Dataset',name:profile.name+m.fiscalYear+'年度主要事業・Manifelator正規化データ',description:m.notes.join(' '),license:ref(CC),creator:ref('https://sbc.yokohama/'), 'prov:wasDerivedFrom':ref(m.url),'mf:sourceHash':m.sha256,dateModified:m.retrievedAt,'mf:fiscalYear':m.fiscalYear,'mf:currency':'JPY',hasPart:data.projects.map(p=>ref(BASE+'id/budget/'+p.id+'/'))}];
    nodes[0]['mf:applicationEditionCode']=profile.editionCode;nodes[0]['mf:targetCouncilName']=profile.councilName;
    const categories=new Set();
    for(const p of data.projects){
      categories.add(p.category);
      const page=pages?.mappings[p.id];
      nodes.push({'@id':BASE+'id/budget/'+p.id+'/','@type':['CreativeWork','mf:BudgetProject'],name:p.title,identifier:p.id,isPartOf:ref(id),about:ref(BASE+'id/category/'+p.category+'/'),spatialCoverage:ref(profile.officialURL), 'mf:department':p.department,'mf:fiscalYear':m.fiscalYear,'mf:budgetJpy':p.budget,'mf:previousBudgetJpy':p.previous,'mf:sourceRow':p.sourceRow,'prov:wasDerivedFrom':ref(m.url),citation:[ref(m.page),ref(m.pdf)],...(page?{'rdfs:seeAlso':ref(m.pdf+'#page='+(page+2))}:{}),license:ref(CC)});
    }
    nodes.push({'@id':BASE+'id/categories/','@type':'skos:ConceptScheme',name:profile.name+'主要事業の分野（原資料の分類）',license:ref(CC)});
    for(const category of categories)nodes.push({'@id':BASE+'id/category/'+category+'/','@type':'skos:Concept','skos:prefLabel':data.projects.find(p=>p.category===category).categoryName,'skos:inScheme':ref(BASE+'id/categories/'),license:ref(CC)});
    return {'@context':context,'@graph':nodes};
  }
  function sampleGraph(data){
    const p=data.projects.find(p=>p.title==='子どもの通学路交通安全対策事業');
    const id=BASE+'id/sample/road-safety/';
    return {'@context':context,'@graph':[
      {'@id':id,'@type':'CreativeWork',name:'通学路の安全を考える学習用サンプル',description:'架空の提案。実在する予算事業は参照資料であり、費用の根拠・効果・行政の採用を示すものではありません。',license:ref(CC),hasPart:[ref(id+'original/'),ref(id+'trial/')]},
      {'@id':id+'original/','@type':['CreativeWork','mf:PolicyProposal'],name:'危険箇所を調べ、対策案を比較する（原案）',description:'保護者・学校・道路管理者で危険箇所を確認する。費用と優先地域は未確認。',citation:ref(BASE+'id/budget/'+p.id+'/'),'mf:status':'fictional_sample','mf:year1Jpy':100000000,'mf:year2Jpy':100000000,'mf:startYear':2027,license:ref(CC)},
      {'@id':id+'trial/','@type':['CreativeWork','mf:TrialProposal'],name:'重点地域から段階的に進める（試算案）','prov:wasRevisionOf':ref(id+'original/'),description:'初年度の調査を踏まえて翌年度を厚くする、という架空の条件変更。事故減少効果は推計していません。','mf:status':'fictional_sample','mf:year1Jpy':50000000,'mf:year2Jpy':150000000,'mf:startYear':2027,license:ref(CC)}
    ]};
  }
  function publication(x,base,selected,rights,publicName,connections={},election={}){
    if(typeof publicName!=="string" || !publicName.trim() || publicName.length>200)throw Error("公開する作成者名を200文字以内で入力してください。");
    if(!rights)throw Error('公開範囲・個人情報・利用条件の確認にチェックを入れてください。');
    if(x.applicationEdition?.code && x.applicationEdition.code!==R.current.editionCode)throw Error('対象議会の版が異なります。');
    const licenses={'CC-BY-4.0':CC,'CC-BY-SA-4.0':'https://creativecommons.org/licenses/by-sa/4.0/','CC0-1.0':'https://creativecommons.org/publicdomain/zero/1.0/'};
    if(!licenses[x.license])throw Error('提案部分の利用条件をCC BY、CC BY-SA、CC0のいずれかに変更してください。');
    const u=url(base);if(!u)throw Error('公開先にhttpまたはhttpsのURLを入力してください。');
    const parsed=new URL(u);if(parsed.search||parsed.hash)throw Error('公開先URLに検索条件や # を含めないでください。');
    const prefix=u.replace(/\/?$/,'/');
    const policies=x.policies.filter(p=>selected.includes(p.id));if(!policies.length)throw Error('公開用に書き出す政策を選んでください。');
    const show=x.outputOptions.showBudget;
    const graph=[{'@id':prefix,'@type':'CreativeWork',name:publicName.trim()+'のマニフェスト',creativeWorkStatus:'Draft; identity not verified',license:ref(licenses[x.license]),'mf:publicCreator':publicName.trim(),hasPart:policies.map(p=>ref(prefix+'#policy-'+encodeURIComponent(p.id))),description:'作成者が公開範囲を選んだ政策案。本人確認・行政採用・実現性は未認証。未採用の試算と非公開の対話は含まれません。'}];
    for(const [key,field] of [['electionName','mf:electionName'],['electoralDistrict','mf:electoralDistrict'],['affiliation','mf:affiliation']]){const v=typeof election?.[key]==='string'?election[key].trim():'';if(v)graph[0][field]=v.length>200?v.slice(0,200):v;}
    policies.forEach(p=>{
      const node={'@id':prefix+'#policy-'+encodeURIComponent(p.id),'@type':['CreativeWork','mf:PolicyProposal'],name:p.title,description:p.rationale,creativeWorkStatus:'Draft',license:ref(licenses[x.license]),'mf:publicCreator':publicName.trim(),'mf:target':p.target,'mf:area':p.area,'mf:indicator':p.kpi,'mf:deadline':p.deadline,'mf:authority':p.authority,'mf:risks':p.risks,'mf:origin':p.policyOrigin,keywords:p.tags||[],citation:[...new Set([...(p.officialId?[BASE+'id/budget/'+p.officialId+'/']:[]),...(p.sourceUrls||[]),...(p.budgetReferences||[]).map(r=>r.url)].map(url).filter(Boolean))].map(ref)};
      node.citation=[...new Set([...node.citation.map(r=>r['@id']),...(p.documentSources||[]).map(s=>url(s.url)).filter(Boolean)])].map(ref);
      const links=connections[p.id]||{};
      for(const [key,predicate] of [['region','spatialCoverage'],['theme','about']]){
        const value=String(links[key]||'').trim();
        if(value){const uri=url(value);if(!uri)throw Error(p.title+'：外部URIには認証情報を含まないhttp/httpsのURLを入力してください。');node[predicate]=ref(uri);}
      }
      if(p.relatedPolicyIds?.length)node['rdfs:seeAlso']=p.relatedPolicyIds.filter(id=>selected.includes(id)).map(id=>ref(prefix+'#policy-'+encodeURIComponent(id)));
      if(show){node['mf:startYear']=x.profile.startYear;(p.yearlyProposedJpy||[]).forEach((v,i)=>{if(Number.isFinite(v))node['mf:year'+(i+1)+'Jpy']=v;});node['mf:costStatus']=p.scheduleType==='undecided'?'undecided':p.yearlyProposedJpy?.some(v=>v===null)?'uncosted':'entered';}
      graph.push(node);
    });
    for(const n of graph){Object.assign(n,{'mf:editionCode':R.current.editionCode,'mf:municipalityId':R.current.id,'mf:targetCouncilName':R.current.councilName,'mf:targetCouncilType':R.current.councilType});}
    return {'@context':context,'@graph':graph};
  }
  function documentHTML(graph){
    const json=JSON.stringify(graph).replace(/</g,'\\u003c');
    const labels={'mf:editionCode':'アプリの版コード','mf:municipalityId':'自治体識別子','mf:targetCouncilName':'対象議会','mf:targetCouncilType':'議会の種類',description:'政策の目的・背景',creativeWorkStatus:'状態',license:'利用条件',citation:'出典',spatialCoverage:'対象地域の外部URI',about:'政策テーマの外部URI',keywords:'タグ','mf:publicCreator':'作成者','mf:electionName':'選挙名','mf:electoralDistrict':'選挙区','mf:affiliation':'所属','mf:target':'対象者','mf:area':'地域','mf:indicator':'確認指標','mf:deadline':'期限','mf:authority':'実施条件','mf:risks':'リスク・限界','mf:origin':'取り込み元','mf:startYear':'開始年度','mf:year1Jpy':'初年度の提案額（円）','mf:year2Jpy':'2年度目の提案額（円）','mf:year3Jpy':'3年度目の提案額（円）','mf:year4Jpy':'4年度目の提案額（円）','mf:costStatus':'費用の記載状況','rdfs:seeAlso':'関連政策'};
    Object.assign(labels,{isPartOf:'所属マニフェスト','dct:isPartOf':'所属データ','dct:creator':'作成者の識別URI','dct:license':'利用条件','dct:spatial':'対象地域','dct:subject':'政策テーマ','dct:references':'参照資料','dct:title':'配布ファイル','dct:description':'配布内容','dcat:accessURL':'取得先','dcat:downloadURL':'ダウンロード先','dcat:mediaType':'データ形式'});
    return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="canonical" href="'+escape(graph['@graph'][0]['@id'])+'"><link rel="alternate" type="application/ld+json" href="data.jsonld"><link rel="alternate" type="text/turtle" href="data.ttl"><title>'+escape(graph['@graph'][0].name)+'</title><style>body{font:1rem/1.8 sans-serif;max-width:64rem;margin:auto;padding:1.5rem;color:#13264a}article{border-top:1px solid #ccc;padding:1rem 0}p{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#3157d8}small{font-size:.9rem}</style><script type="application/ld+json">'+json+'</script><p>'+escape(R.current.editionLabel+'｜'+R.current.editionCode)+'</p><h1>'+escape(graph['@graph'][0].name)+'</h1><p>'+escape(graph['@graph'][0].description||'出典付きの公開データ。')+'</p><p><a href="data.jsonld" rel="alternate" type="application/ld+json">JSON-LD</a> / <a href="data.ttl" rel="alternate" type="text/turtle">Turtle</a> / <a href="policies.csv">CSV</a> / <a href="readiness.json">公開準備の点検</a></p>'+graph['@graph'].slice(1).map(n=>'<article id="'+escape(n['@id'].split('#').pop())+'"><h2>'+escape(n.name||n['skos:prefLabel']||n['dct:title'])+'</h2>'+Object.entries(n).filter(([k,v])=>!['@id','@type','name','hasPart'].includes(k)&&v!==undefined&&v!==null).map(([k,v])=>'<p><strong>'+escape(labels[k]||k)+'</strong>：'+(Array.isArray(v)?v:[v]).map(v=>v&&v['@id']?'<a href="'+escape(v['@id'])+'">'+escape(v['@id'])+'</a>':escape(v)).join(' / ')+'</p>').join('')+'</article>').join('')+'</html>';
  }
  // Add only deterministic public metadata after the server has validated the policy whitelist.
  // Policy fragment URIs stay unchanged; no inferred identity or source-derivation claims.
  function linkedPublication(graph){
    const g=JSON.parse(JSON.stringify(graph)),nodes=g['@graph'],first=nodes[0],base=first['@id'];
    if(nodes.some(n=>(Array.isArray(n['@type'])?n['@type']:[n['@type']]).includes('dcat:Distribution')))return g;
    const policies=nodes.slice(1),credit=base+'#creator',license=first.license;
    Object.assign(first,{'@type':['CreativeWork','Dataset','dcat:Dataset'],'dct:title':first.name,'dct:description':first.description,'dct:license':license,'dct:creator':ref(credit),'dcat:landingPage':ref(base),'dcat:distribution':['jsonld','turtle','csv'].map(id=>ref(base+'#distribution-'+id))});
    for(const n of policies){
      n.isPartOf=ref(base);n['dct:isPartOf']=ref(base);n['dct:creator']=ref(credit);n['dct:license']=license;
      if(n.spatialCoverage)n['dct:spatial']=n.spatialCoverage;
      if(n.about)n['dct:subject']=n.about;
      if(n.citation?.length)n['dct:references']=n.citation;
    }
    nodes.push({'@id':credit,'@type':'dct:Agent',name:first['mf:publicCreator'],description:'作成者が指定した公開用表示名。本人確認済みの人物IDではありません。'});
    for(const [id,file,media] of [['jsonld','data.jsonld','application/ld+json'],['turtle','data.ttl','text/turtle'],['csv','policies.csv','text/csv']])nodes.push({'@id':base+'#distribution-'+id,'@type':'dcat:Distribution','dct:title':file,'dct:license':license,'dcat:accessURL':ref(base+file),'dcat:downloadURL':ref(base+file),'dcat:mediaType':ref('https://www.iana.org/assignments/media-types/'+media),'dct:description':id==='csv'?'政策一覧の表形式。配布・作成者メタデータはJSON-LD/Turtleを参照。':'政策・作成者・配布情報を含む同じRDFグラフ。'});
    return g;
  }
  const policyNodes=graph=>graph['@graph'].filter(n=>(Array.isArray(n['@type'])?n['@type']:[n['@type']]).includes('mf:PolicyProposal'));
  function publicationCSV(graph){
    const nodes=policyNodes(graph),fields=['@id','name','description','license','mf:publicCreator','spatialCoverage','about','citation','keywords','mf:target','mf:area','mf:indicator','mf:deadline','mf:authority','mf:risks','rdfs:seeAlso','mf:startYear','mf:year1Jpy','mf:year2Jpy','mf:year3Jpy','mf:year4Jpy','mf:costStatus','mf:editionCode','mf:municipalityId','mf:targetCouncilName','mf:targetCouncilType'];
    return csv([fields,...nodes.map(n=>fields.map(k=>{const v=n[k];return safeCSV(v===undefined?'':(Array.isArray(v)?v:[v]).map(x=>x&&typeof x==='object'?x['@id']:x).join(' | '));}))]);
  }
  function readiness(graph){
    const nodes=policyNodes(graph),links=nodes.flatMap(n=>['spatialCoverage','about'].filter(k=>n[k]).map(k=>({policy:n['@id'],relation:k,uri:n[k]['@id']})));
    return {assessment:'公開準備の点検。星数の認証・自動判定ではありません。',publicationURL:graph['@graph'][0]['@id'],checks:[
      {item:'再利用可能な利用条件',status:'prepared'},
      {item:'構造化・非独占形式（JSON-LD・Turtle・CSV）',status:'prepared'},
      {item:'政策ごとのHTTP識別URI',status:'prepared'},
      {item:'対象地域・政策テーマの外部URI',status:links.length?'provided':'missing',linkedPolicies:nodes.filter(n=>n.spatialCoverage||n.about).length,totalPolicies:nodes.length},
      {item:'公開先・識別URIをログインなしで取得できる',status:'unverified'},
      {item:'外部URIの到達性・意味の正しさ・機械可読データ',status:'unverified'}
    ],externalLinks:links,starRequirements:[
      {level:1,requirement:'オープンライセンス付きでWeb公開',fileStatus:'prepared',publicStatus:'unverified'},
      {level:2,requirement:'機械可読の構造化データ',fileStatus:'prepared',publicStatus:'unverified'},
      {level:3,requirement:'非独占形式',fileStatus:'prepared',publicStatus:'unverified'},
      {level:4,requirement:'RDFとHTTP URIで識別し、URIから情報を取得',fileStatus:'prepared',publicStatus:'unverified'},
      {level:5,requirement:'外部データの識別URIへ意味を持つ関係でリンク',fileStatus:links.length?'provided':'missing',publicStatus:'unverified'}
    ],policyCoverage:nodes.map(n=>({policy:n['@id'],semanticLinks:['spatialCoverage','about'].filter(k=>n[k]).map(k=>({relation:k,uri:n[k]['@id']})),references:(n.citation||[]).map(r=>r['@id']),needsExternalDataLink:!n.spatialCoverage&&!n.about})),notes:['出典URLは参照関係です。リンク先が外部の機械可読データかは未検証です。','ファイルの書き出しだけではWeb公開や5つ星達成を保証しません。','JSON-LDとTurtleは同じグラフ。CSVは政策一覧で、配布メタデータを含みません。']};
  }
  const baseReadme=graph=>`# 公開用政策データ\n\n対象版：${R.current.editionLabel}｜${R.current.editionCode}\n対象議会：${R.current.councilName}\n\n公開先：${graph['@graph'][0]['@id']}\n\nindex.html / data.jsonld / data.ttl / policies.csv / readiness.json を同じ公開ディレクトリに配置してください。公開先URLと設置先が一致して初めてリンクが解決します。ZIP保存だけではWeb公開されません。政策の識別子は公開先URLの #policy- 以下です。更新時も公開先URLと政策IDを維持してください。\n\n利用条件：${graph['@graph'][0].license['@id']}\n作成者表示：${graph['@graph'][0]['mf:publicCreator']}。公開前にこの表示名が権利者・作成者として適切か確認してください。行政の参照データは${R.current.name}の出典と条件を保持してください。\n\n入力本文に含まれる個人情報・引用・金額は自動除去されません。バックアップ、プロフィール、コメント、市民の提案、原稿引用、SNSの原文、活動記録、未採用試算は含みません。\n\nreadiness.json は公開準備の点検結果です。公開後はログインしていないブラウザで政策URIとデータを開き、RDFツールで読み取り、外部URIの意味と到達性を確認してください。ファイル生成だけで5つ星達成とは判定しません。\n\n政策の根拠・実現・効果は認証していません。外部データとのcitationは参照関係であり同一性・因果関係ではありません。\n`;
  const readme=graph=>baseReadme(graph)+lodGuide(graph);
  function markup(){return `<p><a class="button" href="sparql-demo/">サンプルをSPARQLで検索</a></p><section class="page-heading"><div><h1>データ出力・再利用</h1><p>政策を公開用に整え、データとして再利用します。</p></div></section><div class="lod-steps"><a href="#lod-demo">1. 保存せずに試す</a><a href="#lod-export">2. 自分の案を書き出す</a><a href="open-data/">3. 公開データを使う</a></div><section id="lod-demo" class="page-panel"><span class="tag">学習用・架空の提案</span><h2>通学路の安全対策を比較する</h2><p>2年間の合計を保ち、年度配分を変えます。保存済み政策は変更しません。</p><div class="lod-demo-grid"><div><label class="label" for="lod-ratio">修正案の初年度配分</label><select id="lod-ratio"><option value="25">初年度25%・翌年度75%</option><option value="50">初年度50%・翌年度50%</option><option value="75">初年度75%・翌年度25%</option></select><div id="lod-comparison" aria-live="polite"></div></div><div class="lod-lineage"><h3>根拠と提案を分ける</h3><ol><li><a href="open-data/id/budget/yk26-f1c7c7ad4006ea/">横浜市の2026年度事業・出典</a></li><li>原案：2027・2028年度に各1億円（架空）</li><li>修正案：年度配分を変更（架空）</li></ol><p class="tiny">参照事業の公式予算と提案費用は別です。効果・実現性・財源を推計した例ではありません。</p><button class="button" type="button" data-action="lod-copy">サンプルを自分の政策へ追加</button></div></div></section><section id="lod-export" class="page-panel"><h2>自分の政策を公開用に整える</h2><p>政策を選び、内容を確認して保存します。Web公開には別途設置が必要です。</p><details class="video-context"><summary>マニフェストのLOD化を動画で見る</summary><div class="video-list"><button type="button" class="video-lesson" data-action="video-open" data-video="24"><span>マニフェストをLOD化する：操作編</span><span class="video-duration">約3分47秒</span></button><button type="button" class="video-lesson" data-action="video-open" data-video="25"><span>マニフェストをLOD化する：公開・連携編</span><span class="video-duration">約4分34秒</span></button></div><p class="tiny">テロップと音楽付きの操作説明図です。一時停止しながら進められます。</p></details><div id="lod-publication"></div></section><section class="page-panel"><h2>公開データを再利用する</h2><p>横浜市の主要事業393件を、円単位・年度・出典付きで提供します。市の全予算を表す一覧ではありません。</p><div class="policy-actions"><a class="button primary" href="open-data/">事業を検索・出典を確認</a><a class="button" href="open-data/catalog.jsonld" download>JSON-LD</a><a class="button" href="open-data/catalog.ttl" download>Turtle</a><a class="button" href="open-data/projects.csv" download>CSV</a><a class="button" href="open-data/reuse.html">再利用の手順・仕様</a></div></section><section class="page-panel"><h2>使って、何が変わったか確かめる</h2><p>政策づくりで確かめたこと・変えたことを記録します。</p><a class="guide-link" href="#impact" data-nav="impact">政策づくりの検証記録シートを開く</a></section>`;}
  function lodGuide(graph){
    const base=graph['@graph'][0]['@id'];
    return `\n## LODの構造と公開後の確認\n\n- マニフェストを schema:Dataset / dcat:Dataset として記述。配布ファイルは dcat:Distribution、取得先は dcat:downloadURL、条件は dct:license で示します。\n- 政策は更新前後で同じ #policy- URI を維持します。所属は dct:isPartOf、作成者は dct:creator、地域は dct:spatial、テーマは dct:subject、出典は dct:references です。\n- 表示名の人物URIは公開セット内だけの識別子です。本人確認や他サービスの人物との同一性を証明しません。出典は参照であり、政策が資料から機械的に導出されたとは主張しません。\n- JSON-LDとTurtleは同じRDFグラフ。CSVは政策一覧で、配布メタデータを含みません。独自項目の定義は ${BASE}vocab/ で確認できます。\n\n1. 承認後、ログインなしで ${base} と ${base}data.jsonld と ${base}data.ttl を取得します。申請しただけではPagesへの反映は完了していません。\n2. 政策URIの #policy- 以下を開き、同じ政策の説明へ到達することを確認します。HTMLにも同じJSON-LDを埋め込んであります。手動設置 Pagesでは任意のAcceptヘッダーによる形式切替を実装していないため、機械利用は明示したファイルURLを使ってください。\n3. RDFツールでJSON-LD/Turtleを読み込み、件数・URI・金額が一致することを確認します。\n4. 対象地域・テーマのURIが外部データの識別子で、意味が政策と一致し、機械可読の説明を取得できるか確認します。出典の一般Webページだけを外部LODとの連携と見なしません。\n5. readiness.jsonのstarRequirementsとpolicyCoverageで、未入力と未検証を確認します。公開・外部リンクの意味と到達性が未確認の間は5つ星達成を表示しません。\n\n標準の説明： https://www.w3.org/DesignIssues/LinkedData / https://www.w3.org/TR/vocab-dcat-3/\n`;
  }
  function impactMarkup(){return `<div class="page-heading"><div><h1>政策づくりの検証記録</h1><p>根拠の確認・案の比較・実践の変化を記録します。</p></div></div><section class="page-panel"><h2>一つのテーマから始める</h2><ol class="lod-process"><li><strong>原案を残す</strong><span>課題と、最初に考えた提案を記録。</span></li><li><strong>データで確かめる</strong><span>対象・年度・出典・費用の条件を確認。</span></li><li><strong>別案を比べる</strong><span>何を変え、なぜ選んだかを説明。</span></li><li><strong>対話して振り返る</strong><span>実際の行動、変化、未解決を記録。</span></li></ol><p>紙・対面の参加も同じシートで扱えます。賛同数や操作回数を政策の正しさ・議員の評価に置き換えません。</p></section><section class="page-panel"><h2>実証シート</h2><p>氏名・連絡先・非公開の相談内容を入れないでください。この入力は運営者へ送信しません。ページ間では保持しますが、再読み込み前にファイルへ保存してください。</p><form id="impact-form"><div class="field-row"><div class="field"><label class="label" for="impact-theme">テーマ</label><input id="impact-theme" name="theme" maxlength="200" required></div><div class="field"><label class="label" for="impact-status">実施状況</label><select id="impact-status" name="status"><option>計画中・未検証</option><option>実施中</option><option>実施済み・結果確認中</option><option>結果を確認済み</option></select></div></div>${[['hypothesis','検証仮説：何を確かめるか','例：根拠を調べることで、対象地域と実施条件が明確になる'],['success','成功基準：何をもって確認するか','例：5人中4人が説明なしで政策比較まで完了。根拠資料を示せる'],['experiment','最小実験：誰が、何を試すか','例：市民3人で1テーマを比較。紙の参加も受け付ける'],['before','利用前の提案・困った点','原案と根拠の有無を記録'],['after','利用後の変更・実際にした行動','修正案を作ったことと、実際の行動を分けて記録'],['evidence','確認できる資料・結果','公開資料のURL、実施日、対象人数、完了人数など。未実施は未検証と記載'],['risk','リスク・限界・うまくいかなかった点','少人数、身内だけの評価、費用や効果の未確認など'],['next','次に確かめること','1か月後の振り返り、別の参加者で再検証など']].map(([k,l,p])=>`<div class="field"><label class="label" for="impact-${k}">${l}</label><textarea id="impact-${k}" name="${k}" maxlength="3000" placeholder="${p}"></textarea></div>`).join('')}<button class="button primary" type="submit">実証シートをCSVで保存</button><button class="button" type="button" id="impact-template">空の実証シートを保存</button><p role="status" id="impact-message"></p></form></section><section class="page-panel"><h2>公開する際の約束</h2><p>実施前の目標と、実施後に確認した結果を区別してください。引用・写真・記録の公開は参加者の同意を確認します。少人数の結果から、市全体の政策効果を断定しません。</p><p>現在、このサイトで第三者による効果検証・候補者の利用実績は公表していません。</p><a href="#open-data" data-nav="open-data">データ出力・再利用へ戻る</a></section>`;}
  let impactDraft={};
  function mountImpact(el,download){const form=el.querySelector('#impact-form');for(const [k,v] of Object.entries(impactDraft))if(form.elements[k])form.elements[k].value=v;
    const read=()=>{impactDraft=Object.fromEntries(new FormData(form));};form.addEventListener('input',read);form.addEventListener('change',read);
    const save=blank=>{read();download(blank?'manifelator-impact-template.csv':'manifelator-impact-record.csv',csv([['項目','記録'],...Array.from(form.elements).filter(e=>e.name).map(e=>[e.labels?.[0]?.textContent||e.name,blank?'':safeCSV(e.value)])]),'text/csv;charset=utf-8');el.querySelector('#impact-message').textContent='CSVを保存しました。Web公開・運営者への送信はしていません。';};
    form.addEventListener('submit',e=>{e.preventDefault();save(false);});el.querySelector('#impact-template').addEventListener('click',()=>save(true));}
  function mount(el,{getExport,download,copySample}){
    const money=n=>new Intl.NumberFormat('ja-JP').format(n)+'円';
    const compare=()=>{const ratio=Number(el.querySelector('#lod-ratio').value),values=[200000000*ratio/100,200000000*(100-ratio)/100];el.querySelector('#lod-comparison').innerHTML=`<div class="table-scroll"><table><caption>原案と修正案の費用（架空の条件）</caption><thead><tr><th>年度</th><th>原案</th><th>修正案</th></tr></thead><tbody>${values.map((v,i)=>`<tr><th>${2027+i}</th><td>${money(100000000)}</td><td>${money(v)}<div class="lod-bar" style="--width:${v/2000000}%" aria-hidden="true"></div></td></tr>`).join('')}<tr><th>2年間合計</th><td>${money(200000000)}</td><td>${money(values.reduce((a,b)=>a+b,0))}</td></tr></tbody></table></div><p class="tiny">年度配分は変わりますが、合計は同じです。効果の大小はこの比較から判断できません。</p>`;};compare();el.querySelector('#lod-ratio').addEventListener('change',compare);
    el.querySelector('[data-action="lod-copy"]').addEventListener('click',()=>copySample(Number(el.querySelector('#lod-ratio').value)));
    const x=getExport(),box=el.querySelector('#lod-publication');
    if(!x.policies.length){box.innerHTML='<p>まだ自分の政策はありません。上のサンプルを追加するか、政策を作成してください。</p><a class="button" href="#dashboard" data-nav="dashboard">政策をつくる</a>';return;}
    box.innerHTML=`<form id="lod-form"><fieldset><legend>書き出す政策を選ぶ</legend>${x.policies.map(p=>`<details class="lod-policy"><summary><label><input type="checkbox" name="policy" value="${escape(p.id)}"> ${escape(p.title)}</label></summary><p>${escape(p.rationale||'本文は未入力')}</p><p>対象：${escape(p.target)} / 確認指標：${escape(p.kpi)}</p><p>地域：${escape(p.area)} / 期限：${escape(p.deadline)}</p><p>実施条件：${escape(p.authority)} / 限界：${escape(p.risks)}</p>${x.outputOptions.showBudget?`<p>提案額（円）：${(p.yearlyProposedJpy||[]).map((v,i)=>`${x.profile.startYear+i}年度 ${v===null?"未積算":v===undefined?"計上なし":money(v)}`).join(" / ")}</p>`:"<p>自動金額欄は非表示です。本文内の金額はそのままです。</p>"}<p class="tiny">出典：${(p.sourceUrls||[]).map(escape).join(' / ')||'未入力'}</p><details><summary>外部データとつなぐ（任意）</summary><p class="tiny">対象地域や政策テーマを表すデータの識別URIを入力します。自由記述の地域名・タグから自動推定しません。参照サイトのURLとは区別し、リンク先の意味を確認してください。この欄は今回の出力にだけ使い、政策の保存データには追加しません。</p>${[['region','対象地域のURI'],['theme','政策テーマのURI']].map(([key,label])=>`<div class="field"><label class="label" for="lod-${key}-${escape(p.id)}">${label}</label><input id="lod-${key}-${escape(p.id)}" data-link-policy="${escape(p.id)}" data-link-relation="${key}" type="url" maxlength="2000" placeholder="https://…" autocomplete="off"></div>`).join('')}</details></details>`).join('')}</fieldset><p>利用条件：${escape(x.license)} / 予算額：${x.outputOptions.showBudget?'表示':'非表示'}</p><a href="#manifest" data-nav="manifest">利用条件・予算表示を変更</a><div class="field"><label class="label" for="lod-credit">公開する作成者名</label><input id="lod-credit" required maxlength="200" autocomplete="off" placeholder="公開用の表示名"><small>プロフィールから自動転記しません。ここで入力した名前だけを公開用ファイルに含めます。</small></div><div class="field"><label class="label" for="lod-election-name">選挙名（任意・公開用）</label><input id="lod-election-name" maxlength="200" autocomplete="off" placeholder="例：横浜市議会議員選挙"><small>プロフィールから自動転記しません。入力した場合だけ公開用ファイルに含めます。</small></div><div class="field"><label class="label" for="lod-election-district">選挙区（任意・公開用）</label><input id="lod-election-district" maxlength="200" autocomplete="off" placeholder="例：保土ケ谷区"></div><div class="field"><label class="label" for="lod-election-affiliation">所属（任意・公開用）</label><input id="lod-election-affiliation" maxlength="200" autocomplete="off" placeholder="例：無所属"></div><div class="field"><label class="label" for="lod-base">設置予定の公開先URL</label><input id="lod-base" type="url" required maxlength="2000" placeholder="https://example.jp/policy/" autocomplete="off"><small>自分が管理する設置先を入力します。このアプリが自動公開することはありません。</small></div><label class="checkbox-row"><input id="lod-rights" type="checkbox" required>選択した本文・対象・指標・実施条件・リスク・出典を確認しました。公開する権利があり、個人情報や非公開情報を含みません。</label><p class="tiny">プロフィール、原稿引用、SNS原文、コメント、提案への回答、活動記録、未採用試算は除外します。本文中の個人情報・金額は自動除去されません。</p><div class="field"><label class="label" for="lod-format">出力形式</label><select id="lod-format"><option value="zip">公開用セット（ZIP）</option><option value="jsonld">JSON-LD</option><option value="ttl">Turtle（RDF）</option><option value="csv">CSV</option></select></div><button class="button primary" type="submit">公開用データを保存</button><p class="tiny">JSON-LD・Turtle・CSVは同じ政策URIと利用条件を含みます。ZIPには閲覧ページと公開準備の点検結果も入ります。Web公開と外部データの確認が済むまでは、5つ星達成とは判定しません。</p><p id="lod-status" role="status"></p></form>`;
    box.querySelector('form').addEventListener('submit',e=>{
      e.preventDefault();const status=box.querySelector('#lod-status');
      try{
        const selected=[...box.querySelectorAll('[name="policy"]:checked')].map(e=>e.value),connections={};
        for(const input of box.querySelectorAll('[data-link-policy]'))if(selected.includes(input.dataset.linkPolicy)){
          connections[input.dataset.linkPolicy] ||= {};connections[input.dataset.linkPolicy][input.dataset.linkRelation]=input.value;
        }
        const election={electionName:box.querySelector('#lod-election-name')?.value||'',electoralDistrict:box.querySelector('#lod-election-district')?.value||'',affiliation:box.querySelector('#lod-election-affiliation')?.value||''};
        const g=linkedPublication(publication(getExport(),box.querySelector('#lod-base').value,selected,box.querySelector('#lod-rights').checked,box.querySelector('#lod-credit').value,connections,election));
        const formats={jsonld:{name:'data.jsonld',text:JSON.stringify(g,null,2),type:'application/ld+json'},ttl:{name:'data.ttl',text:rdf(g),type:'text/turtle'},csv:{name:'policies.csv',text:publicationCSV(g),type:'text/csv;charset=utf-8'}},format=box.querySelector('#lod-format').value;
        if(format==='zip'){
          const files=[{name:'index.html',text:documentHTML(g)},...Object.values(formats),{name:'README.md',text:readme(g)},{name:'readiness.json',text:JSON.stringify(readiness(g),null,2)}];
          download('manifelator-publication.zip',root.ManifelatorOutput.zip(files.map(f=>({name:f.name,bytes:new TextEncoder().encode(f.text)}))),'application/zip');
        }else{const f=formats[format];download(f.name,f.text,f.type);}
        const report=readiness(g),count=report.externalLinks.length;
        status.textContent='公開用データを保存しました。Web公開はまだ行われていません。対象地域・テーマの外部リンク：'+count+'件。公開先の取得と外部リンクの意味・機械可読性は未検証です。';
      }catch(e){status.textContent=e.message;}
    });
  }
  const api={BASE,CC,context,officialGraph,sampleGraph,publication,linkedPublication,publicationCSV,readiness,rdf,documentHTML,readme,markup,mount,impactMarkup,mountImpact,escape,csv};
  root.ManifelatorOpenData=api;if(typeof module==='object')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
