// Real bundler regression checks. Run after installing dev dependencies and building.
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { rollup } from 'rollup';
import { nodeResolve } from '@rollup/plugin-node-resolve';

const carriers=['asendia','bpost','chronopost','dhl-express-xml','dhl-poland','dpd-benelux','dpd-meta','gls-group','hermes-hsi','landmark','parcelone','austrian-post','purolator','smartkargo','spring','teleship','usps-international','allied-express','allied-express-local','amazon-shipping','asendia-us','boxknight','canpar','easyship','eshipper','freightcom','geodis','hay-post','locate2u','nationex','roadie','sapient','tge','tnt','veho','zoom2u','sendle','easypost','shipengine','dhl-universal','la-poste','aramex','gls-ca','open-logistics','ghtk','ghn','evri','jt-express-id','colissimo','ninja-van','postnl','royal-mail','canada-post','usps','australia-post','seko','parcelpoint','interparcel','border-express','dhl-express','fedex','ups','aramex-au','sherpa','couriersplease','dhl-paket','gls-de','dpd-de','hermes-de','deutsche-post','dhl-freight'];
const re=/\/packages\/([^/]+)\/dist\//;
const modulePackage=id=>id.replaceAll('\\','/').match(re)?.[1];
const packages=ids=>new Set(ids.map(id=>modulePackage(resolve(id))).filter(Boolean));
function check(ids, expected, labels=false) {
  const found=packages(ids);
  assert.deepEqual([...found].filter(x=>carriers.includes(x)).sort(),[...expected].sort());
  assert.equal(found.has('labels'),labels);
  assert(!found.has('label-editor'));
}
// Re-export the factory so that bundlers cannot discard it as dead code.
const cases=[
  {name:'full',source:"export {createShipmentProvider} from '@opencarriers/sdk';",initial:carriers,all:carriers},
  ...carriers.map(name=>({name:`selective-${name}`,source:`export {createShipmentProvider} from '@opencarriers/sdk/${name}';`,initial:[name],all:[name]})),
  {name:'standalone-selected',source:"import {createShipmentProviderFactory} from '@opencarriers/core';import {createSEKO} from '@opencarriers/seko';import {createFedEx} from '@opencarriers/fedex';export const createShipmentProvider=createShipmentProviderFactory({seko:createSEKO,fedex:createFedEx});",initial:['seko','fedex'],all:['seko','fedex']},
  {name:'version-specific',source:"export {createAustraliaPostV1} from '@opencarriers/australia-post/shipping/v1';",initial:['australia-post'],all:['australia-post']},
  {name:'lazy',source:"export {createShipmentProvider} from '@opencarriers/sdk/lazy';",initial:[],all:carriers},
  {name:'labels-only',source:"export {generateLabel,svgPreviewEngine} from '@opencarriers/labels';",initial:[],all:[],labels:true}
];
const temp=await mkdtemp(join(process.cwd(),'.bundle-test-'));
const report=[];
function initialFiles(entry, files, imports) {
  const visited=new Set();
  function visit(name){if(visited.has(name))return;assert(files.has(name),`Missing chunk: ${name}`);visited.add(name);for(const next of imports(name))visit(next);}
  visit(entry);return [...visited];
}
try {
 for(const c of cases){
  const input=join(temp,`${c.name}.mjs`);await writeFile(input,c.source);
  const outdir=join(temp,`esbuild-${c.name}`);
  const es=await build({entryPoints:[input],outdir,bundle:true,format:'esm',platform:'node',target:'node20',splitting:true,treeShaking:true,minify:true,metafile:true,write:false});
  const outputs=new Map(Object.entries(es.metafile.outputs).map(([name,meta])=>[resolve(name),meta]));
  const entry=[...outputs].find(([,meta])=>meta.entryPoint&&resolve(meta.entryPoint)===input)?.[0];assert(entry);
  const statics=initialFiles(entry,outputs,name=>outputs.get(name).imports.filter(i=>!i.external&&i.kind!=='dynamic-import').map(i=>resolve(i.path)));
  const esIds=names=>names.flatMap(n=>Object.entries(outputs.get(n).inputs).filter(([,v])=>v.bytesInOutput>0).map(([id])=>id));
  check(esIds(statics),c.initial,c.labels);check(esIds([...outputs.keys()]),c.all,c.labels);
  const bytes=names=>es.outputFiles.filter(f=>names.includes(f.path)).reduce((s,f)=>s+f.contents.length,0);
  const gzip=names=>es.outputFiles.filter(f=>names.includes(f.path)).reduce((s,f)=>s+gzipSync(f.contents).length,0);
  const esRow={bundler:'esbuild (minified)',scenario:c.name,initialBytes:bytes(statics),initialGzipBytes:gzip(statics),totalBytes:bytes([...outputs.keys()])};assert(esRow.initialBytes>0);report.push(esRow);
  const bundle=await rollup({input,plugins:[nodeResolve({exportConditions:['node','import']})],onwarn(w,warn){if(w.code==='UNRESOLVED_IMPORT')throw Error(w.message);warn(w);}});
  try{
   const generated=await bundle.generate({format:'es',entryFileNames:'entry.mjs',chunkFileNames:'[name]-[hash].mjs'});
   const chunks=new Map(generated.output.filter(x=>x.type==='chunk').map(x=>[x.fileName,x]));
   const rEntry=[...chunks].find(([,x])=>x.isEntry)?.[0];assert(rEntry);
   const rStatic=initialFiles(rEntry,chunks,n=>chunks.get(n).imports.filter(x=>chunks.has(x)));
   const rollIds=names=>names.flatMap(n=>Object.entries(chunks.get(n).modules).filter(([,v])=>v.renderedLength>0).map(([id])=>id));
   check(rollIds(rStatic),c.initial,c.labels);check(rollIds([...chunks.keys()]),c.all,c.labels);
   const size=names=>names.reduce((s,n)=>s+Buffer.byteLength(chunks.get(n).code),0);
   const rGzip=names=>names.reduce((s,n)=>s+gzipSync(chunks.get(n).code).length,0);
   report.push({bundler:'Rollup',scenario:c.name,initialBytes:size(rStatic),initialGzipBytes:rGzip(rStatic),totalBytes:size([...chunks.keys()])});
  }finally{await bundle.close();}
 }
 // Guard against accidental inclusion of unrelated carriers and large bundle growth relative to full SDK.
 for(const bundler of [...new Set(report.map(r=>r.bundler))]){
  const rows=report.filter(r=>r.bundler===bundler),full=rows.find(r=>r.scenario==='full');
  for(const row of rows.filter(r=>r.scenario.startsWith('selective-')||r.scenario==='lazy'))assert(row.initialBytes<full.initialBytes,`${bundler}: ${row.scenario} unexpectedly as large as full SDK`);
 }
 console.table(report);
 // Machine-readable measurements for CI artifacts; no fabricated baseline.
 await writeFile('bundle-report.json',JSON.stringify(report,null,2)+'\n');
}finally{await rm(temp,{recursive:true,force:true});}
