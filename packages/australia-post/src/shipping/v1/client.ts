import { ShippingError } from '@opencarriers/core';
import type { CallOptions } from '@opencarriers/core';
import type { AustraliaPostConfig } from '../../config.js';
export type JsonObject = Record<string,unknown>;
export function obj(value: unknown): JsonObject { if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new ShippingError('INVALID_RESPONSE','Expected an object from carrier'); return value as JsonObject; }
export function list(value:unknown): unknown[] { if (!Array.isArray(value)) throw new ShippingError('INVALID_RESPONSE','Expected an array from carrier'); return value; }
export function str(value:unknown): string | undefined { return typeof value === 'string' && value.trim() ? value : undefined; }
export function required(value:unknown):string { const s = str(value); if (!s) throw new ShippingError('INVALID_RESPONSE','Missing carrier identifier'); return s; }
export class AustraliaPostV1Client {
  readonly apiVersion = 'v1';
  readonly accountScope: string;
  readonly #accountNumber: string;
  readonly #base: URL;
  readonly #auth: string;
  readonly #transport: NonNullable<AustraliaPostConfig['transport']>;
  readonly #timeout: number;
  constructor(config: AustraliaPostConfig) {
    const {apiKey,apiPassword,accountNumber} = config.credentials;
    if (!apiKey || !apiPassword || apiKey.includes(':') || !/^(\d{8}|\d{10})$/.test(accountNumber)) throw new ShippingError('INVALID_REQUEST','API key, password and valid account number are required');
    if (config.environment !== undefined && !['test','production'].includes(config.environment)) throw new ShippingError('INVALID_REQUEST','Invalid environment');
    this.#accountNumber = accountNumber;
    this.#base = new URL((config.baseUrl ?? `https://digitalapi.auspost.com.au/${config.environment === 'production' ? '' : 'test/'}shipping/v1`).replace(/\/+$/,'') + '/');
    if (this.#base.protocol !== 'https:' || this.#base.username || this.#base.password || this.#base.search || this.#base.hash) throw new ShippingError('INVALID_REQUEST','Base URL must be a trusted HTTPS endpoint without credentials, query or fragment');
    this.accountScope = `${this.#base.href}|${accountNumber}`;
    this.#auth = 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(`${apiKey}:${apiPassword}`)));
    this.#transport = config.transport ?? ((req,init)=>fetch(req,init));
    this.#timeout = config.timeoutMs ?? 30_000;
    if (!Number.isSafeInteger(this.#timeout) || this.#timeout <= 0 || this.#timeout > 2_147_483_647) throw new ShippingError('INVALID_REQUEST','Invalid timeout');
  }
  /** Native escape hatch, limited to the configured API root. No implicit retries or redirects. */
  async request(method: 'GET'|'POST'|'PUT'|'DELETE', path:string, body?:unknown, options?:CallOptions):Promise<unknown> {
    const url = new URL(path.replace(/^\//,''),this.#base);
    if (url.origin !== this.#base.origin || !url.pathname.startsWith(this.#base.pathname) || url.username || url.password || url.hash) throw new ShippingError('INVALID_REQUEST','Request must remain within carrier API root');
    const isQuote = method === 'POST' && url.pathname.startsWith(`${this.#base.pathname}prices/`);
    const mutates = method !== 'GET' && !isQuote;
    const timeout = new AbortController();
    const onAbort = () => timeout.abort(options?.signal?.reason);
    if (options?.signal?.aborted) throw new ShippingError('ABORTED','Request aborted before dispatch');
    options?.signal?.addEventListener('abort',onAbort,{once:true});
    const timer = setTimeout(()=>timeout.abort(),this.#timeout);
    const context = {providerId:'australia-post',apiVersion:'v1'};
    let dispatched=false;
    try {
      const request = new Request(url,{method,headers:{Authorization:this.#auth,'Account-Number':this.#accountNumber,Accept:'application/json','Content-Type':'application/json'},...(body !== undefined ? {body:JSON.stringify(body)}:{}),signal:timeout.signal,redirect:'error'});
      dispatched=true;
      const response = await this.#transport(request);
      const text = await response.text();
      let payload:unknown; try { payload=text ? JSON.parse(text) : undefined; } catch { if(response.ok) throw new ShippingError('INVALID_RESPONSE','Carrier returned non-JSON response',{...context,httpStatus:response.status,outcomeUnknown:mutates}); }
      if (!response.ok) {
        const code = response.status===401?'UNAUTHORIZED':response.status===403?'FORBIDDEN':response.status===404?'NOT_FOUND':response.status===429?'RATE_LIMITED':response.status===400?'INVALID_REQUEST':'PROVIDER_ERROR';
        const errors= payload && typeof payload==='object' ? (payload as JsonObject).errors : undefined;
        const first=Array.isArray(errors)&&errors[0]&&typeof errors[0]==='object'?errors[0] as JsonObject:{};
        const providerCode=str(first.code)??str(first.error_code); const retryAfter=response.headers.get('retry-after');
        const outcomeUnknown = mutates && (response.status === 408 || response.status >= 500);
        throw new ShippingError(code,`Australia Post returned HTTP ${response.status}`,{...context,httpStatus:response.status,...(providerCode?{providerCode}:{}),...(retryAfter?{retryAfter}:{}),...(outcomeUnknown?{outcomeUnknown:true}:{})});
      }
      return payload;
    } catch (error) {
      if(error instanceof ShippingError) throw error;
      throw new ShippingError(options?.signal?.aborted?'ABORTED':timeout.signal.aborted?'TIMEOUT':dispatched?'NETWORK_ERROR':'INVALID_REQUEST','Australia Post request failed',{...context,outcomeUnknown:dispatched&&mutates});
    } finally {clearTimeout(timer); options?.signal?.removeEventListener('abort',onAbort);}
  }
  getAccounts(options?:CallOptions){return this.request('GET',`accounts/${encodeURIComponent(this.#accountNumber)}`,undefined,options);}
  createShipments(body:JsonObject,options?:CallOptions){return this.request('POST','shipments',body,options);}
  getShipments(ids:readonly string[],options?:CallOptions){return this.request('GET',`shipments?${new URLSearchParams({shipment_ids:ids.join(',')})}`,undefined,options);}
  deleteShipment(id:string,options?:CallOptions){return this.request('DELETE',`shipments/${encodeURIComponent(id)}`,undefined,options);}
  getShipmentPrice(body:JsonObject,options?:CallOptions){return this.request('POST','prices/shipments',body,options);}
  getItemPrices(body:JsonObject,options?:CallOptions){return this.request('POST','prices/items',body,options);}
  trackItems(ids:readonly string[],options?:CallOptions){return this.request('GET',`track?${new URLSearchParams({tracking_ids:ids.join(',')})}`,undefined,options);}
  createLabels(body:JsonObject,options?:CallOptions){return this.request('POST','labels',body,options);}
  getLabel(id:string,options?:CallOptions){return this.request('GET',`labels/${encodeURIComponent(id)}`,undefined,options);}
  createOrderFromShipments(body:JsonObject,options?:CallOptions){return this.request('PUT','orders',body,options);}
  createOrderIncludingShipments(body:JsonObject,options?:CallOptions){return this.request('POST','orders',body,options);}
  getOrder(id:string,options?:CallOptions){return this.request('GET',`orders/${encodeURIComponent(id)}`,undefined,options);}
}
