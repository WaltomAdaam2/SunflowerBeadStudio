import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const fixture=(name='Fern',other='A2')=>({name:name+'.svg',mimeType:'image/svg+xml',buffer:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" data-grid-rows="70" data-grid-cols="70"><title>${name}</title><g data-row="0" data-col="0" data-mard="H02"><rect fill="#ffffff"/></g><g data-row="32" data-col="25" data-mard="${other}"><rect fill="#ddaa33"/></g><g data-row="33" data-col="25" data-mard="A10"><rect style="fill:rgb(12, 32, 44)"/></g><text>H02 × 3</text></svg>`)});
const upload=(p,files)=>p.locator('input[accept*=".svg"]').setInputFiles(files);
const resumeLast=page=>page.locator('.last-pattern button').click();
test.beforeEach(async({page})=>{await page.goto('./');});
test('licensed local icons render in the mobile toolbar and editor',async({page})=>{
  await page.setViewportSize({width:390,height:820});
  const license=page.getByRole('link',{name:/Phosphor.*MIT/});
  const response=await page.request.get(await license.evaluate(a=>a.href));
  expect(await response.text()).toContain('Copyright (c) 2023 Phosphor Icons');
  await upload(page,fixture());
  const edit=page.getByRole('button',{name:'编辑图纸'});
  await expect.poll(()=>edit.locator('use').evaluate(use=>use.getBBox().width)).toBeGreaterThan(0);
  await edit.click();
  const undo=page.getByRole('button',{name:'撤销',exact:true});
  await expect(undo.locator('use')).toHaveAttribute('href',/phosphor\.svg#arrow-u-up-left$/);
  await expect.poll(()=>undo.locator('use').evaluate(use=>use.getBBox().width)).toBeGreaterThan(0);
});
test('first visit, language, theme and empty library',async({page})=>{
  await expect(page.getByText('图纸库还是空的')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.getByRole('button',{name:'English'}).click();
  await page.getByRole('button',{name:'Settings'}).click();
  await page.getByLabel('Appearance').selectOption('dark');
  await page.getByRole('button',{name:'Done'}).click();await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.getByText('Your library is empty')).toBeVisible();
  expect(await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name).filter(u=>/converter-|worker-/.test(u)))).toEqual([]);
});
test('library icons and their labels fit phone, iPad and desktop layouts',async({page})=>{
  await upload(page,fixture());await expect(page.getByRole('heading',{name:'Fern'})).toBeVisible();
  await page.reload();
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    for(const [label,name] of [['设置','gear'],['打开 SVG 图纸','folder-open'],['上次打开','clock-counter-clockwise'],['删除','trash']]){
      const item=page.getByText(label,{exact:true});
      const glyph=item.locator('use');
      await expect(item).toBeInViewport();
      await expect(glyph).toHaveAttribute('href',new RegExp('#'+name+'$'));
      await expect.poll(()=>glyph.evaluate(use=>use.getBBox().width)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
test('legacy blank borders, per-pattern restore, sort, visibility and SVG round trip',async({page})=>{
  await upload(page,[fixture(),fixture('Bud','B1')]);
  await expect(page.locator('.card-open strong')).toHaveText(['Fern','Bud']);
  await page.locator('.card-open').filter({hasText:'Fern'}).click();
  await expect(page.getByRole('heading',{name:'Fern'})).toBeVisible();
  await expect(page.getByText('70 × 70 · 3 色 · 3 颗')).toBeVisible();
  await expect(page.getByText(/H02 · 3 → 1/)).toBeVisible();
  const white=page.locator('.swatches button').filter({hasText:'H02'});
  await white.focus();await white.press('Enter');await expect(white).toBeFocused();
  for(const sort of ['few','codeAsc','codeDesc','many']){await page.getByLabel('排序',{exact:true}).selectOption(sort);await expect(white).toHaveAttribute('aria-pressed','true');}
  for(const v of ['0','50','100','15']){await page.locator('input[type=range]').fill(v);await expect(page.locator('.slider output')).toHaveText(v+'%');}
  await page.getByRole('button',{name:'图纸库',exact:true}).click();
  await page.locator('.card-open').filter({hasText:'Bud'}).click();
  await page.locator('.swatches button').filter({hasText:'B1'}).click();await page.locator('input[type=range]').fill('25');
  await page.waitForTimeout(250);await page.reload();
  await expect(page.getByRole('heading',{name:'我的图纸'})).toBeVisible();await resumeLast(page);
  await expect(page.getByRole('heading',{name:'Bud'})).toBeVisible();await expect(page.locator('.slider output')).toHaveText('25%');
  await expect(page.locator('.swatches .chosen')).toContainText('B1');
  await page.getByRole('button',{name:'图纸库',exact:true}).click();await page.locator('.card-open').filter({hasText:'Fern'}).click();
  await expect(page.locator('.slider output')).toHaveText('15%');await expect(page.locator('.swatches .chosen')).toContainText('H02');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'下载 SVG'}).click();const bytes=await readFile(await (await download).path());
  const result=await page.evaluate(s=>{const svg=new DOMParser().parseFromString(s,'image/svg+xml');return [...svg.querySelectorAll('[data-mard]')].map(g=>[g.dataset.row,g.dataset.col,g.dataset.mard,g.querySelector('rect').getAttribute('fill')]);},bytes.toString());
  expect(result).toEqual([['0','0','H02','#ffffff'],['32','25','A2','#ddaa33'],['33','25','A10','#0c202c']]);
  await upload(page,{name:'again.svg',mimeType:'image/svg+xml',buffer:bytes});await expect(page.getByText('70 × 70 · 3 色 · 3 颗')).toBeVisible();
});
test('batch imports stay in the library and recency survives reloading',async({page})=>{
  const cards=page.locator('.card-open strong');
  const back=()=>page.getByRole('button',{name:'图纸库',exact:true}).click();
  await upload(page,fixture('Original'));await expect(page.getByRole('heading',{name:'Original'})).toBeVisible();
  await back();await upload(page,[fixture('Fern'),fixture('Bud')]);
  await expect(cards).toHaveText(['Fern','Bud','Original']);
  await page.reload();await expect(cards).toHaveText(['Fern','Bud','Original']);
  await expect(page.locator('.last-pattern button')).toHaveText('Original');
  await page.locator('.card-open').filter({hasText:'Bud'}).click();await back();
  await expect(cards).toHaveText(['Bud','Fern','Original']);
  await upload(page,[{name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg')},fixture('Rose')]);
  await expect(cards).toHaveText(['Rose','Bud','Fern','Original']);
  await page.reload();await expect(cards).toHaveText(['Rose','Bud','Fern','Original']);
  await expect(page.locator('.last-pattern button')).toHaveText('Bud');
  await page.locator('.last-pattern button').click();await back();
  await expect(cards).toHaveText(['Bud','Rose','Fern','Original']);
});
test('an older library keeps its previous order after the last opened pattern',async({page})=>{
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('sunflower-studio');
    open.onsuccess=()=>{
      const tx=open.result.transaction(['patterns','state'],'readwrite');
      for(const id of ['A','B','C'])tx.objectStore('patterns').put({id,name:id,cols:5,rows:5,cells:Array(25).fill(null)});
      tx.objectStore('state').put('C','last');
      tx.oncomplete=()=>{open.result.close();resolve();};tx.onabort=()=>reject(tx.error);
    };
    open.onerror=()=>reject(open.error);
  }));
  await page.reload();await expect(page.locator('.last-pattern button')).toHaveText('C');
  await expect(page.locator('.card-open strong')).toHaveText(['C','A','B']);
  await upload(page,[fixture('Fern'),fixture('Bud')]);
  await expect(page.locator('.card-open strong')).toHaveText(['Fern','Bud','C','A','B']);
  await page.reload();await expect(page.locator('.card-open strong')).toHaveText(['Fern','Bud','C','A','B']);
});
test('invalid imports preserve library and unknown codes require review',async({page})=>{
  await upload(page,fixture());await expect(page.getByRole('heading',{name:'Fern'})).toBeVisible();
  for(const [data,msg] of [['<svg','SVG 文件损坏'],['<svg xmlns="http://www.w3.org/2000/svg"><path/></svg>','没有逐格坐标']]){
    await upload(page,{name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from(data)});
    await expect(page.locator('#notice')).toContainText(msg);await expect(page.getByRole('heading',{name:'Fern'})).toBeVisible();
  }
  await upload(page,fixture('Unknown','P1'));await page.getByRole('button',{name:'校对未知格'}).click();
  await expect(page.getByRole('button',{name:'方向与导出'})).toBeDisabled();await page.getByLabel('MARD 色号').fill('H7');await page.getByRole('button',{name:'应用到此格'}).click();
  await page.getByRole('button',{name:'方向与导出'}).click();await expect(page.getByRole('button',{name:'下载 SVG'})).toBeVisible();
});
test('responsive canvas and controls in both languages',async({page})=>{
  await upload(page,fixture());
  for(const lang of ['zh','en']){
    if(lang==='en'){
      await page.getByRole('button',{name:'图纸库',exact:true}).click();
      await page.getByRole('button',{name:'English'}).click();await page.locator('.card-open').click();
    }
    for(const [w,h] of [[360,780],[390,844],[768,1024],[1024,768],[1440,900],[667,375]]){
      await page.setViewportSize({width:w,height:h});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
      const b=await page.locator('.board').boundingBox();expect(b.height).toBeGreaterThan(90);
      await expect(page.locator('header:visible')).toHaveCount(1);
      expect((await page.locator('.work-title').boundingBox()).height).toBeLessThan(50);
      await expect(page.getByRole('button',{name:/^(English|中文|设置|Settings)$/})).toHaveCount(0);
      await expect(page.locator('.palette-top button')).toBeVisible();
    }
  }
});


test('manual board dimensions include blank margins', async({page})=>{
  const file=fixture();
  file.buffer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><g data-row="0" data-col="0" data-mard="H2"><rect fill="white"/></g></svg>');
  page.on('dialog',d=>d.accept(d.message().includes('行数')?'50':'70'));
  await upload(page,file);await expect(page.getByText('70 × 50 · 1 色 · 1 颗')).toBeVisible();
  await page.getByRole('button',{name:'图纸库',exact:true}).click();await expect(page.locator('.card-open')).toHaveCount(1);
});
test('H1 has stripes on the board, palette and exported sheet and keeps its original fill on import',async({page})=>{
  const file={name:'hatch.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" data-rows="5" data-cols="5" data-base="0"><g data-row="1" data-col="1" data-mard="H01"><rect fill="#fff"/></g><g data-row="1" data-col="2" data-mard="H2"><rect fill="#fff"/></g></svg>')};
  await upload(page,file);
  const swatch=page.locator('.swatches [data-code="H01"] i');
  await expect(swatch).toHaveCSS('background-image',/url\(/);
  await expect(page.locator('.swatches [data-code="H2"] i')).toHaveCSS('background-image','none');
  const pixels=await page.locator('.board').evaluate(async c=>{
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    const w=c.clientWidth,h=c.clientHeight,s=Math.min(w-50,h-50)/5,k=c.width/w;
    const sample=(col,row)=>Array.from(c.getContext('2d').getImageData(Math.round((w/2+(col-2.5)*s)*k),Math.round((h/2+(row-2.5)*s)*k),1,1).data).slice(0,3);
    return [sample(1.25,1.25),sample(1.75,1.15),sample(2.25,1.25)];
  });
  expect(pixels[0][0]).toBeLessThan(pixels[1][0]-40);expect(pixels[1]).toEqual([205,227,235]);expect(pixels[2]).toEqual([255,255,255]);
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'下载 SVG'}).click();
  const bytes=await readFile(await (await download).path());
  const svg=bytes.toString();expect(svg.match(/fill="url\(#h1-stripes\)"/g)).toHaveLength(2);
  expect(svg).toMatch(/data-mard="H01"><rect [^>]+fill="#ffffff"/);
  await upload(page,{...file,buffer:bytes});await expect(swatch).toBeVisible();
  await expect(page.locator('.work-title small')).toContainText('2 色 · 2 颗');
  await page.getByRole('button',{name:'编辑图纸'}).click();await page.getByRole('button',{name:'目标色号 H2'}).click();
  const choice=page.getByRole('button',{name:'H1',exact:true});
  await expect(choice.locator('i')).toHaveCSS('background-image',/url\(/);await choice.click();
  await expect(page.locator('.edit-chip')).toHaveCSS('background-image',/url\(/);
});
test('board opacity pixels, persistent grid and theme-invariant bead colors',async({page})=>{
  const f=fixture('Pixels');f.buffer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" data-rows="10" data-cols="10" data-base="0"><g data-row="2" data-col="2" data-mard="H2"><rect fill="#ffffff"/></g><g data-row="4" data-col="4" data-mard="H7"><rect fill="#000000"/></g></svg>');
  await upload(page,f);await page.locator('.swatches button').filter({hasText:'H2'}).click();
  async function samples(){return page.locator('.board').evaluate(async c=>{
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    const w=c.clientWidth,h=c.clientHeight,k=c.width/w,s=Math.min(w-50,h-50)/10,x=(w-s*10)/2,y=(h-s*10)/2;
    const ctx=c.getContext('2d'),at=(col,row)=>Array.from(ctx.getImageData(Math.round((x+col*s)*k),Math.round((y+row*s)*k),1,1).data);
    return [at(2.2,2.2),at(4.2,4.2),at(5,4.2),at(6.2,6.2)];});}
  await page.locator('input[type=range]').fill('100');const full=await samples();
  await page.locator('input[type=range]').fill('50');const half=await samples();
  await page.locator('input[type=range]').fill('0');const zero=await samples();
  expect(full[0]).toEqual([255,255,255,255]);expect(full[1]).toEqual([0,0,0,255]);
  expect(half[1][0]).toBeGreaterThan(100);expect(half[1][0]).toBeLessThan(135);expect(zero[1]).toEqual(zero[3]);
  expect(zero[2]).toEqual(full[2]);expect(zero[2]).not.toEqual(zero[3]);
  await page.getByRole('button',{name:'图纸库',exact:true}).click();
  await page.getByRole('button',{name:'设置',exact:true}).click();await page.getByLabel('外观').selectOption('dark');
  await page.getByRole('button',{name:'完成'}).click();await page.locator('.card-open').click();
  await page.locator('input[type=range]').fill('100');expect(await samples()).toEqual(full);
});
test('capture home and populated workbench at real layout sizes', async({page},info)=>{
  await expect(page.getByText('图纸库还是空的')).toBeVisible();
  await page.setViewportSize({width:1440,height:900});await page.screenshot({path:info.outputPath('home.png')});
  const codes=['A2','A10','B12','H02','H7','C13'],colors=['#f6dc7c','#e69439','#679676','#ffffff','#1b211a','#72b7bd'];
  const cells=[];
  for(let r=8;r<62;r++)for(let c=8;c<62;c++){
    const d=Math.hypot(r-35,c-35);if(d>24+3*Math.cos(8*Math.atan2(r-35,c-35)))continue;
    const k=Math.floor(d/4)%codes.length;
    cells.push('<g data-row="'+r+'" data-col="'+c+'" data-mard="'+codes[k]+'"><rect fill="'+colors[k]+'"/></g>');
  }
  await upload(page,{name:'花盘.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" data-rows="70" data-cols="70" data-base="0">'+cells.join('')+'</svg>')});
  await expect(page.getByRole('heading',{name:'花盘'})).toBeVisible();
  for(const w of [390,1024]){await page.setViewportSize({width:w,height:820});await page.screenshot({path:info.outputPath('viewer-'+w+'.png')});}
});
test('phone has a single header row and correcting a cell advances to the next pending cell',async({page})=>{
  await page.setViewportSize({width:390,height:820});
  const f=fixture('Review');
  f.buffer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" data-rows="3" data-cols="3" data-base="0"><g data-row="0" data-col="0" data-mard="P1"><rect fill="red"/></g><g data-row="2" data-col="1" data-mard="Z9"><rect fill="blue"/></g><g data-row="1" data-col="1" data-mard="H2"><rect fill="white"/></g></svg>');
  await upload(page,f);await expect(page.getByRole('heading',{name:'Review'})).toBeVisible();
  expect((await page.locator('header:visible').boundingBox()).height).toBeLessThan(50);
  expect((await page.locator('.drawing .board').boundingBox()).height).toBeGreaterThan(390);
  await expect(page.getByRole('slider')).toBeHidden();await page.locator('.swatches button').first().click();
  await expect(page.getByRole('slider')).toBeVisible();await page.getByRole('button',{name:'显示全部'}).click();
  await page.getByRole('button',{name:'校对未知格'}).click();
  await expect(page.getByRole('button',{name:'批量改色号'})).toBeHidden();
  await page.getByLabel('MARD 色号').fill('A1');await page.getByLabel('MARD 色号').press('Enter');
  await expect(page.locator('.inspection strong')).toHaveText('行 3 · 列 2');
  await page.getByRole('button',{name:'撤销上次修改'}).click();
  await expect(page.locator('.inspection strong')).toHaveText('行 1 · 列 1');await expect(page.getByText('待确认 2',{exact:true})).toBeVisible();
});
test('reader fits legacy paper, pads to five and retains highlighting on all four edges',async({page})=>{
  await expect(page.getByRole('button',{name:/图片转图纸|转换器/})).toHaveCount(0);
  await page.evaluate(()=>{
    window.labels=new Map();
    const original=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if(this.canvas.classList.contains('board'))window.labels.set(text,this.font);
      return original.call(this,text,...args);
    };
  });
  await page.setViewportSize({width:390,height:820});
  const data='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="590" viewBox="0 0 600 590"><title>Sampler</title><text>51 × 49 格 / 2 色 / 3 颗</text><rect x="20" y="30" width="510" height="490" fill="url(#blank)"/><g data-row="2" data-col="2" data-mard="H02"><rect x="30" y="40" width="10" height="10" fill="#eeeeee"/><text>H02</text></g><g data-row="25" data-col="25" data-mard="H02"><rect x="260" y="270" width="10" height="10" fill="#eeeeee"/><text>H02</text></g><g data-row="49" data-col="51" data-mard="B1"><rect x="520" y="510" width="10" height="10" fill="#ffffff"/><text>B1</text></g><text>H02</text><text>× 2</text></svg>';
  await upload(page,{name:'sample.svg',mimeType:'image/svg+xml',buffer:Buffer.from(data)});
  await expect(page.getByText('55 × 50 · 2 色 · 3 颗')).toBeVisible();
  await page.setViewportSize({width:390,height:820});
  await expect.poll(()=>page.evaluate(()=>window.labels.has('H02')&&window.labels.has('B1')&&window.labels.has('1')&&window.labels.has('2')&&window.labels.has('55'))).toBe(true);
  const fontSize=()=>page.evaluate(()=>parseFloat(window.labels.get('H02').match(/([\d.]+)px/)[1]));
  const before=await fontSize();await page.getByRole('button',{name:'放大',exact:true}).click();
  await expect.poll(fontSize).toBeGreaterThan(before);
  await page.getByRole('button',{name:'全图',exact:true}).click();await page.getByRole('button',{name:'缩小',exact:true}).click();
  await expect.poll(fontSize).toBeLessThan(before);
  await page.getByRole('button',{name:'全图',exact:true}).click();
  await page.getByRole('button',{name:'整张原图'}).click();
  await expect.poll(()=>page.locator('.print-paper img').evaluate(img=>img.naturalHeight)).toBe(590);
  await page.getByRole('button',{name:'关闭',exact:true}).click();
  const white=page.locator('.swatches button').filter({hasText:'H02'});
  await white.click();await expect(page.getByRole('slider')).toHaveValue('10');
  await page.getByRole('button',{name:'全屏',exact:true}).click();
  await expect(page.getByLabel('色栏位置')).toHaveValue('top');
  const panel=page.locator('.palette-panel'),canvas=page.locator('.drawing');
  for(const edge of ['left','top','right','bottom']){
    await page.getByLabel('色栏位置').selectOption(edge);
    const p=await panel.boundingBox(),b=await canvas.boundingBox();
    expect(b.width).toBeGreaterThan(200);expect(b.height).toBeGreaterThan(220);
    if(edge==='top')expect(p.y+p.height).toBeLessThanOrEqual(b.y+1);
    if(edge==='bottom')expect(b.y+b.height).toBeLessThanOrEqual(p.y+1);
    if(edge==='left')expect(p.x+p.width).toBeLessThanOrEqual(b.x+1);
    if(edge==='right')expect(b.x+b.width).toBeLessThanOrEqual(p.x+1);
    await expect(white).toHaveAttribute('aria-pressed','true');
  }
  await white.click();await expect(white).toHaveAttribute('aria-pressed','false');
  await page.getByRole('button',{name:'退出全屏'}).click();await expect(page.getByRole('button',{name:'全屏',exact:true})).toBeVisible();
});
test('all codes can be reached in a long fullscreen key',async({page})=>{
  await page.setViewportSize({width:360,height:550});
  const palette=JSON.parse(await readFile(new URL('../src/palette.json',import.meta.url),'utf8'));
  const codes=Object.keys(palette).map((code,i)=>'<g data-row="0" data-col="'+i+'" data-mard="'+code+'"><rect fill="white"/></g>');
  await upload(page,{name:'Palette.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" data-base="0" data-rows="5" data-cols="225">'+codes.join('')+'</svg>')});
  await page.getByRole('button',{name:'全屏',exact:true}).click();
  const list=page.locator('.swatches');
  for(const edge of ['right','bottom']){
    await page.getByLabel('色栏位置').selectOption(edge);
    await expect.poll(()=>list.evaluate((l,vertical)=>{
      if(vertical){l.scrollTop=l.scrollHeight;return l.scrollTop>0;}
      l.scrollLeft=l.scrollWidth;return l.scrollLeft>0;
    },edge==='right')).toBe(true);
    await list.getByRole('button').last().click();
    await expect(list.getByRole('button').last()).toHaveAttribute('aria-pressed',edge==='right'?'true':'false');
  }
});

