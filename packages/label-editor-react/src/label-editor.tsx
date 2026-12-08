'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { defineTemplate, generateLabel, barcodePreviewEngine, validateTemplate } from '@opencarriers/labels';
import type { LabelElement, LabelTemplate, LabelValue } from '@opencarriers/labels';
import { Badge, Button, Field, Input, Section, Textarea, Select, cn } from './components/ui/primitives.js';

import { duplicateElement, emptyHistory, recordEdit, redoEdit, reorderElement, sameTemplate, transformElement, undoEdit } from './editor-model.js';
import type { ResizeHandle, TransformMode } from './editor-model.js';
import { builtInLabelPresets, createPresetTemplate } from './presets.js';
import type { LabelPreset } from './presets.js';
import {exportLabelPreview} from './export.js';
import type {ExportFormat,ExportDpi} from './export.js';

export interface LabelEditorProps {
  value: LabelTemplate;
  onChange: (template:LabelTemplate)=>void;
  sampleData?: unknown;
  onSampleDataChange?: (data:unknown)=>void;
  onExport?: (template:LabelTemplate)=>void;
  onError?: (message:string)=>void;
  className?: string;
  readOnly?: boolean;
  toolbarActions?: ReactNode;
  /** Initial grid spacing in millimetres. */
  initialGridSize?: 1 | 2 | 5;
  initialSnap?: boolean;
  /** Override the built-in library, or pass [] to hide it. */
  presets?: readonly LabelPreset[];
}
const numberKeys=['x','y','width','height'] as const;
const messageOf=(error:unknown)=>error instanceof Error?error.message:String(error);
function download(name:string,content:string|Blob,type:string){const url=URL.createObjectURL(typeof content==='string'?new Blob([content],{type}):content);const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function CommitInput({value,onCommit,disabled=false,type='text'}:{value:string|number;onCommit:(value:string)=>void;disabled?:boolean;type?:'text'|'number'}){
  const [draft,setDraft]=useState(String(value));useEffect(()=>setDraft(String(value)),[value]);
  return <Input type={type} step={type==='number'?0.1:undefined} disabled={disabled} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft!==String(value))onCommit(draft);setDraft(String(value))}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>;
}
function CommitText({value,onCommit,disabled}:{value:string;onCommit:(value:string)=>void;disabled:boolean}){const [draft,setDraft]=useState(value);useEffect(()=>setDraft(value),[value]);return <Textarea disabled={disabled} rows={3} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft!==value)onCommit(draft);setDraft(value)}}/>}
type Drag={id:string;pointer:number;sx:number;sy:number;scaleX:number;scaleY:number;mode:TransformMode;template:LabelTemplate;next:LabelTemplate};
const handles: readonly ResizeHandle[] = ['nw','n','ne','e','se','s','sw','w'];
export function LabelEditor({value,onChange,sampleData,onSampleDataChange,onExport,onError,className,readOnly=false,toolbarActions,initialGridSize=1,initialSnap=true,presets=builtInLabelPresets}:LabelEditorProps){
  const [history,setHistory]=useState(emptyHistory);
  const [format,setFormat]=useState<ExportFormat>('pdf');const [dpi,setDpi]=useState<ExportDpi>(300);const [exporting,setExporting]=useState(false);const [dark,setDark]=useState(false);
  const [presetId,setPresetId]=useState('');
  const chosenPreset=presets.find(p=>p.id===presetId);
  const presetCarriers=[...new Set(presets.map(p=>p.carrier))];
  const expected=useRef(value);
  const [draft,setDraft]=useState<LabelTemplate|null>(null);
  const [snapEnabled,setSnapEnabled]=useState(initialSnap);
  const [gridSize,setGridSize]=useState<number>(initialGridSize);
  const [showGrid,setShowGrid]=useState(false);
  const [zoom,setZoom]=useState<number>(0);
  const view=draft??value;
  const [selected,setSelected]=useState<string|null>(null);
  const [notice,setNotice]=useState(''); const [error,setError]=useState(false);
  const [localData,setLocalData]=useState<unknown>(sampleData??{});
  const data=sampleData===undefined?localData:sampleData;
  const [dataDraft,setDataDraft]=useState(()=>JSON.stringify(data,null,2)??'{}');
  const [svg,setSvg]=useState(''); const [previewError,setPreviewError]=useState('');
  const file=useRef<HTMLInputElement>(null);const paper=useRef<HTMLDivElement>(null);const drag=useRef<Drag|null>(null);const groupId=useId();
  const issues=validateTemplate(value);const valid=issues.length===0;
  const element=valid?view.elements.find(e=>e.id===selected):undefined;
  const locked=readOnly||!!element?.locked;
  useEffect(()=>{if(!sameTemplate(expected.current,value)){setHistory(emptyHistory());drag.current=null;setDraft(null)}expected.current=value;setSelected(id=>Array.isArray(value.elements)&&value.elements.some(e=>e.id===id)?id:null)},[value]);
  useEffect(()=>{if(readOnly){drag.current=null;setDraft(null)}},[readOnly]);
  useEffect(()=>{setDataDraft(JSON.stringify(data,null,2)??'{}')},[data]);
  useEffect(()=>{let cancelled=false;generateLabel(view,data,barcodePreviewEngine).then(s=>{if(!cancelled){setSvg(s);setPreviewError('')}}).catch(e=>{if(!cancelled){setSvg('');setPreviewError(messageOf(e))}});return()=>{cancelled=true}},[view,data]);
  function status(text:string,isError=false){setNotice(text);setError(isError);if(isError)onError?.(text)}
  function commit(next:LabelTemplate){if(readOnly)return false;const problems=validateTemplate(next);if(problems.length){status(problems[0]!,true);return false}if(sameTemplate(value,next))return true;setHistory(h=>recordEdit(h,value,next));expected.current=next;onChange(next);status('');return true}
  function patch(id:string,changes:Partial<LabelElement>,allowUnlock=false){if(!valid)return;const old=value.elements.find(e=>e.id===id);if(!old||(old.locked&&!allowUnlock))return;commit({...value,elements:value.elements.map(e=>e.id===id?({...e,...changes} as LabelElement):e)})}
  function setValue(v:LabelValue){if(element)patch(element.id,{value:v} as Partial<LabelElement>)}
  function add(type:LabelElement['type']){if(!valid||readOnly)return;let id:string;do{id=type+'-'+Math.random().toString(36).slice(2,10)}while(value.elements.some(e=>e.id===id));const base={id,x:2,y:2,width:Math.min(60,value.width-4),height:Math.min(type==='barcode'?20:type==='line'?1:10,value.height-4)};const el:LabelElement=type==='text'?{...base,type,value:'New text',fontSize:4}:type==='barcode'?{...base,type,value:{path:'shipment.tracking'},symbology:'Code 128'}:{...base,type};if(commit({...value,elements:[...value.elements,el]}))setSelected(id)}
  function startDrag(event:PointerEvent<HTMLButtonElement>,el:LabelElement,mode:TransformMode='move'){
    if(event.button!==0)return;event.stopPropagation();setSelected(el.id);
    if(el.locked||readOnly||!paper.current||drag.current)return;
    const rect=paper.current.getBoundingClientRect();if(!rect.width||!rect.height)return;
    event.currentTarget.focus({preventScroll:true});event.currentTarget.setPointerCapture(event.pointerId);
    drag.current={id:el.id,pointer:event.pointerId,sx:event.clientX,sy:event.clientY,scaleX:value.width/rect.width,scaleY:value.height/rect.height,mode,template:value,next:value};
  }
  function moveDrag(event:PointerEvent<HTMLButtonElement>){const d=drag.current;if(!d||d.pointer!==event.pointerId||readOnly)return;
    d.next=transformElement(d.template,d.id,d.mode,(event.clientX-d.sx)*d.scaleX,(event.clientY-d.sy)*d.scaleY,snapEnabled&&!event.altKey?gridSize:0);setDraft(d.next);
  }
  function endDrag(event:PointerEvent<HTMLButtonElement>,cancel=false){const d=drag.current;if(!d||d.pointer!==event.pointerId)return;drag.current=null;setDraft(null);if(!cancel&&sameTemplate(value,d.template))commit(d.next)}
  function restore(direction:'undo'|'redo'){if(readOnly||drag.current)return;const result=direction==='undo'?undoEdit(history,value):redoEdit(history,value);if(!result)return;setHistory(result.history);expected.current=result.value;onChange(result.value);status('')}
  function duplicate(){if(!element||locked)return;let id:string;do{id=element.type+'-'+Math.random().toString(36).slice(2,10)}while(value.elements.some(e=>e.id===id));const next=duplicateElement(value,element.id,id);if(next!==value&&commit(next))setSelected(id)}
  function remove(){if(!element||locked)return;if(commit({...value,elements:value.elements.filter(e=>e.id!==element.id)}))setSelected(null)}
  function onShortcut(e:KeyboardEvent<HTMLDivElement>){
    const target=e.target;if(target instanceof HTMLElement&&(target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')))return;
    if(e.key==='Escape'){drag.current=null;setDraft(null);setSelected(null);return}if(readOnly||drag.current)return;
    const mod=e.ctrlKey||e.metaKey;const key=e.key.toLowerCase();
    if(mod&&key==='z'){e.preventDefault();restore(e.shiftKey?'redo':'undo');return}if(mod&&key==='y'){e.preventDefault();restore('redo');return}
    if(!element||locked)return;if(mod&&key==='d'){e.preventDefault();duplicate();return}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();return}
    if(!mod&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const step=e.shiftKey?10:1;commit(transformElement(value,element.id,'move',e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0))}
  }
  function loadPreset(){try{if(!chosenPreset||readOnly||draft)return;const next=defineTemplate(createPresetTemplate(chosenPreset.id,presets));if(commit(next)){setSelected(null);status('Preview template loaded. Undo restores the previous template.')}}catch(e){status(messageOf(e),true)}}
  async function importFile(f:File){try{if(f.size>1_000_000)throw Error('Template exceeds 1 MB');const next=defineTemplate(JSON.parse(await f.text()));if(commit(next)){setSelected(null);status('Template imported.')}}catch(e){status(messageOf(e),true)}}
  async function exportPreview(){setExporting(true);try{const blob=await exportLabelPreview(value,data,format,dpi);download(`label-preview.${format}`,blob,blob.type);status(`${format.toUpperCase()} preview exported.`)}catch(e){status(messageOf(e),true)}finally{setExporting(false)}}
  function applyData(){try{const next:unknown=JSON.parse(dataDraft);if(!next||typeof next!=='object'||Array.isArray(next))throw Error('Expected a JSON object');if(onSampleDataChange)onSampleDataChange(next);else if(sampleData===undefined)setLocalData(next);status('Sample data applied.')}catch(e){status(messageOf(e),true)}}
  const dataEditable=!readOnly&&(sampleData===undefined||!!onSampleDataChange);
  return <div className={cn('os-editor',dark&&'os-dark',className)} onKeyDown={onShortcut} tabIndex={0} aria-label="Shipping label editor">
    <header className="os-toolbar"><div className="os-brand"><svg className="os-logo" aria-hidden="true" viewBox="0 0 100 100"><path d="M65 12H30Q14 12 14 28V72Q14 88 30 88H70Q86 88 86 72V55" stroke="currentColor" strokeWidth="11" fill="none" strokeLinecap="round"/><g fill="currentColor"><rect x="30" y="33" width="7" height="36" rx="2"/><rect x="43" y="33" width="13" height="36" rx="2"/><rect x="62" y="33" width="7" height="36" rx="2"/></g></svg><div><h1>Label Studio</h1><p>OpenCarriers / Templates</p></div></div><div className="os-actions"><Badge>Preview mode</Badge>{toolbarActions}<Button variant="ghost" disabled={readOnly||!history.past.length||!!draft} onClick={()=>restore('undo')} title="Ctrl/Cmd+Z">↶ Undo</Button><Button variant="ghost" disabled={readOnly||!history.future.length||!!draft} onClick={()=>restore('redo')} title="Ctrl/Cmd+Shift+Z">↷ Redo</Button><Button variant="outline" onClick={()=>file.current?.click()} disabled={readOnly}>Import JSON</Button><Button variant="outline" disabled={!valid} onClick={()=>onExport?onExport(value):download('label-template.json',JSON.stringify(value,null,2),'application/json')}>Export JSON</Button><Button variant="ghost" aria-label="Toggle dark mode" onClick={()=>setDark(v=>!v)}>{dark?'☀':'◐'}</Button><Select aria-label="Export format" className="os-export-select" value={format} onChange={e=>setFormat(e.target.value as ExportFormat)}>{(['pdf','png','svg','zpl'] as const).map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</Select><Select aria-label="Export DPI" className="os-export-select" value={dpi} onChange={e=>setDpi(Number(e.target.value) as ExportDpi)}><option value={203}>203 dpi</option><option value={300}>300 dpi</option></Select><Button disabled={!valid||exporting||!!draft} onClick={()=>void exportPreview()}>{exporting?'Exporting…':'Export preview'}</Button><input ref={file} hidden type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void importFile(f)}}/></div></header>
    {!valid?<div role="alert" className="os-alert">Invalid template: {issues.join('; ')}</div>:<div className="os-workspace">
      <aside className="os-sidebar">{presets.length>0&&<Section title="Carrier template library"><Field label="Choose a template"><Select value={chosenPreset?.id??''} disabled={readOnly||!!draft} onChange={e=>setPresetId(e.target.value)}><option value="">Select carrier template…</option>{presetCarriers.map(carrier=><optgroup key={carrier} label={({ 'australia-post':'Australia Post',parcelpoint:'ParcelPoint',seko:'SEKO' } as Record<string,string>)[carrier]??carrier}>{presets.filter(p=>p.carrier===carrier).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</Select></Field>{chosenPreset&&<><p className="os-muted">{chosenPreset.reference==='published-layout'?'Based on published layout examples; not an approved reproduction.':chosenPreset.reference==='workflow-only'?'Illustrative layout; exact carrier label specification not verified.':'Generic editable label.'} {chosenPreset.template.width} × {chosenPreset.template.height} mm.</p>{/^https:\/\//.test(chosenPreset.sourceUrl)&&<a href={chosenPreset.sourceUrl} target="_blank" rel="noreferrer noopener" className="os-muted">View reference ↗</a>}</>}<Button variant="outline" disabled={!chosenPreset||readOnly||!!draft} onClick={loadPreset}>Load template</Button><p className="os-muted">Replaces the current layout. Undo to restore. Sample data is preserved.</p></Section>}<Section title="Template"><Field label="Name"><CommitInput value={value.name} disabled={readOnly} onCommit={name=>commit({...value,name})}/></Field><Field label="Version"><CommitInput value={value.version} disabled={readOnly} onCommit={version=>commit({...value,version})}/></Field><div className="os-pair">{(['width','height'] as const).map(key=><Field key={key} label={`${key==='width'?'Width':'Height'} (mm)`}><CommitInput type="number" value={value[key]} disabled={readOnly} onCommit={v=>commit({...value,[key]:v.trim()?Number(v):NaN})}/></Field>)}</div></Section>
      <Section title="Add element"><div className="os-pair">{(['text','barcode','rectangle','line'] as const).map((type,i)=><Button key={type} variant="outline" disabled={readOnly} onClick={()=>add(type)}><span aria-hidden="true">{['T','▥','□','―'][i]}</span> {type}</Button>)}</div></Section>
      <Section title="Layers"><div className="os-layer-tools"><Button size="sm" variant="outline" disabled={!element||locked} onClick={()=>element&&commit(reorderElement(value,element.id,1))}>↑ Forward</Button><Button size="sm" variant="outline" disabled={!element||locked} onClick={()=>element&&commit(reorderElement(value,element.id,-1))}>↓ Back</Button></div><div className="os-layers">{[...value.elements].reverse().map(el=><Button key={el.id} variant="ghost" className={cn('os-layer',selected===el.id&&'os-selected')} aria-pressed={selected===el.id} onClick={()=>setSelected(el.id)}><span aria-hidden="true">{el.type==='text'?'T':el.type==='barcode'?'▥':el.type==='rectangle'?'□':'―'}</span><span>{el.id}</span>{el.locked&&<span aria-label="Locked">🔒</span>}</Button>)}</div></Section></aside>
      <main className="os-stage"><div className="os-stage-head"><div><strong>{value.name}</strong><p>{value.width} × {value.height} mm · {value.elements.length} elements</p></div><Badge>{value.version}</Badge></div>
      <div className="os-canvas-tools"><label className="os-check"><input type="checkbox" checked={snapEnabled} onChange={e=>setSnapEnabled(e.target.checked)}/> Snap</label><label className="os-check"><input type="checkbox" checked={showGrid} onChange={e=>setShowGrid(e.target.checked)}/> Grid</label><label className="os-tool-label">Step <Select aria-label="Grid spacing" value={gridSize} onChange={e=>setGridSize(Number(e.target.value))}>{[1,2,5].map(n=><option key={n} value={n}>{n} mm</option>)}</Select></label><label className="os-tool-label os-zoom">Zoom <Select aria-label="Canvas zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}><option value={0}>Fit width</option>{[50,75,100,125,150,200].map(n=><option key={n} value={n}>{n}%</option>)}</Select></label></div>
      <div className="os-paper-wrap" onPointerDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><div className="os-paper" ref={paper} style={{aspectRatio:`${value.width}/${value.height}`,width:zoom?`${value.width*4*zoom/100}px`:`min(100%, ${value.width*4}px)`,maxWidth:zoom?'none':'100%'}}>
      {svg&&<img alt="Shipping label preview, not for operational use" draggable={false} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}/>}
      {showGrid&&<div className="os-grid-overlay" style={{backgroundSize:`${gridSize/value.width*100}% ${gridSize/value.height*100}%`}}/>}
      <div className="os-handles">{view.elements.map(el=><button key={el.id} type="button" className={cn('os-hit',el.id===selected&&'os-hit-selected',el.locked&&'os-hit-locked')} aria-label={`Select ${el.id}`} aria-pressed={selected===el.id} style={{left:`${el.x/value.width*100}%`,top:`${el.y/value.height*100}%`,width:`${el.width/value.width*100}%`,height:`${el.height/value.height*100}%`}} onClick={()=>setSelected(el.id)} onPointerDown={e=>startDrag(e,el)} onPointerMove={moveDrag} onPointerUp={e=>endDrag(e)} onPointerCancel={e=>endDrag(e,true)} onLostPointerCapture={e=>endDrag(e,true)}/>)}
      {element&&!locked&&<div className="os-selection-frame" style={{left:`${element.x/value.width*100}%`,top:`${element.y/value.height*100}%`,width:`${element.width/value.width*100}%`,height:`${element.height/value.height*100}%`}}>{handles.map(handle=><button key={handle} type="button" className={`os-resize os-resize-${handle}`} aria-label={`Resize ${element.id} ${handle}`} onPointerDown={e=>startDrag(e,element,handle)} onPointerMove={moveDrag} onPointerUp={e=>endDrag(e)} onPointerCancel={e=>endDrag(e,true)} onLostPointerCapture={e=>endDrag(e,true)}/>)}</div>}</div></div></div>
      <div className="os-canvas-footer"><span>{element?`${element.x.toFixed(1)}, ${element.y.toFixed(1)} mm · ${element.width.toFixed(1)} × ${element.height.toFixed(1)} mm`:'Select an element to edit'}</span><span>{snapEnabled?`Snap ${gridSize} mm`:'Free positioning'}</span></div><p className="os-stage-note">Drag to move · Handles to resize · Alt for free positioning · Arrow keys to nudge</p>{previewError&&<p role="alert" className="os-alert">{previewError}</p>}<p className={cn('os-status',error&&'os-alert')} role="status">{notice}</p></main>
      <aside className="os-inspector"><Section title="Properties">{!element?<p className="os-muted">Select an element to edit its properties.</p>:<><div className="os-element-title"><strong>{element.id}</strong><Badge>{element.type}</Badge></div><div className="os-pair">{numberKeys.map(key=><Field key={`${element.id}-${key}`} label={`${key} (mm)`}><CommitInput type="number" value={element[key]} disabled={locked} onCommit={v=>patch(element.id,{[key]:v.trim()?Number(v):NaN})}/></Field>)}</div>
      {(element.type==='text'||element.type==='barcode')&&<><Field label="Value source"><Select disabled={locked} value={typeof element.value==='string'?'literal':'binding'} onChange={e=>setValue(e.target.value==='binding'?{path:'recipient.name'}:'New text')}><option value="literal">Static text</option><option value="binding">Data binding</option></Select></Field><Field label={typeof element.value==='string'?'Text / value':'Binding path'}><CommitText key={`${element.id}-value`} disabled={locked} value={typeof element.value==='string'?element.value:element.value.path} onCommit={v=>setValue(typeof element.value==='string'?v:{...element.value,path:v})}/></Field></>}
      {element.type==='text'&&<><Field label="Font size (mm)"><CommitInput type="number" value={element.fontSize} disabled={locked} onCommit={v=>patch(element.id,{fontSize:v.trim()?Number(v):NaN})}/></Field><label className="os-check"><input type="checkbox" checked={!!element.bold} disabled={locked} onChange={e=>patch(element.id,{bold:e.target.checked})}/> Bold</label></>}
      {element.type==='barcode'&&<Field label="Barcode symbology"><Select value={element.symbology} disabled={locked} onChange={e=>patch(element.id,{symbology:e.target.value})}>{[...new Set(['Code 128','GS1-128','GS1 Data Matrix','QR Code',element.symbology])].map(s=><option key={s} value={s}>{s}</option>)}</Select></Field>}
      <label className="os-check"><input type="checkbox" checked={!!element.locked} disabled={readOnly} onChange={e=>patch(element.id,{locked:e.target.checked},true)}/> Lock element (editor only)</label><div className="os-pair"><Button variant="outline" disabled={locked} onClick={duplicate}>Duplicate</Button><Button variant="destructive" disabled={locked} onClick={remove}>Delete</Button></div></>}</Section>
      <Section title="Sample data"><label className="os-field" htmlFor={groupId}>JSON bindings</label><Textarea id={groupId} className="os-code" spellCheck={false} rows={9} disabled={!dataEditable} value={dataDraft} onChange={e=>setDataDraft(e.target.value)}/><Button variant="outline" disabled={!dataEditable} onClick={applyData}>Apply sample data</Button><p className="os-muted">Use paths such as recipient.name. Sample data is not included in exported templates.</p></Section></aside>
    </div>}
    <footer className="os-footer">Preview only · Code 128 demo encoding; GS1 and other unsupported formats remain placeholders · Not approved for shipping.</footer>
  </div>
}
