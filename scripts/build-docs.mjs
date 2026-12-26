import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
await mkdir('site',{recursive:true});
await cp('demo','site',{recursive:true});
await cp('dist','site/dist',{recursive:true});
const docs=await readFile('docs/guide.md','utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
await writeFile('site/guide.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Concentric documentation</title><link rel="stylesheet" href="style.css"><main><a href="./">Playground</a><h1>Documentation</h1><pre>'+escape(docs)+'</pre></main></html>');
await cp('docs/llms.txt','site/llms.txt');
