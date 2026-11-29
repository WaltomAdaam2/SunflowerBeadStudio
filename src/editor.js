import { editSession } from './edits.js';
import { canonical,palette } from './model.js';
import { patternCanvas } from './canvas.js';
import { el,t,button,icon,message } from './ui.js';

export function mountEditor(root,source,onSave,onCancel){
  const session=editSession(source),display={...source};
  const view={zoom:1,cx:null,cy:null,visibility:100,selected:null};
  let index=-1,origin=-1,saving=false;
  const board=patternCanvas(display,view,(i,keyboard)=>{
    index=i;
    if(origin>=0&&!keyboard&&origin!==i){session.move(origin,i);origin=-1;}
    update();
  });
  board.enableBeadDrag((from,to)=>{
    if(!session.move(from,to))return false;
    index=to;origin=-1;update();return true;
  });
  board.canvas.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&origin>=0&&index>=0){session.move(origin,index);origin=-1;update();}
  });
  const status=el('output',{'aria-live':'polite'}),detail=el('output');
  const input=el('input',{id:'edit-target',list:'editor-codes',maxlength:8,value:'H2',spellcheck:'false',autocomplete:'off','aria-label':t('目标色号','Target code')});
  const codes=el('datalist',{id:'editor-codes'},Object.keys(palette).map(code=>el('option',{value:code})));
  const chip=el('i',{'aria-hidden':'true',class:'edit-chip'});
  const browse=button([chip,icon('caret-down')],openColors,'browse-colors');
  browse.title=t('打开 221 色表','Browse 221 colors');browse.setAttribute('aria-label',browse.title);
  function openColors(){
    const dialog=el('dialog',{class:'edit-colors','aria-label':browse.title});
    const search=el('input',{type:'search',placeholder:t('搜索色号','Search by code'),'aria-label':t('搜索色号','Search by code')});
    const choices=el('div',{class:'edit-color-grid'});
    function filter(){
      const prefix=search.value.trim().toUpperCase();
      choices.replaceChildren(...Object.entries(palette).filter(([code])=>code.startsWith(prefix)).map(([code,color])=>{
        const b=button([el('i',{'aria-hidden':'true',style:{backgroundColor:color}}),code],()=>{input.value=code;input.oninput();dialog.close();});
        b.setAttribute('aria-pressed',String(code===canonical(input.value)));return b;
      }));
    }
    search.oninput=filter;filter();
    dialog.append(el('div',{class:'edit-colors-head'},el('h2',{},t('选择色号','Choose a color')),button(t('关闭','Close'),()=>dialog.close())),search,choices);
    dialog.onclose=()=>dialog.remove();shell.append(dialog);dialog.showModal();
  }
  function paint(all){
    const key=canonical(input.value);
    if(!key){status.textContent=t('请选择经典 MARD 221 色号。','Choose a classic MARD 221 code.');input.focus();return;}
    input.value=key;origin=-1;session.recolor(index,key,all);update();
  }
  const apply=button(t('应用到此格','Apply to cell'),()=>paint(false),'primary');
  const replace=button(t('替换全部同色','Replace matching beads'),()=>paint(true));
  const erase=button(t('删除此豆','Erase bead'),()=>{session.recolor(index,null);origin=-1;update();});
  const move=button('',()=>{if(origin>=0&&origin!==index){session.move(origin,index);origin=-1;}else origin=origin>=0?-1:index;update();board.canvas.focus({preventScroll:true});});
  input.oninput=()=>{chip.style.backgroundColor=palette[canonical(input.value)]||'transparent';};
  input.onkeydown=e=>{if(e.key==='Enter'&&index>=0)paint(false);};
  const coords=i=>t('行 ','Row ')+(Math.floor(i/display.cols)+1)+t(' · 列 ',' · Col ')+(i%display.cols+1);
  const undo=button(t('撤销','Undo'),()=>history(false)),redo=button(t('重做','Redo'),()=>history(true));
  undo.setAttribute('aria-label',undo.textContent);redo.setAttribute('aria-label',redo.textContent);
  undo.prepend(icon('arrow-u-up-left'));redo.prepend(icon('arrow-u-up-right'));
  undo.title=t('撤销 (Ctrl+Z)','Undo (Ctrl+Z)');redo.title=t('重做 (Ctrl+Y)','Redo (Ctrl+Y)');
  undo.setAttribute('aria-keyshortcuts','Control+Z Meta+Z');
  redo.setAttribute('aria-keyshortcuts','Control+Y Control+Shift+Z Meta+Shift+Z');
  function history(forward){
    if(forward?!session.canRedo:!session.canUndo)return;
    if(forward)session.redo();else session.undo();
    origin=index=-1;board.mark(-1);update();
  }
  function shift(dx,dy,operation){
    try{
      const changed=operation==='trim'?session.trim(dx,dy):session.shift(dx,dy,operation==='expand');
      if(changed){origin=index=-1;board.mark(-1);}
      update();
    }catch(e){status.textContent=message(e);}
  }
  function arrows(operation){
    return el('div',{class:'edit-arrows'},[[-1,0,'arrow-left',t('左','left')],[0,-1,'arrow-up',t('上','up')],[0,1,'arrow-down',t('下','down')],[1,0,'arrow-right',t('右','right')]].map(([dx,dy,arrow,side])=>{
      const b=button(icon(arrow),()=>shift(dx,dy,operation));
      if(operation==='trim')b.title=t('从'+side+'侧删除 5 格','Trim 5 from '+(dy<0?'top':dy>0?'bottom':side));
      else b.title=operation==='expand'?t('向','Expand ')+side+t('加 5 格',' by 5'):t('全图向','Move board ')+side+t('移动 1 格',' by 1');
      b.setAttribute('aria-label',b.title);return b;
    }));
  }
  const label=el('h1'),size=el('small');
  const save=button(t('保存','Save'),()=>finish(false),'primary');
  const copy=button(t('另存副本','Save a copy'),()=>finish(true));
  const cancel=button(t('取消','Cancel'),()=>{if(!session.dirty||confirm(t('放弃本轮编辑？','Discard these edits?')))onCancel();});
  const shell=el('section',{class:'pattern-editor'});
  function shortcuts(e){
    if(saving||!(e.ctrlKey||e.metaKey)||e.altKey||e.target.closest?.('input,textarea,dialog,[contenteditable=true]'))return;
    const key=e.key.toLowerCase();
    if(key==='z'||key==='y'){e.preventDefault();history(key==='y'||e.shiftKey);}
  }
  async function finish(asCopy){
    if(saving)return;
    let name=session.doc.name;
    if(asCopy){
      const suggested=name.replace(/( · 拼豆图纸 · (?:正面|镜像))?$/,t(' 副本',' copy')+'$1');
      name=prompt(t('副本名称','Copy name'),suggested)?.trim();
      if(!name)return;
    }
    saving=true;shell.inert=true;
    try{await onSave({...session.doc,name},asCopy);}
    catch(e){status.textContent=message(e.message==='conflict'?e:'editStorage');}
    finally{saving=false;shell.inert=false;}
  }
  function update(){
    const resized=display.rows!==session.doc.rows||display.cols!==session.doc.cols;
    Object.assign(display,session.doc);if(resized)board.fit();else board.refresh();
    const cell=display.cells[index];
    label.textContent=display.name;size.textContent=display.cols+' × '+display.rows;
    detail.textContent=index<0?t('点格子选中，拖豆子移动','Tap to select, drag a bead to move'):coords(index)+' · '+(cell?.code||t('空格','Empty'));
    move.textContent=origin<0?t('移动此豆','Move bead'):index===origin?t('取消移动','Cancel move'):t('移到此格','Move here');
    apply.disabled=index<0;replace.disabled=erase.disabled=!cell;move.disabled=origin<0&&!cell;
    undo.disabled=!session.canUndo;redo.disabled=!session.canRedo;save.disabled=!session.dirty;
    status.textContent=origin<0?'':t('请选择目标格；已有豆子会互换。','Select a destination. Occupied cells swap.');
    input.oninput();
  }
  const tools=el('aside',{class:'edit-tools','aria-label':t('编辑工具','Editing tools')},
    el('h2',{},t('编辑图纸','Edit pattern')),detail,
    el('div',{},el('label',{for:'edit-target'},t('目标色号','Target code')),el('div',{class:'edit-color'},browse,input)),codes,
    el('div',{class:'edit-buttons'},apply,replace,move,erase),
    el('fieldset',{},el('legend',{},t('移动全图 · 1 格','Move board · 1 cell')),arrows('move')),
    el('fieldset',{},el('legend',{},t('扩展拼板 · 5 格','Expand board · 5 cells')),arrows('expand')),
    el('fieldset',{},el('legend',{},t('删除空边 · 5 格','Trim empty edge · 5 cells')),arrows('trim')),status);
  const flip=button(t('左右翻转','Flip horizontally'),()=>{session.flip();origin=index=-1;board.mark(-1);update();});
  const historyButtons=el('div',{class:'edit-history',role:'group','aria-label':t('编辑历史','Edit history')},undo,redo);
  const caption=el('div',{class:'edit-caption'},label,size);
  const saveButtons=el('div',{class:'edit-save'},cancel,copy,save);
  const header=el('header',{class:'editor-title'},historyButtons,saveButtons);
  const canvasTools=el('div',{class:'canvas-tools'},button('−',()=>board.zoom(.8)),button('+',()=>board.zoom(1.25)),button(t('全图','Fit'),()=>board.fit()),flip);
  const compact=matchMedia('(max-width:640px)');
  function placeCaption(){if(compact.matches)canvasTools.prepend(caption);else header.insertBefore(caption,saveButtons);}
  placeCaption();compact.addEventListener('change',placeCaption);
  shell.append(header,el('div',{class:'editor-body'},el('section',{class:'drawing'},board.canvas,canvasTools),tools));
  root.append(shell);update();
  function beforeUnload(e){if(session.dirty){e.preventDefault();e.returnValue='';}}
  window.addEventListener('beforeunload',beforeUnload);
  document.addEventListener('keydown',shortcuts);
  return ()=>{compact.removeEventListener('change',placeCaption);document.removeEventListener('keydown',shortcuts);window.removeEventListener('beforeunload',beforeUnload);board.destroy();};
}
