import test from 'node:test';
import assert from 'node:assert/strict';
import { board, canonical, counts, edgeRemainder, exportSvg, groupLine, ordered, opacity, padBoard, palette, transform } from '../src/model.js';
import {editSession,reflected} from '../src/edits.js';

test('only classic members, preserving input spelling on export', () => {
  assert.equal(Object.keys(palette).length,221);
  assert.equal(canonical('H02'),'H2');
  for(const invalid of ['A27','H24','P1','M16','A0','constructor']) assert.equal(canonical(invalid),null);
  const doc=board('<flower>',1,2);
  doc.cells[0]={code:'H02',color:'#ffffff'};
  assert.match(exportSvg(doc),/data-mard="H02"/);
  assert.match(exportSvg(doc),/&lt;flower&gt;/);
  doc.cells[1]={pending:true,code:'',color:'#ffffff'};
  assert.throws(()=>exportSvg(doc),/unresolved/);
});
test('stable natural sorting in all four modes and opacity endpoints',()=>{
  const doc=board('sort',2,3);
  doc.cells=['B1','A10','A2','A2',null,null].map(code=>code?{code,color:'#123456'}:null);
  const ids=mode=>ordered(counts(doc),mode).map(c=>c.code);
  assert.deepEqual(ids('many'),['A2','A10','B1']);
  assert.deepEqual(ids('few'),['A10','B1','A2']);
  assert.deepEqual(ids('codeAsc'),['A2','A10','B1']);
  assert.deepEqual(ids('codeDesc'),['B1','A10','A2']);
  for(const n of [0,50,100]) {
    assert.equal(opacity('A2','A2',n),1);
    assert.equal(opacity('A10','A2',n),n/100);
  }
});
test('board presets preserve the pattern and centering moves occupied bounds in one step',()=>{
  const doc=board('Layout',120,95),bead={code:'H1',color:'#fff'},pending={pending:true,code:'?',color:'#aaa'};
  doc.cells[90*95+90]=bead;doc.cells[94*95+91]=pending;
  const edit=editSession(doc);
  edit.arrange(104);assert.equal(edit.doc.cells[90*104+90],bead);
  edit.arrange(52);assert.equal(edit.doc.cells[47*52+50],bead);assert.equal(edit.doc.cells[51*52+51],pending);
  const resized=edit.doc;assert.equal(edit.arrange(52),false);
  edit.arrange();assert.equal(edit.doc.cells[23*52+25],bead);assert.equal(edit.doc.cells[27*52+26],pending);
  const centered=edit.doc;assert.equal(edit.arrange(),false);
  edit.undo();assert.equal(edit.doc,resized);edit.redo();assert.equal(edit.doc,centered);
  for(const end of [60,60*95]){
    const wide=board('Too large',120,95);wide.cells[0]=bead;wide.cells[end]=pending;
    const s=editSession(wide);s.arrange(104);s.undo();
    assert.throws(()=>s.arrange(52),/presetTooSmall/);assert.equal(s.doc,wide);assert.equal(s.canRedo,true);
  }
  const exact=board('Exact',65,65);exact.cells[5*65+5]=bead;exact.cells[56*65+56]=pending;
  const fit=editSession(exact);fit.arrange(52);assert.equal(fit.doc.cells[0],bead);assert.equal(fit.doc.cells.at(-1),pending);
  const empty=editSession(board('Empty',5,15));assert.equal(empty.arrange(),false);empty.arrange(52);
  assert.equal(empty.doc.cells.length,2704);assert.equal(empty.arrange(),false);
});
test('partial groups grow and trim independently on all four edges of either preset',()=>{
  for(const size of [52,104])for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const source=padBoard(board('Edges',size,size)),s=editSession(source),margin=size/52;
    source.cells[(size/2)*size+size/2]={code:'H2',color:palette.H2};
    assert.equal(groupLine(source,!!dx,margin),true);assert.equal(groupLine(source,!!dx,5),false);
    s.expand(dx,dy,true);assert.equal(edgeRemainder(s.doc,dx,dy),margin+1);
    s.expand(dx,dy);assert.equal(edgeRemainder(s.doc,dx,dy),0);
    assert.equal(edgeRemainder(s.doc,-dx,-dy),margin);
    assert.equal(dx?s.doc.cols:s.doc.rows,size+5-margin);
    s.expand(dx,dy);assert.equal(dx?s.doc.cols:s.doc.rows,size+10-margin);
    s.trim(dx,dy);s.trim(-dx,-dy);assert.equal(edgeRemainder(s.doc,-dx,-dy),0);
    assert.deepEqual(counts(s.doc),counts(source));
    s.undo();const previous=s.doc;s.flip();
    assert.equal(s.doc.gridLeft,edgeRemainder(previous,1,0));s.flip();assert.deepEqual(s.doc.cells,previous.cells);
    assert.equal(s.doc.gridLeft,previous.gridLeft);assert.equal(padBoard(s.doc),s.doc);
  }
});
test('single-cell editing preserves an occupied partial edge on rejection',()=>{
  const s=editSession(board('Small',5,5));s.expand(-1,0,true);s.recolor(0,'H2');
  assert.throws(()=>s.trim(-1,0),/trimOccupied/);assert.equal(s.doc.cols,6);
  s.undo();s.trim(-1,0);assert.equal(s.doc.cols,5);assert.throws(()=>s.trim(-1,0),/trimLimit/);
  const almost=editSession({...board('Limit',5,499),gridLeft:0,gridTop:0});
  almost.expand(1,0);assert.equal(almost.doc.cols,500);assert.throws(()=>almost.expand(1,0,true),/expandLimit/);
});
test('single trim checks only the outer row or column and restores the exact grid on undo',()=>{
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const doc=board('Trim',10,10);
    const row=dy<0?1:dy>0?8:4,col=dx<0?1:dx>0?8:4;
    doc.cells[row*10+col]={code:'?',pending:true,color:'#aaaaaa'};
    const s=editSession(doc);
    assert.throws(()=>s.trim(dx,dy),/trimOccupied/);
    s.trim(dx,dy,true);
    assert.equal(dx?s.doc.cols:s.doc.rows,9);assert.equal(edgeRemainder(s.doc,dx,dy),4);
    const trimmed=s.doc;
    assert.throws(()=>s.trim(dx,dy,true),/trimOccupied/);assert.equal(s.doc,trimmed);
    s.undo();assert.equal(s.doc,doc);s.redo();assert.equal(s.doc,trimmed);
    assert.throws(()=>editSession(board('Minimum',5,5)).trim(dx,dy,true),/trimLimit/);
  }
});
test('double mirror and centering 35 × 66 on 50 × 70',()=>{
  const doc=board('flower',66,35);
  doc.cells[0]={code:'A1',color:palette.A1};
  doc.cells[65*35+34]={code:'B12',color:palette.B12};
  assert.deepEqual(transform(transform(doc,{mirror:true}).doc,{mirror:true}).doc,doc);
  const moved=transform(doc,{rows:70,cols:50,top:2,left:7});
  assert.equal(moved.lost,0);
  assert.deepEqual(moved.doc.cells[2*50+7],doc.cells[0]);
  assert.deepEqual(moved.doc.cells[67*50+41],doc.cells.at(-1));
  assert.deepEqual(counts(moved.doc),counts(doc));
  assert.equal(transform(doc,{rows:65}).lost,1);
});