test('inspected cell toggles independently of a highlighted color',async({page})=>{
  await upload(page,fixture());const canvas=page.locator('.board'),info=page.locator('.canvas-tools output');
  const swatch=page.locator('.swatches button').first();await swatch.click();
  const {width,height}=await canvas.boundingBox(),size=Math.min(width-50,height-50)/70;
  const position={x:width/2+size/2,y:height/2+size/2},cell='行 36 · 列 36 · 空格',hint='轻触格子查看色号';
  await canvas.click({position});await expect(info).toHaveText(cell);
  await canvas.click({position});await expect(info).toHaveText(hint);
  await canvas.click({position});await canvas.click({position:{x:3,y:3}});await expect(info).toHaveText(hint);
  await canvas.click({position});const panel=page.locator('.palette-panel');
  await panel.click({position:{x:8,y:(await panel.boundingBox()).height-5}});await expect(info).toHaveText(hint);
  await expect(swatch).toHaveAttribute('aria-pressed','true');
});
test('folded palette returns its space and remembers the chosen fullscreen edge',async({page})=>{
  await page.evaluate(()=>localStorage.setItem('sunflower-settings',JSON.stringify({dock:'right'})));await page.reload();
  await upload(page,fixture());const board=page.locator('.drawing');
  for(const width of [1024,390]){
    await page.setViewportSize({width,height:760});
    const before=await board.boundingBox();await page.getByRole('button',{name:'收起'}).click();
    await expect(page.locator('.palette-panel')).toBeHidden();
    const after=await board.boundingBox();expect(width===390?after.height-before.height:after.width-before.width).toBeGreaterThan(80);
    await page.getByRole('button',{name:'全屏',exact:true}).click();
    await expect(page.locator('.reopen-palette')).toBeHidden();await expect(page.getByLabel('色栏位置')).toHaveValue(width===390?'right':'top');
    await page.getByLabel('色栏位置').selectOption('right');await page.getByRole('button',{name:'退出全屏'}).click();
    await page.getByRole('button',{name:'展开色表'}).click();await expect(page.getByRole('button',{name:'收起'})).toBeFocused();
    await page.reload();await resumeLast(page);await expect(board).toBeVisible();
  }
});
test('wheel pans along both axes at fit and Ctrl-wheel zooms around its pointer',async({page})=>{
  await upload(page,fixture());const board=page.locator('.board'),info=page.locator('.canvas-tools output');
  const b=await board.boundingBox(),size=Math.min(b.width-50,b.height-50)/70;
  const position={x:b.width/2+size/2,y:b.height/2+size/2};
  await board.click({position});await expect(info).toContainText('行 36 · 列 36');
  for(const [dx,dy,row,col] of [[4,0,36,40],[0,-3,33,40],[-2,5,38,38]]){
    await page.mouse.wheel(dx*size,dy*size);
    await expect.poll(async()=>{await board.click({position});return info.textContent();}).toContain('行 '+row+' · 列 '+col);
  }
  await board.dispatchEvent('wheel',{clientX:b.x+position.x,clientY:b.y+position.y,deltaY:-120,ctrlKey:true});
  await board.click({position});await expect(info).toHaveText('轻触格子查看色号');
  await board.click({position:{x:position.x+size*4,y:position.y}});await expect(info).toContainText('行 38 · 列 40');
});

