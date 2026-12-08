import {createVersionSelector,defineProvider,withFacade,ShippingError} from '@opencarriers/core';
import type {CallOptions,FetchTransport,TrackingResult,TrackingEvent,DeliveryStatus} from '@opencarriers/core';
import {CarrierHttp,required,invalid,segment,object,array,text,bad} from '@opencarriers/carrier-http';
export interface PostNLConfig {apiKey:string;accountId:string;environment?:'test'|'production';version?:'shipping-status-v2';baseUrl?:string;transport?:FetchTransport;}
export interface PostNLTrackingOptions extends CallOptions {detail?:boolean;maxDays?:number;}
function status(code:string):DeliveryStatus {
 switch(code.replace(/^0+(?=\d)/,'')){
 case '1':case '13':case '14':return 'not_started';
 case '2':case '3':case '5':case '6':case '9':case '20':case '21':return 'in_transit';
 case '7':return 'out_for_delivery';
 case '8':case '4':case '15':case '16':case '17':case '18':case '19':return 'exception';
 case '11':case '22':return 'delivered';case '12':return 'awaiting_collection';default:return 'unknown';
 }
}
/** Normalize the documented v2 envelope; never infer a delivery from a warning or a foreign barcode. */
export function normalizePostNLTracking(id:string,raw:unknown):TrackingResult {
 const data=object(raw), envelope=data.CompleteStatus??data.CurrentStatus;
 if(!envelope){if(Array.isArray(data.Warnings)&&data.Warnings.length)throw new ShippingError('INVALID_RESPONSE','PostNL returned warnings without a shipment');return bad('PostNL shipment status missing');}
 const shipment=object(object(envelope).Shipment);
 if(shipment.Barcode!==id) return bad('PostNL response barcode does not match request');
 const current=object(shipment.Status),code=text(current.StatusCode);
 const events:TrackingEvent[]=array(shipment.Event??[]).map(x=>{const e=object(x);return {description:text(e.Description),...(typeof e.Code==='string'?{providerCode:e.Code}:{}),...(typeof e.TimeStamp==='string'?{occurredAt:e.TimeStamp}:{}),...(typeof e.LocationCode==='string'?{location:e.LocationCode}:{})};});
 const old= array(shipment.OldStatus??[]).map(object);
 for(const e of [...old,current]){const event:TrackingEvent={description:text(e.StatusDescription),providerCode:text(e.StatusCode),...(typeof e.TimeStamp==='string'?{occurredAt:e.TimeStamp}:{})};if(!events.some(x=>x.description===event.description&&x.occurredAt===event.occurredAt))events.push(event);}
 // Status 11 can also mean available at a locker. Without authoritative event ordering, do not override the current status using historical scans.
 let delivery=status(code);
 if(delivery==='delivered'&&typeof current.TimeStamp==='string'){
  const contemporaneous=events.filter(e=>e.occurredAt===current.TimeStamp).map(e=>e.providerCode);
  if(contemporaneous.some(c=>c==='J23'||c==='Y26'))delivery='awaiting_collection';
  else if(contemporaneous.some(c=>c==='I06'||c==='I07'||c==='K91'))delivery='unknown';
 }
 return {trackingId:id,status:delivery,providerStatus:code,events};
}
function build(c:PostNLConfig){required(c.apiKey,'API key');required(c.accountId,'Account ID');if(c.environment&&!['test','production'].includes(c.environment))invalid('Invalid environment');const http=new CarrierHttp(c.baseUrl??(c.environment==='production'?'https://api.postnl.nl':'https://api-sandbox.postnl.nl'),c.transport);async function getTrackingDetails(id:string,o?:PostNLTrackingOptions){const q=new URLSearchParams({detail:String(o?.detail??false)});if(o?.maxDays!==undefined){if(!Number.isSafeInteger(o.maxDays)||o.maxDays<1)invalid('Positive maxDays required');q.set('maxDays',String(o.maxDays));}return object(await http.send('/shipment/v2/status/barcode/'+segment(id)+'?'+q,{method:'GET',headers:{apikey:c.apiKey,Accept:'application/json'}},o));}
 async function trackShipment(id:string,o?:PostNLTrackingOptions){return normalizePostNLTracking(id,await getTrackingDetails(id,o));}
 return withFacade({...defineProvider({id:'postnl',name:'PostNL',capabilities:{nativeTracking:{getTrackingDetails},tracking:{track:trackShipment}},extensions:{client:{getTrackingDetails}}}),apiVersion:'shipping-status-v2' as const},{getTrackingDetails,trackShipment});}
export function createPostNL(config:PostNLConfig){const c={...config};const s=createVersionSelector({'shipping-status-v2':()=>build(c)},c.version??'shipping-status-v2');return Object.freeze({...s.default(),version:s.version,defaultVersion:s.defaultVersion,supportedVersions:s.supportedVersions});}
