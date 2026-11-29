let connection;
function open(){
  return connection ||= new Promise((resolve,reject)=>{
    const rq=indexedDB.open('sunflower-studio',1);
    rq.onupgradeneeded=()=>{rq.result.createObjectStore('patterns',{keyPath:'id'});rq.result.createObjectStore('state');};
    rq.onerror=()=>reject(rq.error);rq.onsuccess=()=>resolve(rq.result);rq.onblocked=()=>reject(Error('storage'));
  }).catch(err=>{connection=null;throw err;});
}
async function op(stores,mode,fn) {
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,mode);
    const result=fn(tx);
    tx.oncomplete=()=>resolve(result?.result);
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('storage'));
  });
}
export const list=()=>op('patterns','readonly',tx=>tx.objectStore('patterns').getAll());
export const last=()=>op('state','readonly',tx=>tx.objectStore('state').get('last'));
export const current=id=>op('state','readwrite',tx=>tx.objectStore('state').put(id,'last'));
export const put=doc=>op('patterns','readwrite',tx=>tx.objectStore('patterns').put(doc));
export async function replace(doc,previous){
  let conflict=false;
  await op('patterns','readwrite',tx=>{
    const store=tx.objectStore('patterns'),read=store.get(doc.id);
    read.onsuccess=()=>{
      if(!read.result||read.result.revision!==previous.revision){conflict=true;return;}
      store.put(doc);
    };
  });
  if(conflict)throw Error('conflict');
}
export const remove=id=>op(['patterns','state'],'readwrite',tx=>{
  tx.objectStore('patterns').delete(id);
  const state=tx.objectStore('state');
  state.delete('view:'+id);
  const request=state.get('last');
  request.onsuccess=()=>{if(request.result===id)state.delete('last');};
});
export const clear=()=>op(['patterns','state'],'readwrite',tx=>{tx.objectStore('patterns').clear();tx.objectStore('state').clear();});

export const rememberView=(id,v)=>op('state','readwrite',tx=>tx.objectStore('state').put(v,'view:'+id));
export async function viewEntries(){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const store=db.transaction('state').objectStore('state');
    const req=store.openCursor(),result=[];
    req.onsuccess=()=>{const cursor=req.result;if(!cursor){resolve(result);return;}if(String(cursor.key).startsWith('view:'))result.push([cursor.key.slice(5),cursor.value]);cursor.continue();};
    req.onerror=()=>reject(req.error);
  });
}
