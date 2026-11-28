import {detectGrid,readCell,templates} from './recognition.js';
import {canonical} from './model.js';
let image,atlas;
self.onmessage=e=>{
  try{
    const msg=e.data;
    if(msg.type==='image'){image=msg.image;self.postMessage({type:'grid',grid:detectGrid(image)});return;}
    if(msg.atlas)atlas=msg.atlas;
    atlas ||= templates((w,h)=>new OffscreenCanvas(w,h));
    const {grid}=msg,cells=[],cache=new Map(),legend=new Set(msg.legend.map(canonical));
    for(let r=0;r<grid.rows;r++){
      for(let c=0;c<grid.cols;c++)cells.push(readCell(image,grid,r,c,atlas,cache,legend));
      self.postMessage({type:'progress',done:r+1,total:grid.rows});
    }
    self.postMessage({type:'done',cells});
  }catch{self.postMessage({type:'error'});}
};

