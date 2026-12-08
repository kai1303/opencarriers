import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const selected=process.argv.slice(2);if(selected.length!==1||!/^[-a-z0-9]+$/.test(selected[0]))throw new Error('Usage: npm run release:plan -- <package-directory>');
const packages=new Map();for(const name of await readdir('packages')){try{const p=JSON.parse(await readFile(`packages/${name}/package.json`,'utf8'));packages.set(name,p);}catch{}}
const p=packages.get(selected[0]);if(!p||p.private||!p.name.startsWith('@opencarriers/'))throw new Error('Unknown or private package');
const dependencies=Object.entries({...p.dependencies,...p.peerDependencies}).filter(([key])=>key.startsWith('@opencarriers/'));console.log(JSON.stringify({package:p.name,version:p.version,dependencies,action:'local pack dry run only; verify dependencies are published before release'},null,2));
const r=spawnSync('npm',['pack','--dry-run','--json','--ignore-scripts','--workspace',p.name],{stdio:'inherit'});if(r.status!==0)process.exitCode=1;
