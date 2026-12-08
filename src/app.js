import './style.css';
import { paintBead,isH1,h1Swatch } from './h1.js';
import { counts,ordered,exportSvg,padBoard } from './model.js';
import { importSvg,differences } from './svg.js';
import * as db from './storage.js';
import {patternCanvas} from './canvas.js';
import {reflected} from './edits.js';
import {el,button,icon,t,settings,notice,message,persistSettings,prefsFailed,saveFile,field,select,sortOptions} from './ui.js';

let docs=[],lastId=null,route='library',active=null,converter,dispose=()=>{},routeVersion=0;
const views=new Map(), summaries=new WeakMap(), thumbnails=new WeakMap();
const app=document.querySelector('#app');
const top=el('header'),main=el('main',{id:'main',tabindex:'-1'}),alerts=el('div',{id:'notice',role:'status'});
app.append(top,alerts,main);
function attempt(p){p.catch(()=>notice(message('storage')));}
function summary(d){if(!summaries.has(d))summaries.set(d,counts(d));return summaries.get(d);}
function getView(d){
  if(!views.has(d.id))views.set(d.id,{selected:null,visibility:10,sort:settings.sort,zoom:1,cx:d.cols/2,cy:d.rows/2,...d.view});
  return views.get(d.id);
}
function remember(d){attempt(db.rememberView(d.id,{...getView(d)}));}
function thumbnail(doc){
  if(thumbnails.has(doc))return thumbnails.get(doc);
  const c=el('canvas',{width:144,height:104,'aria-hidden':'true'}),ctx=c.getContext('2d'),s=Math.min(138/doc.cols,98/doc.rows);
  doc.cells.forEach((v,i)=>{if(v)paintBead(ctx,v,(144-s*doc.cols)/2+i%doc.cols*s,(104-s*doc.rows)/2+Math.floor(i/doc.cols)*s,s+.1);});
  thumbnails.set(doc,c);return c;
}
function meta(d){const items=summary(d);return d.cols+' × '+d.rows+' · '+items.length+t(' 色',' colors')+' · '+items.reduce((n,v)=>n+v.count,0)+t(' 颗',' beads');}
function fresh(){
  document.documentElement.lang=settings.lang==='en'?'en':'zh-CN';document.documentElement.dataset.theme=settings.theme;
  document.title=t('向日葵拼豆助手','Sunflower Bead Studio');
  document.querySelector('meta[name=theme-color]').content=settings.theme==='dark'?'#20241e':'#faf9f3';
  top.hidden=route==='viewer'||route==='editor';
  if(top.hidden){top.replaceChildren();return;}
  const brand=button(el('span',{class:'brand'},el('img',{src:import.meta.env.BASE_URL+'sunflower.svg',alt:'',width:34,height:34}),el('span',{class:'brand-full'},t('向日葵拼豆助手','Sunflower Bead Studio')),el('span',{class:'brand-short'},route==='library'?t('向日葵拼豆助手','Sunflower Studio'):t('返回图纸库','Back to library'))),()=>navigate('library'),'brand-btn');
  top.replaceChildren(el('a',{class:'skip',href:'#main'},t('跳至主要内容','Skip to main content')),brand,
    el('nav',{'aria-label':t('主导航','Main navigation')},button(t('图纸库','Library'),()=>navigate('library'),route==='library'?'nav active':'nav')),
    el('div',{class:'utilities'},button(settings.lang==='zh'?'English':'中文',()=>{settings.lang=settings.lang==='zh'?'en':'zh';persistSettings();render();}),button([icon('gear'),t('设置','Settings')],showSettings)));
}
function showSettings(){
  const dlg=el('dialog'),close=button(t('完成','Done'),()=>dlg.close(),'primary');
  dlg.append(el('h2',{},t('设置','Settings')),field(t('外观','Appearance'),select([['light',t('浅色','Light')],['dark',t('深色','Dark')]],settings.theme,v=>{settings.theme=v;persistSettings();document.documentElement.dataset.theme=v;render();})),
    field(t('默认排序','Default sort'),select(sortOptions(),settings.sort,v=>{settings.sort=v;persistSettings();})),
    el('p',{},t('图纸保存在当前浏览器。清除网站数据或更换设备后，请重新导入 SVG。','Patterns stay in this browser. After clearing site data or switching devices, import your SVG again.')),
    button(t('清除全部本地数据','Clear all local data'),async()=>{
      if(!confirm(t('删除所有本地图纸并重置设置？此操作无法撤销。','Delete all saved patterns and reset settings? This cannot be undone.')))return;
      try{await db.clear();localStorage.removeItem('sunflower-settings');docs=[];views.clear();lastId=null;active=null;
        Object.assign(settings,{theme:'light',lang:'zh',sort:'many',dockPosition:'top'});dlg.close();navigate('library');}catch{notice(message('storage'));}
    },'danger'),close);
  dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal();
}
function showDoc(d){active=d;lastId=d.id;navigate('viewer');}
function openDoc(d){
  docs=[d,...docs.filter(item=>item.id!==d.id)];
  attempt(db.current(d.id));showDoc(d);
}
async function saveRevision(previous,doc,copy=false){
  const saved={...doc,id:copy?crypto.randomUUID():previous.id,revision:crypto.randomUUID()};
  if(copy)await db.put(saved);else await db.replace(saved,previous);
  return saved;
}
async function imports(files){
  const results=[],errors=[];
  for(const f of files)try{
    if(f.size>32*1024*1024)throw Error('file');
    const doc=importSvg(await f.text(),f.name.replace(/\.svg$/i,''),(key,initial)=>{
      const labels={base:t('旧图未标明坐标起点。第一行用 0 还是 1 表示？','Legacy index origin: is the first row numbered 0 or 1?'),rows:t('请确认整块拼板的行数（包括空边）。','Confirm total board rows, including blank margins.'),cols:t('请确认整块拼板的列数（包括空边）。','Confirm total board columns, including blank margins.')};
      const value=prompt(f.name+'\n'+labels[key],initial);if(value===null)throw Error('cancelled');return value.trim();
    });results.push(doc);
  }catch(e){errors.push(f.name+' · '+message(e));}
  if(results.length){
    const single=files.length===1;
    try{await db.importPatterns(results,single);}catch{errors.push(message('storage'));}
    docs=[...results,...docs];
    if(single)showDoc(results[0]);else navigate('library');
  }
  if(errors.length)notice(errors.join('\n'));
}
const svgInput=el('input',{type:'file',accept:'.svg,image/svg+xml',multiple:true,hidden:true,onchange:()=>{imports([...svgInput.files]);svgInput.value='';}});
document.body.append(svgInput);
function navigate(to){route=to;render();}
function library(){
  const last=docs.find(d=>d.id===lastId);
  const upload=button([icon('folder-open'),t('打开 SVG 图纸','Open SVG patterns')],()=>svgInput.click(),'primary');
  const library=el('section',{class:'library',ondragover:e=>{e.preventDefault();library.classList.add('drag');},ondragleave:()=>library.classList.remove('drag'),ondrop:e=>{e.preventDefault();library.classList.remove('drag');imports([...e.dataTransfer.files]);}});
  library.append(el('div',{class:'library-heading'},el('h1',{},t('我的图纸','My patterns')),docs.length?upload:null));
  if(!docs.length){
    library.append(el('div',{class:'library-empty'},el('div',{class:'empty-sheet','aria-hidden':'true'},el('img',{src:import.meta.env.BASE_URL+'sunflower.svg',alt:''})),
      el('h2',{},t('图纸库还是空的','Your library is empty')),
      el('p',{},t('拖入 MARD 221 色拼豆 SVG，即可按色号看图、改色或调整拼板。图纸保存在这个浏览器里。','Drop a classic MARD 221 pattern SVG here to follow a color, edit beads or resize the board. Patterns stay in this browser.')),upload));
  }else{
    if(last)library.append(el('div',{class:'last-pattern'},el('span',{},icon('clock-counter-clockwise'),t('上次打开','Last opened')),button(last.name,()=>openDoc(last),'quiet')));
    const list=el('div',{class:'pattern-index'});
    for(const d of docs){
      const remove=button([icon('trash'),t('删除','Delete')],async()=>{
        if(!confirm(t('删除图纸「','Delete “')+d.name+t('」？','”?')))return;
        try{await db.remove(d.id);docs=docs.filter(x=>x!==d);views.delete(d.id);if(lastId===d.id)lastId=null;render();}catch{notice(message('storage'));}
      },'quiet danger');
      list.append(el('article',{},button(el('span',{class:'index-entry'},thumbnail(d),el('span',{},el('strong',{},d.name),el('small',{},meta(d)))),()=>openDoc(d),'card-open'),remove));
    }
    library.append(list);
  }
  library.append(el('footer',{class:'library-help'},
    el('a',{href:import.meta.env.BASE_URL+'ai-pattern-instructions.md',download:'ai-pattern-instructions.md'},t('下载 AI 制图说明（Markdown）','AI pattern instructions (Chinese Markdown)')),
    el('a',{href:import.meta.env.BASE_URL+'ai-pattern-instructions.json',download:'ai-pattern-instructions.json','aria-label':t('下载 AI 制图说明（JSON）','Download AI pattern instructions (JSON)')},t('JSON 版','JSON version')),
    el('a',{href:import.meta.env.BASE_URL+'example-5x5.svg',download:'角落校验 · 拼豆图纸 · 正面.svg'},t('下载示例 SVG','Download sample SVG')),
    el('p',{class:'site-credit'},t('© 2026 WaltomAdaam2 与贡献者。网站代码以 ','© 2026 WaltomAdaam2 and contributors. Site code is licensed under '),
      el('a',{href:'https://github.com/WaltomAdaam2/SunflowerBeadStudio/blob/main/LICENSE'},'GPL-3.0-only'),t(' 发布。图纸版权归各自权利人。','; pattern rights belong to their respective owners.')),
    el('p',{class:'site-credit'},el('a',{href:'https://github.com/WaltomAdaam2/SunflowerBeadStudio'},t('项目源码','Source code')),' · ',
      el('a',{href:'https://pages.github.com/'},'GitHub Pages'),' · ',
      el('a',{href:import.meta.env.BASE_URL+'beadcolors-LICENSE.txt'},t('色表数据许可（MIT）','Palette data license (MIT)')),' · ',
      el('a',{href:import.meta.env.BASE_URL+'phosphor-LICENSE.txt'},t('Phosphor 图标许可（MIT）','Phosphor icon license (MIT)')))));
  main.append(library);
}
function showSheet(d){
  const url=URL.createObjectURL(new Blob([d.sheet],{type:'image/svg+xml'})),dlg=el('dialog',{class:'print-preview','aria-label':t('整张原图','Original sheet')});
  const img=el('img',{src:url,alt:d.name});
  const enlarge=button(t('原始大小','Actual size'),()=>{const full=dlg.classList.toggle('actual');enlarge.textContent=full?t('适应页面','Fit page'):t('原始大小','Actual size');});
  dlg.append(el('div',{class:'print-bar'},el('strong',{},d.name),enlarge,button(t('关闭','Close'),()=>dlg.close())),el('div',{class:'print-paper'},img));
  dlg.onclose=()=>{URL.revokeObjectURL(url);dlg.remove();};document.body.append(dlg);dlg.showModal();
}
function viewer(){
  const hint=t('轻触格子查看色号','Tap a cell to inspect its code');
  const d=active,v=getView(d),items=summary(d),list=el('div',{class:'swatches'}),info=el('output',{},hint);
  const board=patternCanvas(d,v,i=>{const cell=d.cells[i];info.textContent=t('行 ','Row ')+(1+Math.floor(i/d.cols))+t(' · 列 ',' · Col ')+(1+i%d.cols)+' · '+(cell?.code|| (cell?t('待确认','Pending'):t('空格','Empty')));},saveSoon,null,()=>{info.textContent=hint;});
  board.canvas.id='pattern-board';
  const workspace=el('section',{class:'workspace'}),grid=el('div',{class:'work-grid'});
  workspace.addEventListener('click',e=>{
    if(!e.target.closest('canvas,button,a,input,label,select'))board.clearPick();
  });
  let timer;
  function saveSoon(){clearTimeout(timer);timer=setTimeout(()=>remember(d),180);}
  const flush=()=>{if(timer){clearTimeout(timer);remember(d);timer=null;}};
  window.addEventListener('pagehide',flush);
  dispose=()=>{flush();window.removeEventListener('pagehide',flush);board.destroy();};
  const badge=el('span'),panel=el('aside',{class:'palette-panel',id:'reader-palette'});
  const clearSelection=button(t('显示全部','Show all'),()=>choose(null));
  clearSelection.title=t('清除选色并显示全部颜色','Clear selection and show all colors');
  function showHighlight(){
    highlightTools.hidden=!v.selected;
    badge.textContent=v.selected?v.selected+' · '+(items.find(x=>x.code===v.selected)?.count||0)+t(' 颗',' beads'):t('色表','Palette')+' · '+items.length;
  }
  const checkmark=icon('check');
  function choose(code){
    checkmark.remove();
    const previous=list.querySelector('.chosen');
    if(previous){previous.classList.remove('chosen');previous.setAttribute('aria-pressed','false');}
    v.selected=v.selected===code?null:code;
    if(v.selected){const next=list.querySelector('[data-code="'+v.selected+'"]');next.classList.add('chosen');next.setAttribute('aria-pressed','true');next.querySelector('b').prepend(checkmark);}
    showHighlight();board.refresh();remember(d);
  }
  function swatches(){
    showHighlight();
    list.replaceChildren(...ordered(items,v.sort).map(item=>{
      const chosen=v.selected===item.code;
      const b=button(el('span',{class:'swatch-row'},el('i',{style:{backgroundColor:item.color,backgroundImage:isH1(item.code)?h1Swatch:''}}),el('b',{},item.code),el('span',{},item.count+t(' 颗',' beads'))),()=>choose(item.code),chosen?'chosen':'');
      if(chosen)b.querySelector('b').prepend(checkmark);
      b.dataset.code=item.code;b.setAttribute('aria-pressed',String(chosen));return b;}));
  }
  const visible=el('output',{},v.visibility+'%'),range=el('input',{type:'range','aria-label':t('其他颜色可见度','Other colors'),min:0,max:100,value:v.visibility,oninput:()=>{v.visibility=Number(range.value);visible.textContent=v.visibility+'%';board.refresh();saveSoon();}});
  const toggle=button(t('收起','Hide'),()=>{
    grid.classList.add('palette-hidden');reopen.focus({preventScroll:true});
  },'quiet');
  toggle.setAttribute('aria-expanded','true');
  toggle.setAttribute('aria-controls',panel.id);
  const reopen=button(t('展开色表','Show palette'),()=>{
    grid.classList.remove('palette-hidden');toggle.focus({preventScroll:true});
  },'reopen-palette');
  reopen.setAttribute('aria-expanded','false');
  reopen.setAttribute('aria-controls',panel.id);
  const sorter=select(sortOptions(),v.sort,m=>{v.sort=m;swatches();remember(d);});
  sorter.setAttribute('aria-label',t('排序','Sort'));
  const highlightTools=el('div',{class:'highlight-tools'},
    el('label',{class:'slider'},el('span',{},t('其他颜色可见度','Other colors'),visible),range),clearSelection);
  const paletteTop=el('div',{class:'palette-top'},badge,sorter,toggle);
  panel.append(paletteTop,el('div',{class:'palette-content'},list,highlightTools));
  const pending=d.cells.some(c=>c?.pending);
  const diff=differences(d);
  let focused=false,native=false,normalFolded=false;
  function headerButton(label,symbol,action,cls){
    const control=button([el('span',{class:'button-symbol'},icon(symbol)),el('span',{class:'button-label'},label)],action,cls);
    control.setAttribute('aria-label',label);control.title=label;return control;
  }
  const full=headerButton(t('全屏','Full screen'),'corners-out',()=>setFocus(true),'primary');
  const exit=button(t('退出','Exit'),()=>setFocus(false));
  exit.setAttribute('aria-label',t('退出全屏','Exit full screen'));
  const dock=select([['top',t('顶部','Top')],['right',t('右侧','Right')],['bottom',t('底部','Bottom')],['left',t('左侧','Left')]],settings.dockPosition,v=>{
    settings.dockPosition=v;workspace.dataset.dock=v;persistSettings();
  });
  dock.setAttribute('aria-label',t('色栏位置','Palette position'));
  const focusControls=el('div',{class:'focus-controls'},dock,exit);
  panel.prepend(focusControls);
  function applyFocus(value){
    if(value===focused)return;
    if(value)normalFolded=grid.classList.contains('palette-hidden');
    grid.classList.toggle('palette-hidden',!value&&normalFolded);
    if(value)focusControls.insertBefore(toggle,exit);else paletteTop.append(toggle);
    focused=value;workspace.classList.toggle('reading',value);workspace.dataset.dock=settings.dockPosition;
    if(value){exit.focus({preventScroll:true});}else full.focus({preventScroll:true});
  }
  async function setFocus(value){
    applyFocus(value);
    try{
      if(value && document.fullscreenEnabled && !document.fullscreenElement)await workspace.requestFullscreen();
      else if(!value && document.fullscreenElement===workspace)await document.exitFullscreen();
    }catch{ /* The in-page reading layout also works on iOS and embedded browsers. */ }
  }
  function fullscreenChanged(){
    if(document.fullscreenElement===workspace)native=true;
    else if(native){native=false;applyFocus(false);}
  }
  function escape(e){if(focused && e.key==='Escape'){e.preventDefault();setFocus(false);}}
  document.addEventListener('fullscreenchange',fullscreenChanged);document.addEventListener('keydown',escape);
  const previousDispose=dispose;
  dispose=()=>{document.removeEventListener('fullscreenchange',fullscreenChanged);document.removeEventListener('keydown',escape);previousDispose();};
  const flip=button(t('左右翻转','Flip horizontally'),async()=>{
    workspace.inert=true;
    try{
      const saved=await saveRevision(d,reflected(d));
      v.cx=d.cols-(v.cx??d.cols/2);remember(saved);openDoc(saved);
      main.querySelector('.flip-board')?.focus({preventScroll:true});
    }catch(e){notice(message(e.message==='conflict'?e:'storage'));}
    finally{workspace.inert=false;}
  },'flip-board');
  flip.setAttribute('aria-pressed',String(!!d.flipped));
  grid.append(el('section',{class:'drawing'},board.canvas,el('div',{class:'canvas-tools'},info,button('−',()=>board.zoom(.8)),button('+',()=>board.zoom(1.25)),button(t('全图','Fit'),()=>board.fit()),flip)),panel,reopen);
  workspace.append(el('header',{class:'work-title'},el('a',{class:'skip',href:'#pattern-board'},t('跳至拼板','Skip to board')),
    headerButton(t('图纸库','Library'),'arrow-left',()=>navigate('library'),'back-library'),
    el('div',{class:'pattern-name'},el('h1',{title:d.name},d.name),el('small',{},meta(d))),
    el('div',{class:'actions'},d.sheet?headerButton(t('整张原图','Original sheet'),'image',()=>showSheet(d)):null,
      pending?headerButton(t('校对未知格','Review pending cells'),'question',()=>startReview(d)):headerButton(t('下载 SVG','Download SVG'),'download-simple',()=>saveFile(d.name,exportSvg(d))),
      headerButton(t('编辑图纸','Edit pattern'),'pencil-simple',()=>navigate('editor')),full)),
    ...(diff.length?[el('p',{class:'warning'},t('图例 → 实际用量：','Legend → actual counts: ')+diff.join(', '))]:[]),grid);
  main.append(workspace);
  swatches();
}
async function startReview(d){converter ||= await import('./converter.js');converter.edit(d);navigate('review');}
async function render(){
  const version=++routeVersion;dispose();dispose=()=>{};main.replaceChildren();fresh();
  if(route==='library')library();else if(route==='viewer'&&active)viewer();
  else if(route==='editor'&&active){
    const source=active;
    try{
      const {mountEditor}=await import('./editor.js');if(version!==routeVersion)return;
      dispose=mountEditor(main,source,async(doc,copy)=>{
        const saved=await saveRevision(source,{...doc,legend:{}},copy);
        const v=getView(saved);
        if(saved.cols!==source.cols||saved.rows!==source.rows)Object.assign(v,{cx:saved.cols/2,cy:saved.rows/2,zoom:1});
        else if(!copy&&!!source.flipped!==!!saved.flipped)v.cx=saved.cols-(v.cx??saved.cols/2);
        if(v.selected&&!summary(saved).some(item=>item.code===v.selected))v.selected=null;
        remember(saved);openDoc(saved);
      },()=>navigate('viewer'));
    }catch{navigate('viewer');notice(message('editor'));}
  }
  else if(route==='review'){
    try{converter ||= await import('./converter.js');if(version!==routeVersion)return;
      const source=active;
      dispose=converter.mountReview(main,async d=>{const saved=await saveRevision(source,padBoard(d));openDoc(saved);});
    }catch{notice(message('image'));}
  }
}
try{
  const [saved,library,storedViews]=await Promise.all([db.list(),db.readLibrary(),db.viewEntries()]);
  const rank=new Map(library.recent.map((id,i)=>[id,i]));
  docs=saved.map(padBoard).sort((a,b)=>(rank.get(a.id)??rank.size)-(rank.get(b.id)??rank.size));
  lastId=library.lastId;for(const [k,v] of storedViews)views.set(k,v);
}catch{notice(message('storage'));}
window.addEventListener('pageshow',e=>{if(e.persisted&&route!=='library')navigate('library');});
render();if(prefsFailed)notice(message('storage'));
