import {ShippingError, uncertainWrite} from '@opencarriers/core';
import type {CallOptions,FetchTransport,Parcel,Money,CustomsDeclaration,CreateShipmentRequest,ResourceRef} from '@opencarriers/core';
export type Json=Record<string,unknown>;
export const invalid=(message:string):never=>{throw new ShippingError('INVALID_REQUEST',message)};
export const bad=(message:string):never=>{throw new ShippingError('INVALID_RESPONSE',message)};
export function object(x:unknown):Json {return x!==null&&typeof x==='object'&&!Array.isArray(x)?x as Json:bad('Expected response object');}
export function array(x:unknown):unknown[]{return Array.isArray(x)?x:bad('Expected response array');}
export function text(x:unknown):string{return typeof x==='string'&&x.trim()?x:bad('Missing response string');}
export function required(x:string,name:string):string{if(typeof x!=='string'||!x.trim())invalid(`${name} is required`);return x;}
export function segment(x:string){required(x,'Identifier');if(x==='.'||x==='..')invalid('Invalid identifier');return encodeURIComponent(x);}
export function basic(a:string,b:string){required(a,'API username');required(b,'API password');if(a.includes(':'))invalid('Invalid Basic Auth username');return 'Basic '+btoa(String.fromCharCode(...new TextEncoder().encode(a+':'+b)));}
export function money(amount:unknown,currency:unknown):Money{const a=typeof amount==='number'?String(amount):amount;if(typeof a!=='string'||!/^\d+(\.\d+)?$/.test(a)||typeof currency!=='string'||! /^[A-Z]{3}$/.test(currency))return bad('Invalid price');return {amount:a,currency};}
// These carriers use a merchant-supplied order identifier as their duplicate check.
export type OrderIdentity<Field extends string> =
  | (Readonly<Record<Field, string>> & { readonly idempotencyKey?: string })
  | (Partial<Readonly<Record<Field, string>>> & { readonly idempotencyKey: string });

export function orderIdentity(native: string | undefined, key: string | undefined, field: string): string {
  if (key === undefined) return required(native ?? '', field);
  if (native !== undefined && native !== key) invalid('idempotencyKey must match ' + field);
  return required(key, 'Idempotency key');
}

export function weightInGrams(weight: Parcel['weight']): number {
  if (!Number.isFinite(weight?.value) || weight.value <= 0) invalid('Positive parcel weight required');
  const raw = weight.value * ({ g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 }[weight.unit]);
  // Exact gram inputs stay integers. Check the inverse before rounding kg up (e.g. 2.007).
  const nearest = Math.round(raw);
  const grams = weight.unit === 'kg' && nearest / 1000 === weight.value ? nearest : Math.ceil(raw);
  if (!Number.isSafeInteger(grams) || grams <= 0) invalid('Invalid parcel weight or unit');
  return grams;
}
export function metric(p: Parcel) {
  const weight = weightInGrams(p.weight) / 1000;
  const d = p.dimensions;
  if (!d) return invalid('Positive weight and dimensions required');
  const scale = { mm: .1, cm: 1, m: 100, in: 2.54 }[d.unit];
  const dimensions = { length: Math.ceil(d.length * scale), width: Math.ceil(d.width * scale), height: Math.ceil(d.height * scale) };
  if (Object.values(dimensions).some(v => !Number.isFinite(v) || v <= 0)) invalid('Positive dimensions required');
  return { weight, dimensions };
}
export function location(...parts:unknown[]){return parts.filter(x=>typeof x==='string'&&x.trim()).join(' ');}
export class CarrierHttp {
 private readonly base:string;private readonly transport:FetchTransport;
 constructor(base:string,transport?:FetchTransport){const u=new URL(base);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)invalid('HTTPS API URL required');this.base=u.href.replace(/\/$/,'');this.transport=transport??fetch;}
 async response(path:string,init:RequestInit,o?:CallOptions,acceptedStatuses:readonly number[]=[]):Promise<Response>{if((path!==''&&!path.startsWith('/'))||path.startsWith('//')||path.includes('\\'))invalid('Invalid API path');if(o?.signal?.aborted)throw new ShippingError('ABORTED','Request aborted');let r:Response;try{r=await this.transport(new Request(this.base+path,{...init,redirect:'error',...(o?.signal?{signal:o.signal}:{})}));}catch{throw new ShippingError(o?.signal?.aborted?'ABORTED':'NETWORK_ERROR','Carrier request failed');}if(!r.ok&&!acceptedStatuses.includes(r.status))throw new ShippingError(r.status===401?'UNAUTHORIZED':r.status===403?'FORBIDDEN':r.status===404?'NOT_FOUND':r.status===429?'RATE_LIMITED':'PROVIDER_ERROR','Carrier HTTP error',{httpStatus:r.status,...(r.headers.get('retry-after')?{retryAfter:r.headers.get('retry-after')!}:{})});return r;}
 async send(path:string,init:RequestInit,o?:CallOptions):Promise<unknown>{
  const response = await this.response(path, init, o);
  try{return await response.json();}catch{return bad('Invalid carrier JSON');}
 }
}
/** Cache per client instance; concurrent callers share token acquisition. No automatic replay of mutations. */
export class OAuthToken {
 private cached:{value:string;expires:number}|undefined;private pending:Promise<string>|undefined;
 constructor(private readonly acquire:()=>Promise<unknown>,private readonly refreshBufferSeconds=30){}
 async get(){if(this.cached&&this.cached.expires>Date.now())return this.cached.value;if(!this.pending)this.pending=this.acquire().then(x=>{const j=object(x),value=text(j.access_token),seconds=Number(j.expires_in);if(!Number.isFinite(seconds)||seconds<=0)bad('Invalid token expiration');this.cached={value,expires:Date.now()+Math.max(0,seconds-this.refreshBufferSeconds)*1000};return value;}).finally(()=>{this.pending=undefined});return this.pending;}
 clear(value:string){if(this.cached?.value===value)this.cached=undefined;}
}
export async function oauthRead(token:OAuthToken,send:(value:string)=>Promise<unknown>){const value=await token.get();try{return await send(value);}catch(e){if(e instanceof ShippingError&&e.code==='UNAUTHORIZED'){token.clear(value);return send(await token.get());}throw e;}}

