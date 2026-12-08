import { ShippingError, defineProvider, withFacade } from '@opencarriers/core';
import type { Address, ContactAddress, Parcel, CreateShipmentRequest, RateRequest, Rate, Shipment, ResourceRef, DeliveryStatus, TrackingResult, TrackingEvent, BatchResult, CallOptions, Money } from '@opencarriers/core';
import { AustraliaPostV1Client, obj, list, str, required } from './client.js';
import type { JsonObject } from './client.js';
import type { AustraliaPostConfig } from '../../config.js';
import { createLabelCapability } from './labels.js';
import type { AustraliaPostLabelMetadata } from './labels.js';
import type { PreparedLabels } from '@opencarriers/core';
function invalid(message:string):never {throw new ShippingError('INVALID_REQUEST',message);}
function address(a:Address, full:boolean):JsonObject {
  if(a.countryCode.toUpperCase()!=='AU') invalid('Standardized v1 adapter currently supports Australian domestic addresses only; use native client for international shipments');
  if(!a.locality.trim()||!a.region||!['ACT','NSW','NT','QLD','SA','TAS','VIC','WA'].includes(a.region.toUpperCase())||!a.postalCode||!/^\d{4}$/.test(a.postalCode)) invalid('Australian suburb, state and four-digit postcode are required');
  if(full&&(!a.lines?.length||a.lines.length>3||a.lines.some(l=>!l.trim()))) invalid('One to three address lines are required');
  const c=a as ContactAddress;
  if(full&&!c.name?.trim()) invalid('Contact name is required');
  return {suburb:a.locality,state:a.region.toUpperCase(),postcode:a.postalCode,...(full?{name:c.name,lines:a.lines,business_name:c.company,phone:c.phone,email:c.email}:{})};
}
function positive(v:number):number {if(!Number.isFinite(v)||v<=0) invalid('Measurements must be finite and positive');return v;}
export interface AustraliaPostParcel extends Parcel {readonly packagingType?:string;readonly allowPartialDelivery?:boolean;readonly authorityToLeave?:boolean;}
export interface AustraliaPostShipmentRequest extends CreateShipmentRequest {readonly parcels:readonly AustraliaPostParcel[];}
export interface AustraliaPostRateRequest extends RateRequest {readonly parcels:readonly AustraliaPostParcel[];}
export interface StarTrackParcel extends AustraliaPostParcel {readonly packagingType: string}
export interface StarTrackShipmentRequest extends CreateShipmentRequest {readonly parcels:readonly StarTrackParcel[];}
function item(p:Parcel, serviceId:string, startrack:boolean):JsonObject {
  const weight=positive(p.weight.value)*({g:0.001,kg:1,oz:0.028349523125,lb:0.45359237}[p.weight.unit]);
  const d=p.dimensions;const factor=d?({mm:0.1,cm:1,m:100,in:2.54}[d.unit]):1;
  // Round upward to the carrier precision, avoiding under-declaration.
  const up=(v:number,n:number)=>Math.ceil(v*n-1e-10)/n || 1/n;
  const packagingType=(p as Partial<StarTrackParcel>).packagingType;
  if(startrack&&(!packagingType||!(/^[A-Z0-9]{1,3}$/).test(packagingType)))invalid('StarTrack requires a valid packaging type per item');
  return {product_id:serviceId,...(packagingType?{packaging_type:packagingType}:{}),...(startrack?{authority_to_leave:(p as AustraliaPostParcel).authorityToLeave??false,allow_partial_delivery:(p as AustraliaPostParcel).allowPartialDelivery??true}:{}),weight:up(weight,1000),item_reference:p.reference,item_description:p.description,...(d?{length:up(positive(d.length)*factor,10),width:up(positive(d.width)*factor,10),height:up(positive(d.height)*factor,10)}:{})};
}
function payload(input:RateRequest|CreateShipmentRequest,full:boolean,startrack:boolean):JsonObject {
  if(!input.serviceId?.trim()) invalid('Select an account product/service ID; automatic service discovery is not yet normalized');
  if(!input.parcels.length||input.parcels.length>20) invalid('One to twenty parcels are supported by this domestic adapter');
  return {shipments:[{from:address(input.from,full),to:address(input.to,full),items:input.parcels.map(p=>item(p,input.serviceId!,startrack)),...(full?{shipment_reference:(input as CreateShipmentRequest).reference}:{})}]};
}
function money(value:unknown):Money|undefined {const amount=typeof value==='number'&&Number.isFinite(value)?String(value):str(value);return amount!==undefined&&/^\d+(\.\d+)?$/.test(amount)?{amount,currency:'AUD'}:undefined;}
function status(value:string|undefined):DeliveryStatus {
  switch(value?.toLowerCase().trim()) {
    case 'delivered':case 'delivered in full':case 'item delivered':return 'delivered';
    case 'in transit':return 'in_transit';case 'out for delivery':case 'on board for delivery':return 'out_for_delivery';
    case 'awaiting collection':return 'awaiting_collection';case 'partially delivered':return 'partially_delivered';
    case 'returned to sender':return 'returned';case 'returning to sender':return 'returning';
    case 'created':case 'initiated':case 'sealed':return 'not_started';case 'cannot be delivered':case 'article damaged':return 'exception';default:return 'unknown';
  }
}
export function createAustraliaPostV1(config:AustraliaPostConfig) {
  const client=new AustraliaPostV1Client(config);
  const startrack=config.credentials.accountNumber.length===8;
  const network=startrack?'startrack':'australia-post';
  if(config.network&&config.network!==network)invalid('Account number does not match requested network');
  const ref=(id:string):ResourceRef=>({id,providerId:'australia-post',apiFamily:'shipping',apiVersion:'v1',accountScope:client.accountScope});
  function check(r:ResourceRef){if(r.providerId!=='australia-post'||r.apiFamily!=='shipping'||r.apiVersion!=='v1'||r.accountScope!==client.accountScope)throw new ShippingError('RESOURCE_VERSION_MISMATCH','Resource belongs to a different carrier, version or account');if(!r.id.trim())invalid('Resource ID is required');}
  function shipment(raw:unknown):Shipment {const s=obj(raw);const reference=str(s.shipment_reference);const summary=s.shipment_summary?obj(s.shipment_summary):{};const providerStatus=str(summary.status)??str(s.status);const total=money(summary.total_cost);return {ref:ref(required(s.shipment_id)),...(reference?{reference}:{}),...(providerStatus?{providerStatus}:{}),...(total?{total}:{}),parcels:list(s.items).map(x=>{const p=obj(x);const id=str(p.item_id);const d=p.tracking_details?obj(p.tracking_details):{};return {...(id?{id}:{}),identifiers:['article_id','consignment_id','barcode_id'].flatMap(type=>{const value=str(d[type]);return value?[{type,value}]:[];})};})};}
  async function trackBatch(ids:readonly string[],options?:CallOptions):Promise<BatchResult<TrackingResult>> {
    if(!ids.length||ids.length>10||ids.some(id=>!id.trim()||id.includes(','))||new Set(ids).size!==ids.length)invalid('Provide one to ten distinct tracking IDs from a single carrier network');
    const raw=obj(await client.trackItems(ids,options));const rows=list(raw.tracking_results).map(obj);
    return ids.map(id=>{const row=rows.find(r=>r.tracking_id===id);if(!row)return {id,ok:false,error:{code:'MISSING_RESULT',message:'Carrier omitted requested tracking ID'}};
      if(Array.isArray(row.errors)&&row.errors.length){const e=obj(row.errors[0]);return {id,ok:false,error:{code:str(e.code)??'PROVIDER_ERROR',message:str(e.name)??'Tracking failed'}};}
      const consignment=row.consignment?obj(row.consignment):{};const events:TrackingEvent[]=[];const itemStatuses:string[]=[];
      const add=(node:JsonObject)=>{const articleId=str(node.article_id);const s=str(node.status);if(s)itemStatuses.push(s);for(const value of Array.isArray(node.events)?node.events:[]){const e=obj(value);const description=required(e.description);const occurredAt=str(e.date);const location=str(e.location);events.push({description,...(occurredAt?{occurredAt}:{}),...(location?{location}:{}),...(articleId?{articleId}:{})});}};
      add(consignment);for(const x of Array.isArray(row.trackable_items)?row.trackable_items:[]){const node=obj(x);add(node);for(const y of Array.isArray(node.items)?node.items:[])add(obj(y));}
      const providerStatus=str(row.status)??str(consignment.status)??(new Set(itemStatuses).size===1?itemStatuses[0]:undefined);
      return {id,ok:true,data:{trackingId:id,status:status(providerStatus),...(providerStatus?{providerStatus}:{}),events}};
    });
  }
  async function createAndDecode<T>(body: JsonObject, decode: (raw: JsonObject) => T, options?: CallOptions): Promise<T> {
    const response = await client.createShipments(body, options);
    let resourceId: string | undefined;
    try {
      const rows = list(obj(response).shipments);
      if (rows.length !== 1) throw new ShippingError('INVALID_RESPONSE', 'Expected exactly one created shipment');
      const raw = obj(rows[0]);
      resourceId = str(raw.shipment_id);
      return decode(raw);
    } catch (error) {
      const context = {providerId: 'australia-post', apiVersion: 'v1', outcomeUnknown: true, ...(resourceId ? {resourceId} : {})};
      if (error instanceof ShippingError) throw new ShippingError(error.code, error.message, {...error.context, ...context});
      throw new ShippingError('INVALID_RESPONSE', 'Shipment may exist but the response could not be decoded', context);
    }
  }
  const capabilities={
    labels:createLabelCapability(client,ref,check),
    customLabels:{async prepare(input:AustraliaPostShipmentRequest,options?:CallOptions):Promise<PreparedLabels<AustraliaPostLabelMetadata>>{
      const request=structuredClone(input);const body=payload(request,true,startrack);const native=obj(list(body.shipments)[0]);native.generate_label_metadata=true;
      return createAndDecode(body, raw => {
        const created = shipment(raw);
        // Persist this response: the carrier does not return label_metadata from Get Shipment.
        const metadata=list(raw.items).map(x=>{const p=obj(x);const data=obj(p.label_metadata);return {parcelId:required(p.item_id),data:{...data,article_id:required(data.article_id),consignment_id:required(data.consignment_id),barcode_id:required(data.barcode_id)} as AustraliaPostLabelMetadata};});
        if(metadata.length!==request.parcels.length)throw new ShippingError('INVALID_RESPONSE','Missing parcel label metadata');
        return {shipment:created,request,metadata};
      }, options);
    }},
    shipments:{
      async create(input:AustraliaPostShipmentRequest,options?:CallOptions):Promise<Shipment>{
        return createAndDecode(payload(input,true,startrack), shipment, options);
      },
      async get(r:ResourceRef,options?:CallOptions):Promise<Shipment>{check(r);const rows=list(obj(await client.getShipments([r.id],options)).shipments);const match=rows.find(x=>obj(x).shipment_id===r.id);if(!match)throw new ShippingError('NOT_FOUND','Shipment not returned');return shipment(match);},
      async cancel(r:ResourceRef,options?:CallOptions):Promise<void>{check(r);await client.deleteShipment(r.id,options);}
    },
    rates:{async quote(input:AustraliaPostRateRequest,options?:CallOptions):Promise<readonly Rate[]>{const rows=list(obj(await client.getShipmentPrice(payload(input,false,startrack),options)).shipments);if(rows.length!==1)throw new ShippingError('INVALID_RESPONSE','Expected one shipment quote');const summary=obj(obj(rows[0]).shipment_summary);const total=money(summary.total_cost);if(!total)throw new ShippingError('INVALID_RESPONSE','Missing shipment price');const tax=money(summary.total_gst);return [{providerId:'australia-post',serviceId:input.serviceId!,total,...(tax?{tax}:{})}];}},
    tracking:{trackBatch,async track(id:string,options?:CallOptions):Promise<TrackingResult>{const result=(await trackBatch([id],options))[0]!;if(!result.ok)throw new ShippingError('PROVIDER_ERROR','Tracking failed',{providerCode:result.error.code});return result.data;}}
  };
  return withFacade({...defineProvider({id:'australia-post',name:'Australia Post',capabilities,extensions:{client}}),network,apiFamily:'shipping' as const,apiVersion:'v1' as const,extensions:Object.freeze({client})},{
    createShipment: capabilities.shipments.create,
    getShipment: capabilities.shipments.get,
    cancelShipment: capabilities.shipments.cancel,
    getRates: capabilities.rates.quote,
    trackShipment: capabilities.tracking.track,
    trackShipments: capabilities.tracking.trackBatch,
    createLabels: capabilities.labels.create,
    getLabel: capabilities.labels.get,
    prepareCustomLabels: capabilities.customLabels.prepare
  });
}
