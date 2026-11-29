import {board,canonical,counts,dimension,exportSvg,palette,transform} from './model.js';
import {patternCanvas} from './canvas.js';
import {el,t,button,field,select,message,notice,saveFile} from './ui.js';
import {differences} from './svg.js';

let stage=0,source=null,grid=null,doc=null,index=0,history=[],view,side='result',session,worker,sequence=0;
let detecting=false,running=false,progress=0,detected=false,legend='',legendBox=null,format,originalName='',loadId=0;
function newView(){return {zoom:1,cx:null,cy:null,selected:null,visibility:100};}
function stopWorker(){worker?.terminate();worker=null;sequence++;detecting=false;running=false;}
function redraw(){session?.draw();}
export function edit(pattern){
  stopWorker();loadId++;source=null;doc=structuredClone(pattern);index=Math.max(0,doc.cells.findIndex(c=>c?.pending));stage=2;history=[];view=newView();legend='';format=null;
}
function reset(){
  stopWorker();loadId++;source=null;doc=null;stage=0;grid=null;history=[];view=newView();legend='';format=null;redraw();
}
function startWorker(){
  stopWorker();
  const job=++sequence;
  worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
  const pixels=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,source.width,source.height);
  worker.postMessage({type:'image',image:pixels},[pixels.data.buffer]);
  worker.onerror=()=>{if(job===sequence){stopWorker();redraw();notice(message('image'));}};
  worker.onmessage=e=>{
    if(job!==sequence)return;
    const m=e.data;
    if(m.type==='grid'){
      if(detecting){detecting=false;if(m.grid){grid=m.grid;detected=true;}redraw();}
    }else if(m.type==='progress'){progress=m.done/m.total;session?.progress?.();}
    else if(m.type==='done'){
      doc=board(originalName,grid.rows,grid.cols);doc.cells=m.cells;doc.legend=parseLegend(legend);
      index=Math.max(0,m.cells.findIndex(c=>c.pending));history=[];view=newView();stage=2;stopWorker();redraw();
    }else if(m.type==='error'){stopWorker();redraw();notice(message('image'));}
  };
}
async function choose(file){
  if(!file)return;
  if(source||doc){if(!confirm(t('用新图片替换当前转换进度？','Replace the current conversion with a new image?')))return;}
  const token=++loadId;
  const url=URL.createObjectURL(file);
  try{
    if(!/\.(png|jpe?g)$/i.test(file.name)&&!['image/png','image/jpeg'].includes(file.type))throw Error('image');
    const img=new Image();img.src=url;await img.decode();
    if(token!==loadId)return;
    if(img.width*img.height>36000000)throw Error('file');
    const c=el('canvas',{width:img.width,height:img.height}),ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);
    stopWorker();source=c;originalName=file.name.replace(/\.[^.]+$/,'');doc=null;legend='';legendBox=null;format=null;
    grid={x:0,y:0,w:c.width,h:c.height,cols:Math.min(20,c.width),rows:Math.min(20,c.height)};
    stage=1;detected=false;startWorker();detecting=true;redraw();
  }catch(e){notice(message(e.message==='file'?e:'image'));}finally{URL.revokeObjectURL(url);}
}
function parseLegend(s){
  const out={};
  for(const line of s.split(/[,;\n]/)){
    if(!line.trim())continue;
    const m=/^\s*([a-z]\d+)\s*[:：=x×\s]\s*(\d+)\s*$/i.exec(line);
    if(!m || !Number.isSafeInteger(Number(m[2])))throw Error('legend');
    out[m[1].toUpperCase()]=Number(m[2]);
  }
  return out;
}
async function recognize(){
  try{
    dimension(grid.cols);dimension(grid.rows);
    if(![grid.x,grid.y,grid.w,grid.h].every(Number.isInteger)||grid.x<0||grid.y<0||grid.w<grid.cols||grid.h<grid.rows||grid.x+grid.w>source.width||grid.y+grid.h>source.height)throw Error('crop');
    const legendCodes=Object.keys(parseLegend(legend));
    if(!worker)startWorker();
    running=true;progress=0;redraw();
    let atlas;
    if(typeof OffscreenCanvas==='undefined'){
      const {templates}=await import('./recognition.js');
      atlas=templates((w,h)=>el('canvas',{width:w,height:h}));
    }
    worker?.postMessage({type:'read',grid,atlas,legend:legendCodes});
  }catch(e){running=false;redraw();notice(message(e));}
}
function number(value,onchange,min=0,max=500){
  const n=el('input',{type:'number',min,max,step:1,value,oninput:()=>onchange(n.value===''?NaN:Number(n.value))});return n;
}
function calibration(root){
  const controls={},preview=el('canvas',{class:'calibration','aria-label':t('原图，拖动框选拼板范围','Source image. Drag to select the board region.')});
  const ratio=Math.min(1,1400/Math.max(source.width,source.height));
  preview.width=Math.max(1,Math.round(source.width*ratio));preview.height=Math.max(1,Math.round(source.height*ratio));
  function paint(){
    const ctx=preview.getContext('2d');ctx.drawImage(source,0,0,preview.width,preview.height);
    const sx=preview.width/source.width,sy=preview.height/source.height;
    const {x,y,w,h,cols,rows}=grid;
    if(![x,y,w,h,cols,rows].every(Number.isFinite))return;
    ctx.save();ctx.scale(sx,sy);ctx.fillStyle='#17191165';ctx.beginPath();ctx.rect(0,0,source.width,source.height);ctx.rect(x,y,w,h);ctx.fill('evenodd');
    ctx.strokeStyle='#ba7b02';ctx.lineWidth=1/sx;
    ctx.beginPath();
    for(let c=1;c<Math.min(cols,501);c++){ctx.moveTo(x+c*w/cols,y);ctx.lineTo(x+c*w/cols,y+h);}
    for(let r=1;r<Math.min(rows,501);r++){ctx.moveTo(x,y+r*h/rows);ctx.lineTo(x+w,y+r*h/rows);}
    ctx.stroke();ctx.lineWidth=2/sx;ctx.strokeStyle='#1b62bb';ctx.strokeRect(x,y,w,h);ctx.restore();
  }
  let start,selectLegend=false;
  const legendPreview=el('canvas',{class:'legend-crop',hidden:!legendBox});
  function showLegend(){
    if(!legendBox)return;
    const {x,y,w,h}=legendBox,scale=Math.min(1,720/w,320/h);
    legendPreview.hidden=false;legendPreview.width=Math.max(1,Math.round(w*scale));legendPreview.height=Math.max(1,Math.round(h*scale));
    legendPreview.getContext('2d').drawImage(source,x,y,w,h,0,0,legendPreview.width,legendPreview.height);
  }
  showLegend();
  const cropLegend=button(t('在原图框选用量表','Select legend on image'),()=>{
    selectLegend=!selectLegend;cropLegend.setAttribute('aria-pressed',String(selectLegend));
    if(selectLegend)preview.scrollIntoView({block:'nearest'});
  });
  function point(e){const b=preview.getBoundingClientRect();return {x:Math.round(Math.max(0,Math.min(source.width,(e.clientX-b.left)*source.width/b.width))),y:Math.round(Math.max(0,Math.min(source.height,(e.clientY-b.top)*source.height/b.height)))};}
  preview.onpointerdown=e=>{if(running||detecting)return;start=point(e);preview.setPointerCapture(e.pointerId);};
  preview.onpointermove=e=>{
    if(!start)return;
    const p=point(e),box={x:Math.min(p.x,start.x),y:Math.min(p.y,start.y),w:Math.max(1,Math.abs(p.x-start.x)),h:Math.max(1,Math.abs(p.y-start.y))};
    if(selectLegend){
      legendBox=box;paint();const ctx=preview.getContext('2d');
      ctx.strokeStyle='#2943b2';ctx.strokeRect(box.x*ratio,box.y*ratio,box.w*ratio,box.h*ratio);showLegend();
    }else{
      Object.assign(grid,box);for(const k of ['x','y','w','h'])controls[k].value=grid[k];paint();
    }
  };
  preview.onpointerup=preview.onpointercancel=()=>{start=null;selectLegend=false;cropLegend.setAttribute('aria-pressed','false');};
  const labels={x:t('左边界 px','Left px'),y:t('上边界 px','Top px'),w:t('区域宽 px','Width px'),h:t('区域高 px','Height px'),cols:t('列数','Columns'),rows:t('行数','Rows')};
  const inputFields=Object.fromEntries(Object.entries(labels).map(([k,l])=>{
    const max=['cols','rows'].includes(k)?500:['x','w'].includes(k)?source.width:source.height;
    const input=number(grid[k],v=>{grid[k]=v;paint();},['x','y'].includes(k)?0:1,max);
    controls[k]=input;input.disabled=detecting||running;return [k,field(l,input)];
  }));
  const text=el('textarea',{rows:3,placeholder:'H2: 266\nB12: 15',oninput:()=>legend=text.value});text.value=legend;text.disabled=running;
  const status=el('output',{'aria-live':'polite'}),bar=el('progress',{max:1,value:progress});
  session.progress=()=>{status.textContent=t('已读取 ','Read ')+Math.round(progress*100)+'%';bar.value=progress;};session.progress();
  const go=button(t('识别格子','Read cells'),recognize,'primary');go.disabled=detecting||running;
  root.append(el('div',{class:'conversion-grid'},el('div',{class:'image-stage'},preview),el('section',{class:'edit-panel'},el('h2',{},t('校准网格','Calibrate grid')),
    el('p',{},detecting?t('正在检测网格…','Detecting the grid…'):detected?t('已检测到网格。核对边界和行列，可在原图上重新框选。','Grid detected. Check the bounds and dimensions, or drag a new crop.') :t('请拖动框选拼板并输入行列数。范围内只保留要识别的格子。','Drag around just the cells and enter the row and column counts.')),
    el('div',{class:'numbers'},inputFields.cols,inputFields.rows),go,
    el('details',{},el('summary',{},t('精确调整边界','Fine-tune bounds')),el('div',{class:'numbers'},inputFields.x,inputFields.y,inputFields.w,inputFields.h)),
    el('details',{},el('summary',{},t('原图用量表（可选）','Source legend (optional)')),cropLegend,legendPreview,field(t('每行输入色号和数量','Enter one code and count per line'),text)),
    running||detecting?button(t('取消','Cancel'),()=>{stopWorker();redraw();notice(message('cancelled'));}):null,running?el('div',{},bar,status):null)));
  paint();
}
const groupKey=c=>!c?'empty':c.pending?'pending:'+(c.code||c.color):'code:'+c.code;
function review(root){
  const pending=doc.cells.reduce((n,c)=>n+Number(!!c?.pending),0),curr=doc.cells[index];
  const original=source?{image:source,...grid}:null;
  const panels=el('div',{class:'compare '+(side==='source'?'show-source':'show-result')});
  const boards=[];
  const pick=i=>{index=i;redraw();};
  const sync=()=>boards.forEach(b=>b.refresh());
  for(const [label,src] of [[t('原图','Source'),original],[t('识别结果','Result'),null]]){
    if(!src&&label===t('原图','Source'))continue;
    const b=patternCanvas(doc,view,pick,sync,src);b.mark(index);boards.push(b);
    panels.append(el('div',{class:src?'source-pane':'result-pane'},el('strong',{},label),b.canvas));
  }
  session.cleanup=()=>boards.forEach(b=>b.destroy());
  const zoomBoard=()=>side==='source'&&original?boards[0]:boards.at(-1);
  function jump(dir){for(let j=1;j<=doc.cells.length;j++){const i=(index+dir*j+doc.cells.length)%doc.cells.length;if(doc.cells[i]?.pending){index=i;view.cx=i%doc.cols+.5;view.cy=Math.floor(i/doc.cols)+.5;return;}}}
  const code=el('input',{type:'text',list:'codes',maxlength:8,placeholder:'H2',value:curr?.code||curr?.guess||'',autocomplete:'off'});
  function apply(empty,batch){
    const raw=code.value.trim().toUpperCase(),key=canonical(raw);
    if(!empty&&!key){notice(t('请选择经典 221 色中的有效色号。','Choose a valid code in the classic 221 palette.'));return;}
    const indices=batch?doc.cells.flatMap((c,i)=>groupKey(c)===groupKey(curr)?[i]:[]):[index];
    if(batch&&!confirm(t('将修改 ','Change ')+indices.length+t(' 个格子，继续？',' cells?')))return;
    history.push({index,changes:indices.map(i=>[i,doc.cells[i]])});
    for(const i of indices)doc.cells[i]=empty?null:{code:raw,color:doc.cells[i]?.color||palette[key]};
    if(curr?.pending)jump(1);
    redraw();
  }
  const undo=button(t('撤销上次修改','Undo last edit'),()=>{const last=history.pop();for(const [i,cell] of last.changes)doc.cells[i]=cell;index=last.index;view.cx=index%doc.cols+.5;view.cy=Math.floor(index/doc.cols)+.5;redraw();});undo.disabled=!history.length;
  code.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply(false,false);}};
  const next=button(t('方向与导出','Layout & export'),()=>{stage=3;format=null;redraw();},'primary');next.disabled=pending>0;
  const inspection=el('div',{class:'inspection'});
  if(source){
    const crop=el('canvas',{width:96,height:96,'aria-label':t('当前格原图放大','Magnified source cell')});
    const ctx=crop.getContext('2d');ctx.imageSmoothingEnabled=false;const w=grid.w/doc.cols,h=grid.h/doc.rows;
    ctx.drawImage(source,grid.x+(index%doc.cols)*w,grid.y+Math.floor(index/doc.cols)*h,w,h,0,0,96,96);inspection.append(crop);
  }
  inspection.append(el('div',{},el('strong',{},t('行 ','Row ')+(Math.floor(index/doc.cols)+1)+t(' · 列 ',' · Col ')+(index%doc.cols+1)),
    el('p',{},curr?.pending?t('待确认','Pending'):curr?.code||t('空格','Empty')),curr?.pending&&(curr.guess||curr.code)?el('p',{},t('原编号 / 推测：','Original / suggested: ')+(curr.code||curr.guess)):null));
  const diff=differences(doc);
  const nav=[button(t('上一个','Previous'),()=>{jump(-1);redraw();}),button(t('下一个','Next'),()=>{jump(1);redraw();})];nav.forEach(b=>b.disabled=!pending);
  root.append(el('div',{class:'review-grid'},el('div',{},panels,el('div',{class:'actions'},original?button(side==='source'?t('看识别结果','Show result'):t('看原图','Show source'),()=>{side=side==='source'?'result':'source';redraw();},'switch-source'):null,
    button('−',()=>zoomBoard().zoom(.8)),button('+',()=>zoomBoard().zoom(1.25)),button(t('全图','Fit'),()=>zoomBoard().fit()))),
    el('section',{class:'edit-panel'},el('h2',{},t('逐格校对','Review cells')),el('strong',{},t('待确认 ','Pending ')+pending),el('div',{class:'actions'},nav),inspection,field(t('MARD 色号','MARD code'),code),
      el('datalist',{id:'codes'},Object.keys(palette).map(value=>el('option',{value}))),
      el('div',{class:'actions'},button(t('应用到此格','Set cell'),()=>apply(false,false),'primary'),button(t('设为空格','Set empty'),()=>apply(true,false))),
      el('details',{},el('summary',{},t('批量修改','Batch edit')),el('div',{class:'actions'},button(t('批量改色号','Batch set code'),()=>apply(false,true)),button(t('批量设为空','Batch empty'),()=>apply(true,true)))),
      history.length?undo:null,doc.legend&&Object.keys(doc.legend).length?el('details',{open:true},el('summary',{},t('用量核对','Check quantities')),Object.entries(doc.legend).map(([k,v])=>{
        const n=counts(doc).find(c=>c.code===k)?.count||0;return el('p',{},k+' · '+v+' → '+n+' ('+(n-v)+')');
      }),diff.length?null:el('small',{},t('数量一致，仍请逐格核对。','Counts agree. Check individual cells too.'))):null,next)));
}
function bounds(){
  let top=doc.rows,left=doc.cols,bottom=-1,right=-1;
  doc.cells.forEach((c,i)=>{if(!c)return;const r=Math.floor(i/doc.cols),x=i%doc.cols;top=Math.min(top,r);left=Math.min(left,x);bottom=Math.max(bottom,r);right=Math.max(right,x);});
  return bottom<0?{top:0,left:0,rows:doc.rows,cols:doc.cols}:{top,left,rows:bottom-top+1,cols:right-left+1};
}
function exportPanel(root,onSave){
  format ||= {mode:'keep',mirror:false,rows:doc.rows,cols:doc.cols,top:0,bottom:0,left:0,right:0};
  const preview=el('div',{class:'export-preview'}),info=el('output'),inputs=el('div',{class:'numbers'});
  let rendered,previewBoard;
  function update(){
    previewBoard?.destroy();preview.replaceChildren();rendered=null;
    try{
      let rows=doc.rows,cols=doc.cols,dy=0,dx=0,margins='';
      if(format.mode==='trim'){
        if(!['top','bottom','left','right'].every(k=>Number.isInteger(format[k])&&format[k]>=0))throw Error('size');
        rows-=format.top+format.bottom;cols-=format.left+format.right;dy=-format.top;dx=-format.left;
      }else if(format.mode==='center'){
        const b=bounds();rows=dimension(format.rows);cols=dimension(format.cols);
        const left=Math.floor((cols-b.cols)/2),top=Math.floor((rows-b.rows)/2);
        dx=left-(format.mirror?doc.cols-b.left-b.cols:b.left);dy=top-b.top;
        margins=t('左 / 右 / 上 / 下：','Left / right / top / bottom: ')+[left,cols-b.cols-left,top,rows-b.rows-top].join(' / ');
      }
      rendered=transform(doc,{rows,cols,top:dy,left:dx,mirror:format.mirror});
      info.textContent=cols+' × '+rows+' · '+margins+(rendered.lost?t(' 将裁掉 ',' Crops ')+rendered.lost+t(' 颗',' beads'):'');
      previewBoard=patternCanvas(rendered.doc,newView());preview.append(previewBoard.canvas);
    }catch(e){info.textContent=message(e);}
  }
  function fields(){
    inputs.replaceChildren();
    const labels={rows:t('拼板行数','Board rows'),cols:t('拼板列数','Board columns'),left:t('裁左','Trim left'),right:t('裁右','Trim right'),top:t('裁上','Trim top'),bottom:t('裁下','Trim bottom')};
    const keys=format.mode==='trim'?['left','right','top','bottom']:format.mode==='center'?['cols','rows']:[];
    for(const k of keys)inputs.append(field(labels[k],number(format[k],v=>{format[k]=v;update();},format.mode==='trim'?0:1)));
    update();
  }
  const name=el('input',{value:doc.name,maxlength:240}),author=el('input',{value:doc.author||'',maxlength:240});
  name.oninput=()=>doc.name=name.value;author.oninput=()=>doc.author=author.value;
  async function output(save){
    if(!rendered){notice(message('size'));return;}
    if(rendered.lost&&!confirm(t('继续并裁掉 ','Continue and crop ')+rendered.lost+t(' 颗豆子？',' beads?')))return;
    const d={...rendered.doc,name:doc.name.trim()||t('未命名图纸','Untitled pattern'),author:doc.author};
    if(save){
      root.inert=true;
      try{await onSave(d);stage=0;source=null;doc=null;}
      catch(e){notice(message(e.message==='conflict'?e:'editStorage'));}
      finally{root.inert=false;}
    }else saveFile(d.name,exportSvg(d));
  }
  root.append(el('div',{class:'conversion-grid'},preview,el('section',{class:'edit-panel'},el('h2',{},t('方向与导出','Layout & export')),field(t('图纸名称','Pattern name'),name),field(t('作者署名','Author credit'),author),
    field(t('方向','Orientation'),select([['keep',t('保持原方向','Keep orientation')],['mirror',t('左右镜像','Mirror horizontally')]],format.mirror?'mirror':'keep',v=>{format.mirror=v==='mirror';update();})),
    field(t('拼板尺寸','Board size'),select([['keep',t('保留原始尺寸','Original dimensions')],['trim',t('裁掉指定边框','Trim margins')],['center',t('居中放入自定义拼板','Center on a custom board')]],format.mode,v=>{format.mode=v;fields();})),
    inputs,info,button(t('保存并打开查看器','Save and open viewer'),()=>output(true),'primary'),button(t('下载 SVG','Download SVG'),()=>output(false)),button(t('返回校对','Back to review'),()=>{stage=2;redraw();}))));
  fields();session.cleanup=()=>previewBoard?.destroy();
}
export function mountReview(root,onSave){
  const local={};session=local;
  local.draw=()=>{
    local.cleanup?.();
    const shell=el('section',{class:'converter'},el('h1',{},doc.name));
    root.replaceChildren(shell);
    if(stage===2)review(shell);else exportPanel(shell,onSave);
  };
  local.draw();
  return ()=>{local.cleanup?.();if(session===local)session=null;};
}