test('detects a bounded grid with an unrelated header and blank lower margin', async()=>{
  const {detectGrid}=await import('../src/recognition.js');
  const width=133,height=120,data=new Uint8ClampedArray(width*height*4).fill(255);
  function dot(x,y){const i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=42;}
  for(let y=22;y<=86;y++)for(let x=10;x<=106;x++){
    if((x-10)%16===0||(y-22)%16===0)dot(x,y);
  }
  for(let x=30;x<52;x++)dot(x,5);
  const g=detectGrid({width,height,data});
  assert.ok(g);assert.equal(g.cols,6);assert.equal(g.rows,4);
  assert.ok(Math.abs(g.x-10)<=1&&Math.abs(g.y-22)<=1);
});
test('board padding keeps the original row stride and adds empty cells at the end of each axis',async()=>{
  const {padBoard}=await import('../src/model.js');
  const source=board('Test',51,56);
  source.cells[0]={code:'H2',color:'#ffffff'};
  source.cells[51*56-1]={code:'H07',color:'#030303'};
  const padded=padBoard(source);
  assert.deepEqual([padded.rows,padded.cols],[55,60]);
  assert.equal(padded.cells[50*60+55],source.cells.at(-1));
  assert.equal(padded.cells[50*60+56],null);
  assert.equal(padded.cells[51*60],null);
  assert.deepEqual(counts(padded),counts(source));assert.equal(padBoard(padded),padded);
});
test('editing handles aliases, empty cells and branched undo without changing the original',()=>{
  const doc=board('Test',5,5);
  doc.cells[0]={code:'H02',color:'#eeeeee'};doc.cells[1]={code:'H2',color:'#ffffff'};
  doc.cells[2]={code:'P1',color:'#888888',pending:true};
  const s=editSession(doc);
  assert.equal(s.recolor(0,'P1'),false);assert.equal(s.dirty,false);
  s.recolor(0,'b1',true);assert.deepEqual(s.doc.cells.slice(0,2),Array(2).fill({code:'B1',color:palette.B1}));
  s.recolor(4,'B1');assert.equal(s.doc.cells[2],doc.cells[2]);
  s.recolor(4,null);s.undo();assert.equal(s.doc.cells[4].code,'B1');
  s.redo();assert.equal(s.doc.cells[4],null);s.undo();s.recolor(4,'H7');assert.equal(s.canRedo,false);
  assert.equal(doc.cells[0].code,'H02');assert.equal(doc.cells[4],null);
});
test('each expansion adds five empty cells on the requested side; movement never discards beads',()=>{
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const doc=board('雪人 · 拼豆图纸 · 正面',5,5);
    doc.cells[0]={code:'H2',color:'#ffffff'};doc.cells[24]={code:'?',color:'#aaaaaa',pending:true};
    const s=editSession(doc);
    assert.throws(()=>s.shift(dx,dy),/moveEdge/);assert.equal(s.dirty,false);
    s.expand(dx,dy);assert.equal(s.doc.cols,5+5*Math.abs(dx));assert.equal(s.doc.rows,5+5*Math.abs(dy));
    const first=Math.max(0,-dx)*5+Math.max(0,-dy)*5*s.doc.cols;
    assert.equal(s.doc.cells[first],doc.cells[0]);s.shift(dx,dy);
    assert.equal(s.doc.cells[first+dx+dy*s.doc.cols],doc.cells[0]);
    s.undo();s.undo();assert.equal(s.dirty,false);s.redo();assert.equal(s.dirty,true);
    s.flip();assert.match(s.doc.name,/镜像$/);assert.match(reflected(s.doc).name,/正面$/);
  }
  assert.throws(()=>editSession(board('limit',500,500)).expand(0,1),/expandLimit/);
});
test('trim removes exactly five empty cells on each chosen edge and preserves history on rejection',()=>{
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const doc=board('Corners',5,5);
    doc.cells[0]={code:'?',color:'#aaaaaa',pending:true};doc.cells[24]={code:'H2',color:'#ffffff'};
    const s=editSession(doc);
    assert.throws(()=>s.trim(dx,dy),/trimLimit/);s.expand(dx,dy);
    const expanded=s.doc;
    assert.throws(()=>s.trim(-dx,-dy),/trimOccupied/);assert.equal(s.doc,expanded);
    s.trim(dx,dy);assert.deepEqual(s.doc.cells,doc.cells);assert.equal(s.doc.rows,5);assert.equal(s.doc.cols,5);
    s.undo();assert.equal(s.doc,expanded);s.redo();assert.deepEqual(s.doc,doc);
  }
  const pending=board('Unresolved edge',5,10);
  pending.cells[4]={code:'?',color:'#aaaaaa',pending:true};
  const s=editSession(pending);
  assert.throws(()=>s.trim(-1,0),/trimOccupied/);assert.equal(s.canUndo,false);
});
