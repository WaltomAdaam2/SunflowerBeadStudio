import { palette } from './model.js';

function projections(image,vertical) {
  const {data,width,height}=image,n=vertical?width:height,across=vertical?height:width;
  const scores=new Float32Array(n),step=Math.max(1,Math.floor(across/400));
  for(let pos=1;pos<n;pos++){
    let sum=0;
    for(let cross=0;cross<across;cross+=step){
      const i=(vertical?cross*width+pos:pos*width+cross)*4, j=i-(vertical?4:4*width);
      sum+=Math.min(170,Math.max(Math.abs(data[i]-data[j]),Math.abs(data[i+1]-data[j+1]),Math.abs(data[i+2]-data[j+2])));
    }
    scores[pos]=sum/Math.ceil(across/step);
  }
  return scores;
}
function lattice(scores) {
  const sorted=Array.from(scores).sort((a,b)=>a-b),limit=Math.max(12,sorted[Math.floor(sorted.length*.65)]*1.8);
  const peaks=[];
  for(let i=1;i<scores.length;i++){
    if(scores[i]<limit)continue;
    if(peaks.length && i-peaks.at(-1).last<=2){
      const p=peaks.at(-1);p.last=i;if(scores[i]>p.score){p.at=i;p.score=scores[i];}
    }else peaks.push({at:i,last:i,score:scores[i]});
  }
  if(peaks.length<3)return null;
  // A diagram title or legend can contribute edges. Score consecutive, equally spaced intersections.
  let best=null;
  const nearby=(p,tol)=>{
    let a=0,b=peaks.length;
    while(a<b){const mid=(a+b)>>1;if(peaks[mid].at<p)a=mid+1;else b=mid;}
    const q=[peaks[a-1],peaks[a]].filter(Boolean).sort((u,v)=>Math.abs(u.at-p)-Math.abs(v.at-p))[0];
    return q && Math.abs(q.at-p)<=tol?q:null;
  };
  for(let i=0;i<peaks.length-2;i++)for(let j=i+1;j<Math.min(peaks.length,i+5);j++){
    const start=peaks[i].at,unit=peaks[j].at-start;
    if(unit<5||Math.min(peaks[i].score,peaks[j].score)<.4*Math.max(peaks[i].score,peaks[j].score))continue;
    let count=1,last=peaks[j],total=peaks[i].score+last.score;
    for(let k=2;k<=500;k++){
      const guess=start+k*((last.at-start)/count),p=nearby(guess,Math.max(1.8,unit*.07));
      if(!p||p.at<=last.at||p.score<.4*total/(count+1))break;
      last=p;count++;total+=p.score;
    }
    if(count<2)continue;
    const score=count*Math.sqrt(total/(count+1));
    if(!best||score>best.score)best={start,end:last.at,count,score};
  }
  if(best){
    const size=(best.end-best.start)/best.count;
    if(best.start<=2)best.start=0;
    else if(Math.abs(best.start-size)<=2){best.start=0;best.count++;}
    if(scores.length-best.end<=2)best.end=scores.length;
    else if(Math.abs(scores.length-best.end-size)<=2){best.end=scores.length;best.count++;}
  }return best;
}
export function detectGrid(image) {
  const x=lattice(projections(image,true)),y=lattice(projections(image,false));
  if(!x||!y)return null;
  return {x:x.start,y:y.start,w:x.end-x.start,h:y.end-y.start,cols:x.count,rows:y.count};
}
const TW=25,TH=14;
function descriptor(mask,w,h) {
  let x0=w,y0=h,x1=-1,y1=-1,n=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);n++;}
  const bw=x1-x0+1,bh=y1-y0+1;
  if(n<5||bw<2||bh<3)return null;
  const bits=new Uint8Array(TW*TH);let area=0;
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){
    const v=mask[(y0+Math.min(bh-1,Math.floor((y+.5)*bh/TH)))*w+x0+Math.min(bw-1,Math.floor((x+.5)*bw/TW))];
    bits[y*TW+x]=v;area+=v;
  }return {bits,ratio:bw/bh,area};
}
export function templates(makeCanvas) {
  const canvas=makeCanvas(80,40),ctx=canvas.getContext('2d',{willReadFrequently:true}),list=[];
  for(const style of ['18px Arial','bold 18px Arial','14px Arial','12px Arial','16px monospace']){
    ctx.font=style;ctx.textBaseline='middle';ctx.textAlign='center';
    for(const code of Object.keys(palette)){
      ctx.fillStyle='#fff';ctx.fillRect(0,0,80,40);ctx.fillStyle='#000';ctx.fillText(code,40,20);
      const rgba=ctx.getImageData(0,0,80,40).data;
      const mask=Uint8Array.from({length:3200},(_,i)=>rgba[i*4]<128?1:0);
      list.push({code,...descriptor(mask,80,40)});
    }
  }return list;
}
function match(text,atlas,rgb,legend) {
  if(!text)return null;
  let first=null,second=0;
  const best=new Map();
  for(const sample of atlas){
    const ratio=Math.abs(Math.log(sample.ratio/text.ratio));
    if(ratio>.42)continue;
    let overlap=0;
    for(let i=0;i<text.bits.length;i++)overlap+=text.bits[i]&sample.bits[i];
    const score=2*overlap/(sample.area+text.area)-ratio*.12;
    if(score>(best.get(sample.code)||0))best.set(sample.code,score);
  }
  for(const [code,score] of best){
    if(!first||score>first.score){second=first?.score||0;first={code,score};}
    else second=Math.max(second,score);
  }
  if(!first)return null;
  if(first.score>=.88&&first.score-second>=.032)return {...first,sure:true};
  // Context ranks close OCR alternatives for review. Only the text match can confirm a code.
  const close=[...best].filter(([,score])=>score>=first.score-.045);
  function rank([code,score]){
    const hex=palette[code];
    const distance=Math.hypot(...rgb.map((v,k)=>v-parseInt(hex.slice(1+2*k,3+2*k),16)));
    return score+.025*(1-Math.min(1,distance/260))+(legend?.has(code) ? .025 : 0);
  }
  close.sort((a,b)=>rank(b)-rank(a));
  return {code:close[0][0],score:close[0][1],sure:false};
}
export function readCell(image,grid,row,col,atlas,cache,legend) {
  const cw=grid.w/grid.cols,ch=grid.h/grid.rows;
  const x0=Math.min(image.width-1,Math.ceil(grid.x+col*cw+cw*.07)),y0=Math.min(image.height-1,Math.ceil(grid.y+row*ch+ch*.07));
  const w=Math.max(1,Math.min(image.width-x0,Math.floor(cw*.86))),h=Math.max(1,Math.min(image.height-y0,Math.floor(ch*.86)));
  const {data}=image,hist=new Map();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((y+y0)*image.width+x+x0)*4;
    const key=(data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4);
    let a=hist.get(key);if(!a){a=[0,0,0,0];hist.set(key,a);}
    a[0]++;a[1]+=data[i];a[2]+=data[i+1];a[3]+=data[i+2];
  }
  const bg=[...hist.values()].sort((a,b)=>b[0]-a[0])[0];
  const rgb=bg.slice(1).map(n=>Math.round(n/bg[0]));
  const color='#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('');
  const mask=new Uint8Array(w*h);
  let contrast=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((y+y0)*image.width+x+x0)*4;
    const distance=Math.max(Math.abs(data[i]-rgb[0]),Math.abs(data[i+1]-rgb[1]),Math.abs(data[i+2]-rgb[2]));
    mask[y*w+x]=distance;contrast=Math.max(contrast,distance);
  }
  for(let i=0;i<mask.length;i++)mask[i]=mask[i]>Math.max(35,contrast*.5)?1:0;
  const desc=descriptor(mask,w,h);
  let guess;
  if(desc){
    const key=color+desc.ratio.toFixed(2)+':'+Array.from(desc.bits).join('');
    if(cache.has(key))guess=cache.get(key);
    else {guess=match(desc,atlas,rgb,legend);if(cache.size<5000)cache.set(key,guess);}
  }
  return guess?.sure?{code:guess.code,color}:{code:'',color,pending:true,...(guess?.score>.66?{guess:guess.code}:{})};
}
