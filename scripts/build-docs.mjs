import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {marked} from 'marked';
await mkdir('site',{recursive:true});
await cp('demo','site',{recursive:true});
await cp('dist','site/dist',{recursive:true});
const docs=await readFile('docs/guide.md','utf8');
await writeFile('site/guide.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Concentric documentation</title><link rel="stylesheet" href="style.css"><main><a href="./">Playground</a>'+marked.parse(docs)+'</main></html>');
await cp('docs/llms.txt','site/llms.txt');
