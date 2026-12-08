import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {validateTemplate,generateLabel,svgPreviewEngine} from '@opencarriers/labels';
const source=readFileSync(new URL('../packages/label-editor-react/src/presets.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},reportDiagnostics:true});
assert.equal(js.diagnostics?.length,0);
const {builtInLabelPresets,createPresetTemplate}=await import(`data:text/javascript;base64,${Buffer.from(js.outputText).toString('base64')}`);
test('presets: all seven have unique ids and valid geometry',()=>{
 assert.equal(builtInLabelPresets.length,7);assert.equal(new Set(builtInLabelPresets.map(p=>p.id)).size,7);
 for(const p of builtInLabelPresets){assert.equal(p.id,p.template.id);assert.deepEqual(validateTemplate(p.template),[],p.id);}
});
test('presets: every preview remains visibly non-operational',async()=>{
 for(const p of builtInLabelPresets){const svg=await generateLabel(p.template,{},svgPreviewEngine);assert.match(svg,/PREVIEW — NOT FOR SHIPPING/);assert.match(svg,/placeholder/);assert.match(svg,/Alex Example/);}
});
test('presets: editable copies do not mutate originals; custom libraries supported',()=>{
 const p=builtInLabelPresets[0];const copy=createPresetTemplate(p.id);copy.elements[0].x=12;assert.notEqual(copy.elements[0].x,p.template.elements[0].x);assert.throws(()=>createPresetTemplate('missing'),/Unknown label preset/);assert.deepEqual(createPresetTemplate(p.id,[p]),p.template);
});
test('presets: source classification and exact generic paper dimensions',()=>{
 for(const p of builtInLabelPresets){if(p.carrier==='parcelpoint'||p.carrier==='seko')assert.equal(p.reference,'workflow-only');if(p.carrier==='australia-post'){assert.equal(p.reference,'published-layout');assert.equal(p.template.width,105);assert.equal(p.template.height,148);}if(p.reference!=='generic')assert.match(p.sourceUrl,/^https:\/\//);}
 const generic=createPresetTemplate('generic.4x6');assert.equal(generic.width,101.6);assert.equal(generic.height,152.4);
});