test('fullscreen can hide every palette edge and restore the highlighted color',async({page})=>{
  await upload(page,fixture());
  const color=page.locator('.swatches button').first();await color.click();
  await page.getByRole('button',{name:'全屏',exact:true}).click();
  const reader=page.locator('.workspace'),board=reader.locator('canvas');
  for(const edge of ['top','left','bottom','right']){
    await page.getByLabel('色栏位置').selectOption(edge);
    await page.getByRole('button',{name:'收起',exact:true}).click();
    await expect(reader.locator('button:visible')).toHaveCount(1);
    const outer=await reader.boundingBox(),inner=await board.boundingBox();
    expect(Math.abs(inner.width-outer.width)).toBeLessThan(2);
    expect(Math.abs(inner.height-outer.height)).toBeLessThan(2);
    const open=page.getByRole('button',{name:'展开色表'});await expect(open).toBeFocused();await open.press('Enter');
    await expect(page.getByLabel('色栏位置')).toHaveValue(edge);await expect(color).toHaveAttribute('aria-pressed','true');
  }
  await page.getByRole('button',{name:'收起',exact:true}).click();await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'全屏',exact:true})).toBeVisible();
  await expect(color).toBeVisible();
});

test('burst scrolling paints once and revisiting the library reuses its thumbnail',async({page})=>{
  await upload(page,fixture());
  const board=page.locator('.board');
  const paints=await board.evaluate(async c=>{
    const frame=()=>new Promise(requestAnimationFrame);await frame();await frame();
    const ctx=c.getContext('2d'),clear=ctx.clearRect;let count=0;
    ctx.clearRect=function(...args){count++;return clear.apply(this,args);};
    for(let i=0;i<12;i++)c.dispatchEvent(new WheelEvent('wheel',{deltaX:1,deltaY:1,cancelable:true}));
    await frame();await frame();ctx.clearRect=clear;return count;
  });
  expect(paints).toBe(1);
  const swatch=page.locator('.swatches button').first();
  const original=await swatch.elementHandle();await swatch.click();expect(await original.evaluate(b=>b.isConnected)).toBe(true);
  const library=page.getByRole('button',{name:'图纸库',exact:true});
  await library.click();const thumb=await page.locator('.index-entry canvas').elementHandle();
  await page.locator('.card-open').click();await library.click();
  expect(await thumb.evaluate(c=>c===document.querySelector('.index-entry canvas'))).toBe(true);
});

