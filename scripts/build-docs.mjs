import {access,cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {marked} from 'marked';
import {build} from 'esbuild';
await rm('site',{recursive:true,force:true});
await mkdir('site',{recursive:true});
await cp('demo','site',{recursive:true});
await cp('dist','site/dist',{recursive:true});
await mkdir('site/vendor',{recursive:true});
await cp('node_modules/bootstrap/dist/css/bootstrap.min.css','site/vendor/bootstrap.min.css');
await cp('node_modules/bootstrap/LICENSE','site/vendor/bootstrap-LICENSE.txt');
// Bundle the runtime for an opaque-origin iframe; no external scripts or CSS
// need to be fetched by user-provided HTML.
const preview=await build({entryPoints:['demo/preview-frame.js'],bundle:true,format:'iife',minify:true,write:false});
await rm('site/preview-frame.js');
const bootstrapCss=await readFile('site/vendor/bootstrap.min.css','utf8');
const editor=await readFile('demo/editor.js','utf8');
await writeFile('site/editor.js','const bootstrapCss='+JSON.stringify(bootstrapCss)+';\nconst previewRuntime='+JSON.stringify(preview.outputFiles[0].text)+';\n'+editor);

const docs=await readFile('docs/guide.md','utf8');
await writeFile('site/guide.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Concentric documentation — API, setup and limitations</title><meta name="description" content="Learn how to use Concentric for dynamic nested CSS border radii, API integration, and supported geometry."><link rel="stylesheet" href="style.css"><main><a href="./">Playground</a>'+marked.parse(docs)+'</main></html>');
await cp('docs/llms.txt','site/llms.txt');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
if(process.env.SITE_URL){
  const base=new URL(process.env.SITE_URL.replace(/\/$/,'')+'/');
  if(base.protocol!=='https:')throw Error('SITE_URL must use HTTPS');
  const pages=['index.html','lab.html','guide.html'];
  for(const name of pages){
    const canonical=new URL(name==='index.html'?'./':name,base).href;
    const path='site/'+name;
    const markup=await readFile(path,'utf8');
    await writeFile(path,markup.replace('</title>','</title><link rel="canonical" href="'+escape(canonical)+'"><meta property="og:url" content="'+escape(canonical)+'">'));
  }
  for(const name of ['bootstrap.html','playground.html']){
    const path='site/'+name;
    const legacy=await readFile(path,'utf8');
    await writeFile(path,legacy.replace('</title>','</title><link rel="canonical" href="'+escape(base.href)+'">'));
  }
  await writeFile('site/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(name=>'<url><loc>'+escape(new URL(name==='index.html'?'./':name,base).href)+'</loc></url>').join('')+'</urlset>\n');
  await writeFile('site/robots.txt','User-agent: *\nAllow: /\nSitemap: '+new URL('sitemap.xml',base).href+'\n');
}
// HTML and assets must stay in sync even when a browser or CDN caches an older deployment.
const assets=new Map();
for(const name of ['style.css','demo.js','editor.css','editor.js']){
  const content=await readFile('site/'+name);
  const extension=extname(name);
  const hashed=name.slice(0,-extension.length)+'.'+createHash('sha256').update(content).digest('hex').slice(0,12)+extension;
  await writeFile('site/'+hashed,content);
  assets.set(name,hashed);
}
for(const name of ['index.html','bootstrap.html','playground.html','lab.html','guide.html']){
  const path='site/'+name;
  const markup=(await readFile(path,'utf8')).replace(/(href|src)="([^"]+)"/g,(match,attribute,url)=>assets.has(url)?attribute+'="'+assets.get(url)+'"':match);
  await writeFile(path,markup);
  for(const [,url] of markup.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(/^(?:https?:|#|mailto:)/.test(url))continue;
    await access(resolve(dirname(path),url));
  }
}
