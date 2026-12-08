import { ShippingError } from '@opencarriers/core';
import type { CallOptions, CreateLabelsRequest, LabelJob, ResourceRef } from '@opencarriers/core';
import { obj, list, required } from './client.js';
import type { AustraliaPostV1Client } from './client.js';
export interface AustraliaPostLabelRequest extends CreateLabelsRequest {
  readonly format:'pdf'|'zpl';
  readonly groups:readonly {group:string;layout:string;branded:boolean;leftOffset?:number;topOffset?:number}[];
  readonly unlabelledOnly?:boolean;
}
export interface AustraliaPostLabelMetadata extends Record<string,unknown> {readonly article_id:string;readonly consignment_id:string;readonly barcode_id:string;readonly routing_barcode?:string;readonly qr_2d_barcode?:string}
export function createLabelCapability(client:AustraliaPostV1Client,ref:(id:string)=>ResourceRef,check:(r:ResourceRef)=>void){
  function decode(raw:unknown,format:'pdf'|'zpl',fallback:readonly ResourceRef[]):readonly LabelJob[]{
    return list(obj(raw).labels).map(x=>{const row=obj(x);const id=required(row.request_id);const shipmentRefs=Array.isArray(row.shipment_ids)?row.shipment_ids.map(v=>ref(required(v))):fallback;const base={ref:ref(id),format,shipmentRefs};
      switch(row.status){case 'PENDING':return {...base,status:'pending'};case 'ERROR':return {...base,status:'failed',reason:'Carrier reported label generation failure'};case 'AVAILABLE':{const url=required(row.url);let parsed:URL;try{parsed=new URL(url);}catch{throw new ShippingError('INVALID_RESPONSE','Invalid label URL');}if(parsed.protocol!=='https:'||parsed.username||parsed.password)throw new ShippingError('INVALID_RESPONSE','Label URL must use HTTPS without embedded credentials');return {...base,status:'completed',document:{format,source:'carrier',shipmentRefs,content:{type:'url',url}}};}default:throw new ShippingError('INVALID_RESPONSE','Unknown label generation status');}
    });
  }
  return Object.freeze({
    async create(input:AustraliaPostLabelRequest,options?:CallOptions):Promise<readonly LabelJob[]>{
      if(!['pdf','zpl'].includes(input.format)||!input.targets.length||!input.groups.length)throw new ShippingError('INVALID_REQUEST','Label format, targets and print groups are required');
      for(const t of input.targets){check(t.shipment);if(t.parcelIds&&(!t.parcelIds.length||t.parcelIds.some(id=>!id.trim())))throw new ShippingError('INVALID_REQUEST','Invalid parcel IDs');}
      // Known explicit parcel selections only. Full shipments are validated by the carrier.
      if(input.format==='zpl'&&input.targets.reduce((n,t)=>n+(t.parcelIds?.length??0),0)>50)throw new ShippingError('INVALID_REQUEST','ZPL requests support at most 50 parcels');
      const groups=input.groups.map(g=>({group:g.group,layout:g.layout,branded:g.branded,left_offset:g.leftOffset??0,top_offset:g.topOffset??0}));
      const body={wait_for_label_url:input.wait??false,unlabelled_articles_only:input.unlabelledOnly??false,preferences:[{type:'PRINT',format:input.format.toUpperCase(),groups}],shipments:input.targets.map(t=>({shipment_id:t.shipment.id,...(t.parcelIds?{items:t.parcelIds.map(item_id=>({item_id}))}:{})}))};
      const jobs=decode(await client.createLabels(body,options),input.format,input.targets.map(t=>t.shipment));if(!jobs.length)throw new ShippingError('INVALID_RESPONSE','No label jobs returned',{outcomeUnknown:true});return jobs;
    },
    async get(job:LabelJob,options?:CallOptions):Promise<LabelJob>{check(job.ref);for(const r of job.shipmentRefs)check(r);if(job.format!=='pdf'&&job.format!=='zpl')throw new ShippingError('INVALID_REQUEST','Unsupported label format');const jobs=decode(await client.getLabel(job.ref.id,options),job.format==='pdf'?'pdf':'zpl',job.shipmentRefs);const match=jobs.find(j=>j.ref.id===job.ref.id);if(!match)throw new ShippingError('INVALID_RESPONSE','Requested label job not returned');return match;}
  });
}
