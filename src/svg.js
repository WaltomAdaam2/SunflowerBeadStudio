import { board, canonical, counts, dimension, palette } from './model.js';

const attr = (node, names) => names.map(n => node.getAttribute(n)).find(v => v != null && v !== '');
let colorContext;
function fill(element, fallback) {
  const style = element?.getAttribute('style') || '';
  const value = /(?:^|;)\s*fill\s*:\s*([^;]+)/i.exec(style)?.[1]?.trim() || element?.getAttribute('fill') || fallback;
  if (!value || !/^(?:#[\da-f]{3,8}|rgb[a]?\([\d.% ,/]+\)|[a-z]+)$/i.test(value) || !CSS.supports('color',value)) return fallback;
  const ctx = colorContext ||= document.createElement('canvas').getContext('2d');
  ctx.fillStyle=value;
  const result=ctx.fillStyle;
  return /^#[\da-f]{6}$/i.test(result) ? result : fallback;
}
function gridCount(svg, vertical) {
  const coords = new Map();
  for (const line of svg.querySelectorAll('line')) {
    const [a,b,u,v] = (vertical?['x1','x2','y1','y2']:['y1','y2','x1','x2']).map(k=>Number(line.getAttribute(k)));
    if (a!==b || u===v) continue;
    const key = u+','+v;
    if (!coords.has(key)) coords.set(key,new Set());
    coords.get(key).add(a);
  }
  for (const set of [...coords.values()].sort((a,b)=>b.size-a.size)) {
    const points=[...set].sort((a,b)=>a-b);
    if(points.length>=3 && points.every((p,i)=>i<2 || Math.abs(p-points[i-1]-points[1]+points[0])<.1)) return points.length-1;
  }
}
export function importSvg(xml, name, ask) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error('invalidSvg');
  const parsed = new DOMParser().parseFromString(xml,'image/svg+xml');
  const svg = parsed.documentElement;
  if(svg.localName!=='svg'||parsed.querySelector('parsererror')) throw Error('invalidSvg');
  const groups = [...svg.querySelectorAll('[data-row][data-col][data-mard]')];
  if (!groups.length && svg.getAttribute('data-version')!=='1') throw Error('flatSvg');
  const positions=groups.map(g=>['data-row','data-col'].map(k=>{
    const v=g.getAttribute(k);
    if(!/^\d+$/.test(v)||Number(v)>500) throw Error('size');
    return Number(v);
  }));
  const label = [...svg.querySelectorAll('title,desc,text')].map(n=>n.textContent).join(' ');
  const named=/(?:拼板|画布|网格|board|grid|canvas)(?:尺寸|大小|\s+size)?\s*[:：]?\s*(\d+)\s*[×xX*]\s*(\d+)/i.exec(label);
  let metadata={};
  try {
    const parsed=JSON.parse(svg.querySelector('metadata')?.textContent||'{}');
    metadata=parsed?.board??parsed??{};
  } catch { /* Legacy diagrams may use RDF or plain text metadata. */ }
  let rows=Number(attr(svg,['data-rows','data-grid-rows','data-board-rows'])||metadata.rows||named?.[2]||gridCount(svg,false));
  let cols=Number(attr(svg,['data-cols','data-columns','data-grid-cols','data-board-cols'])||metadata.cols||metadata.columns||named?.[1]||gridCount(svg,true));
  const max=positions.reduce((m,[r,c])=>[Math.max(m[0],r),Math.max(m[1],c)],[-1,-1]);
  let base=attr(svg,['data-base','data-index-base']);
  if(base==null) base=positions.some(([r,c])=>r===0||c===0)?0: (max[0]===rows || max[1]===cols)?1:ask('base','1');
  if(!/^[01]$/.test(String(base))) throw Error('size');
  if(!rows) rows=Number(ask('rows',String(Math.max(1,max[0]+1-base))));
  if(!cols) cols=Number(ask('cols',String(Math.max(1,max[1]+1-base))));
  const doc=board(svg.querySelector('title')?.textContent.trim()||name,dimension(rows),dimension(cols));
  doc.author=svg.getAttribute('data-author')||'';
  groups.forEach((g,i)=>{
    const [r,c]=positions[i].map(n=>n-Number(base));
    if(r<0||c<0||r>=rows||c>=cols||doc.cells[r*cols+c]) throw Error('positions');
    const code=g.getAttribute('data-mard').trim(), key=canonical(code);
    const rect=g.matches('rect')?g:g.querySelector('rect');
    doc.cells[r*cols+c]={code,color:fill(rect,palette[key]||'#aaaaaa'),...(!key?{pending:true}:{})};
  });
  const declared = new Map();
  for(const g of svg.querySelectorAll('[data-legend-code][data-count]')) declared.set(g.getAttribute('data-legend-code'),Number(g.getAttribute('data-count')));
  for(const t of svg.querySelectorAll('text')) {
    const m=/^\s*([A-Z]0*\d+)\s*(?:[×x:：]|\s)\s*(\d+)\s*(?:颗|粒|pcs)?\s*$/i.exec(t.textContent);
    if(m) declared.set(m[1],Number(m[2]));
  }
  doc.legend=Object.fromEntries(declared);
  return doc;
}
export function differences(doc) {
  const actual=Object.fromEntries(counts(doc).map(x=>[x.code,x.count]));
  return Object.entries(doc.legend||{}).filter(([k,v])=>(actual[k]||0)!==v)
    .map(([k,v])=>k+' · '+v+' → '+(actual[k]||0));
}
