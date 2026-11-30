"""Optional RDF integration check: install rdflib, then run from the project root."""
import json
import subprocess
from rdflib import Graph, URIRef
from rdflib.compare import isomorphic

program = r'''
const L=require('./dist/open-data.js');
const g=L.linkedPublication(L.publication({license:'CC-BY-4.0',profile:{startYear:2027},outputOptions:{showBudget:true},policies:[{id:'a/b',title:'安全',rationale:'改行\nと引用"・日本語',yearlyProposedJpy:[100000000,0],sourceUrls:['https://example.org/source']}]},'https://example.org/manifest/',['a/b'],true,'公開名',{'a/b':{region:'http://www.wikidata.org/entity/Q38283'}}));
console.log(JSON.stringify({g,ttl:L.rdf(g),html:L.documentHTML(g)}));
'''
result = json.loads(subprocess.check_output(['node', '-e', program], text=True))
jsonld = Graph().parse(data=json.dumps(result['g']), format='json-ld')
turtle = Graph().parse(data=result['ttl'], format='turtle')
assert isomorphic(jsonld, turtle), 'JSON-LD and Turtle differ'
assert len(list(turtle.subjects(URIRef('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'), URIRef('http://www.w3.org/ns/dcat#Distribution')))) == 3
embedded = result['html'].split('<script type="application/ld+json">')[1].split('</script>')[0]
assert isomorphic(jsonld, Graph().parse(data=embedded, format='json-ld'))
print(f'PASS: JSON-LD / Turtle / HTML embedded RDF are isomorphic ({len(turtle)} triples)')