export function mount(root,onSave){
  const local={};session=local;
  local.draw=()=>{
    local.cleanup?.();local.cleanup=null;local.progress=null;root.replaceChildren();
    const shell=el('section',{class:'converter'}),file=el('input',{type:'file',accept:'.png,.jpg,.jpeg,image/png,image/jpeg',hidden:true,onchange:()=>choose(file.files[0])});
    const names=[t('选图','Image'),t('校准网格','Calibrate'),t('逐格校对','Review'),t('方向与导出','Export')];
    shell.append(el('div',{class:'work-title'},el('h1',{},t('图片转图纸','Image converter')),stage>0?button(t('重新开始','Start over'),()=>{if(confirm(t('放弃当前转换进度？','Discard the current conversion?')))reset();}):null),el('ol',{class:'steps'},names.map((s,i)=>el('li',{'aria-current':i===stage?'step':null},s))),file);
    if(stage===0)shell.append(el('section',{class:'import-panel'},el('div',{},el('h2',{},t('选择带网格的图片','Choose a gridded image')),el('p',{},t('图片在设备上识别。导入后可以框选区域、核对色号和空格。','Images are read on your device. Crop the grid, then check the codes and empty cells.')),button(t('选择图片','Choose image'),()=>file.click(),'primary'),el('small',{},'PNG · JPG · JPEG'))));
    root.append(shell);
    if(stage===1)calibration(shell);else if(stage===2)review(shell);else if(stage===3)exportPanel(shell,onSave);
  };
  local.draw();
  return ()=>{local.cleanup?.();if(session===local)session=null;};
}