test('the downloadable AI guide and example import with the documented colors and coordinates',async({page})=>{
  async function download(link){
    const ready=page.waitForEvent('download');await link.click();
    return readFile(await (await ready).path(),'utf8');
  }
  const guide=await download(page.getByRole('link',{name:/AI 制图说明.*Markdown/}));
  const jsonGuide=JSON.parse(await download(page.getByRole('link',{name:/AI 制图说明.*JSON/})));
  const sample=await download(page.getByRole('link',{name:'下载示例 SVG'}));
  const embedded=guide.match(/^```svg\r?\n([\s\S]*?)\r?\n```/m)[1];
  expect(embedded.trim()).toBe(sample.trim());
  const colors=JSON.parse(guide.match(/^```json\r?\n([\s\S]*?)\r?\n```/m)[1]);
  expect(jsonGuide.example.source).toBe(embedded.replaceAll('\r\n','\n'));
  expect(jsonGuide.palette).toEqual(colors);
  expect(jsonGuide.exporter.source).toContain('ai-pattern-instructions.json');
  expect(jsonGuide.naming.examples).toEqual(['雪人 · 拼豆图纸 · 镜像','欢乐圣诞纪念票根 · 拼豆图纸 · 正面']);
  expect(colors).toEqual(JSON.parse(await readFile(new URL('../src/palette.json',import.meta.url),'utf8')));
  await upload(page,{name:'example-5x5.svg',mimeType:'image/svg+xml',buffer:Buffer.from(sample)});
  await expect(page.getByRole('heading',{name:'角落校验 · 拼豆图纸 · 正面',exact:true})).toBeVisible();
  await expect(page.getByText('5 × 5 · 2 色 · 2 颗')).toBeVisible();
  await expect(page.locator('.warning')).toHaveCount(0);
  const result=await download(page.getByRole('button',{name:'下载 SVG'}));
  expect(await page.evaluate(xml=>Array.from(new DOMParser().parseFromString(xml,'image/svg+xml').querySelectorAll('[data-mard]'),g=>[g.dataset.row,g.dataset.col,g.dataset.mard,g.querySelector('rect').getAttribute('fill')]),result)).toEqual([['0','0','H2','#feffff'],['4','3','H7','#000000']]);
  await upload(page,{name:'round-trip.svg',mimeType:'image/svg+xml',buffer:Buffer.from(result)});
  await expect(page.getByText('5 × 5 · 2 色 · 2 颗')).toBeVisible();
});

