// A visual key for H1. The original bead code and sampled fill stay in the document.
export const isH1=code=>/^h0*1$/i.test(code);
export const h1Base='#cde3eb';
const stripe='#7098a8',lines='M0 16L16 0M16 32L32 16';
const artwork=`<rect width="32" height="32" fill="${h1Base}"/><path d="${lines}" fill="none" stroke="${stripe}" stroke-width="2.5"/>`;
export const h1Swatch=`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'+artwork+'</svg>')}")`;
export const h1Pattern=`<pattern id="h1-stripes" width="1" height="1" viewBox="0 0 32 32">${artwork}</pattern>`;

let tile;
export function paintBead(ctx,cell,x,y,size){
  if(!isH1(cell.code)){
    ctx.fillStyle=cell.color;ctx.fillRect(x,y,size,size);return cell.color;
  }
  if(!tile){
    tile=document.createElement('canvas');tile.width=tile.height=64;
    const brush=tile.getContext('2d');
    brush.scale(2,2);brush.fillStyle=h1Base;brush.fillRect(0,0,32,32);
    brush.strokeStyle=stripe;brush.lineWidth=2.5;brush.stroke(new Path2D(lines));
  }
  ctx.drawImage(tile,x,y,size,size);return h1Base;
}
