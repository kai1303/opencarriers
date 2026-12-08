import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {validateTemplate} from '@opencarriers/labels';
// Pure editor model has no runtime React dependency. Transpile the TS module in memory.
const source=readFileSync(new URL('../packages/label-editor-react/src/editor-model.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},reportDiagnostics:true});
assert.equal(js.diagnostics?.length,0);
const {transformGeometry,transformElement,duplicateElement,reorderElement,emptyHistory,recordEdit,undoEdit,redoEdit}=await import(`data:text/javascript;base64,${Buffer.from(js.outputText).toString('base64')}`);
const template=()=>({schemaVersion:'1.0',id:'example',name:'Demo',version:'1.0.0',width:100,height:150,elements:[{id:'a',type:'text',value:'Hello',fontSize:4,x:10,y:20,width:30,height:10},{id:'b',type:'rectangle',x:20,y:40,width:20,height:10}]});
const geom={x:10,y:20,width:30,height:10}, page={width:100,height:150};
test('editor: moves snap to selected grid and stay within page',()=>{
 assert.deepEqual(transformGeometry(geom,page,'move',3.2,7.1,5),{x:15,y:25,width:30,height:10});
 assert.deepEqual(transformGeometry(geom,page,'move',-999,999),{x:0,y:140,width:30,height:10});
});
test('editor: corner resize keeps opposite corner fixed',()=>{
 assert.deepEqual(transformGeometry(geom,page,'nw',-3,-8),{x:7,y:12,width:33,height:18});
 assert.deepEqual(transformGeometry(geom,page,'se',15,20),{x:10,y:20,width:45,height:30});
});
test('editor: all eight handles obey page bounds and minimum size',()=>{
 for(const mode of ['nw','n','ne','e','se','s','sw','w'])for(const d of [-1000,1000]){
 const g=transformGeometry(geom,page,mode,d,d,5);assert.ok(g.x>=0&&g.y>=0&&g.width>=1&&g.height>=1&&g.x+g.width<=100&&g.y+g.height<=150,mode);
 }
});
test('editor: gestures do not mutate inputs and locked elements cannot move',()=>{
 const t=template();const after=transformElement(t,'a','move',5,3);assert.equal(t.elements[0].x,10);assert.equal(after.elements[0].x,15);assert.deepEqual(validateTemplate(after),[]);
 t.elements[0].locked=true;assert.equal(transformElement(t,'a','se',5,3),t);assert.equal(transformElement(t,'a','move',5,3),t);
});
test('editor: duplication stays in page and refuses duplicate IDs or locked elements',()=>{
 const t=template();t.elements[0].x=70;t.elements[0].y=140;const after=duplicateElement(t,'a','copy');assert.equal(after.elements.at(-1).x,70);assert.equal(after.elements.at(-1).y,140);assert.deepEqual(validateTemplate(after),[]);assert.equal(duplicateElement(t,'a','b'),t);t.elements[0].locked=true;assert.equal(duplicateElement(t,'a','copy'),t);
});
test('editor: reorder preserves locked neighbors and source ordering',()=>{
 const t=template();assert.deepEqual(reorderElement(t,'a',1).elements.map(e=>e.id),['b','a']);assert.deepEqual(t.elements.map(e=>e.id),['a','b']);t.elements[1].locked=true;assert.equal(reorderElement(t,'a',1),t);
});
test('editor: undo and redo store independent snapshots',()=>{
 const t=template(), after=transformElement(t,'a','move',5,3);const h=recordEdit(emptyHistory(),t,after);const u=undoEdit(h,after);assert.deepEqual(u.value,t);const r=redoEdit(u.history,u.value);assert.deepEqual(r.value,after);u.value.name='changed';assert.equal(h.past[0].name,'Demo');
});
test('editor: no-op edits do not enter history; new edits clear redo; history is bounded',()=>{
 let t=template(),h=emptyHistory();assert.equal(recordEdit(h,t,structuredClone(t)),h);
 for(let n=0;n<5;n++){const next={...t,name:`Demo ${n}`};h=recordEdit(h,t,next,3);t=next;}
 assert.equal(h.past.length,3);const u=undoEdit(h,t);assert.equal(u.history.future.length,1);const next={...u.value,name:'Branch'};assert.equal(recordEdit(u.history,u.value,next).future.length,0);
});
