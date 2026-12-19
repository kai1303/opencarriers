import { createVersionSelector, defineProvider, withFacade, ShippingError } from '@opencarriers/core';
import type { Address, ContactAddress, Parcel, RateRequest, Rate, CreateShipmentRequest, Shipment, ResourceRef, CallOptions, FetchTransport, TrackingResult, DeliveryStatus, ShippingLabel } from '@opencarriers/core';
export type InterparcelVersion = 'orders-v1' | 'orders-v2';
export interface InterparcelConfig {
  apiKey: string; accountId: string; version?: InterparcelVersion;
  /** Override only with an authorized HTTPS endpoint. No documented sandbox default. */
  baseUrl?: string; transport?: FetchTransport;
}
export interface InterparcelRate extends Rate { carrierName: string; serviceName: string; taxable?: boolean; }
export interface InterparcelShipment extends Shipment { trackingNumber: string; carrierTrackingNumbers?: readonly string[]; }
export interface InterparcelShipmentRequest extends CreateShipmentRequest {
  contents: string; declaredValue: number;
  pickup: {date:string; earliest:string; latest:string};
  /** Booking charges the selected payment method. Raw card data intentionally not supported. */
  payment: {method:'account'|'prepay'} | {method:'stored_card';cardId:number};
  idempotencyKey: string;
  transitCover?: boolean;
}
export type InterparcelLabel = {status:'pending'; shipment:ResourceRef; layout:'A4'|'6X4'} | {status:'completed'; document:ShippingLabel};
type Json = Record<string,unknown>;
const invalid=(m:string):never=>{throw new ShippingError('INVALID_REQUEST',m)};
const bad=(m:string):never=>{throw new ShippingError('INVALID_RESPONSE',m)};
function obj(x:unknown):Json {return x!==null&&typeof x==='object'&&!Array.isArray(x)?x as Json:bad('Expected Interparcel response object');}
function arr(x:unknown):unknown[]{return Array.isArray(x)?x:bad('Expected Interparcel response array');}
function str(x:unknown):string {return typeof x==='string'&&x.trim()?x:bad('Missing Interparcel response field');}
function inputString(x:string|undefined):string {return x?.trim()?x:invalid('Missing required Interparcel address or booking field');}
function money(x:unknown):string{if(typeof x==='number'&&Number.isFinite(x)&&x>=0)return String(x);return typeof x==='string'&&/^\d+(\.\d+)?$/.test(x)?x:bad('Invalid price');}
function address(a:Address){return {city:inputString(a.locality),postcode:inputString(a.postalCode),country:inputString(a.countryCode),...(a.region?{state:a.region}:{})};}
function contact(a:ContactAddress){if((a.lines?.length??0)>2)invalid('Interparcel supports up to two address lines');return {...address(a),name:inputString(a.name),add1:inputString(a.lines?.[0]),...(a.lines?.[1]?{add2:a.lines[1]}:{}),telephone:inputString(a.phone),...(a.company?{company:a.company}:{}),...(a.email?{email:a.email}:{})};}
function parcel(p:Parcel){const d=p.dimensions;if(!d)return invalid('Parcel dimensions required');const weight=p.weight.value*({g:.001,kg:1,oz:.028349523125,lb:.45359237}[p.weight.unit]);const f=({mm:.1,cm:1,m:100,in:2.54}[d.unit]);const dims=[d.length*f,d.width*f,d.height*f];if(![weight,...dims].every(v=>Number.isFinite(v)&&v>0))invalid('Positive parcel measurements required');return {weight,length:Math.ceil(dims[0]!),width:Math.ceil(dims[1]!),height:Math.ceil(dims[2]!)};}
function parcels(p:readonly Parcel[]){if(!p.length)invalid('At least one parcel required');return p.map(parcel);}
export class InterparcelClient {
  private readonly base: string; private readonly transport: FetchTransport;
  constructor(private readonly config:InterparcelConfig, readonly ordersVersion:'1'|'2') {const u=new URL(config.baseUrl??'https://api.interparcel.com');if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)invalid('HTTPS API base URL required');this.base=u.href.replace(/\/$/,'');this.transport=config.transport??fetch;if(!config.apiKey?.trim()||!config.accountId?.trim())invalid('API key and account ID required');}
  async request(path:string,version:'1'|'2'|'3',method:'GET'|'POST',body?:object,o?:CallOptions,accept='application/json'){
    if(!path.startsWith('/')||path.startsWith('//'))invalid('Relative API path required');
    const booksOrder = method === 'POST' && path === '/orders';
    let r:Response;
    try{r=await this.transport(new Request(this.base+path,{method,headers:{Accept:accept,'Content-Type':'application/json','X-Interparcel-Auth':this.config.apiKey,'X-Interparcel-API-Version':version},redirect:'error',...(body?{body:JSON.stringify(body)}:{}),...(o?.signal?{signal:o.signal}:{})}));}catch{throw new ShippingError(o?.signal?.aborted?'ABORTED':'NETWORK_ERROR','Interparcel request failed',{outcomeUnknown:booksOrder});}
    if(!r.ok){
      const code=r.status===401?'UNAUTHORIZED':r.status===403?'FORBIDDEN':r.status===404?'NOT_FOUND':r.status===429?'RATE_LIMITED':'PROVIDER_ERROR';
      const outcomeUnknown = booksOrder && (r.status === 408 || r.status >= 500);
      throw new ShippingError(code,'Interparcel HTTP error',{httpStatus:r.status,outcomeUnknown});
    }
    return r;
  }
  async json(path:string,version:'1'|'2'|'3',method:'GET'|'POST',body?:object,o?:CallOptions){const r=await this.request(path,version,method,body,o);let j:Json;try{j=obj(await r.json());}catch{return bad('Invalid Interparcel JSON');}if(j.status!==0&&j.status!==1)bad('Missing response status');if(j.status!==0)throw new ShippingError('PROVIDER_ERROR','Interparcel rejected request',{...(j.errorCode!==undefined?{providerCode:String(j.errorCode)}:{})});return j;}
}
function build(config:InterparcelConfig,profile:InterparcelVersion){
 const v=profile==='orders-v1'?'1':'2';const client=new InterparcelClient(config,v);const scope=JSON.stringify([config.accountId,config.baseUrl??'https://api.interparcel.com']);
 const ref=(id:string):ResourceRef=>({id,providerId:'interparcel',apiFamily:'orders',apiVersion:profile,accountScope:scope});
 function check(r:ResourceRef){if(r.providerId!=='interparcel'||r.apiFamily!=='orders'||r.apiVersion!==profile||r.accountScope!==scope)throw new ShippingError('RESOURCE_VERSION_MISMATCH','Wrong Interparcel resource scope');if(!/^\d+$/.test(r.id))invalid('Invalid Interparcel order ID');}
 async function getRates(input:RateRequest,o?:CallOptions):Promise<readonly InterparcelRate[]>{const j=await client.json('/quote','3','POST',{collection:address(input.from),delivery:address(input.to),parcels:parcels(input.parcels),...(input.serviceId?{filter:{services:[input.serviceId]}}:{})},o);return arr(j.services).map(x=>{const a=obj(x);return {providerId:'interparcel',serviceId:str(a.id),carrierName:str(a.carrier),serviceName:str(a.service),total:{amount:money(a.price),currency:str(a.currency)},...(typeof a.taxable==='boolean'?{taxable:a.taxable}:{})};});}
 async function createShipment(input:InterparcelShipmentRequest,o?:CallOptions):Promise<InterparcelShipment>{if(input.from.countryCode.toUpperCase()!=='AU'||input.to.countryCode.toUpperCase()!=='AU')invalid('Initial Interparcel booking adapter supports AU domestic shipments only');if(typeof input.idempotencyKey!=='string'||!input.idempotencyKey.trim()||input.idempotencyKey.length<8||input.idempotencyKey.length>100)invalid('Idempotency key (8–100 characters) required');if(!Number.isFinite(input.declaredValue)||input.declaredValue<0)invalid('Invalid declared value');if(!input.payment||!['account','prepay','stored_card'].includes(input.payment.method))invalid('Explicit supported payment method required');if(input.payment.method==='stored_card'&&(!Number.isSafeInteger(input.payment.cardId)||input.payment.cardId<=0))invalid('Invalid stored card ID');if(!/^\d{4}-\d{2}-\d{2}$/.test(input.pickup?.date)||![input.pickup.earliest,input.pickup.latest].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||input.pickup.earliest>=input.pickup.latest)invalid('Valid pickup window required');const payload={idempotencyKey:input.idempotencyKey,payment:input.payment.method==='stored_card'?{method:'stored_card',cardId:input.payment.cardId}:{method:input.payment.method},orders:[{reference:input.reference,collection:contact(input.from),delivery:contact(input.to),parcels:parcels(input.parcels),contents:inputString(input.contents),value:input.declaredValue,service:inputString(input.serviceId),pickup:input.pickup,transitCover:input.transitCover}]};try{const j=await client.json('/orders',v,'POST',payload,o);if(j.bookingStatus!=='accepted')bad('Booking acceptance not confirmed');const orders=arr(j.orders);if(orders.length!==1)bad('Unexpected booking result count');const a=obj(orders[0]);return {ref:ref(str(a.orderId)),trackingNumber:str(a.interparcelTrackingNumber),providerStatus:str(a.status),...(input.reference?{reference:input.reference}:{}),parcels:input.parcels.map(()=>({identifiers:[]}))};}catch(e){if(e instanceof ShippingError&&e.code==='INVALID_RESPONSE')throw new ShippingError(e.code,e.message,{outcomeUnknown:true});throw e;}}
 async function getShipment(r:ResourceRef,o?:CallOptions):Promise<InterparcelShipment>{check(r);const j=await client.json('/orders/'+encodeURIComponent(r.id),v,'GET',undefined,o);const a=obj(j.order);if(str(a.orderId)!==r.id)bad('Unexpected order identifier');const p=obj(a.price);return {ref:r,trackingNumber:str(a.interparcelTrackingNumber),providerStatus:str(a.status),...(typeof a.customerReference==='string'?{reference:a.customerReference}:{}),carrierTrackingNumbers:arr(a.carrierTrackingNumbers??[]).map(str),total:{amount:money(p.includingTax),currency:str(p.currency)},parcels:arr(a.parcels).map(()=>({identifiers:[]}))};}
 async function trackShipment(id:string,o?:CallOptions):Promise<TrackingResult>{if(!/^[A-Za-z0-9]{12}$/.test(id))invalid('Interparcel tracking number must contain 12 alphanumeric characters');const j=await client.json('/tracking/'+encodeURIComponent(id),'1','GET',undefined,o);const s=str(j.currentStatus);const statuses:Record<string,DeliveryStatus>={D:'delivered',O:'out_for_delivery',T:'in_transit',B:'not_started'};return {trackingId:id,status:statuses[s]??'unknown',providerStatus:s,events:arr(j.events).map(x=>{const e=obj(x);return {description:str(e.event),...(typeof e.location==='string'?{location:e.location}:{}),...(typeof e.date==='string'&&typeof e.time==='string'?{occurredAt:e.date+'T'+e.time.replace('.',':')}:{} )};})};}
 async function getLabel(r:ResourceRef,layout:'A4'|'6X4'='A4',o?:CallOptions):Promise<InterparcelLabel>{check(r);if(layout!=='A4'&&layout!=='6X4')invalid('Invalid label layout');const response=await client.request('/orders/'+encodeURIComponent(r.id)+'/label?format='+layout,'1','GET',undefined,o,'application/pdf');if(response.status===202){const j=obj(await response.json());if(j.status!==0||j.labelStatus!=='pending')bad('Invalid pending label response');return {status:'pending',shipment:r,layout};}if(!response.headers.get('content-type')?.toLowerCase().startsWith('application/pdf'))bad('Expected PDF label');const bytes=new Uint8Array(await response.arrayBuffer());if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')bad('Invalid PDF label');return {status:'completed',document:{format:'pdf',source:'carrier',content:{type:'binary',data:bytes},shipmentRefs:[r]}};}
 const capabilities={rates:{quote:getRates},shipments:{create:createShipment,get:getShipment},tracking:{track:trackShipment},labels:{get:getLabel}};
 return withFacade({...defineProvider({id:'interparcel',name:'Interparcel',capabilities,extensions:{client}}),apiVersion:profile,apiVersions:Object.freeze({quote:'3',orders:v,tracking:'1',labels:'1'}),extensions:Object.freeze({client})},{getRates,createShipment,getShipment,trackShipment,getLabel});
}
export function createInterparcel(config:InterparcelConfig){const c={...config};const selector=createVersionSelector({'orders-v1':()=>build(c,'orders-v1'),'orders-v2':()=>build(c,'orders-v2')},c.version??'orders-v2');return Object.freeze({...selector.default(),version:selector.version,defaultVersion:selector.defaultVersion,supportedVersions:selector.supportedVersions});}
