/* Exact, local output only. No screenshots, remote images, fonts or network requests. */
(function (root) {
  'use strict';
  const WIDTH = 1080, MAX_HEIGHT = 2000, PAD = 64, MAX_PAGES = 300;
  const FAMILY = '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  const font = (size, weight = 400) => `${weight} ${size}px ${FAMILY}`;
  const publicKeys = ['id','officialId','title','category','action','scheduleType','start','years','area','target',
    'rationale','kpi','deadline','authority','risks','snsSource','evidenceUrl','evidenceUrls','createdAt','updatedAt',
    'serviceRecordId','serviceURI','geography','mapInManifest','draftURI','draftManifestURI','draftURIStatus','sourceUrls','policyOrigin','policyOriginLabel','implementationYears','tags','relatedPolicyIds','referencePages','budgetReferences'];
  function publicManifest(input, showBudget) {
    const output = {...input, outputOptions:{...input.outputOptions,showBudget}};
    if (showBudget) return output;
    delete output.totals;
    output.policies = input.policies.map(p => {
      const clean = Object.fromEntries(publicKeys.filter(k => Object.hasOwn(p,k)).map(k => [k,p[k]]));
      clean.officialReference = p.officialReference ? Object.fromEntries(
        ['id','title','department','category','sourceRow'].filter(k => Object.hasOwn(p.officialReference,k)).map(k => [k,p.officialReference[k]])
      ) : null;
      return clean;
    });
    return output;
  }
  function wrap(ctx, text, size, weight = 400, width = WIDTH - PAD * 2) {
    ctx.font = font(size, weight);
    const rows = [];
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ja',{granularity:'grapheme'}) : null;
    for (const paragraph of String(text ?? '').replace(/\r\n?/g,'\n').split('\n')) {
      let line = '';
      const chars = segmenter ? [...segmenter.segment(paragraph)].map(x=>x.segment) : Array.from(paragraph);
      for (const char of chars) {
        if (line && ctx.measureText(line + char).width > width) { rows.push(line);line = char; }
        else line += char;
      }
      rows.push(line);
    }
    return rows;
  }
  const textRows = (ctx,text,size,weight,color,width) => wrap(ctx,text,size,weight,width).map(text => ({kind:'text',text,size,weight,color,height:Math.ceil(size*1.5)}));
  function layout(sections, ctx, footer) {
    const foot = [...footer.flatMap(line => textRows(ctx,line,24,400,'#566580')), ...textRows(ctx,'画像',24,400,'#566580')];
    const footHeight = foot.reduce((n,r)=>n+r.height,0)+48;
    const pages = [];
    for (const section of sections) {
      const heading = [
        ...textRows(ctx,'MANIFELATOR / ' + section.label,26,600,'#3157d8'),
        ...textRows(ctx,section.title,44,700,'#172b4d'),
      ];
      const topHeight = heading.reduce((n,r)=>n+r.height,0)+PAD+24;
      const rows = [];
      for (const block of section.blocks) {
        if (block.visualization) {
          const chart=block.visualization,scene=root.ManifelatorVisualizations.scene(chart,root.ManifelatorModel);
          rows.push({kind:'visualization',chart,height:Math.ceil(scene.height*(WIDTH-PAD*2)/scene.width)+24});
        } else if (block.chart) {
          const names=wrap(ctx,block.label,32,600,570);
          rows.push({kind:'bar',label:names,value:block.value,ratio:block.ratio,height:names.length*48+50});
        } else {
          rows.push(...textRows(ctx,block.label,30,600,'#3157d8').map(r=>({...r,isLabel:true})));
          rows.push(...textRows(ctx,block.text,40,400,'#172b4d'));
          rows.push({kind:'gap',height:18});
        }
      }
      const parts = [];
      let body=[],height=topHeight;
      function flush() { if(body.length) {parts.push({body,height});body=[];height=topHeight;} }
      for(let i=0;i<rows.length;i++) {
        const row=rows[i],reserve=row.isLabel ? (rows[i+1]?.height || 0) : 0;
        if(height+row.height+reserve>MAX_HEIGHT-footHeight-PAD) flush();
        if(height+row.height>MAX_HEIGHT-footHeight-PAD) throw Error('画像に収まらない見出しがあります。政策名・作成者名を短くしてください。');
        body.push(row);height+=row.height;
      }
      flush();
      if(!parts.length) parts.push({body:[],height:topHeight});
      parts.forEach((part,index)=>{
        const page={heading,body:part.body,footer:foot.map((r,i)=>i===foot.length-1?{...r,text:`画像 ${index+1}/${parts.length}`} : r),bodyY:topHeight,height:Math.min(MAX_HEIGHT,Math.max(640,part.height+footHeight+PAD)),
          part:index+1,parts:parts.length,title:section.title};
        page.alt=[section.label,section.title,`画像 ${page.part}/${page.parts}`, ...part.body.filter(r=>r.kind!=='gap').map(r=>r.kind==='visualization'?r.chart.rows.map(v=>`${v.label}：${v.value}`).join(' / '):r.kind==='bar'?r.label.join('')+'：'+r.value:r.text), ...footer].join('\n');
        pages.push(page);
        if(pages.length>MAX_PAGES) throw Error('画像が300枚を超えます。政策を選んで分けて出力してください。');
      });
    }
    return pages;
  }
  function draw(canvas, page) {
    canvas.width=WIDTH;canvas.height=page.height;
    const ctx=canvas.getContext('2d');
    if(!ctx) throw Error('このブラウザでは画像を生成できません。印刷／PDFをご利用ください。');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,WIDTH,page.height);
    ctx.fillStyle='#3157d8';ctx.fillRect(0,0,WIDTH,12);
    ctx.textBaseline='top';ctx.textAlign='left';
    const line=(r,x,y)=>{ctx.font=font(r.size,r.weight);ctx.fillStyle=r.color;ctx.fillText(r.text,x,y);};
    let y=PAD;
    for(const r of page.heading){line(r,PAD,y);y+=r.height;}
    y=page.bodyY;
    for(const r of page.body) {
      if(r.kind==='visualization') root.ManifelatorVisualizations.canvas(ctx,r.chart,root.ManifelatorModel,PAD,y,WIDTH-PAD*2);
      if(r.kind==='text') line(r,PAD,y);
      if(r.kind==='bar') {
        r.label.forEach((text,i)=>line({text,size:32,weight:600,color:'#172b4d'},PAD,y+i*48));
        ctx.font=font(30,600);ctx.fillStyle='#172b4d';ctx.textAlign='right';ctx.fillText(r.value,WIDTH-PAD,y);ctx.textAlign='left';
        const barY=y+r.label.length*48+4;
        ctx.fillStyle='#edf2ff';ctx.fillRect(PAD,barY,WIDTH-PAD*2,18);
        ctx.fillStyle='#3157d8';ctx.fillRect(PAD,barY,(WIDTH-PAD*2)*Math.max(0,Math.min(1,r.ratio)),18);
      }
      y+=r.height;
    }
    const footerHeight=page.footer.reduce((n,r)=>n+r.height,0);
    y=page.height-PAD-footerHeight;
    ctx.fillStyle='#e1e6ef';ctx.fillRect(PAD,y-24,WIDTH-PAD*2,2);
    for(const r of page.footer){line(r,PAD,y);y+=r.height;}
    return canvas;
  }
  function png(canvas) {
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNGの生成に失敗しました。')), 'image/png'));
  }
  function crc32(bytes) {
    let crc=0xffffffff;
    for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    return (crc^0xffffffff)>>>0;
  }
  // Uncompressed ZIP: PNG data is already compressed. ASCII file names, UTF-8 text content.
  function zip(files) {
    const chunks=[],central=[];let offset=0;
    for(const file of files){
      const name=new TextEncoder().encode(file.name),data=file.bytes,crc=crc32(data);
      const local=new Uint8Array(30+name.length),v=new DataView(local.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true);
      v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);
      const record=new Uint8Array(46+name.length),c=new DataView(record.buffer);
      c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(14,33,true);
      c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);record.set(name,46);
      chunks.push(local,data);central.push(record);offset+=local.length+data.length;
    }
    const size=central.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);
    e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);
    return new Blob([...chunks,...central,end],{type:'application/zip'});
  }
  root.ManifelatorOutput={WIDTH,MAX_HEIGHT,publicManifest,wrap,layout,draw,png,zip};
  if(typeof module!=='undefined')module.exports=root.ManifelatorOutput;
})(typeof window!=='undefined'?window:globalThis);
