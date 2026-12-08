/** Portable label documents in millimetres. Preview renderer: never carrier-approved. */
export type Binding = { readonly path: string; readonly fallback?: string };
export type LabelValue = string | Binding;
export interface ElementBase { id:string; x:number; y:number; width:number; height:number; locked?:boolean }
export type LabelElement = ElementBase & (
  {type:'text'; value:LabelValue; fontSize:number; bold?:boolean} |
  {type:'rectangle'|'line'} |
  {type:'barcode'; value:LabelValue; symbology:string}
);
export interface LabelTemplate {
  schemaVersion:'1.0'; id:string; version:string; name:string;
  width:number; height:number; elements:LabelElement[];
  carrier?: {id:string; apiVersion?:string; specificationVersion?:string};
}
const record = (v:unknown):v is Record<string,unknown> => typeof v==='object' && v!==null && !Array.isArray(v);
const finite = (v:unknown):v is number => typeof v==='number' && Number.isFinite(v);
const validPath = (p:unknown):p is string => typeof p==='string' && p.length<=256 && p.split('.').every(k=>/^[a-zA-Z0-9_-]+$/.test(k) && !['__proto__','prototype','constructor'].includes(k));
const validValue = (v:unknown) => typeof v==='string' ? v.length<=2000 : record(v) && validPath(v.path) && (v.fallback===undefined || typeof v.fallback==='string' && v.fallback.length<=2000);
export function validateTemplate(input:unknown):string[] {
  if(!record(input)) return ['Template must be an object'];
  const issues:string[]=[];
  if(input.schemaVersion!=='1.0') issues.push('Unsupported schema version');
  for(const key of ['id','name','version']) if(typeof input[key]!=='string' || !(input[key] as string).trim() || (input[key] as string).length>200) issues.push(`Invalid ${key}`);
  const w=input.width,h=input.height;
  if(!finite(w)||!finite(h)||w<20||h<20||w>500||h>500) issues.push('Dimensions must be 20–500 mm');
  if(input.carrier!==undefined && (!record(input.carrier) || typeof input.carrier.id!=='string' || ['apiVersion','specificationVersion'].some(k=>record(input.carrier)&&input.carrier[k]!==undefined&&typeof input.carrier[k]!=='string'))) issues.push('Invalid carrier metadata');
  if(!Array.isArray(input.elements)||input.elements.length>200) return [...issues,'Expected at most 200 elements'];
  const ids=new Set<string>();
  for(const el of input.elements){
    if(!record(el)){issues.push('Invalid element');continue;}
    const id=el.id;
    if(typeof id!=='string'||!id||ids.has(id)) issues.push('Element IDs must be unique nonempty strings'); else ids.add(id);
    const {x,y,width,height}=el;
    if(!finite(x)||!finite(y)||!finite(width)||!finite(height)||x<0||y<0||width<=0||height<=0||!finite(w)||!finite(h)||x+width>w+1e-7||y+height>h+1e-7) issues.push(`Element ${String(id)} is outside the label`);
    if(el.locked!==undefined&&typeof el.locked!=='boolean') issues.push(`Invalid lock flag: ${String(id)}`);
    if(el.type==='text'){
      if(!validValue(el.value)||!finite(el.fontSize)||el.fontSize<1||el.fontSize>30||el.bold!==undefined&&typeof el.bold!=='boolean') issues.push(`Invalid text: ${String(id)}`);
    } else if(el.type==='barcode'){
      if(!validValue(el.value)||typeof el.symbology!=='string'||!el.symbology) issues.push(`Invalid barcode: ${String(id)}`);
    } else if(el.type!=='rectangle'&&el.type!=='line') issues.push(`Unsupported element: ${String(id)}`);
  }
  return issues;
}
export function defineTemplate(input:unknown):LabelTemplate {
  const issues=validateTemplate(input); if(issues.length) throw new Error(issues.join('; '));
  return structuredClone(input) as LabelTemplate;
}
export function resolveValue(value:LabelValue,data:unknown):string {
  if(typeof value==='string') return value;
  if(!validPath(value.path)) throw new Error('Invalid binding path');
  let current:unknown=data;
  for(const key of value.path.split('.')){
    if(!((record(current)||Array.isArray(current)) && Object.hasOwn(current,key))) return value.fallback??'';
    current=(current as Record<string,unknown>)[key];
  }
  return typeof current==='string'||typeof current==='number'||typeof current==='boolean'?String(current):value.fallback??'';
}
export interface ResolvedLabel {width:number;height:number;elements:readonly (LabelElement & {resolvedText?:string})[]}
export function resolveTemplate(template:LabelTemplate,data:unknown):ResolvedLabel {
  const checked=defineTemplate(template);
  return {width:checked.width,height:checked.height,elements:checked.elements.map(el=>el.type==='text'||el.type==='barcode'?{...el,resolvedText:resolveValue(el.value,data)}:el)};
}
export interface LabelEngine<R> {readonly format:string;render(label:ResolvedLabel):R|Promise<R>}
/** Applications can provide an approved engine for production. This helper makes no approval claim. */
export async function generateLabel<R>(template:LabelTemplate,data:unknown,engine:LabelEngine<R>):Promise<R>{return engine.render(resolveTemplate(template,data));}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
/** SVG preview only. Barcode blocks intentionally contain no scannable barcode. */
export const svgPreviewEngine:LabelEngine<string>={format:'svg',render(label){
  const parts=label.elements.map((el,i)=>{
    const {x,y,width:w,height:h}=el;
    if(el.type==='text'){
      const text=(el.resolvedText??'').split(/\r?\n/).slice(0,100);
      return `<clipPath id="c${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#c${i})" font-family="Arial,sans-serif" font-size="${el.fontSize}" font-weight="${el.bold?'bold':'normal'}">${text.map((t,j)=>`<text x="${x}" y="${y+el.fontSize*(j+0.9)}">${esc(t)}</text>`).join('')}</g>`;
    }
    if(el.type==='line')return `<path d="M${x} ${y} H${x+w}" stroke="black" stroke-width=".35"/>`;
    if(el.type==='rectangle')return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="black" stroke-width=".35"/>`;
    return `<clipPath id="c${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#c${i})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f0f0f0" stroke="#555" stroke-dasharray="1 1"/><text x="${x+w/2}" y="${y+h/2}" text-anchor="middle" font-family="Arial" font-size="2.8">${esc(el.type==='barcode'?el.symbology:'')} — placeholder</text><text x="${x+w/2}" y="${y+h/2+4}" text-anchor="middle" font-size="2.6" font-family="Arial">${esc(el.resolvedText??'')}</text></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${label.width}mm" height="${label.height}mm" viewBox="0 0 ${label.width} ${label.height}"><rect width="100%" height="100%" fill="white"/>${parts.join('')}<g transform="translate(${label.width/2} ${label.height/2}) rotate(-35)" pointer-events="none"><text text-anchor="middle" fill="#a51d1d" opacity=".42" font-family="Arial" font-size="${Math.min(5,label.width/18)}" font-weight="bold">PREVIEW — NOT FOR SHIPPING</text></g></svg>`;
}};

/** Code 128 subset B, printable ASCII only. No GS1 semantics are inferred. */
const code128Patterns = ["212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313", "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111", "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141", "114131", "311141", "411131", "211412", "211214", "211232", "2331112"] as const;
export function encodeCode128B(value:string): readonly number[] {
  if (!value || value.length>100 || !/^[\x20-\x7e]+$/.test(value)) throw new Error('Code 128 B requires 1–100 printable ASCII characters');
  const values=[104,...Array.from(value,c=>c.charCodeAt(0)-32)];
  const check=values.reduce((sum,v,i)=>sum+v*(i||1),0)%103;
  return [...values,check,106].flatMap(v=>Array.from(code128Patterns[v]!,Number));
}
export interface BarcodeGraphic { readonly runs: readonly number[] }
export interface BarcodeEncoder { encode(value:string,symbology:string):BarcodeGraphic | undefined }
export const code128Encoder:BarcodeEncoder={encode(value,symbology){
  if(!/^code[ -]?128(?:[ -]?b)?$/i.test(symbology))return undefined;
  return {runs:encodeCode128B(value)};
}};
/** Barcode-enabled preview; watermark is never removed. Unsupported formats remain placeholders. */
export function createBarcodePreviewEngine(encoder:BarcodeEncoder=code128Encoder):LabelEngine<string>{return {format:'svg',render(label){
  const base=svgPreviewEngine.render(label) as string;
  let index=0;
  const graphics=label.elements.flatMap((el,elementIndex)=>{
    if(el.type!=='barcode')return [];
    const value=el.resolvedText??'';const key=index++;let code:BarcodeGraphic|undefined;
    try{code=encoder.encode(value,el.symbology)}catch{return []}
    if(!code||!code.runs.length||code.runs.some(n=>!Number.isInteger(n)||n<1||n>100))return [];
    const {x,y,width:w,height:h}=el;const modules=code.runs.reduce((a,b)=>a+b,0)+20;
    const module=w/modules; if(module<0.19||h<7)return [];
    let pos=x+10*module;
    const bars=code.runs.map((n,i)=>{const left=pos;pos+=n*module;return i%2===0?`<rect x="${left}" y="${y+1}" width="${n*module}" height="${h-6}"/>`:''}).join('');
    return [{elementIndex,graphic:`<g data-barcode="${key}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/><g fill="black" shape-rendering="crispEdges">${bars}</g><text x="${x+w/2}" y="${y+h-1.5}" font-family="Arial,sans-serif" font-size="${Math.min(3,w/Math.max(1,value.length)*1.4)}" text-anchor="middle">${esc(value)}</text></g>`}];
  });
  // Keep the non-operational watermark visible, even above real demo barcodes.
  return graphics.reduce((svg,{elementIndex,graphic})=>{const marker=`<g clip-path="url(#c${elementIndex})">`;const start=svg.indexOf(marker);const end=svg.indexOf("</g>",start);return start<0||end<0?svg:svg.slice(0,start)+graphic+svg.slice(end+4)},base);
}}}
export const barcodePreviewEngine=createBarcodePreviewEngine();
