import test from 'node:test';
import assert from 'node:assert/strict';
import { board, canonical, counts, exportSvg, ordered, opacity, palette, transform } from '../src/model.js';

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
