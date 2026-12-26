import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
const dir=mkdtempSync(join(tmpdir(),'concentric-pack-'));
try{
  const result=JSON.parse(execFileSync('npm',['pack','--json','--pack-destination',dir],{encoding:'utf8'}))[0];
  const tar=join(dir,result.filename);
  writeFileSync(join(dir,'package.json'),'{"private":true,"type":"module"}');
  execFileSync('npm',['install','--ignore-scripts','--no-audit',tar,resolve('node_modules/react'),resolve('node_modules/react-dom')],{cwd:dir,stdio:'inherit'});
  writeFileSync(join(dir,'smoke.mjs'),`import {startAutoRadius} from 'concentric-radius'; import {deriveRadii} from 'concentric-radius/core'; import {attachAutoRadius} from 'concentric-radius/dom'; import {useAutoRadius} from 'concentric-radius/react'; if(typeof deriveRadii!=='function'||typeof attachAutoRadius!=='function'||typeof useAutoRadius!=='function')throw Error('Missing exports'); startAutoRadius().disconnect(); import {createElement} from 'react'; import {renderToString} from 'react-dom/server'; function Button(){return createElement('button',{ref:useAutoRadius()},'Save')} if(renderToString(createElement(Button))!=='<button>Save</button>')throw Error('SSR mismatch');`);
  execFileSync(process.execPath,['smoke.mjs'],{cwd:dir,stdio:'inherit'});
  console.log('Tarball bytes:',result.size,'unpacked bytes:',result.unpackedSize);
  for(const name of ['core','dom','index','react']){
    const js=readFileSync('dist/'+name+'.js');
    console.log(name,js.length,'bytes raw;',gzipSync(js).length,'bytes gzip');
  }
}finally{rmSync(dir,{recursive:true,force:true});}