test('flip and edit a saved pattern, cancel a change, save a copy and export',async({page})=>{
  await page.setViewportSize({width:390,height:820});
  const sample=await readFile(new URL('../public/example-5x5.svg',import.meta.url));
  await upload(page,{name:'corner.svg',mimeType:'image/svg+xml',buffer:sample});
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  async function pick(row,col,rows=5,cols=5){
    const board=page.locator('.board'),b=await board.boundingBox();
    const s=Math.min((b.width-50)/cols,(b.height-50)/rows);
    await board.click({position:{x:b.width/2+(col+.5-cols/2)*s,y:b.height/2+(row+.5-rows/2)*s}});
  }
  await click('左右翻转');await expect(page.getByRole('heading',{name:/镜像$/})).toBeVisible();
  await page.reload();await resumeLast(page);await pick(0,4);await expect(page.locator('.canvas-tools output')).toContainText('H2');
  const download=page.waitForEvent('download');await click('下载 SVG');const file=await download;
  expect(file.suggestedFilename()).toBe('角落校验 · 拼豆图纸 · 镜像.svg');
  expect(await readFile(await file.path(),'utf8')).toContain('data-row="0" data-col="4" data-mard="H2"');
  await click('左右翻转');await click('编辑图纸');
  await pick(0,0);await click('目标色号 H2');await expect(page.locator('.edit-color-grid button')).toHaveCount(222);
  await click('B1');await expect(page.getByRole('button',{name:'目标色号 B1'})).toBeFocused();
  await click('应用到此格');
  await pick(4,3);await expect(page.locator('.edit-tools>output').first()).toContainText('H7');
  await click('全图向上移动 1 格');await expect(page.locator('.edit-tools')).toContainText('边缘有豆子');
  await click('添加 5 行');await click('全图向上移动 1 格');
  await click('撤销');await click('重做');await click('保存');
  await expect(page.getByText('5 × 10 · 2 色 · 2 颗')).toBeVisible();
  await page.reload();await resumeLast(page);await pick(4,0,10);await expect(page.locator('.canvas-tools output')).toContainText('B1');
  await click('编辑图纸');await pick(4,0,10);await click('删除此豆');
  page.once('dialog',d=>d.accept());await click('取消');await expect(page.getByText('5 × 10 · 2 色 · 2 颗')).toBeVisible();
  await click('编辑图纸');await pick(4,0,10);await click('删除此豆');
  page.once('dialog',d=>d.accept(d.defaultValue()));await click('另存副本');
  await expect(page.getByRole('heading',{name:'角落校验 副本 · 拼豆图纸 · 正面'})).toBeVisible();
  await expect(page.getByText('5 × 10 · 1 色 · 1 颗')).toBeVisible();await click('图纸库');
  await expect(page.locator('.card-open')).toHaveCount(2);
  await expect(page.getByRole('link',{name:'GPL-3.0-only'})).toHaveAttribute('href',/\/LICENSE$/);
});

