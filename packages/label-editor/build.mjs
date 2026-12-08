import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile(new URL('./index.html',import.meta.url),'utf8');
const engine=await readFile(new URL('../labels/dist/index.js',import.meta.url),'utf8');
await writeFile(new URL('./studio.html',import.meta.url),source.replace('/* ENGINE_INJECT */',()=>engine.replace(/\n\/\/# sourceMappingURL=.*$/m,'')));
