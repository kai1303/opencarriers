import { ShippingError } from '@opencarriers/core';
import type { CallOptions, FetchTransport } from '@opencarriers/core';
export type Json = Record<string, unknown>;
export interface SekoConfig {
  accessKey: string;
  /** Non-secret, unique account alias. Required for resource isolation. */
  accountId: string;
  /** Currency of quoted costs, as configured by SEKO for this account. */
  currency: string;
  environment?: 'test'|'production';
  version?: 'omniparcel';
  baseUrl?: string;
  transport?: FetchTransport;
  timeoutMs?: number;
  webhookCredentials?: {username:string;password:string};
}
export const paths = Object.freeze({create:'labels/printshipment',rates:'ratesqueryv1/availablerates',cancel:'labels/delete',tracking:'labels/statusv2',manifest:'v2/publishmanifestv4'});
export function invalid(message:string):never {throw new ShippingError('INVALID_REQUEST',message);}
export function bad(message:string):never {throw new ShippingError('INVALID_RESPONSE',message);}
export function object(x:unknown):Json {if(!x||typeof x!=='object'||Array.isArray(x))bad('Expected object in SEKO response');return x as Json;}
export function array(x:unknown):unknown[] {if(!Array.isArray(x))bad('Expected array in SEKO response');return x;}
export function str(x:unknown):string|undefined {return typeof x==='string'&&x.trim()?x:undefined;}
export function required(x:unknown):string {return str(x)??bad('Missing SEKO identifier or value');}
export class SekoClient {
  readonly #base:URL; readonly #key:string; readonly #fetch:FetchTransport; readonly #timeout:number;
  readonly accountScope:string;
  constructor(config:SekoConfig){
    if(!config.accessKey?.trim()||!config.accountId?.trim()||!/^([A-Z]{3})$/.test(config.currency))invalid('SEKO access key, unique account ID and account currency are required');
    if(config.environment!==undefined&&!['test','production'].includes(config.environment))invalid('Invalid SEKO environment');
    this.#base=new URL((config.baseUrl??(config.environment==='production'?'https://api.omniparcel.com':'https://staging.omniparcel.com')).replace(/\/+$/,'')+'/');
    if(this.#base.protocol!=='https:'||this.#base.username||this.#base.password||this.#base.search||this.#base.hash)invalid('SEKO base URL must be trusted HTTPS');
    this.#key=config.accessKey;this.accountScope=JSON.stringify([this.#base.href,config.accountId]);this.#fetch=config.transport??((r,i)=>fetch(r,i));this.#timeout=config.timeoutMs??30000;
    if(!Number.isSafeInteger(this.#timeout)||this.#timeout<=0||this.#timeout>2147483647)invalid('Invalid timeout');
  }
  async request(path:string,body:unknown,options?:CallOptions,mutates=true):Promise<unknown>{
    const url=new URL(path.replace(/^\//,''),this.#base);if(url.origin!==this.#base.origin||!url.pathname.startsWith(this.#base.pathname)||url.username||url.password||url.hash)invalid('Request must stay in SEKO API root');
    if(options?.signal?.aborted)throw new ShippingError('ABORTED','Request aborted before dispatch');
    const ac=new AbortController();const abort=()=>ac.abort();options?.signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,this.#timeout);let dispatched=false;
    const context={providerId:'seko',apiVersion:'omniparcel'};
    try{const req=new Request(url,{method:'POST',headers:{access_key:this.#key,Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:ac.signal});dispatched=true;const res=await this.#fetch(req);
      if(!res.ok){
        const code=res.status===401?'UNAUTHORIZED':res.status===403?'FORBIDDEN':res.status===404?'NOT_FOUND':res.status===429?'RATE_LIMITED':res.status===400?'INVALID_REQUEST':'PROVIDER_ERROR';
        const outcomeUnknown = mutates && (res.status === 408 || res.status >= 500);
        throw new ShippingError(code,`SEKO returned HTTP ${res.status}`,{...context,httpStatus:res.status,outcomeUnknown});
      }
      try{return await res.json();}catch{throw new ShippingError('INVALID_RESPONSE','SEKO returned invalid JSON',{...context,outcomeUnknown:mutates});}
    }catch(e){if(e instanceof ShippingError)throw e;throw new ShippingError(options?.signal?.aborted?'ABORTED':ac.signal.aborted?'TIMEOUT':dispatched?'NETWORK_ERROR':'INVALID_REQUEST','SEKO request failed',{...context,outcomeUnknown:mutates&&dispatched});}finally{clearTimeout(timer);options?.signal?.removeEventListener('abort',abort);}
  }
  create(body:Json,o?:CallOptions){return this.request(paths.create,body,o);}
  rates(body:Json,o?:CallOptions){return this.request(paths.rates,body,o,false);}
  cancel(ids:readonly string[],o?:CallOptions){return this.request(paths.cancel,ids,o);}
  track(ids:readonly string[],o?:CallOptions){return this.request(paths.tracking,ids,o,false);}
  manifest(ids:readonly string[],o?:CallOptions){return this.request(paths.manifest,ids,o);}
}
