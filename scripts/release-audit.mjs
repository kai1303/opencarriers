/** Offline release audit. No registry access, publish or credential use. */
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const packages=new Map();
for(const dir of await readdir('packages')){
 let p;try{p=JSON.parse(await readFile(`packages/${dir}/package.json`,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
 if(p.private)continue;
 if(!p.name?.startsWith('@opencarriers/')||packages.has(p.name))throw Error(`Invalid or duplicate package: ${dir}`);
 packages.set(p.name,{dir,p});
}
const internal=p=>Object.keys({...p.dependencies,...p.peerDependencies,...p.optionalDependencies}).filter(x=>x.startsWith('@opencarriers/'));
const sorted=[],active=new Set(),visited=new Set();
function visit(name){if(visited.has(name))return;if(active.has(name))throw Error(`Dependency cycle: ${name}`);const item=packages.get(name);if(!item)throw Error(`Unknown internal dependency ${name}`);active.add(name);for(const dep of internal(item.p))visit(dep);active.delete(name);visited.add(name);sorted.push(name);}
for(const name of packages.keys())visit(name);
function targets(x){if(typeof x==='string')return [x];if(x&&typeof x==='object')return Object.values(x).flatMap(targets);return [];}
const report=[];
for(const name of sorted){const {p}=packages.get(name);const issues=[];
 const run=spawnSync('npm',['pack','--dry-run','--json','--ignore-scripts','--workspace',name],{encoding:'utf8',maxBuffer:10*1024*1024});
 if(run.status!==0){report.push({name,version:p.version,status:'blocked',issues:['npm pack dry-run failed']});continue;}
 let packed;try{packed=JSON.parse(run.stdout)[0];}catch{report.push({name,version:p.version,status:'blocked',issues:['Invalid npm pack output']});continue;}
 const files=new Set(packed.files.map(f=>f.path));
 for(const target of [...new Set([...targets(p.exports),p.main,p.types].filter(Boolean))]){if(!target.includes('*')&&!files.has(target.replace(/^\.\//,'')))issues.push(`Missing packed entry point: ${target}`);}
 for(const target of ['README.md','LICENSE','package.json'])if(!files.has(target))issues.push(`Missing ${target}`);
 for(const f of files)if(/(^|\/)(\.env(?:\.|$)|node_modules\/|.*\.tsbuildinfo$|.*\.pem$|.*\.key$)/.test(f))issues.push(`Forbidden packed file: ${f}`);
 for(const dep of internal(p)){const declared=p.dependencies?.[dep]??p.peerDependencies?.[dep]??p.optionalDependencies?.[dep];if(/^(file:|link:|workspace:)/.test(declared))issues.push(`Non-publishable local dependency: ${dep}`);if(declared!==packages.get(dep).p.version)issues.push(`Internal version needs review: ${dep} (${declared})`);}
 for(const dep of internal(p))if(report.find(r=>r.name===dep)?.status!=='passed')issues.push(`Dependency release audit blocked: ${dep}`);
 report.push({name,version:p.version,status:issues.length?'blocked':'passed',issues,files:files.size,packedBytes:packed.size,unpackedBytes:packed.unpackedSize});
}
await writeFile('release-audit.json',JSON.stringify({mode:'offline npm pack dry-run; not authorization or certification',releaseOrder:sorted,packages:report},null,2)+'\n');
console.table(report.map(({name,status,issues,files,packedBytes})=>({name,status,files,packedBytes,issues:issues.join('; ')})));
if(report.some(r=>r.status==='blocked'))process.exitCode=1;