test('a newer revision in another tab is preserved and a conflicting edit can be saved as a copy',async({page,context})=>{
  await upload(page,fixture());await page.getByRole('button',{name:'编辑图纸'}).click();
  await page.locator('.pattern-editor .board').press('ArrowRight');
  await page.getByRole('button',{name:'目标色号 H2'}).click();await page.getByRole('button',{name:'F1',exact:true}).click();
  await page.getByRole('button',{name:'应用到此格'}).click();
  const other=await context.newPage();await other.goto('./');await resumeLast(other);await other.getByRole('button',{name:'左右翻转'}).click();
  await expect(other.locator('.flip-board')).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'保存',exact:true}).click();
  await expect(page.locator('.edit-tools')).toContainText('其他页面已更改');
  page.once('dialog',d=>d.accept('Fern copy'));await page.getByRole('button',{name:'另存副本'}).click();
  await expect(page.getByRole('heading',{name:'Fern copy'})).toBeVisible();
  await expect(page.locator('.swatches')).toContainText('F1');await other.reload();
  await expect(other.locator('.last-pattern button')).toHaveText('Fern copy');
  await other.locator('.card-open').filter({has:other.getByText('Fern',{exact:true})}).click();
  await expect(other.locator('.flip-board')).toHaveAttribute('aria-pressed','true');
  await expect(other.locator('.swatches')).not.toContainText('F1');
});

