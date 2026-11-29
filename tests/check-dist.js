import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
const allowed=/^(index\.html|(?:sunflower|phosphor|example-5x5)\.svg|ai-pattern-instructions\.(md|json)|(?:beadcolors|phosphor)-LICENSE\.txt|assets\/[a-zA-Z0-9_-]+\.(js|css))$/;
async function check(dir=''){
  for(const entry of await readdir(join('dist',dir),{withFileTypes:true})){
    const file=dir+entry.name;
    if(entry.isDirectory()){assert.equal(file,'assets');await check(file+'/');continue;}
    assert.ok(allowed.test(file),'Unexpected published file: '+file);
    const body=await readFile(join('dist',file),'utf8');
    assert.doesNotMatch(body,/[A-Z]:[\\/]+Users[\\/]|\/Users\/[^/]+\/|\/home\/runner\/work\//i);
  }
}
await check();
console.log('Verified static files, permitted assets and absence of local paths.');

