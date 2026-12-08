import type { LabelElement, LabelTemplate } from '@opencarriers/labels';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
export type TransformMode = 'move' | ResizeHandle;
export type Geometry = Pick<LabelElement, 'x' | 'y' | 'width' | 'height'>;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const round = (n: number) => Math.round(n * 1e6) / 1e6;
const snap = (n: number, step: number) => step > 0 ? Math.round(n / step) * step : round(n);

/** Geometry is in mm. Resize keeps the opposite edge fixed and never leaves the page. */
export function transformGeometry(original: Geometry, page: Pick<LabelTemplate,'width'|'height'>, mode: TransformMode, dx: number, dy: number, step = 0): Geometry {
  const {x,y,width,height} = original;
  if (mode === 'move') return {x: clamp(snap(x+dx,step),0,page.width-width), y: clamp(snap(y+dy,step),0,page.height-height),width,height};
  let left=x, right=x+width, top=y, bottom=y+height;
  const minW=Math.min(width,1), minH=Math.min(height,1);
  if(mode.includes('w')) left=clamp(snap(x+dx,step),0,right-minW);
  if(mode.includes('e')) right=clamp(snap(right+dx,step),left+minW,page.width);
  if(mode.includes('n')) top=clamp(snap(y+dy,step),0,bottom-minH);
  if(mode.includes('s')) bottom=clamp(snap(bottom+dy,step),top+minH,page.height);
  return {x:left,y:top,width:right-left,height:bottom-top};
}
export function transformElement(template: LabelTemplate, id: string, mode: TransformMode, dx: number, dy: number, step=0): LabelTemplate {
  const el=template.elements.find(e=>e.id===id);
  if(!el || el.locked || (!dx && !dy)) return template;
  const geometry=transformGeometry(el,template,mode,dx,dy,step);
  if(Object.entries(geometry).every(([k,v])=>el[k as keyof Geometry]===v)) return template;
  return {...template,elements:template.elements.map(e=>e.id===id?{...e,...geometry}:e)};
}
export function duplicateElement(template: LabelTemplate,id:string,newId:string):LabelTemplate {
  const el=template.elements.find(e=>e.id===id);
  if(!el || el.locked || !newId || template.elements.length>=200 || template.elements.some(e=>e.id===newId)) return template;
  return {...template,elements:[...template.elements,{...structuredClone(el),id:newId,x:Math.min(el.x+2,template.width-el.width),y:Math.min(el.y+2,template.height-el.height)}]};
}
export function reorderElement(template:LabelTemplate,id:string,direction:1|-1):LabelTemplate {
  const index=template.elements.findIndex(e=>e.id===id), target=index+direction;
  if(index<0 || template.elements[index]?.locked || target<0 || target>=template.elements.length || template.elements[target]?.locked) return template;
  const elements=[...template.elements];
  [elements[index],elements[target]]=[elements[target]!,elements[index]!];
  return {...template,elements};
}
export interface EditorHistory { past: LabelTemplate[]; future: LabelTemplate[] }
export const emptyHistory=():EditorHistory=>({past:[],future:[]});
export const sameTemplate=(a:LabelTemplate,b:LabelTemplate)=>a===b||JSON.stringify(a)===JSON.stringify(b);
export function recordEdit(history:EditorHistory,before:LabelTemplate,after:LabelTemplate,limit=100):EditorHistory {
  if(sameTemplate(before,after)) return history;
  return {past:[...history.past,structuredClone(before)].slice(-Math.max(1,limit)),future:[]};
}
export function undoEdit(history:EditorHistory,current:LabelTemplate){
  const previous=history.past.at(-1);if(!previous)return undefined;
  return {value:structuredClone(previous),history:{past:history.past.slice(0,-1),future:[structuredClone(current),...history.future]}};
}
export function redoEdit(history:EditorHistory,current:LabelTemplate){
  const next=history.future[0];if(!next)return undefined;
  return {value:structuredClone(next),history:{past:[...history.past,structuredClone(current)],future:history.future.slice(1)}};
}
