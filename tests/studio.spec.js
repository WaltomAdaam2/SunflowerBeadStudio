import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const fixture=(name='Fern',other='A2')=>({name:name+'.svg',mimeType:'image/svg+xml',buffer:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" data-grid-rows="70" data-grid-cols="70"><title>${name}</title><g data-row="0" data-col="0" data-mard="H02"><rect fill="#ffffff"/></g><g data-row="32" data-col="25" data-mard="${other}"><rect fill="#ddaa33"/></g><g data-row="33" data-col="25" data-mard="A10"><rect style="fill:rgb(12, 32, 44)"/></g><text>H02 × 3</text></svg>`)});
const upload=(p,files)=>p.locator('input[accept*=".svg"]').setInputFiles(files);
test.beforeEach(async({page})=>{await page.goto('./');});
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
test('legacy blank borders, per-pattern restore, sort, visibility and SVG round trip',async({page})=>{
  await upload(page,[fixture(),fixture('Bud','B1')]);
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
  await expect(page.getByRole('heading',{name:'Bud'})).toBeVisible();await expect(page.locator('.slider output')).toHaveText('25%');
  await expect(page.locator('.swatches .chosen')).toContainText('B1');
  await page.getByRole('button',{name:'图纸库',exact:true}).click();await page.locator('.card-open').filter({hasText:'Fern'}).click();
  await expect(page.locator('.slider output')).toHaveText('15%');await expect(page.locator('.swatches .chosen')).toContainText('H02');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'下载 SVG'}).click();const bytes=await readFile(await (await download).path());
  const result=await page.evaluate(s=>{const svg=new DOMParser().parseFromString(s,'image/svg+xml');return [...svg.querySelectorAll('[data-mard]')].map(g=>[g.dataset.row,g.dataset.col,g.dataset.mard,g.querySelector('rect').getAttribute('fill')]);},bytes.toString());
  expect(result).toEqual([['0','0','H02','#ffffff'],['32','25','A2','#ddaa33'],['33','25','A10','#0c202c']]);
  await upload(page,{name:'again.svg',mimeType:'image/svg+xml',buffer:bytes});await expect(page.getByText('70 × 70 · 3 色 · 3 颗')).toBeVisible();
});
test('real pixels, worker recognition, explicit blank, correction, mirror and reimport',async({page})=>{
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=192;c.height=128;const ctx=c.getContext('2d');
    const cells=[['H2','#ffffff'],['','#ffffff'],['A2','#ffffd8'],['A1','#faf4c8'],['A1','#faf4c8'],['B12','#67b987']];
    cells.forEach(([s,bg],i)=>{const x=i%3*64,y=Math.floor(i/3)*64;ctx.fillStyle=bg;ctx.fillRect(x,y,64,64);ctx.font='18px Arial';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(s,x+32,y+32);ctx.strokeStyle='#555';ctx.strokeRect(x+.5,y+.5,63,63);});
    return c.toDataURL().split(',')[1];
  });
  await page.getByRole('button',{name:'图片转图纸'}).click();
  await page.locator('input[accept*=".png"]').setInputFiles({name:'Garden.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await expect(page.getByRole('button',{name:'识别格子'})).toBeEnabled();
  await page.getByText('精确调整边界',{exact:true}).click();
  await page.getByLabel('区域宽 px').fill('192');await page.getByLabel('区域高 px').fill('128');
  await page.getByLabel('左边界 px').fill('0');await page.getByLabel('上边界 px').fill('0');
  await page.getByLabel('列数').fill('3');await page.getByLabel('行数').fill('2');
  await page.getByRole('button',{name:'识别格子'}).click();
  await expect(page.getByRole('heading',{name:'逐格校对'})).toBeVisible();
  // Font rasterization varies by engine. Read at least two codes automatically.
  const initial=Number((await page.locator('.edit-panel > strong').innerText()).split(' ').at(-1));
  expect(initial).toBeGreaterThanOrEqual(1);expect(initial).toBeLessThanOrEqual(4);
  for(let left=initial;left>1;left--){
    const position=await page.locator('.inspection strong').innerText();
    if(position.includes('行 1 · 列 2')){await page.getByRole('button',{name:'下一个',exact:true}).click();}
    const suggested=await page.getByLabel('MARD 色号').inputValue();
    expect(['H2','A2','A1','B12']).toContain(suggested);
    await page.getByRole('button',{name:'应用到此格'}).click();
  }
  await expect(page.getByRole('button',{name:'方向与导出'})).toBeDisabled();
  await page.getByRole('button',{name:'设为空格',exact:true}).click();
  await page.getByRole('button',{name:'撤销上次修改'}).click();await expect(page.getByText('待确认 1',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'设为空格',exact:true}).click();
  await page.getByRole('button',{name:'方向与导出'}).click();
  await page.getByLabel('方向',{exact:true}).selectOption('mirror');
  const dl=page.waitForEvent('download');await page.getByRole('button',{name:'下载 SVG'}).click();
  const svg=await readFile(await (await dl).path(),'utf8');
  expect(svg).toContain('data-row="0" data-col="2" data-mard="H2"');expect(svg).toContain('data-row="0" data-col="0" data-mard="A2"');
  expect(svg).not.toContain('data-row="0" data-col="1"');expect(svg).toContain('data-mard="B12"');
  await page.getByRole('button',{name:'保存并打开查看器'}).click();
  await expect(page.getByText('3 × 2 · 4 色 · 5 颗')).toBeVisible();
  await upload(page,{name:'again.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});await expect(page.getByText('3 × 2 · 4 色 · 5 颗')).toBeVisible();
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
    if(lang==='en')await page.getByRole('button',{name:'English'}).click();
    for(const [w,h] of [[360,780],[390,844],[768,1024],[1024,768],[1440,900],[667,375]]){
      await page.setViewportSize({width:w,height:h});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
      const b=await page.locator('.board').boundingBox();expect(b.height).toBeGreaterThan(90);
      await expect(page.locator('.palette-top button')).toBeVisible();
    }
  }
});


test('manual dimensions, unusable image and cancellable JPEG recognition', async({page})=>{
  const file=fixture();
  file.buffer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><g data-row="0" data-col="0" data-mard="H2"><rect fill="white"/></g></svg>');
  page.on('dialog',d=>d.accept(d.message().includes('行数')?'50':'70'));
  await upload(page,file);await expect(page.getByText('70 × 50 · 1 色 · 1 颗')).toBeVisible();
  await page.getByRole('button',{name:'转换器',exact:true}).click();
  const image=page.locator('input[accept*=".png"]');
  await image.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')});
  await expect(page.locator('#notice')).toContainText('无法读取');
  const jpeg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=800;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,800,800);return c.toDataURL('image/jpeg').split(',')[1];});
  await image.setInputFiles({name:'blank.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
  await expect(page.getByRole('button',{name:'识别格子'})).toBeEnabled();
  await page.getByLabel('列数').fill('100');await page.getByLabel('行数').fill('100');
  await page.getByRole('button',{name:'识别格子'}).click();await page.getByRole('button',{name:'取消',exact:true}).click();
  await expect(page.locator('#notice')).toContainText('操作已取消');
  await page.getByRole('button',{name:'图纸库',exact:true}).click();await expect(page.locator('.card-open')).toHaveCount(1);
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
  await page.getByRole('button',{name:'设置',exact:true}).click();await page.getByLabel('外观').selectOption('dark');
  await page.getByRole('button',{name:'完成'}).click();await page.locator('input[type=range]').fill('100');expect(await samples()).toEqual(full);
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
  expect((await page.locator('header').boundingBox()).height).toBeLessThan(65);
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