test('target colors require a palette choice and failed writes leave the editing session recoverable',async({page})=>{
  await upload(page,fixture());await page.getByRole('button',{name:'编辑图纸'}).click();
  const board=page.locator('.board');await board.focus();await page.keyboard.press('ArrowRight');
  const target=page.getByRole('button',{name:'目标色号 H2'});
  await expect(page.locator('.edit-tools input')).toHaveCount(0);
  await target.press('Enter');const search=page.getByLabel('搜索色号');await search.fill('Z99');await search.press('Enter');
  await expect(page.locator('.edit-color-grid button')).toHaveCount(0);
  await search.press('Escape');await expect(target).toBeFocused();
  await expect(page.getByRole('button',{name:'保存',exact:true})).toBeDisabled();
  await target.press('Space');await search.fill('M15');
  await page.getByRole('button',{name:'M15',exact:true}).press('Enter');
  await expect(page.getByRole('button',{name:'目标色号 M15'})).toBeFocused();
  await page.getByRole('button',{name:'应用到此格'}).click();
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args){
      if(this.name==='patterns'){IDBObjectStore.prototype.put=put;this.transaction.abort();return;}
      return put.apply(this,args);
    };
  });
  const save=page.getByRole('button',{name:'保存',exact:true});await save.click();
  await expect(page.locator('.edit-tools')).toContainText('保存失败');
  await save.click();await expect(page.locator('.swatches')).toContainText('M15');
  await page.reload();await resumeLast(page);await expect(page.locator('.swatches')).toContainText('M15');
});

