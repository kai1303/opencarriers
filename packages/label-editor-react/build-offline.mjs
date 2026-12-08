import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const dist=resolve(root,'demo-dist');let html=await readFile(resolve(dist,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*src="([^"\n]+)"[^>]*><\/script>/g)];
if(scripts.length!==1)throw Error('Expected a single Vite entry script');
for(const [tag,url] of scripts){const js=await readFile(resolve(dist,url.replace(/^\//,'')),'utf8');html=html.replace(tag,()=>`<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>`)}
for(const [tag,url] of [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"\n]+)"[^>]*>/g)]){const css=await readFile(resolve(dist,url.replace(/^\//,'')),'utf8');html=html.replace(tag,()=>`<style>${css}</style>`)}
if(/<script\b[^>]*src=|<link\b[^>]*rel="stylesheet"/.test(html))throw Error('External entry assets remain');
await writeFile(resolve(dist,'studio-offline.html'),html);console.log('Wrote demo-dist/studio-offline.html');