/** A mutation is attempted only once. Token acquisition is deliberately separate. */
export async function oauthWrite(token:OAuthToken,send:(value:string)=>Promise<unknown>,o?:CallOptions){
 if(o?.signal?.aborted)throw new ShippingError('ABORTED','Request aborted');
 const value=await token.get();
 try{return await send(value);}catch(e){if(e instanceof ShippingError&&e.code==='UNAUTHORIZED')token.clear(value);throw e;}
}
export function writeFailure(e:unknown,providerId:string):never {
 if(e instanceof ShippingError && !e.context.outcomeUnknown && uncertainWrite(e))throw new ShippingError(e.code,'Shipment creation outcome may be unknown; reconcile with carrier before retrying',{...e.context,providerId,outcomeUnknown:true});
 throw e;
}
export function normalizationFailure(e:unknown,providerId:string,resourceId?:string):never {
 if(e instanceof ShippingError)throw new ShippingError(e.code,'Shipment may exist; response could not be normalized. Do not recreate blindly.',{...e.context,providerId,outcomeUnknown:true,...(resourceId?{resourceId}:{})});
 throw new ShippingError('INVALID_RESPONSE','Shipment may exist; unexpected response processing failure. Reconcile before retrying.',{providerId,outcomeUnknown:true,...(resourceId?{resourceId}:{})});
}
/** Validate encoded data and reject an unexpected document format. Not a full document parser. */
export function labelBytes(value:unknown,format:string):string {
 const data=text(value);let decoded:string;try{decoded=atob(data);}catch{return bad('Invalid base64 label');}
 if(!decoded.length)return bad('Empty label');
 if(format==='pdf'&&!decoded.startsWith('%PDF-'))return bad('Expected PDF document');
 if(format==='png'&&!decoded.startsWith('\x89PNG\r\n\x1a\n'))return bad('Expected PNG label');
 if(format==='gif'&&!/^GIF8[79]a/.test(decoded))return bad('Expected GIF label');
 if(format==='zpl'&&(!decoded.includes('^XA')||!decoded.includes('^XZ')))return bad('Expected ZPL label');
 return data;
}
export function dateOnly(value:string):string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return invalid('ISO calendar date required');
 const d=new Date(value+'T00:00:00Z');if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==value)return invalid('Invalid calendar date');return value;
}
export function validateShippingAddress(a:import('@opencarriers/core').ContactAddress){
 required(a.name,'Contact name');required(a.phone??'','Contact phone');required(a.locality,'City');required(a.lines?.[0]??'','Street address');if(!/^[A-Z]{2}$/.test(a.countryCode))invalid('Two-letter country code required');
}
export function sameCountryShipment(i:import('@opencarriers/core').CreateShipmentRequest){
 validateShippingAddress(i.from);validateShippingAddress(i.to);if('customs' in i && i.customs!==undefined)invalid('This operation does not accept customs declarations');if(i.from.countryCode!==i.to.countryCode)invalid('This normalized shipping operation is domestic-only; use native client for international shipments');
 if(!i.parcels.length)invalid('At least one parcel required');required(i.serviceId,'Service ID');
}