test('preset buttons and centering preserve the pattern through save and export',async({page})=>{
  await page.setViewportSize({width:320,height:720});
  const file=fixture('Layout');
  file.buffer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" data-rows="70" data-cols="70" data-base="0"><g data-row="0" data-col="0" data-mard="H2"/><g data-row="62" data-col="5" data-mard="H7"/></svg>');
  await upload(page,file);
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('编辑图纸');await click('52 × 52');
  await expect(page.locator('.edit-tools')).toContainText('这个尺寸放不下');
  await expect(page.getByRole('button',{name:'撤销',exact:true})).toBeDisabled();
  await click('104 × 104');await click('图案居中');await click('撤销');await click('重做');await click('保存');
  await expect(page.locator('.work-title small')).toContainText('104 × 104 · 2 色 · 2 颗');
  const ready=page.waitForEvent('download');await click('下载 SVG');const svg=await readFile(await (await ready).path(),'utf8');
  expect(svg).toContain('data-row="20" data-col="49" data-mard="H2"');
  expect(svg).toContain('data-row="82" data-col="54" data-mard="H7"');
});
test('custom edges survive save, flip, SVG import and reduced motion',async({page})=>{
  await page.setViewportSize({width:768,height:1024});
  await page.emulateMedia({reducedMotion:'reduce'});
  await upload(page,fixture('Edge'));
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('编辑图纸');await click('52 × 52');
  const edges=page.getByRole('group',{name:'选择边缘'});
  await expect(edges.getByRole('button')).toHaveCount(4);
  await click('左侧');await expect(edges.getByRole('button',{pressed:true})).toHaveText('左侧');
  for(const [name,glyph] of [['添加 1 列','plus'],['删除 1 列','minus'],['补齐 4 列','plus'],['按组删 1 列','minus']]){
    const use=page.getByRole('button',{name,exact:true}).locator('use');
    await expect(use).toHaveAttribute('href',new RegExp('phosphor.svg#'+glyph+'$'));
    await expect.poll(()=>use.evaluate(node=>node.getBBox().width)).toBeGreaterThan(0);
  }
  await click('添加 1 列');
  await expect(page.locator('.board-edges output')).toHaveText('左侧已添加 1 列');
  await expect(page.locator('.board-edge-highlight')).toHaveCount(0);
  await click('补齐 3 列');await click('左右翻转');await click('保存');
  await expect(page.locator('.work-title small')).toContainText('56 × 52');
  await page.reload();await resumeLast(page);
  await expect(page.locator('.work-title small')).toContainText('56 × 52');
  const ready=page.waitForEvent('download');await click('下载 SVG');
  const buffer=await readFile(await (await ready).path());
  expect(buffer.toString()).toContain('data-grid-left="1" data-grid-top="1"');
  await page.reload();await upload(page,{name:'Edges.svg',mimeType:'image/svg+xml',buffer});
  await click('编辑图纸');await click('左侧');await click('补齐 4 列');
  await expect(page.locator('.edit-caption small')).toHaveText('60 × 52');
  await click('右侧');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const highlight=page.waitForEvent('console',{predicate:msg=>msg.text()==='new columns highlighted'});
  await page.evaluate(()=>document.addEventListener('animationstart',function added(e){
    if(e.animationName!=='edge-added'||!e.target.getBoundingClientRect().width)return;
    console.log('new columns highlighted');document.removeEventListener('animationstart',added);
  }));
  await click('添加 5 列');await highlight;
  await expect(page.locator('.edit-caption small')).toHaveText('65 × 52');
});
test('empty target clears one cell or matching beads and supports undo and redo',async({page})=>{
  await upload(page,fixture('Empty target','H2'));
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const board=page.locator('.board'),detail=page.locator('.edit-tools>output').first();
  await click('编辑图纸');await board.press('ArrowRight');
  await click('目标色号 H2');await click('空格');
  await expect(page.getByRole('button',{name:'保存',exact:true})).toBeDisabled();
  await click('应用到此格');await expect(detail).toContainText('空格');
  await click('撤销');await board.press('ArrowRight');await expect(detail).toContainText('H02');
  await click('替换全部同色');await click('撤销');await click('重做');await click('保存');
  const savedSummary=page.getByText('70 × 70 · 1 色 · 1 颗');
  await expect(savedSummary).toBeVisible();
  await page.reload();await resumeLast(page);await expect(savedSummary).toBeVisible();
  const download=page.waitForEvent('download');await click('下载 SVG');
  const svg=await readFile(await (await download).path(),'utf8');
  expect(svg.match(/data-mard="[^"]+"/g)).toEqual(['data-mard="A10"']);
});

test.describe('editor canvas navigation',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:820}});
  async function editor(page){
    await upload(page,{name:'corners.svg',mimeType:'image/svg+xml',buffer:await readFile(new URL('../public/example-5x5.svg',import.meta.url))});
    await page.getByRole('button',{name:'编辑图纸'}).click();
    const board=page.locator('.board'),b=await board.boundingBox(),s=Math.min(b.width-50,b.height-50)/5;
    const pos=(r,c)=>({x:b.x+b.width/2+(c-2)*s,y:b.y+b.height/2+(r-2)*s});
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    const inspect=async(r,c,value)=>{
      const p=pos(r,c);await page.mouse.click(p.x,p.y);
      await expect(page.locator('.edit-tools>output').first()).toHaveText('行 '+(r+1)+' · 列 '+(c+1)+' · '+value);
    };
    return {pos,click,inspect};
  }
  test('dragging a bead pans without editing, and empty edges trim with undo',async({page})=>{
    await page.setViewportSize({width:1200,height:800});
    const {pos,click,inspect}=await editor(page);
    async function drag(from,to){await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:6});await page.mouse.up();}
    await expect(page.getByRole('button',{name:'移动此豆'})).toHaveCount(0);
    await drag(pos(0,0),pos(2,2));
    const center=pos(2,2);await page.mouse.click(center.x,center.y);
    await expect(page.locator('.edit-tools>output').first()).toHaveText('行 1 · 列 1 · H2');
    await click('全图');await inspect(0,0,'H2');await inspect(2,2,'空格');await inspect(4,3,'H7');
    const history=page.getByRole('group',{name:'编辑历史'}),undo=history.getByRole('button',{name:'撤销',exact:true}),redo=history.getByRole('button',{name:'重做',exact:true});
    const bounds=await history.boundingBox();expect(bounds.x).toBeLessThan(20);expect(bounds.y).toBeLessThan(15);
    await expect(undo).toBeDisabled();
    await click('左侧');await click('添加 5 列');await click('右侧');await click('按组删 5 列');await expect(page.locator('.edit-tools')).toContainText('先移走或删除');
    await click('删除 1 列');await expect(page.locator('.editor-title small')).toHaveText('9 × 5');
    await click('删除 1 列');await expect(page.locator('.edit-tools')).toContainText('先移走或删除');
    await click('撤销');
    await click('左侧');await click('删除 1 列');await expect(page.locator('.editor-title small')).toHaveText('9 × 5');
    await click('撤销');await expect(page.locator('.editor-title small')).toHaveText('10 × 5');
    await click('重做');await expect(page.locator('.editor-title small')).toHaveText('9 × 5');
    await click('撤销');
    await click('按组删 5 列');await expect(page.locator('.editor-title small')).toHaveText('5 × 5');
    await page.keyboard.press('Control+z');await expect(page.locator('.editor-title small')).toHaveText('10 × 5');
    await expect(redo).toBeEnabled();await page.keyboard.press('Control+y');await expect(page.locator('.editor-title small')).toHaveText('5 × 5');
  });
  test('single-finger drags pan from occupied cells, cancel and pinch leave the grid intact',async({page,browserName})=>{
    test.skip(browserName!=='chromium','Chromium provides the touch injection protocol');
    const {pos,click,inspect}=await editor(page);
    const history=page.getByRole('group',{name:'编辑历史'}),bounds=await history.boundingBox();
    expect(bounds.x).toBeLessThan(20);expect(bounds.y).toBeLessThan(15);
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((p,i)=>({...p,id:i+1}))});
    const a=pos(0,0),b=pos(2,2),c=pos(4,3);
    await touch('touchStart',a);await touch('touchMove',b);await touch('touchCancel');
    await expect(page.getByRole('button',{name:'撤销'})).toBeDisabled();
    await click('全图');await touch('touchStart',a);await touch('touchMove',b);await touch('touchEnd');
    await page.touchscreen.tap(b.x,b.y);await expect(page.locator('.edit-tools>output').first()).toHaveText('行 1 · 列 1 · H2');
    await click('全图');await inspect(2,2,'空格');await inspect(4,3,'H7');
    await touch('touchStart',a);await touch('touchMove',b);await touch('touchStart',b,c);
    await touch('touchMove',a,c);await touch('touchEnd');await click('全图');
    await expect(page.getByRole('button',{name:'撤销'})).toBeDisabled();await inspect(0,0,'H2');
  });
});
