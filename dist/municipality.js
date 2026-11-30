/* MIT License. Deployment profile; not an end-user municipality switch. */
(function (root) {
  'use strict';
  function createProfile(input) {
    const p = {...input};
    if(!/^[a-z][a-z0-9-]*$/.test(p.id)||!['city','prefecture'].includes(p.level))throw Error('Invalid municipality identity');
    for(const key of ['name','editionLabel','brandLabel','defaultArea','workspaceKey','projectIdPrefix'])if(typeof p[key]!=='string'||!p[key].trim())throw Error('Missing municipality setting: '+key);
    if(!p.workspaceKey.includes('.'+p.id+'.'))throw Error('Workspace key must be isolated by municipality');
    for(const key of ['officialURL','catalogBase','vocabularyBase','sourceURL','termsURL']){
      const u=new URL(p[key]);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Invalid municipality URL: '+key);
    }
    if(!p.catalogBase.endsWith('/')||!p.vocabularyBase.endsWith('/'))throw Error('Data bases must end with /');
    if(!Number.isInteger(p.fiscalYear)||!Number.isInteger(p.defaultStartYear)||!/^[a-f0-9]{64}$/.test(p.datasetHash))throw Error('Invalid dataset version');
    if(p.editionCode!==undefined&&(!/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+$/.test(p.editionCode)||!['city_council','prefectural_assembly'].includes(p.councilType)||typeof p.councilName!=='string'||!p.councilName.trim()))throw Error('Invalid council edition');
    return Object.freeze(p);
  }
  const current=createProfile({
    id:'yokohama',level:'city',name:'横浜市',editionLabel:'横浜市議会版',brandLabel:'YOKOHAMA-SHIGI',defaultArea:'横浜市全域',
    editionCode:'YOKOHAMA-SHIGI',councilName:'横浜市議会',councilType:'city_council',
    workspaceKey:'manifelator.yokohama.workspace.v1',projectIdPrefix:'yk26-',
    officialURL:'https://www.city.yokohama.lg.jp/',
    catalogBase:'https://codeforhodogaya.github.io/manifelator-yokohama/open-data/',
    vocabularyBase:'https://codeforhodogaya.github.io/manifelator-yokohama/open-data/',
    termsURL:'https://data.city.yokohama.lg.jp/terms.html',
    sourceURL:'https://www.city.yokohama.lg.jp/city-info/zaisei/jokyo/yosan/r8/r8yosan.files/R8yosan-shuyou.csv',
    fiscalYear:2026,defaultStartYear:2027,
    datasetHash:'9d7d693bb627f95af24f0532a64d8923871ea9717075a65be677dbc87dce7adc'
  });
  function assertDataset(data,profile=current) {
    const m=data?.metadata;
    if(!m||m.sha256!==profile.datasetHash||m.fiscalYear!==profile.fiscalYear||m.url!==profile.sourceURL||!Array.isArray(data.projects)||!data.projects.length||data.projects.some(p=>typeof p.id!=='string'||!p.id.startsWith(profile.projectIdPrefix)))throw Error('自治体設定と参照データが一致しません。公開前に出典・年度・識別子を確認してください。');
    return profile;
  }
  function edition(profile=current){return {code:profile.editionCode||profile.brandLabel,label:profile.editionLabel,municipalityId:profile.id,municipalityName:profile.name,councilName:profile.councilName||'',councilType:profile.councilType||''};}
  function fileName(name,profile=current){if(!String(name).startsWith('manifelator-'))return name;const prefix='manifelator-'+(profile.editionCode||profile.brandLabel).toLowerCase();return name.startsWith(prefix+'-')?name:prefix+'-'+String(name).replace(/^manifelator-/,'');}
  const api={current,createProfile,assertDataset,edition,fileName};
  root.ManifelatorMunicipality=api;
  if(typeof module==='object')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
