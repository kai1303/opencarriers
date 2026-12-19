import { ShippingError, uncertainWrite } from './index.js';
import type { CallOptions, ProviderIdentity, Rate, Money, Shipment } from './index.js';

/** A provider-specific operation is retained rather than widened to a common request. */
type Method = 'getRates' | 'createShipment';
type Alias<R, M extends Method> = { [K in keyof R]: R[K] extends { [P in M]: (input: never, ...args: never[]) => unknown } ? K : never }[keyof R] & string;
type Input<P,M extends Method> = P extends { [K in M]: (input: infer I, ...args: never[]) => unknown } ? I : never;
export type RateJob<R> = { [K in Alias<R,'getRates'>]: {readonly provider:K;readonly request:Input<R[K],'getRates'>} }[Alias<R,'getRates'>];
export type ShipmentJob<R> = { [K in Alias<R,'createShipment'>]: {readonly id:string;readonly provider:K;readonly request:Input<R[K],'createShipment'>} }[Alias<R,'createShipment'>];
export interface ExecutionOptions extends CallOptions {readonly concurrency?:number;}
export interface OperationFailure {readonly providerCode?:string;readonly retryAfter?:string;readonly httpStatus?:number;readonly code:string;readonly message:string;readonly outcomeUnknown?:boolean;readonly resourceId?:string;}
export interface ComparedRate {readonly provider:string;readonly rate:Rate;}
type RateOutput<P> = P extends {getRates:(...args:never[])=>infer O} ? Awaited<O> extends readonly (infer T)[] ? T extends Rate ? T : Rate : Rate : Rate;
/** Discriminated by registered alias; retains native booking tokens and other rate fields. */
export type ProviderComparedRate<R> = { [K in Alias<R,'getRates'>]: {readonly provider:K;readonly rate:RateOutput<R[K]>} }[Alias<R,'getRates'>];
export type RateComparison<T extends ComparedRate = ComparedRate> = {readonly rates:readonly T[];readonly failures:readonly {provider:string;error:OperationFailure}[];};
export type ShipmentBatchItem = {readonly id:string;readonly provider:string} & ({readonly ok:true;readonly shipment:Shipment}|{readonly ok:false;readonly error:OperationFailure});
export type RateStrategy<T extends ComparedRate = ComparedRate> = 'cheapest'|'fastest'|((rates:readonly T[])=>T|undefined);
export interface RateSelectionOptions<T extends ComparedRate = ComparedRate> {readonly strategy:RateStrategy<T>;readonly currency?:string;}
function invalid(message:string):never {throw new ShippingError('INVALID_REQUEST',message);}
function failure(e: unknown, write = false): OperationFailure {
  if (!(e instanceof ShippingError)) {
    return { code: 'PROVIDER_ERROR', message: 'Provider operation failed', ...(write ? { outcomeUnknown: true } : {}) };
  }
  const { resourceId, httpStatus, providerCode, retryAfter, outcomeUnknown } = e.context;
  const uncertain = outcomeUnknown || (write && uncertainWrite(e));
  return {
    code: e.code, message: e.message,
    ...(uncertain ? { outcomeUnknown: true } : {}),
    ...(resourceId ? { resourceId } : {}),
    ...(providerCode ? { providerCode } : {}),
    ...(httpStatus !== undefined ? { httpStatus } : {}),
    ...(retryAfter ? { retryAfter } : {})
  };
}
function providerMethod(p:ProviderIdentity|undefined,key:Method): (input:unknown,options?:CallOptions)=>Promise<unknown> {
 if(!p)throw new ShippingError('UNKNOWN_PROVIDER','Unknown provider alias');
 const fn=(p as unknown as Record<string,unknown>)[key];
 if(typeof fn!=='function')invalid(`Provider does not support ${key}`);
 return (input,options)=>Promise.resolve(Reflect.apply(fn as (...args:unknown[])=>unknown,p,[input,options]));
}
async function bounded<T,U>(items:readonly T[],options:ExecutionOptions|undefined,run:(item:T)=>Promise<U>):Promise<U[]> {
 const n=options?.concurrency??4;if(!Number.isSafeInteger(n)||n<1||n>32)invalid('Concurrency must be an integer between 1 and 32');
 const out=new Array<U>(items.length);let cursor=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(cursor<items.length){const i=cursor++;out[i]=await run(items[i]!);}}));return out;
}
function checkAbort(o?:CallOptions){if(o?.signal?.aborted)throw new ShippingError('ABORTED','Operation aborted before dispatch');}
function callOptions(o?:ExecutionOptions):CallOptions|undefined{return o?.signal?{signal:o.signal}:undefined;}
/** Compare exact nonnegative decimal strings, without Number rounding or currency conversion. */
function decimal(value:Money):[bigint,number]{if(typeof value?.amount!=='string'||value.amount.length>128||!/^\d+(\.\d+)?$/.test(value.amount)||! /^[A-Z]{3}$/.test(value.currency))invalid('Invalid rate money');const [whole,frac='']=value.amount.split('.');return [BigInt(whole!+frac),frac.length];}
function compareMoney(a:Money,b:Money):number{const [x,m]=decimal(a),[y,n]=decimal(b);const left=x*10n**BigInt(Math.max(0,n-m)),right=y*10n**BigInt(Math.max(0,m-n));return left<right?-1:left>right?1:0;}
function validateRate(r:Rate){if(!r||typeof r.providerId!=='string'||!r.providerId||typeof r.serviceId!=='string'||!r.serviceId)throw new ShippingError('INVALID_RESPONSE','Invalid rate identity');try{decimal(r.total);}catch{throw new ShippingError('INVALID_RESPONSE','Invalid rate amount or currency');}if(r.estimatedDelivery!==undefined){const {minDays,maxDays}=r.estimatedDelivery;if(!Number.isFinite(minDays)||!Number.isFinite(maxDays)||minDays<0||maxDays<minDays)throw new ShippingError('INVALID_RESPONSE','Invalid delivery estimate');}}
export async function compareRates<R>(lookup:(alias:string)=>ProviderIdentity|undefined,jobs:readonly RateJob<R>[],options?:ExecutionOptions):Promise<RateComparison<ProviderComparedRate<R>>>{
 const seen=new Set<string>();for(const j of jobs){if(seen.has(j.provider))invalid('Duplicate rate provider alias');seen.add(j.provider);}
 const rows=await bounded(jobs,options,async j=>{try{checkAbort(options);const data=await providerMethod(lookup(j.provider),'getRates')(j.request,callOptions(options));if(!Array.isArray(data))throw new ShippingError('INVALID_RESPONSE','Expected rate array');const rates=data.map((rate:Rate)=>{validateRate(rate);if(rate.providerId!==lookup(j.provider)?.id)throw new ShippingError('INVALID_RESPONSE','Rate belongs to another carrier');return {provider:j.provider,rate} as ProviderComparedRate<R>;});return {rates};}catch(e){return {error:{provider:j.provider,error:failure(e)}};}});
 return {rates:rows.flatMap(r=>r.rates??[]),failures:rows.flatMap(r=>r.error?[r.error]:[])};
}
/** Cheapest never compares different currencies. Fastest excludes unknown estimates. Ties retain caller order. */
export function selectRate<T extends ComparedRate>(input:RateComparison<T>|readonly T[],options:RateSelectionOptions<T>):T|undefined {
 const rates:readonly T[]='rates' in input?input.rates:input;const filtered=rates.filter(x=>!options.currency||x.rate.total.currency===options.currency);for(const r of filtered)validateRate(r.rate);
 if(typeof options.strategy==='function'){const selected=options.strategy(Object.freeze([...filtered]));if(selected&&!filtered.includes(selected))invalid('Custom strategy must return one of the offered rates');return selected;}
 if(options.strategy==='cheapest'){if(new Set(filtered.map(x=>x.rate.total.currency)).size>1)invalid('Select a currency before comparing prices');return filtered.reduce<T|undefined>((best,r)=>!best||compareMoney(r.rate.total,best.rate.total)<0?r:best,undefined);}
 if(options.strategy==='fastest'){return filtered.reduce<T|undefined>((best,r)=>{const e=r.rate.estimatedDelivery;if(!e)return best;const b=best?.rate.estimatedDelivery;return !b||e.maxDays<b.maxDays||(e.maxDays===b.maxDays&&e.minDays<b.minDays)?r:best;},undefined);}
 return invalid('Unknown rate strategy');
}
/** Caller explicitly supplies each booking. No automatic retries, carrier fallback or rollback. */
export async function createShipmentBatch<R>(lookup:(alias:string)=>ProviderIdentity|undefined,jobs:readonly ShipmentJob<R>[],options?:ExecutionOptions):Promise<readonly ShipmentBatchItem[]>{
 const seen=new Set<string>();for(const j of jobs){if(!j.id?.trim()||seen.has(j.id))invalid('Batch job IDs must be nonempty and unique');seen.add(j.id);}
 return bounded(jobs,options,async j=>{const base={id:j.id,provider:j.provider};let dispatched=false;try{checkAbort(options);const provider=lookup(j.provider);const method=providerMethod(provider,'createShipment');dispatched=true;const shipment=await method(j.request,callOptions(options)) as Shipment;if(!shipment?.ref?.id||shipment.ref.providerId!==provider?.id)throw new ShippingError('INVALID_RESPONSE','Missing shipment reference',{outcomeUnknown:true});return {...base,ok:true as const,shipment};}catch(e){return {...base,ok:false as const,error:failure(e,dispatched)};}});
}
