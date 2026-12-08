import {generateLabel,barcodePreviewEngine} from '@opencarriers/labels';
import type {LabelTemplate} from '@opencarriers/labels';
export type ExportFormat='svg'|'png'|'pdf'|'zpl';
export type ExportDpi=203|300;
export async function rasterizeLabel(svg:string,width:number,height:number,dpi:ExportDpi):Promise<HTMLCanvasElement>{
  const canvas=document.createElement('canvas');canvas.width=Math.round(width/25.4*dpi);canvas.height=Math.round(height/25.4*dpi);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const image=new Image();image.src=url;await image.decode();ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas}finally{URL.revokeObjectURL(url)}
}
export function monochrome(rgba:Uint8ClampedArray,width:number,height:number){
  if(rgba.length!==width*height*4)throw Error('Invalid bitmap');const rowBytes=Math.ceil(width/8),bytes=new Uint8Array(rowBytes*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;const gray=.299*rgba[i]!+.587*rgba[i+1]!+.114*rgba[i+2]!;if(gray<190&&rgba[i+3]!>127)bytes[y*rowBytes+(x>>3)]!|=128>>(x%8)}
  return {bytes,rowBytes};
}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
export function bitmapToZpl(bytes:Uint8Array,rowBytes:number,width:number,height:number):string{
  if(bytes.length!==rowBytes*height||rowBytes!==Math.ceil(width/8))throw Error('Invalid bitmap geometry');
  return `^XA\n^PW${width}\n^LL${height}\n^FO0,0^GFA,${bytes.length},${bytes.length},${rowBytes},${hex(bytes)}^FS\n^XZ\n`;
}
/** One-page monochrome raster PDF, exact physical page size. ASCIIHex keeps byte offsets deterministic. */
export function bitmapToPdf(bytes:Uint8Array,pixelWidth:number,pixelHeight:number,widthMm:number,heightMm:number):string{
  if(bytes.length!==Math.ceil(pixelWidth/8)*pixelHeight)throw Error('Invalid bitmap geometry');
  const w=(widthMm*72/25.4).toFixed(5),h=(heightMm*72/25.4).toFixed(5);const image=hex(bytes)+'>',draw=`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q\n`;
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,`<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceGray /BitsPerComponent 1 /Decode [1 0] /Filter /ASCIIHexDecode /Length ${image.length} >>\nstream\n${image}\nendstream`,`<< /Length ${draw.length} >>\nstream\n${draw}endstream`];
  let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`});const start=pdf.length;pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>`${String(n).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;return pdf;
}
export async function exportLabelPreview(template:LabelTemplate,data:unknown,format:ExportFormat,dpi:ExportDpi=300):Promise<Blob>{
 const svg=await generateLabel(template,data,barcodePreviewEngine);if(format==='svg')return new Blob([svg],{type:'image/svg+xml'});
 const canvas=await rasterizeLabel(svg,template.width,template.height,dpi);
 if(format==='png')return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));
 const {width,height}=canvas;const ctx=canvas.getContext('2d')!;const {bytes,rowBytes}=monochrome(ctx.getImageData(0,0,width,height).data,width,height);
 return format==='zpl'?new Blob([bitmapToZpl(bytes,rowBytes,width,height)],{type:'text/plain'}):new Blob([bitmapToPdf(bytes,width,height,template.width,template.height)],{type:'application/pdf'});
}
