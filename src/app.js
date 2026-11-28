import './style.css';
import { counts,ordered,exportSvg } from './model.js';
import { importSvg,differences } from './svg.js';
import * as db from './storage.js';
import {patternCanvas} from './canvas.js';
import {el,button,t,settings,notice,message,persistSettings,prefsFailed,saveFile,field,select,sortOptions} from './ui.js';

let docs=[],lastId=null,route='library',active=null,converter,dispose=()=>{},routeVersion=0;
const views=new Map(), summaries=new WeakMap();
const app=document.querySelector('#app');
const top=el('header'),main=el('main',{id:'main',tabindex:'-1'}),alerts=el('div',{id:'notice',role:'status'});
app.append(top,alerts,main);
function attempt(p){p.catch(()=>notice(message('storage')));}
function summary(d){if(!summaries.has(d))summaries.set(d,counts(d));return summaries.get(d);}
function getView(d){
  if(!views.has(d.id))views.set(d.id,{selected:null,visibility:50,sort:settings.sort,zoom:1,cx:d.cols/2,cy:d.rows/2,...d.view});
  return views.get(d.id);
}
function remember(d){attempt(db.rememberView(d.id,{...getView(d)}));}
function thumbnail(doc){
  const c=el('canvas',{width:144,height:104,'aria-hidden':'true'}),ctx=c.getContext('2d'),s=Math.min(138/doc.cols,98/doc.rows);
  doc.cells.forEach((v,i)=>{if(v){ctx.fillStyle=v.color;ctx.fillRect((144-s*doc.cols)/2+i%doc.cols*s,(104-s*doc.rows)/2+Math.floor(i/doc.cols)*s,s+.1,s+.1);}});
  return c;
}
function meta(d){const items=summary(d);return d.cols+' × '+d.rows+' · '+items.length+t(' 色',' colors')+' · '+items.reduce((n,v)=>n+v.count,0)+t(' 颗',' beads');}
function fresh(){
  document.documentElement.lang=settings.lang==='en'?'en':'zh-CN';document.documentElement.dataset.theme=settings.theme;
  document.title=t('向日葵拼豆助手','Sunflower Bead Studio');
  document.querySelector('meta[name=theme-color]').content=settings.theme==='dark'?'#20241e':'#faf9f3';
  const brand=button(el('span',{class:'brand'},el('img',{src:import.meta.env.BASE_URL+'sunflower.svg',alt:'',width:34,height:34}),el('span',{class:'brand-full'},t('向日葵拼豆助手','Sunflower Bead Studio')),el('span',{class:'brand-short'},route==='library'?t('向日葵拼豆助手','Sunflower Studio'):t('返回图纸库','Back to library'))),()=>navigate('library'),'brand-btn');
  top.replaceChildren(el('a',{class:'skip',href:'#main'},t('跳至主要内容','Skip to main content')),brand,
    el('nav',{'aria-label':t('主导航','Main navigation')},button(t('图纸库','Library'),()=>navigate('library'),route==='library'?'nav active':'nav'),button(t('转换器','Converter'),()=>navigate('convert'),route==='convert'?'nav active':'nav')),
    el('div',{class:'utilities'},button(settings.lang==='zh'?'English':'中文',()=>{settings.lang=settings.lang==='zh'?'en':'zh';persistSettings();render();}),button(t('设置','Settings'),showSettings)));
}
function showSettings(){
  const dlg=el('dialog'),close=button(t('完成','Done'),()=>dlg.close(),'primary');
  dlg.append(el('h2',{},t('设置','Settings')),field(t('外观','Appearance'),select([['light',t('浅色','Light')],['dark',t('深色','Dark')]],settings.theme,v=>{settings.theme=v;persistSettings();document.documentElement.dataset.theme=v;render();})),
    field(t('默认排序','Default sort'),select(sortOptions(),settings.sort,v=>{settings.sort=v;persistSettings();})),
    el('p',{},t('图纸保存在当前浏览器。清除网站数据或更换设备后，请重新导入 SVG。','Patterns stay in this browser. After clearing site data or switching devices, import your SVG again.')),
    button(t('清除全部本地数据','Clear all local data'),async()=>{
      if(!confirm(t('删除所有本地图纸并重置设置？此操作无法撤销。','Delete all saved patterns and reset settings? This cannot be undone.')))return;
      try{await db.clear();localStorage.removeItem('sunflower-settings');docs=[];views.clear();lastId=null;active=null;
        Object.assign(settings,{theme:'light',lang:'zh',sort:'many'});dlg.close();navigate('library');}catch{notice(message('storage'));}
    },'danger'),close);
  dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal();
}
async function add(doc){
  try{await db.put(doc);}catch{notice(message('storage'));}
  docs=[doc,...docs.filter(d=>d.id!==doc.id)];return doc;
}
function openDoc(d){active=d;lastId=d.id;attempt(db.current(d.id));navigate('viewer');}
async function imports(files){
  const results=[],errors=[];
  for(const f of files)try{
    if(f.size>32*1024*1024)throw Error('file');
    const doc=importSvg(await f.text(),f.name.replace(/\.svg$/i,''),(key,initial)=>{
      const labels={base:t('旧图未标明坐标起点。第一行用 0 还是 1 表示？','Legacy index origin: is the first row numbered 0 or 1?'),rows:t('请确认整块拼板的行数（包括空边）。','Confirm total board rows, including blank margins.'),cols:t('请确认整块拼板的列数（包括空边）。','Confirm total board columns, including blank margins.')};
      const value=prompt(f.name+'\n'+labels[key],initial);if(value===null)throw Error('cancelled');return value.trim();
    });results.push(await add(doc));
  }catch(e){errors.push(f.name+' · '+message(e));}
  if(results.length)openDoc(results[0]);
  if(errors.length)notice(errors.join('\n'));
}
const svgInput=el('input',{type:'file',accept:'.svg,image/svg+xml',multiple:true,hidden:true,onchange:()=>{imports([...svgInput.files]);svgInput.value='';}});
document.body.append(svgInput);
function navigate(to){route=to;render();}
function library(){
  const last=docs.find(d=>d.id===lastId);
  const upload=button(t('打开 SVG 图纸','Open SVG patterns'),()=>svgInput.click(),'primary');
  const actions=el('section',{class:'import-panel',ondragover:e=>{e.preventDefault();e.currentTarget.classList.add('drag');},ondragleave:e=>e.currentTarget.classList.remove('drag'),ondrop:e=>{e.preventDefault();e.currentTarget.classList.remove('drag');imports([...e.dataTransfer.files]);}},
    el('div',{class:'import-copy'},el('h2',{},t('导入图纸','Import a pattern')),el('p',{},t('打开逐格 SVG，或把带网格的图片转换成图纸。','Open a structured SVG or convert a gridded image into a pattern.')),
      el('div',{class:'actions'},upload,button(t('图片转图纸','Convert an image'),()=>navigate('convert'))),
      el('small',{},t('支持拖入多张 SVG · 图片支持 PNG 和 JPEG','Drop multiple SVGs here · PNG and JPEG supported'))),
    el('div',{class:'motif','aria-hidden':'true'},flowerBoard()));
  main.append(el('div',{class:'library'},el('h1',{},t('图纸工作台','Pattern workbench')),
    last?el('section',{class:'resume'},thumbnail(last),el('div',{},el('small',{},t('上次打开','Last opened')),el('h2',{},last.name),el('p',{},meta(last))),button(t('继续上次图纸','Resume pattern'),()=>openDoc(last),'primary')):null,actions,
    el('section',{class:'collection'},el('h2',{},t('我的图纸','My patterns')),docs.length?el('div',{class:'cards'},docs.map(d=>el('article',{},button(el('span',{class:'cardbody'},thumbnail(d),el('strong',{},d.name),el('small',{},meta(d))),()=>openDoc(d),'card-open'),
      button(t('删除','Delete'),async()=>{if(!confirm(t('删除图纸「','Delete “')+d.name+t('」？','”?')))return;try{await db.remove(d.id);docs=docs.filter(x=>x!==d);views.delete(d.id);if(lastId===d.id)lastId=null;render();}catch{notice(message('storage'));}},'quiet danger')))):
      el('div',{class:'empty'},el('strong',{},t('图纸库还是空的','Your library is empty')),el('p',{},t('导入第一张图纸后，就能在这里接着拼。','Import your first pattern to pick up where you left off.'))))));
}
function flowerBoard(){
  const c=el('canvas',{width:232,height:168}),ctx=c.getContext('2d');
  for(let r=0;r<14;r++)for(let col=0;col<19;col++){
    const x=col-9,y=r-5,dist=Math.hypot(x,y),angle=Math.atan2(y,x);
    let color=dist<2.45?'#69502c':dist<4.2+1.05*Math.cos(angle*8)?'#e5a71a':(r>=9&&col===9)||(r===10&&(col===7||col===8))||(r===11&&col===8)||(r===11&&col===10)||(r===10&&col===11)?'#69805b':null;
    ctx.beginPath();ctx.arc(col*12+8,r*12+7,color?5.4:1.25,0,Math.PI*2);ctx.fillStyle=color||'#c9c6ad';ctx.fill();
    if(color){ctx.beginPath();ctx.arc(col*12+8,r*12+7,1.8,0,Math.PI*2);ctx.fillStyle='#f9f5df';ctx.fill();}
  }return c;
}
function viewer(){
  const d=active,v=getView(d),items=summary(d),list=el('div',{class:'swatches'}),info=el('output',{},t('轻触格子查看色号','Tap a cell to inspect its code'));
  const board=patternCanvas(d,v,i=>{const cell=d.cells[i];info.textContent=t('行 ','Row ')+(1+Math.floor(i/d.cols))+t(' · 列 ',' · Col ')+(1+i%d.cols)+' · '+(cell?.code|| (cell?t('待确认','Pending'):t('空格','Empty')));},()=>saveSoon());
  let timer,collapsed=false;
  function saveSoon(){clearTimeout(timer);timer=setTimeout(()=>remember(d),180);}
  const flush=()=>{if(timer){clearTimeout(timer);remember(d);timer=null;}};
  window.addEventListener('pagehide',flush);
  dispose=()=>{flush();window.removeEventListener('pagehide',flush);board.destroy();};
  const badge=el('span'),panel=el('aside',{class:'palette-panel'});
  const clearSelection=button(t('显示全部','Show all'),()=>{v.selected=null;swatches();board.refresh();remember(d);});
  clearSelection.title=t('清除选色并显示全部颜色','Clear selection and show all colors');
  function swatches(){
    const focused=list.contains(document.activeElement)?document.activeElement.dataset.code:null;
    highlightTools.hidden=!v.selected;
    badge.textContent=v.selected?v.selected+' · '+(items.find(x=>x.code===v.selected)?.count||0)+t(' 颗',' beads'):t('色表','Palette')+' · '+items.length;
    list.replaceChildren(...ordered(items,v.sort).map(item=>{
      const chosen=v.selected===item.code;
      const b=button(el('span',{class:'swatch-row'},el('i',{style:{backgroundColor:item.color}}),el('b',{},item.code),el('span',{},item.count+t(' 颗',' beads')),chosen?'✓':''),()=>{v.selected=chosen?null:item.code;swatches();board.refresh();remember(d);},chosen?'chosen':'');
      b.dataset.code=item.code;b.setAttribute('aria-pressed',String(chosen));return b;}));
    if(focused)[...list.children].find(b=>b.dataset.code===focused)?.focus({preventScroll:true});
  }
  const visible=el('output',{},v.visibility+'%'),range=el('input',{type:'range','aria-label':t('其他颜色可见度','Other colors'),min:0,max:100,value:v.visibility,oninput:()=>{v.visibility=Number(range.value);visible.textContent=v.visibility+'%';board.refresh();saveSoon();}});
  const toggle=button(t('收起','Hide'),()=>{
    collapsed=!collapsed;panel.classList.toggle('folded',collapsed);
    toggle.textContent=collapsed?t('展开色表','Show palette'):t('收起','Hide');
    toggle.setAttribute('aria-expanded',String(!collapsed));
  },'quiet');
  toggle.setAttribute('aria-expanded','true');
  const sorter=select(sortOptions(),v.sort,m=>{v.sort=m;swatches();remember(d);});
  sorter.setAttribute('aria-label',t('排序','Sort'));
  const highlightTools=el('div',{class:'highlight-tools'},
    el('label',{class:'slider'},el('span',{},t('其他颜色可见度','Other colors'),visible),range),clearSelection);
  panel.append(el('div',{class:'palette-top'},badge,sorter,toggle),
    el('div',{class:'palette-content'},list,highlightTools));
  const pending=d.cells.some(c=>c?.pending);
  const diff=differences(d);
  main.append(el('section',{class:'workspace'},el('div',{class:'work-title'},el('div',{},el('h1',{},d.name),el('small',{},meta(d))),
    pending?button(t('校对未知格','Review pending cells'),()=>startReview(d),'primary'):button(t('下载 SVG','Download SVG'),()=>saveFile(d.name,exportSvg(d)))),
    diff.length?el('p',{class:'warning'},t('图例 → 实际用量：','Legend → actual counts: ')+diff.join(', ')):null,
    el('div',{class:'work-grid'},el('section',{class:'drawing'},board.canvas,el('div',{class:'canvas-tools'},info,button('−',()=>board.zoom(.8)),button('+',()=>board.zoom(1.25)),button(t('全图','Fit'),()=>board.fit()))),panel)));
  swatches();
}
async function startReview(d){converter ||= await import('./converter.js');converter.edit(d);navigate('convert');}
async function render(){
  const version=++routeVersion;dispose();dispose=()=>{};main.replaceChildren();fresh();
  if(route==='library')library();else if(route==='viewer'&&active)viewer();
  else if(route==='convert'){
    try{converter ||= await import('./converter.js');if(version!==routeVersion)return;
      dispose=converter.mount(main,async d=>{await add(d);openDoc(d);});
    }catch{notice(message('image'));}
  }
}
try{
  const [saved,id,storedViews]=await Promise.all([db.list(),db.last(),db.viewEntries()]);
  docs=saved;lastId=id;for(const [k,v] of storedViews)views.set(k,v);
  active=docs.find(d=>d.id===lastId);if(active)route='viewer';
}catch{notice(message('storage'));}
render();if(prefsFailed)notice(message('storage'));
