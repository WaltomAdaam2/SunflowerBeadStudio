import { groupLine,ink,opacity } from './model.js';
import { paintBead } from './h1.js';
import { el,t } from './ui.js';

// Store the centre in board coordinates so a resize keeps the same work area in view.
export function patternCanvas(doc,view,onPick,onMove,source=null,onClear) {
  const canvas=el('canvas',{class:'board',tabindex:'0','aria-label':t('拼板，方向键选格，加减键缩放','Bead board. Arrow keys select a cell. Plus and minus zoom.')});
  const ctx=canvas.getContext('2d');
  let frame=0,layout,selected=-1,highlight;
  const pointers=new Map(),inks=new Map();
  let moved=false,start;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const pad=25;
  function updateLayout(W,H){
    const size=Math.min(Math.max(1,W-2*pad)/doc.cols,Math.max(1,H-2*pad)/doc.rows)*view.zoom;
    view.cx=clamp(view.cx??doc.cols/2,0,doc.cols);view.cy=clamp(view.cy??doc.rows/2,0,doc.rows);
    layout={x:W/2-view.cx*size,y:H/2-view.cy*size,size,W,H};
  }
  function draw() {
    frame=0;
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if (!W||!H) return;
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    updateLayout(W,H);
    const {x,y,size}=layout;
    const c0=clamp(Math.floor((pad-x)/size),0,doc.cols),c1=clamp(Math.ceil((W-x)/size),0,doc.cols);
    const r0=clamp(Math.floor((pad-y)/size),0,doc.rows),r1=clamp(Math.ceil((H-y)/size),0,doc.rows);
    ctx.save();ctx.beginPath();ctx.rect(pad,pad,W-pad,H-pad);ctx.clip();
    ctx.fillStyle='#ebeae3';ctx.fillRect(x,y,doc.cols*size,doc.rows*size);
    if(source) {
      ctx.drawImage(source.image,source.x,source.y,source.w,source.h,x,y,doc.cols*size,doc.rows*size);
    } else {
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='600 '+(size*.38)+'px sans-serif';
      for(let r=r0;r<r1;r++) for(let c=c0;c<c1;c++){
        const cell=doc.cells[r*doc.cols+c],px=x+c*size,py=y+r*size;
        if(!cell) {
          if(size>=7){ctx.fillStyle='#aaa99e';ctx.fillRect(px+size*.48,py+size*.48,Math.max(1,size*.045),Math.max(1,size*.045));}
          continue;
        }
        ctx.globalAlpha=opacity(cell.code,view.selected,view.visibility);
        const background=paintBead(ctx,cell,px,py,size+.15);
        if(ctx.globalAlpha>0){
          if(!inks.has(background))inks.set(background,ink(background));
          ctx.fillStyle=inks.get(background);ctx.fillText(cell.pending?'?':cell.code,px+size/2,py+size/2,size*.94);
        }
        if(cell.pending&&size>=8){ctx.fillStyle='#96421c';ctx.fillRect(px+1,py+1,Math.min(5,size*.2),Math.min(5,size*.2));}
        ctx.globalAlpha=1;
      }
    }
    for(const vertical of [true,false]){
      const first=vertical?c0:r0,last=vertical?c1:r1;
      for(let n=first;n<=last;n++){
        const p=(Math.round(((vertical?x:y)+size*n)*dpr)+.5)/dpr;
        const major=groupLine(doc,vertical,n);
        ctx.strokeStyle=major?'#d8a322':'#78786969';ctx.lineWidth=major?1.45:.6;
        ctx.beginPath();ctx.moveTo(vertical?p:x,vertical?y:p);ctx.lineTo(vertical?p:x+doc.cols*size,vertical?y+doc.rows*size:p);ctx.stroke();
      }
    }
    if(selected>=0){ctx.strokeStyle='#194dc6';ctx.lineWidth=3;ctx.strokeRect(x+(selected%doc.cols)*size+1,y+Math.floor(selected/doc.cols)*size+1,size-2,size-2);}
    ctx.restore();
    const gutterX=Math.max(0,x-pad),gutterY=Math.max(0,y-pad);
    ctx.fillStyle=getComputedStyle(canvas).color;ctx.font=Math.min(11,size*.58)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let c=c0;c<c1;c++) ctx.fillText(String(c+1),x+(c+.5)*size,gutterY+pad/2);
    for(let r=r0;r<r1;r++) ctx.fillText(String(r+1),gutterX+pad/2,y+(r+.5)*size);
  }
  function refresh(){if(!frame) frame=requestAnimationFrame(draw);}
  function clearHighlight(){highlight?.remove();highlight=null;}
  function flashEdge(dx,dy,change){
    clearHighlight();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    updateLayout(canvas.clientWidth,canvas.clientHeight);
    const {x,y,size}=layout;
    // After a trim mark the new boundary, keeping the surviving cells visible.
    const count=change>0?change:Math.min(1,3/size);
    highlight=el('div',{'aria-hidden':'true',class:'board-edge-highlight'+(change<0?' trimmed':''),style:{
      left:(x+(dx>0?doc.cols-count:0)*size)+'px',top:(y+(dy>0?doc.rows-count:0)*size)+'px',
      width:(size*(dx?count:doc.cols))+'px',height:(size*(dy?count:doc.rows))+'px'
    }});
    highlight.addEventListener('animationend',clearHighlight,{once:true});canvas.after(highlight);
  }
  function viewChanged(){clearHighlight();if(layout)updateLayout(layout.W,layout.H);refresh();onMove?.();}
  function fit(){Object.assign(view,{zoom:1,cx:doc.cols/2,cy:doc.rows/2});viewChanged();}
  function zoom(factor,px=layout.W/2,py=layout.H/2){
    const {x,y,size,W,H}=layout;
    const next=clamp(view.zoom*factor,.25,Math.max(32,120*view.zoom/size));
    const scale=size*next/view.zoom;
    view.cx=(px-x)/size-(px-W/2)/scale;view.cy=(py-y)/size-(py-H/2)/scale;
    view.zoom=next;viewChanged();
  }
  const point=e=>{const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};};
  function cellAt(p){
    const {x,y,size,W,H}=layout;
    if(p.x<pad||p.y<pad||p.x>=W||p.y>=H)return -1;
    const col=Math.floor((p.x-x)/size),row=Math.floor((p.y-y)/size);
    return col>=0&&col<doc.cols&&row>=0&&row<doc.rows?row*doc.cols+col:-1;
  }
  canvas.addEventListener('wheel',e=>{
    if(!layout)return;
    e.preventDefault();
    const unit=e.deltaMode===1?16:e.deltaMode===2?layout.H:1;
    if(e.ctrlKey){const p=point(e);zoom(Math.exp(-clamp(e.deltaY*unit,-150,150)*.006),p.x,p.y);return;}
    const horizontal=e.shiftKey&&!e.deltaX;
    view.cx+=(horizontal?e.deltaY:e.deltaX)*unit/layout.size;
    if(!horizontal)view.cy+=e.deltaY*unit/layout.size;
    viewChanged();
  },{passive:false});
  function clearPick(){if(selected>=0){selected=-1;onClear?.();refresh();}}
  canvas.onpointerdown=e=>{
    if(!layout)return;
    canvas.setPointerCapture(e.pointerId);const p=point(e);
    if(!pointers.size){start=p;moved=false;}else moved=true;
    pointers.set(e.pointerId,p);
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId)||!layout)return;
    const prev=[...pointers.values()],p=point(e),old=pointers.get(e.pointerId);
    pointers.set(e.pointerId,p);
    if(pointers.size===1){
      if(Math.hypot(p.x-start.x,p.y-start.y)>3)moved=true;
      if(moved){
        view.cx-=(p.x-old.x)/layout.size;view.cy-=(p.y-old.y)/layout.size;viewChanged();
      }
    }else if(pointers.size===2){
      const [a,b]=prev,[c,d]=pointers.values();
      const before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(c.x-d.x,c.y-d.y);
      if(before>1&&after>1){zoom(after/before,(a.x+b.x)/2,(a.y+b.y)/2);
        view.cx-=(c.x+d.x-a.x-b.x)/2/layout.size;view.cy-=(c.y+d.y-a.y-b.y)/2/layout.size;viewChanged();}
    }
  };
  canvas.onpointerup=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.delete(e.pointerId);
    if(moved)return;
    const i=cellAt(point(e));
    if(i>=0){
      if(onClear&&selected===i)clearPick();else{selected=i;onPick?.(i);refresh();}
    }else if(onClear)clearPick();
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointers.delete(e.pointerId))moved=true;
  };
  canvas.onkeydown=e=>{
    if(['+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')fit();else if(layout)zoom(e.key==='-'?.8:1.25);return;}
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-doc.cols,ArrowDown:doc.cols}[e.key];
    if(delta){e.preventDefault();selected=clamp(selected<0?0:selected+delta,0,doc.cells.length-1);focus(selected);onPick?.(selected,true);}
  };
  function focus(i){selected=i;view.cx=i%doc.cols+.5;view.cy=Math.floor(i/doc.cols)+.5;refresh();}
  const ro=new ResizeObserver(()=>{clearHighlight();refresh();});
  ro.observe(canvas);
  return {canvas,refresh,fit,zoom,focus,clearPick,flashEdge,clearHighlight,
    mark(i){selected=i;refresh();},destroy(){clearHighlight();ro.disconnect();cancelAnimationFrame(frame);}};
}