/** Validate the shared goods-only declaration. Does not perform tariff classification or compliance checks. */
export function customsAmount(value:string):number {if(typeof value!=='string'||!/^\d+(\.\d{1,6})?$/.test(value)||!Number.isFinite(Number(value))||Number(value)<=0||Number(value)>1e9)invalid('Positive decimal customs value required (up to 6 fractional digits)');return Number(value);}
function scaledAmount(v:string):bigint {const [whole,fraction='']=v.split('.');return BigInt(whole!)*1000000n+BigInt(fraction.padEnd(6,'0'));}
export function commodityTotal(unit:string,quantity:number):number {return Number(scaledAmount(unit)*BigInt(quantity))/1000000;}
export function validateGoodsCustoms(d:CustomsDeclaration){
 if(!d||!['DAP','DDP'].includes(d.incoterm)||!d.declaredValue||! /^[A-Z]{3}$/.test(d.declaredValue.currency)||!Array.isArray(d.commodities)||!d.commodities.length)invalid('Complete DAP or DDP customs declaration required');
 customsAmount(d.declaredValue.amount);required(d.invoice?.number??'','Invoice number');dateOnly(d.invoice.date);
 if(d.purpose!==undefined&&!['sale','gift','sample','return','repair','personal'].includes(d.purpose))invalid('Invalid customs purpose');
 for(const x of d.commodities){required(x.description,'Commodity description');customsAmount(x.unitValue.amount);if(!Number.isSafeInteger(x.quantity)||x.quantity<1||x.unitValue.currency!==d.declaredValue.currency||! /^[A-Z]{2}$/.test(x.countryOfOrigin)||! /^[A-Z]{2}$/.test(x.countryOfManufacture??x.countryOfOrigin)||! /^\d{6,18}$/.test(x.hsCode)||!Number.isFinite(x.netWeightKg)||!Number.isFinite(x.grossWeightKg)||x.netWeightKg<=0||x.grossWeightKg<x.netWeightKg||!Number.isFinite(x.grossWeightKg*x.quantity))invalid('Invalid customs commodity quantity, currency, origin, HS code or weight');}
 if(d.commodities.reduce((sum,x)=>sum+scaledAmount(x.unitValue.amount)*BigInt(x.quantity),0n)!==scaledAmount(d.declaredValue.amount))invalid('Declared goods value must equal commodity total; use native client for other charges');
}
export function validateGoodsRoute(i:CreateShipmentRequest,d:CustomsDeclaration){
 validateShippingAddress(i.from);validateShippingAddress(i.to);if(i.from.countryCode===i.to.countryCode)invalid('International customs workflow requires distinct country codes; use native client for special territories');if(!i.parcels.length)invalid('At least one parcel required');required(i.serviceId,'Service ID');validateGoodsCustoms(d);
 const gross=d.commodities.reduce((sum,x)=>sum+x.grossWeightKg*x.quantity,0);const total=i.parcels.reduce((sum,p)=>sum+metric(p).weight,0);if(gross>total+1e-9)invalid('Commodity gross weight exceeds parcel weight');
}

/** Verify the origin of a shipment reference before any resource operation. */
export function assertShipmentScope(ref:ResourceRef, expected:Omit<ResourceRef,'id'>):void {
 if(!ref||ref.providerId!==expected.providerId||ref.apiFamily!==expected.apiFamily||ref.apiVersion!==expected.apiVersion||ref.apiProfile!==expected.apiProfile||ref.accountScope!==expected.accountScope)throw new ShippingError('RESOURCE_VERSION_MISMATCH','Shipment reference belongs to a different carrier, API profile, account or environment');
 required(ref.id,'Shipment identifier');
}
/** Never replay an uncertain mutation; report the existing resource for reconciliation. */
export function cancellationFailure(e:unknown,ref:ResourceRef):never {
 if(e instanceof ShippingError && uncertainWrite(e))throw new ShippingError(e.code,'Cancellation outcome may be unknown; reconcile with carrier before retrying',{...e.context,providerId:ref.providerId,resourceId:ref.id,outcomeUnknown:true});
 throw e;
}

export {parseDataXml,local,one,convert} from "./xml.js";

/** Compare explicitly supplied local calendar dates, not business-day counts or implicit time zones. */
export function calendarDeliveryEstimate(dispatch:unknown,arrival:unknown):import('@opencarriers/core').DeliveryEstimate|undefined {
 if(typeof dispatch!=='string'||typeof arrival!=='string')return undefined;
 try {const a=dateOnly(dispatch.slice(0,10)),b=dateOnly(arrival.slice(0,10));
 const days=(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000;
 return Number.isSafeInteger(days)&&days>=0?{minDays:days,maxDays:days}:undefined;
 }catch{return undefined;}
}
