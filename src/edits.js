import { canonical,palette,transform } from './model.js';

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
  function move(from,to){
    if(from===to||!current.cells[from]||!Number.isInteger(to)||to<0||to>=current.cells.length)return false;
    const cells=current.cells.slice();
    [cells[from],cells[to]]=[cells[to],cells[from]];
    return commit({...current,cells});
  }
  function shift(dx,dy,expand=false){
    const step=expand?5:1;
    if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
    const cols=current.cols+(expand?Math.abs(dx)*step:0),rows=current.rows+(expand?Math.abs(dy)*step:0);
    if(cols>500||rows>500)throw Error('expandLimit');
    const result=transform(current,{cols,rows,left:expand?Math.max(-dx,0)*step:dx,top:expand?Math.max(-dy,0)*step:dy});
    if(result.lost)throw Error('moveEdge');
    if(!expand&&!current.cells.some(Boolean))return false;
    return commit(result.doc);
  }
  return {get doc(){return current;},get dirty(){return current!==source;},get canUndo(){return !!undo.length;},get canRedo(){return !!redo.length;},
    recolor,move,shift,flip(){commit(reflected(current));},
    undo(){if(undo.length){redo.push(current);current=undo.pop();}},
    redo(){if(redo.length){undo.push(current);current=redo.pop();}}
  };
}
