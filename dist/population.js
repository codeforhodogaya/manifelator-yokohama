'use strict';
/* 横浜市オープンデータ「年齢（各歳）、行政区、男女別人口」（横浜市統計書 第2章 人口）を
   年齢帯別に集計した静的データと、政策の対象地域から対象者数の目安を返すモジュール。
   出典: 横浜市オープンデータポータル https://data.city.yokohama.lg.jp/dataset/seisaku_02
   ライセンス: CC BY（ポータル表記 Creative Commons Attribution）。取得日 2026-12-07。 */
(function(root){
  const DATA={
 "横浜市": {
  "total": 3769584,
  "age0_14": 409362,
  "age15_64": 2326538,
  "age65_74": 385460,
  "age75plus": 549435,
  "unknown": 98789,
  "age65plus": 934895
 },
 "鶴見区": {
  "total": 297511,
  "age0_14": 33406,
  "age15_64": 193099,
  "age65_74": 27829,
  "age75plus": 34171,
  "unknown": 9006,
  "age65plus": 62000
 },
 "神奈川区": {
  "total": 251783,
  "age0_14": 25414,
  "age15_64": 163927,
  "age65_74": 22793,
  "age75plus": 30118,
  "unknown": 9531,
  "age65plus": 52911
 },
 "西区": {
  "total": 107420,
  "age0_14": 10922,
  "age15_64": 73620,
  "age65_74": 9126,
  "age75plus": 11018,
  "unknown": 2734,
  "age65plus": 20144
 },
 "中区": {
  "total": 153441,
  "age0_14": 13468,
  "age15_64": 95742,
  "age65_74": 15918,
  "age75plus": 18425,
  "unknown": 9888,
  "age65plus": 34343
 },
 "南区": {
  "total": 199270,
  "age0_14": 17744,
  "age15_64": 123889,
  "age65_74": 21907,
  "age75plus": 29488,
  "unknown": 6242,
  "age65plus": 51395
 },
 "港南区": {
  "total": 211711,
  "age0_14": 22155,
  "age15_64": 123807,
  "age65_74": 24111,
  "age75plus": 37684,
  "unknown": 3954,
  "age65plus": 61795
 },
 "保土ケ谷区": {
  "total": 205266,
  "age0_14": 20509,
  "age15_64": 124623,
  "age65_74": 21879,
  "age75plus": 31974,
  "unknown": 6281,
  "age65plus": 53853
 },
 "旭区": {
  "total": 240501,
  "age0_14": 25534,
  "age15_64": 139202,
  "age65_74": 27640,
  "age75plus": 44416,
  "unknown": 3709,
  "age65plus": 72056
 },
 "磯子区": {
  "total": 164435,
  "age0_14": 17397,
  "age15_64": 94743,
  "age65_74": 18529,
  "age75plus": 26599,
  "unknown": 7167,
  "age65plus": 45128
 },
 "金沢区": {
  "total": 193191,
  "age0_14": 18836,
  "age15_64": 110583,
  "age65_74": 24403,
  "age75plus": 34906,
  "unknown": 4463,
  "age65plus": 59309
 },
 "港北区": {
  "total": 365705,
  "age0_14": 42562,
  "age15_64": 240147,
  "age65_74": 30663,
  "age75plus": 40085,
  "unknown": 12248,
  "age65plus": 70748
 },
 "緑区": {
  "total": 182598,
  "age0_14": 21346,
  "age15_64": 111955,
  "age65_74": 18390,
  "age75plus": 27647,
  "unknown": 3260,
  "age65plus": 46037
 },
 "青葉区": {
  "total": 307875,
  "age0_14": 35884,
  "age15_64": 192937,
  "age65_74": 31342,
  "age75plus": 41312,
  "unknown": 6400,
  "age65plus": 72654
 },
 "都筑区": {
  "total": 214698,
  "age0_14": 28787,
  "age15_64": 140102,
  "age65_74": 18531,
  "age75plus": 24021,
  "unknown": 3257,
  "age65plus": 42552
 },
 "戸塚区": {
  "total": 282200,
  "age0_14": 33522,
  "age15_64": 169884,
  "age65_74": 29253,
  "age75plus": 44564,
  "unknown": 4977,
  "age65plus": 73817
 },
 "栄区": {
  "total": 120343,
  "age0_14": 12610,
  "age15_64": 68512,
  "age65_74": 13142,
  "age75plus": 24102,
  "unknown": 1977,
  "age65plus": 37244
 },
 "泉区": {
  "total": 150436,
  "age0_14": 16408,
  "age15_64": 87981,
  "age65_74": 17017,
  "age75plus": 27422,
  "unknown": 1608,
  "age65plus": 44439
 },
 "瀬谷区": {
  "total": 121200,
  "age0_14": 12858,
  "age15_64": 71785,
  "age65_74": 12987,
  "age75plus": 21483,
  "unknown": 2087,
  "age65plus": 34470
 }
};
  const WARD_NAMES={tsurumi:'鶴見区',kanagawa:'神奈川区',nishi:'西区',naka:'中区',minami:'南区',hodogaya:'保土ケ谷区',isogo:'磯子区',kanazawa:'金沢区',kohoku:'港北区',totsuka:'戸塚区',konan:'港南区',asahi:'旭区',midori:'緑区',seya:'瀬谷区',sakae:'栄区',izumi:'泉区',aoba:'青葉区',tsuzuki:'都筑区'};
  const SOURCE={title:'年齢（各歳）、行政区、男女別人口／最新掲載：令和7年',publisher:'横浜市',datasetUrl:'https://data.city.yokohama.lg.jp/dataset/seisaku_02',resourceUrl:'https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/tokeisho/02.files/t020500.csv',license:'CC BY',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',year:2025,retrieved:'2026-12-07'};
  const BANDS=['total','age0_14','age15_64','age65_74','age75plus','age65plus'];
  function empty(){return {total:0,age0_14:0,age15_64:0,age65_74:0,age75plus:0,age65plus:0};}
  function addInto(acc,row){for(const b of BANDS)acc[b]+=row[b]||0;}
  function summary(geography){
    if(!geography||typeof geography!=='object')return null;
    if(geography.citywide){const row=DATA['横浜市'];if(!row)return null;const s=empty();addInto(s,row);return {areas:['横浜市全域'],...s};}
    const districts=Array.isArray(geography.districts)?geography.districts:[];
    if(!districts.length)return null;
    const s=empty(),areas=[];
    for(const id of districts){const name=WardName(id);if(!name||!DATA[name])continue;areas.push(name);addInto(s,DATA[name]);}
    if(!areas.length)return null;
    return {areas,...s};
  }
  function WardName(id){return WARD_NAMES[id]||null;}
  const api={data:DATA,source:SOURCE,wardNames:WARD_NAMES,summary};
  root.ManifelatorPopulation=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
