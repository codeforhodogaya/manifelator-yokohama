import {QueryEngine} from '@comunica/query-sparql-rdfjs';
import {Store,DataFactory} from 'n3';
import {Parser} from 'sparqljs';
const engine=new QueryEngine(),parser=new Parser(),D=DataFactory;
const convert=t=>t.type==='uri'?D.namedNode(t.value):D.literal(t.value,t.datatype?D.namedNode(t.datatype):undefined);
// No external graph or SERVICE access: querying public registry data is read-only.
function validate(query){if(typeof query!=='string'||query.length>65536)throw Error('検索は65536文字以内です。');const ast=parser.parse(query);if(ast.type!=='query'||ast.queryType!=='SELECT')throw Error('SELECT検索のみ利用できます。');if(ast.from)throw Error('外部グラフは検索できません。');const scan=node=>{if(!node||typeof node!=='object')return;if(node.type==='service')throw Error('外部SERVICEは検索できません。');for(const v of Object.values(node))if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);};scan(ast);return ast;}
export async function queryRegistry(query,triples){const ast=validate(query),store=new Store(triples.map(([s,p,o])=>D.quad(convert(s),convert(p),convert(o))));const result=await engine.query(query,{sources:[store],queryFormat:{language:'sparql',version:'1.1'},httpTimeout:5000});if(result.resultType!=='bindings')throw Error('SELECT検索のみ利用できます。');const metadata=await result.metadata(),stream=await result.execute(),bindings=[];let bytes=0;const vars=metadata.variables.map(v=>(v.variable||v).value);for await(const binding of stream){const row={};for(const v of vars){const t=binding.get(v);if(t)row[v]=t.termType==='NamedNode'?{type:'uri',value:t.value}:t.termType==='BlankNode'?{type:'bnode',value:t.value}:{type:'literal',value:t.value,...(t.language?{'xml:lang':t.language}:t.datatype?{datatype:t.datatype.value}:{})};}bytes+=JSON.stringify(row).length;if(bytes>1000000){stream.destroy?.();throw Error('検索結果が大きすぎます。条件を絞ってください。');}bindings.push(row);if(bindings.length>=500){stream.destroy?.();break;}}
return {head:{vars},results:{bindings}};
}
