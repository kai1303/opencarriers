import { ShippingError, defineProvider, withFacade } from '@opencarriers/core';
import type { Address, CallOptions, CreateShipmentRequest, DocumentContent, LabelFormat, Money, ResourceRef, ShippingIdentifier, ShippingLabel, Shipment, TrackingResult, ServicePoint as NormalizedServicePoint } from '@opencarriers/core';
/** Public OpenCarriers bridge contract, NOT a claim about ParcelPoint's native wire API. */
export type ParcelPointService = 'click_collect'|'dropoff_delivery'|'return';
export interface ServicePoint {id:string;name:string;address:Address;services:readonly ParcelPointService[];latitude?:number;longitude?:number;}
export type ParcelPointLocation = ServicePoint & NormalizedServicePoint;
export interface FindPointsRequest {postcode?:string;locality?:string;latitude?:number;longitude?:number;service:ParcelPointService;}
export interface ParcelPointRequest extends CreateShipmentRequest {service:ParcelPointService;servicePointId:string;}
export interface ParcelPointBooking {id:string;identifiers?:readonly ShippingIdentifier[];labels?:readonly {format:LabelFormat;content:DocumentContent}[];total?:Money;}
/** Implement from an authorized direct specification or an explicitly chosen intermediary. Gateway owns credentials and native mapping. */
export interface ParcelPointGateway {
  findPoints?(input:FindPointsRequest,options?:CallOptions):Promise<readonly ServicePoint[]>;
  quote?(input:ParcelPointRequest,options?:CallOptions):Promise<Money>;
  createDelivery?(input:ParcelPointRequest,options?:CallOptions):Promise<ParcelPointBooking>;
  createReturn?(input:ParcelPointRequest,options?:CallOptions):Promise<ParcelPointBooking>;
  track?(id:string,options?:CallOptions):Promise<TrackingResult>;
  cancel?(id:string,options?:CallOptions):Promise<void>;
}
export interface ParcelPointConfig<V extends string=string> {accountId:string;environment:'test'|'production';versions:Readonly<Record<V,ParcelPointGateway>>;defaultVersion:NoInfer<V>;version?:NoInfer<V>;}
export interface ParcelPointShipment extends Shipment {labels:readonly ShippingLabel[];service:ParcelPointService;servicePointId:string;}
const invalid=(message:string):never=>{throw new ShippingError('INVALID_REQUEST',message);};
function bind(gateway:ParcelPointGateway,version:string,scope:string){
 const g=Object.freeze({...gateway}); // Snapshot supplied functions; use plain function properties or bind methods before passing.
 const ref=(id:string):ResourceRef=>({id,providerId:'parcelpoint',apiFamily:'gateway',apiVersion:version,accountScope:scope});
 function check(r:ResourceRef){if(r.providerId!=='parcelpoint'||r.apiFamily!=='gateway'||r.apiVersion!==version||r.accountScope!==scope)throw new ShippingError('RESOURCE_VERSION_MISMATCH','Wrong ParcelPoint version, carrier or account');if(!r.id?.trim())invalid('Missing booking ID');}
 function validate(input:ParcelPointRequest){if(!['click_collect','dropoff_delivery','return'].includes(input.service)||!input.servicePointId?.trim())invalid('Choose a ParcelPoint service and service point');if(input.from.countryCode.toUpperCase()!=='AU'||input.to.countryCode.toUpperCase()!=='AU')invalid('ParcelPoint bridge supports domestic Australian shipments only');if(input.parcels.length!==1)invalid('ParcelPoint bridge currently supports one parcel per booking');}
 function normalize(raw:ParcelPointBooking,input:ParcelPointRequest):ParcelPointShipment{if(!raw.id?.trim())throw new ShippingError('INVALID_RESPONSE','Gateway omitted booking identifier',{outcomeUnknown:true});const r=ref(raw.id);return {ref:r,...(input.reference?{reference:input.reference}:{}),...(raw.total?{total:raw.total}:{}),service:input.service,servicePointId:input.servicePointId,parcels:[{identifiers:raw.identifiers??[]}],labels:(raw.labels??[]).map(x=>({...x,source:'carrier',shipmentRefs:[r]}))};}
 const capabilities={
   ...(g.findPoints?{locations:{async search(input:FindPointsRequest,o?:CallOptions):Promise<readonly ParcelPointLocation[]>{return (await g.findPoints!(input,o)).map(p=>({...p,providerId:'parcelpoint',kind:'collection_point'}));}}}:{}),
   ...(g.quote?{rates:{async quote(input:ParcelPointRequest,o?:CallOptions){validate(input);return [{providerId:'parcelpoint',serviceId:input.serviceId,total:await g.quote!(input,o)}];}}}:{}),
   ...(g.createDelivery?{shipments:{async create(input:ParcelPointRequest,o?:CallOptions){validate(input);if(input.service==='return')invalid('Use returns.create for return shipments');return normalize(await g.createDelivery!(input,o),input);},...(g.cancel?{cancel:async(r:ResourceRef,o?:CallOptions)=>{check(r);await g.cancel!(r.id,o);}}:{})}}:{}),
   ...(g.createReturn?{returns:{async create(input:ParcelPointRequest,o?:CallOptions){validate(input);if(input.service!=='return')invalid('Return service required');return normalize(await g.createReturn!(input,o),input);}}}:{}),
   ...(g.track?{tracking:{track:(id:string,o?:CallOptions)=>{if(!id.trim())invalid('Tracking ID required');return g.track!(id,o);}}}:{})
 };
 return withFacade({...defineProvider({id:'parcelpoint',name:'ParcelPoint (gateway)',capabilities,extensions:{}}),apiVersion:version,integrationMode:'gateway' as const},{
   ...(capabilities.locations?{findServicePoints:capabilities.locations.search}:{}),
   ...(capabilities.rates?{getRates:capabilities.rates.quote}:{}),
   ...(capabilities.shipments?{createShipment:capabilities.shipments.create}:{}),
   ...(capabilities.shipments?.cancel?{cancelShipment:capabilities.shipments.cancel}:{}),
   ...(capabilities.returns?{createReturn:capabilities.returns.create}:{}),
   ...(capabilities.tracking?{trackShipment:capabilities.tracking.track}:{})
 });
}
/** Select immutable user-supplied version profiles. No native endpoints are fabricated. */
export function createParcelPoint<const V extends string>(config:ParcelPointConfig<V>){
 if(!config.accountId?.trim()||!['test','production'].includes(config.environment))invalid('Account ID and environment required');
 const entries=new Map(Object.entries<ParcelPointGateway>(config.versions).map(([id,g])=>[id,Object.freeze({...g})]));
 const scope=JSON.stringify([config.environment,config.accountId]);
 const version=(id:V)=>{const g=entries.get(id);if(!g)throw new ShippingError('UNSUPPORTED_VERSION',`Unsupported ParcelPoint gateway profile: ${id}`);return bind(g,id,scope);};
 if(!entries.has(config.defaultVersion))throw new ShippingError('UNSUPPORTED_VERSION','Invalid ParcelPoint default profile');
 return Object.freeze({...version(config.version??config.defaultVersion),version,defaultVersion:config.defaultVersion,supportedVersions:Object.freeze([...entries.keys()]) as readonly V[]});
}
