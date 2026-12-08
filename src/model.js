import palette from './palette.json' with { type: 'json' };
import { isH1,h1Base,h1Pattern } from './h1.js';

export { palette };
export function canonical(value) {
  const match = /^([a-z])0*(\d+)$/i.exec(String(value).trim());
  const key = match && match[1].toUpperCase() + Number(match[2]);
  return Object.hasOwn(palette, key) ? key : null;
}
export function dimension(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 500) throw Error('size');
  return n;
}
export function board(name, rows, cols) {
  dimension(rows); dimension(cols);
  return { id: crypto.randomUUID(), name, rows, cols, author: '', cells: Array(rows * cols).fill(null) };
}
export function natural(a, b) {
  return a.localeCompare(b, 'en', { numeric: true }) || a.localeCompare(b, 'en');
}
export function counts(doc) {
  const result = new Map();
  for (const cell of doc.cells) {
    if (!cell?.code || cell.pending) continue;
    const item = result.get(cell.code) || { code: cell.code, color: cell.color, count: 0 };
    item.count++;
    result.set(cell.code, item);
  }
  return [...result.values()];
}
export function ordered(items, mode) {
  return [...items].sort((a, b) => {
    if (mode === 'codeAsc') return natural(a.code,b.code);
    if (mode === 'codeDesc') return natural(b.code,a.code);
    return (mode === 'few' ? a.count-b.count : b.count-a.count) || natural(a.code,b.code);
  });
}
export function opacity(code, selected, visibility) {
  return selected && selected !== code ? visibility / 100 : 1;
}
export function occupiedBounds(doc){
  let top=doc.rows,left=doc.cols,bottom=-1,right=-1;
  doc.cells.forEach((cell,i)=>{
    if(!cell)return;
    const row=Math.floor(i/doc.cols),col=i%doc.cols;
    top=Math.min(top,row);left=Math.min(left,col);bottom=Math.max(bottom,row);right=Math.max(right,col);
  });
  return bottom<0?null:{top,left,rows:bottom-top+1,cols:right-left+1};
}
// The leading partial group fixes the five-cell grid independently on each axis.
export function edgeRemainder(doc,dx,dy){
  const lead=(dx?doc.gridLeft:doc.gridTop)??0;
  return dx<0||dy<0?lead:((dx?doc.cols:doc.rows)-lead)%5;
}
export function groupLine(doc,vertical,n){
  const lead=(vertical?doc.gridLeft:doc.gridTop)??0;
  return n===0||n===(vertical?doc.cols:doc.rows)||(n-lead)%5===0;
}
export function transform(doc, { mirror = false, rows = doc.rows, cols = doc.cols, top = 0, left = 0 } = {}) {
  dimension(rows); dimension(cols);
  const cells = Array(rows * cols).fill(null);
  let lost = 0;
  doc.cells.forEach((cell, i) => {
    if (!cell) return;
    const r = Math.floor(i / doc.cols) + top;
    const c = (mirror ? doc.cols - 1 - i % doc.cols : i % doc.cols) + left;
    if (r < 0 || c < 0 || r >= rows || c >= cols) lost++;
    else cells[r * cols + c] = cell;
  });
  const next={...doc,rows,cols,cells};
  if(mirror&&doc.gridLeft!=null)next.gridLeft=edgeRemainder(doc,1,0);
  return { doc:next, lost };
}
export function ink(color) {
  const rgb = [1,3,5].map(i => parseInt(color.slice(i,i+2),16)/255)
    .map(x => x <= .04045 ? x / 12.92 : ((x+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2] > .179 ? '#151511' : '#ffffff';
}
export function padBoard(doc) {
  if(doc.gridLeft!=null&&doc.gridTop!=null)return doc;
  if(doc.cols===doc.rows&&[52,104].includes(doc.cols)){
    const margin=doc.cols/52;
    return {...doc,gridLeft:margin,gridTop:margin};
  }
  const rows=Math.ceil(doc.rows/5)*5,cols=Math.ceil(doc.cols/5)*5;
  return rows===doc.rows&&cols===doc.cols ? doc : transform(doc,{rows,cols}).doc;
}
export function escapeXml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
}
export function exportSvg(doc) {
  const stripeOverlay=(code,x,y,size)=>isH1(code)?`<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="url(#h1-stripes)"/>`:'';
  doc=padBoard(doc);
  if (doc.cells.some(c => c && (c.pending || !canonical(c.code)))) throw Error('unresolved');
  const x = escapeXml, s = 30, pad = 36, w = doc.cols*s, h = doc.rows*s;
  const items = ordered(counts(doc), 'codeAsc');
  const width = Math.max(300, w+2*pad), height = h+105+Math.ceil(items.length/3)*26+(doc.author?24:0);
  const grid=doc.gridLeft==null?'':` data-grid-left="${doc.gridLeft}" data-grid-top="${doc.gridTop}"`;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-version="1" data-base="0" data-rows="${doc.rows}" data-cols="${doc.cols}"${grid} data-author="${x(doc.author||'')}">`,
    `<title>${x(doc.name)}</title><rect width="100%" height="100%" fill="white"/><g font-family="sans-serif" fill="#24251f"><text x="8" y="19">${x(doc.name)} · ${doc.cols} × ${doc.rows}</text>`,
    `<defs>${items.some(item=>isH1(item.code))?h1Pattern:''}<pattern id="empty" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#f4f3ed"/><circle cx="3" cy="3" r=".7" fill="#b9b7a9"/></pattern></defs><g transform="translate(${pad} 54)"><rect width="${w}" height="${h}" fill="url(#empty)"/>`];
  doc.cells.forEach((c,i) => {
    if (!c) return;
    const row = Math.floor(i/doc.cols), col = i%doc.cols;
    parts.push(`<g data-row="${row}" data-col="${col}" data-mard="${x(c.code)}"><rect x="${col*s}" y="${row*s}" width="30" height="30" fill="${x(c.color)}"/>${stripeOverlay(c.code,col*s,row*s,s)}<text x="${(col+.5)*s}" y="${(row+.5)*s+4}" text-anchor="middle" font-size="11" fill="${ink(isH1(c.code)?h1Base:c.color)}">${x(c.code)}</text></g>`);
  });
  for (const vertical of [true,false]) {
    const length = vertical ? doc.cols : doc.rows;
    for (let n=0;n<=length;n++) {
      const p=n*s,major=groupLine(doc,vertical,n);
      parts.push(`<path d="${vertical?'M'+p+' 0V'+h:'M0 '+p+'H'+w}" stroke="${major?'#d9a11a':'#817f7466'}" stroke-width="${major?1.8:.65}"/>`);
      if (n<length) parts.push(`<text text-anchor="middle" font-size="10" x="${vertical?p+15:-16}" y="${vertical?-6:p+18}">${n+1}</text>`);
    }
  }
  parts.push('</g>');
  items.forEach((item,i) => {
    const px = 10+(i%3)*Math.floor(width/3), py = h+76+Math.floor(i/3)*26;
    parts.push(`<g data-legend-code="${x(item.code)}" data-count="${item.count}"><rect x="${px}" y="${py-12}" width="15" height="15" fill="${x(item.color)}" stroke="#777"/>${stripeOverlay(item.code,px,py-12,15)}<text x="${px+21}" y="${py}">${x(item.code)} × ${item.count}</text></g>`);
  });
  if (doc.author) parts.push(`<text x="10" y="${height-10}">${x(doc.author)}</text>`);
  return parts.join('')+'</g></svg>';
}

