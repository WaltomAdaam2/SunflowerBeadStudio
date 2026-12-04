export const settings={lang:'zh',theme:'light',sort:'many',dockPosition:'top'};
export let prefsFailed=false;
try {
  const s=JSON.parse(localStorage.getItem('sunflower-settings')||'{}');
  if(!s.dockPosition&&['left','bottom','top'].includes(s.dock))s.dockPosition=s.dock;
  for(const [key,values] of Object.entries({lang:['zh','en'],theme:['light','dark'],sort:['many','few','codeAsc','codeDesc'],dockPosition:['left','right','top','bottom']})) if(values.includes(s[key])) settings[key]=s[key];
} catch { prefsFailed=true; }
export const t=(zh,en)=>settings.lang==='en'?en:zh;
export function el(tag,attrs={},...children) {
  const e=document.createElement(tag);
  for(const [key,val] of Object.entries(attrs)) {
    if(key.startsWith('on')) e.addEventListener(key.slice(2),val);
    else if(key==='class') e.className=val;
    else if(key==='style') Object.assign(e.style,val);
    else if(val!=null && val!==false) e.setAttribute(key,val===true?'':String(val));
  }
  e.append(...children.flat().filter(x=>x!=null));
  return e;
}
export function icon(name){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
  svg.setAttribute('class','ui-icon');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  use.setAttribute('href',import.meta.env.BASE_URL+'phosphor.svg#'+name);svg.append(use);return svg;
}
export function button(label,click,cls=''){
  const zoom=label==='+'||label==='−';
  return el('button',{type:'button',class:cls,onclick:click,'aria-label':zoom?(label==='+'?t('放大','Zoom in'):t('缩小','Zoom out')):null},
    zoom?icon(label==='+'?'plus':'minus'):label);
}
export function field(label,input) { input.setAttribute('aria-label',label); return el('label',{class:'field'},el('span',{},label),input); }
export function select(values,current,change) {
  const s=el('select',{onchange:()=>change(s.value)},values.map(([v,label])=>el('option',{value:v},label)));
  s.value=current;return s;
}
export function sortOptions(){return [['many',t('用量从多到少','Most beads first')],['few',t('用量从少到多','Fewest beads first')],['codeAsc',t('色号正序','Code ascending')],['codeDesc',t('色号倒序','Code descending')]];}
const errors={
  editor:['编辑器加载失败，请重试。','The editor could not load. Please try again.'],
  conflict:['其他页面已更改或删除这张图纸。可另存副本，或重新打开最新版本。','Another tab changed or deleted this pattern. Save a copy or reopen the latest version.'],
  editStorage:['保存失败，本轮编辑仍在。请检查浏览器存储后重试。','Could not save. Your edits are still open. Check browser storage and try again.'],
  moveEdge:['边缘有豆子，无法继续移动。可以先在这一侧加 5 格。','A bead would leave the board. Add five cells on that side first.'],
  expandLimit:['每边最多 500 格。','Each board dimension is limited to 500 cells.'],
  presetTooSmall:['这个尺寸放不下全部豆子和待确认格。请选择更大的拼板。','This size cannot fit all beads and unresolved cells. Choose a larger board.'],
  trimLimit:['拼板至少保留 5 行和 5 列。','Keep at least five rows and five columns.'],
  trimOccupied:['这 5 格内有豆子或待确认格，请先移走或删除。','This strip contains beads or unresolved cells. Move or erase them first.'],
  size:['拼板行列须为 1–500 的整数，请核对尺寸和起始编号。','Use 1–500 whole rows and columns. Check the board size and coordinate origin.'],
  invalidSvg:['SVG 文件损坏，请重新选择文件。','Invalid SVG. Choose another file.'],
  flatSvg:['没有逐格坐标和色号。请打开带格子数据的 SVG 图纸。','No cell coordinates or codes. Open a structured SVG pattern.'],
  positions:['坐标越界或重复。请核对拼板尺寸与坐标起点。','Coordinates overlap or fall outside the board. Check its size and index base.'],
  cancelled:['操作已取消。','Operation cancelled.'],
  image:['无法读取这张图片，请选择有效的 PNG 或 JPEG。','Cannot read this image. Choose a valid PNG or JPEG.'],
  unresolved:['请先确认所有待校对格。','Resolve all pending cells first.'],
  storage:['浏览器未能保存数据。请在关闭页面前下载 SVG 备份。','Browser storage failed. Download an SVG before closing the page.'],
  file:['文件过大或格式不受支持。','File is too large or has an unsupported format.'],
  legend:['用量表请每行填写一个色号和非负整数，例如 H2: 266。','Enter one code and a whole count per line, for example H2: 266.'],
  crop:['请检查区域边界，让每格至少包含一个像素。','Check the crop. Each cell needs at least one pixel.']
};
export function message(error) {const pair=errors[error?.message||error];return pair?t(...pair):t('操作失败，请重试。','Operation failed. Please try again.');}
export function notice(s) {
  const area=document.querySelector('#notice');
  area.replaceChildren(el('span',{},s),button(t('关闭','Dismiss'),()=>area.replaceChildren()));
}
export function persistSettings(){try{localStorage.setItem('sunflower-settings',JSON.stringify(settings));}catch{notice(message('storage'));}}
export function saveFile(name,svg) {
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  const a=el('a',{href:url,download:(name.replace(/[\\/:*?"<>|]/g,'_')||'pattern')+'.svg'});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
