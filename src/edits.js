import { canonical,edgeRemainder,occupiedBounds,palette,transform } from './model.js';

export function reflected(doc){
  const next=transform(doc,{mirror:true}).doc;
  next.name=doc.name.replace(/ · 拼豆图纸 · (镜像|正面)$/,(_,side)=>' · 拼豆图纸 · '+(side==='正面'?'镜像':'正面'));
  next.flipped=!doc.flipped;
  return next;
}

// Cells are immutable. A history entry only copies the grid of cell references.
export function editSession(source){
  const undo=[],redo=[];
  let current=source;
  function commit(next){
    undo.push(current);if(undo.length>32)undo.shift();
    redo.length=0;current=next;return true;
  }
  function recolor(index,code,all=false){
    if(index<0||index>=current.cells.length)return false;
    const old=current.cells[index],key=canonical(code);
    if(code!==null&&!key)return false;
    if(all&&!old)return false;
    const cell=key?{code:key,color:palette[key]}:null;
    const oldKey=canonical(old?.code);
    let changed=false;
    const cells=current.cells.map((value,i)=>{
      if(i!==index && !(all&&value&&value.pending===old.pending&&
        (oldKey?canonical(value.code)===oldKey:value.code===old.code)))return value;
      if(value===cell || (value&&cell&&!value.pending&&value.code===cell.code&&value.color===cell.color))return value;
      changed=true;return cell;
    });
    return changed&&commit({...current,cells});
  }
  function changeBoard(dx,dy,resize){
    if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
    const cols=current.cols+Math.abs(dx)*resize,rows=current.rows+Math.abs(dy)*resize;
    if(cols<5||rows<5)throw Error('trimLimit');
    if(cols>500||rows>500)throw Error('expandLimit');
    const result=transform(current,{cols,rows,left:resize?Math.max(-dx,0)*resize:dx,top:resize?Math.max(-dy,0)*resize:dy});
    if(result.lost)throw Error(resize<0?'trimOccupied':'moveEdge');
    if(resize&&(current.gridLeft!=null||resize%5)){
      result.doc.gridLeft=((current.gridLeft??0)+(dx<0?resize:0)+5)%5;
      result.doc.gridTop=((current.gridTop??0)+(dy<0?resize:0)+5)%5;
    }
    if(!resize&&!current.cells.some(Boolean))return false;
    return commit(result.doc);
  }
  function arrange(size){
    const center=size===undefined;
    if(!center&&size!==52&&size!==104)throw Error('size');
    const rows=size??current.rows,cols=size??current.cols;
    const margin=size/52;
    if(!center&&rows===current.rows&&cols===current.cols&&current.gridLeft===margin&&current.gridTop===margin)return false;
    const bounds=occupiedBounds(current);
    let top=0,left=0;
    if(bounds){
      const freeRows=rows-bounds.rows,freeCols=cols-bounds.cols;
      if(freeRows<0||freeCols<0)throw Error('presetTooSmall');
      top=(center?Math.floor(freeRows/2):Math.min(bounds.top,freeRows))-bounds.top;
      left=(center?Math.floor(freeCols/2):Math.min(bounds.left,freeCols))-bounds.left;
    }
    if(center&&!top&&!left)return false;
    const next=transform(current,{rows,cols,top,left}).doc;
    if(!center)Object.assign(next,{gridLeft:margin,gridTop:margin});
    return commit(next);
  }
  return {get doc(){return current;},get dirty(){return current!==source;},get canUndo(){return !!undo.length;},get canRedo(){return !!redo.length;},
    arrange,
    recolor,shift(dx,dy){return changeBoard(dx,dy,0);},
    expand(dx,dy,single=false){return changeBoard(dx,dy,single?1:5-edgeRemainder(current,dx,dy));},
    trim(dx,dy,single=false){return changeBoard(dx,dy,single?-1:-(edgeRemainder(current,dx,dy)||5));},flip(){commit(reflected(current));},
    undo(){if(undo.length){redo.push(current);current=undo.pop();}},
    redo(){if(redo.length){undo.push(current);current=redo.pop();}}
  };
}
