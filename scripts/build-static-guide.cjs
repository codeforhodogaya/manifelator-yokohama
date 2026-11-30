const fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM(fs.readFileSync('docs/SCREEN-GUIDE-sites-0.35.0.html','utf8')),d=dom.window.document;
for(const id of ['activity','registry','citizen','maps','search'])d.getElementById(id)?.remove();
for(const a of d.querySelectorAll('a'))if(/(?:#(?:activity|registry|citizen|maps|analysis|legal)|\/citizens\/|\/maps\/)/.test(a.getAttribute('href')||''))a.remove();
const p=d.createElement('p');p.className='note';p.textContent='0.35.1-static.1／GitHub Pages版・候補版。図解は従来版をもとにしています。共有台帳・共通地図・市民投稿・共有対話・GitHub公開連携は提供しません。サイト・SNSの本文は貼付、PDF・チラシはファイルから取り込みます。';d.getElementById('guide-main').prepend(p);
fs.writeFileSync('dist/screen-guide/index.html',dom.serialize());
