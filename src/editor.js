import { editSession } from './edits.js';
import { edgeRemainder,palette } from './model.js';
import { h1Swatch } from './h1.js';
import { patternCanvas } from './canvas.js';
import { el,t,button,icon,message } from './ui.js';

export function mountEditor(root,source,onSave,onCancel){
  const session=editSession(source),display={...source};
  const view={zoom:1,cx:null,cy:null,visibility:100,selected:null};
  let index=-1,saving=false;
  const board=patternCanvas(display,view,i=>{index=i;update();});
  const status=el('output',{'aria-live':'polite'}),detail=el('output');
  let targetCode='H2';
  const chip=el('i',{'aria-hidden':'true',class:'edit-chip',style:{backgroundColor:palette[targetCode]}});
  const codeLabel=el('span',{id:'edit-code'},targetCode);
  const browse=button([chip,codeLabel,icon('caret-down')],openColors,'browse-colors');
  browse.id='edit-target';browse.setAttribute('aria-haspopup','dialog');
  browse.setAttribute('aria-labelledby','edit-target-label edit-code');
  function openColors(){
    const dialog=el('dialog',{class:'edit-colors','aria-labelledby':'palette-heading'});
    function close(){dialog.close();dialog.remove();browse.focus();}
    const search=el('input',{type:'search',placeholder:t('搜索色号','Search by code'),'aria-label':t('搜索色号','Search by code')});
    const choices=el('div',{class:'edit-color-grid'});
    const options=[[null,'transparent'],...Object.entries(palette)];
    const emptyLabel=t('空格','Empty');
    function filter(){
      const prefix=search.value.trim().toUpperCase();
      choices.replaceChildren(...options.filter(([code])=>(code??emptyLabel).toUpperCase().startsWith(prefix)).map(([code,color])=>{
        const label=code??emptyLabel;
        const backgroundImage=code==='H1'?h1Swatch:'';
        const b=button([el('i',{'aria-hidden':'true',class:code===null?'empty-chip':'',style:{backgroundColor:color,backgroundImage}}),label],()=>{
          targetCode=code;codeLabel.textContent=label;chip.style.backgroundColor=color;
          chip.style.backgroundImage=backgroundImage;chip.classList.toggle('empty-chip',code===null);close();
        });
        b.setAttribute('aria-pressed',String(code===targetCode));return b;
      }));
    }
    search.oninput=filter;filter();
    dialog.append(el('div',{class:'edit-colors-head'},el('h2',{id:'palette-heading'},t('选择色号','Choose a color')),button(t('关闭','Close'),close)),search,choices);
    dialog.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();}};
    dialog.oncancel=e=>{e.preventDefault();close();};shell.append(dialog);dialog.showModal();
  }
  function paint(all){
    session.recolor(index,targetCode,all);update();
  }
  const apply=button(t('应用到此格','Apply to cell'),()=>paint(false),'primary');
  const replace=button(t('替换全部同色','Replace matching beads'),()=>paint(true));
  const erase=button(t('删除此豆','Erase bead'),()=>{session.recolor(index,null);update();});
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
    index=-1;board.mark(-1);update();
    status.textContent=forward?t('已重做','Edit restored'):t('已撤销','Edit undone');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const glyph=(forward?redo:undo).querySelector('svg');
      glyph.getAnimations().forEach(a=>a.cancel());
      glyph.animate([{transform:'rotate('+(forward?-18:18)+'deg)'},{transform:'rotate(0)'}],{duration:180,easing:'ease-out'});
    }
  }
  function changeLayout(change){
    try{
      const changed=change();
      if(changed){index=-1;board.mark(-1);}
      update();return changed;
    }catch(e){status.textContent=message(e);}
  }
  function moveArrows(){
    return el('div',{class:'edit-arrows'},[[-1,0,'arrow-left',t('左','left')],[0,-1,'arrow-up',t('上','up')],[0,1,'arrow-down',t('下','down')],[1,0,'arrow-right',t('右','right')]].map(([dx,dy,arrow,side])=>{
      const b=button(icon(arrow),()=>changeLayout(()=>session.shift(dx,dy)));
      b.title=t('全图向','Move board ')+side+t('移动 1 格',' by 1');
      b.setAttribute('aria-label',b.title);return b;
    }));
  }
  const edges=[
    ['up',0,-1,t('上方','Top')],['down',0,1,t('下方','Bottom')],
    ['left',-1,0,t('左侧','Left')],['right',1,0,t('右侧','Right')]
  ];
  let selectedEdge=edges[0];
  const edgePicker=el('div',{class:'edge-picker',role:'group','aria-label':t('选择边缘','Choose an edge')},
    edges.map(edge=>{
      const b=button([icon('arrow-'+edge[0]),edge[3]],()=>{
        selectedEdge=edge;
        for(const item of edgePicker.children)item.setAttribute('aria-pressed',String(item===b));
        updateEdgeLabels();status.textContent='';
      });
      b.setAttribute('aria-pressed',String(edge===selectedEdge));return b;
    }));
  function edgeAction(add,single){
    return button([icon(add?'plus':'minus'),el('span')],()=>resizeEdge(add,single));
  }
  const addGroup=edgeAction(true,false),addOne=edgeAction(true,true);
  const trimGroup=edgeAction(false,false),trimOne=edgeAction(false,true);
  function updateEdgeLabels(){
    const [,dx,dy]=selectedEdge,partial=edgeRemainder(session.doc,dx,dy);
    const unit=dx?'列':'行',english=dx?'column':'row';
    const amount=n=>t(n+' '+unit,n+' '+english+(n===1?'':'s'));
    addGroup.lastElementChild.textContent=(partial?t('补齐 ','Fill with '):t('添加 ','Add '))+amount(5-partial);
    addOne.lastElementChild.textContent=t('添加 ','Add ')+amount(1);
    const n=partial||5;
    trimGroup.lastElementChild.textContent=t('按组删 '+n+' '+unit,'Trim group ('+n+')');
    trimOne.lastElementChild.textContent=t('删除 ','Remove ')+amount(1);
  }
  function resizeEdge(add,single){
    const [,dx,dy,name]=selectedEdge,before=dx?display.cols:display.rows;
    if(!changeLayout(()=>add?session.expand(dx,dy,single):session.trim(dx,dy,single)))return;
    const diff=(dx?display.cols:display.rows)-before,n=Math.abs(diff);
    board.flashEdge(dx,dy,diff);
    status.textContent=t(name+'已'+(diff>0?'添加':'删除')+' '+n+' '+(dx?'列':'行'),
      name+' · '+(diff>0?'Added ':'Removed ')+n+' '+(dx?'column':'row')+(n===1?'':'s'));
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
    board.clearHighlight();display.gridLeft=session.doc.gridLeft;display.gridTop=session.doc.gridTop;
    Object.assign(display,session.doc);if(resized)board.fit();else board.refresh();
    const cell=display.cells[index];
    label.textContent=display.name;size.textContent=display.cols+' × '+display.rows;
    detail.textContent=index<0?t('点选格子，拖动画布','Tap a cell to select it. Drag to pan.'):coords(index)+' · '+(cell?.code||t('空格','Empty'));
    apply.disabled=index<0;replace.disabled=erase.disabled=!cell;
    undo.disabled=!session.canUndo;redo.disabled=!session.canRedo;save.disabled=!session.dirty;
    updateEdgeLabels();status.textContent='';
  }
  const tools=el('aside',{class:'edit-tools','aria-label':t('编辑工具','Editing tools')},
    el('h2',{},t('编辑图纸','Edit pattern')),detail,
    el('div',{},el('label',{id:'edit-target-label',for:'edit-target'},t('目标色号','Target code')),browse),
    el('div',{class:'edit-buttons'},apply,replace,erase),
    el('fieldset',{},el('legend',{},t('移动全图 · 1 格','Move board · 1 cell')),moveArrows()),
    el('fieldset',{class:'board-edges'},el('legend',{},t('调整行列','Adjust rows and columns')),
      edgePicker,el('div',{class:'edge-actions'},addGroup,trimGroup,addOne,trimOne),
      el('small',{class:'edge-note'},t('只能删除空边。','Only empty edges can be removed.')),status),
    el('fieldset',{class:'board-layout'},el('legend',{},t('拼板布局','Board layout')),
      el('div',{},[52,104].map(side=>button(side+' × '+side,()=>changeLayout(()=>session.arrange(side)))),
        button(t('图案居中','Center pattern'),()=>changeLayout(()=>session.arrange())))));
  const flip=button(t('左右翻转','Flip horizontally'),()=>{session.flip();index=-1;board.mark(-1);update();});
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
