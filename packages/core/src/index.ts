import { compareRates, selectRate, createShipmentBatch } from './orchestration.js';
import type { RateJob, ShipmentJob, ExecutionOptions, RateSelectionOptions, RateComparison, ComparedRate } from './orchestration.js';
export * from './orchestration.js';
/** Runtime-neutral, structural contracts. No carrier imports. */
export type ErrorCode = 'INVALID_REQUEST' | 'UNSUPPORTED_VERSION' | 'UNKNOWN_PROVIDER' | 'DUPLICATE_PROVIDER' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'RATE_LIMITED' | 'PROVIDER_ERROR' | 'INVALID_RESPONSE' | 'NETWORK_ERROR' | 'TIMEOUT' | 'ABORTED' | 'RESOURCE_VERSION_MISMATCH';
export class ShippingError extends Error {
  constructor(readonly code: ErrorCode, message: string, readonly context: Readonly<{providerId?: string; apiVersion?: string; httpStatus?: number; retryAfter?: string; providerCode?: string; outcomeUnknown?: boolean; resourceId?: string}> = {}) { super(message); this.name = 'ShippingError'; }
}
export function uncertainWrite(error: ShippingError): boolean {
  const { outcomeUnknown, httpStatus } = error.context;
  return outcomeUnknown === true || ['NETWORK_ERROR', 'TIMEOUT', 'ABORTED', 'INVALID_RESPONSE'].includes(error.code)
    || httpStatus === 408 || (httpStatus ?? 0) >= 500;
}
export interface CallOptions { signal?: AbortSignal }
export interface ProviderIdentity { readonly id: string; readonly name: string }
export interface ShippingProvider<C extends object = object, E extends object = object> extends ProviderIdentity { readonly capabilities: Readonly<C>; readonly extensions?: Readonly<E> }
export function defineProvider<const C extends object, const E extends object>(provider: ShippingProvider<C,E>): ShippingProvider<C,E> { return Object.freeze({ ...provider, capabilities: Object.freeze(provider.capabilities), ...(provider.extensions ? {extensions: Object.freeze(provider.extensions)} : {}) }); }
/** Attach an explicit, typed facade to a provider without modifying its capability contract.
 * Community adapters choose their own operations; never overwrite identity, versions or capabilities.
 * Pass bound methods or closure-based functions. No extra calls or fallback behavior is introduced.
 */
export function withFacade<const P extends ProviderIdentity, const F extends Record<string, (...args: never[]) => unknown>>(provider: P, operations: F): Readonly<P & F> {
  for (const key of Object.keys(operations)) {
    if (key in provider || ['version','defaultVersion','supportedVersions','getSupportedVersions'].includes(key)) {
      throw new ShippingError('INVALID_REQUEST', `Facade operation conflicts with provider property: ${key}`);
    }
    if (typeof operations[key] !== 'function') throw new ShippingError('INVALID_REQUEST', `Invalid facade operation: ${key}`);
  }
  return Object.freeze({...provider,...operations});
}
export interface VersionInfo { readonly id: string; readonly status: 'stable' | 'preview' | 'deprecated' | 'retired' | 'unknown'; readonly sunsetAt?: string }
type Factories = Record<string, () => object>;
type VersionKey<F> = Extract<keyof F,string>;
/** Resolve explicit, opaque version IDs. Never mutate a default or silently fall back. */
export function createVersionSelector<const F extends Factories>(factories: F, defaultVersion: VersionKey<F>) {
  const entries = new Map<string, () => object>(Object.entries(factories));
  if (!entries.has(defaultVersion)) throw new ShippingError('UNSUPPORTED_VERSION', 'Invalid default API version');
  const supportedVersions = Object.freeze([...entries.keys()]) as readonly VersionKey<F>[];
  function version<V extends VersionKey<F>>(id: V): ReturnType<F[V]> {
    const factory = entries.get(id);
    if (!factory) throw new ShippingError('UNSUPPORTED_VERSION', `Unsupported API version: ${id}`);
    return factory() as ReturnType<F[V]>;
  }
  return Object.freeze({defaultVersion, supportedVersions, version, default: () => version(defaultVersion)});
}
/** Immutable, typed registry. Registration names are instance aliases, not carrier IDs. */
export class OpenCarriers<R extends Record<string,ProviderIdentity> = {}> {
  private readonly entries: ReadonlyMap<string,ProviderIdentity>;
  constructor(entries: ReadonlyMap<string,ProviderIdentity> = new Map()) { this.entries = new Map(entries); }
  register<const K extends string, const P extends ProviderIdentity>(alias: K, provider: P): OpenCarriers<R & Record<K,P>> {
    if (!alias.trim()) throw new ShippingError('INVALID_REQUEST','Provider alias is required');
    if (this.entries.has(alias)) throw new ShippingError('DUPLICATE_PROVIDER',`Duplicate provider alias: ${alias}`);
    return new OpenCarriers<R & Record<K,P>>(new Map([...this.entries,[alias,provider]]));
  }
  provider<K extends Extract<keyof R,string>>(alias: K): R[K] {
    const value = this.entries.get(alias); if (!value) throw new ShippingError('UNKNOWN_PROVIDER',`Unknown provider: ${alias}`); return value as R[K];
  }
  compareRates(jobs:readonly RateJob<R>[],options?:ExecutionOptions){return compareRates<R>(alias=>this.find(alias),jobs,options);}
  selectRate<T extends ComparedRate>(input:RateComparison<T>|readonly T[],options:RateSelectionOptions<T>){return selectRate(input,options);}
  createShipmentBatch(jobs:readonly ShipmentJob<R>[],options?:ExecutionOptions){return createShipmentBatch<R>(alias=>this.find(alias),jobs,options);}
  find(alias: string): ProviderIdentity | undefined { return this.entries.get(alias); }
  list(): readonly string[] { return Object.freeze([...this.entries.keys()]); }
}
export interface ResourceRef { readonly id: string; readonly providerId: string; readonly apiFamily: string; readonly apiVersion: string; /** SDK profile when different from native API version. */ readonly apiProfile?: string; readonly accountScope?: string }
export interface Money { readonly amount: string; readonly currency: string }
export interface Address { readonly countryCode: string; readonly locality: string; readonly region?: string; readonly postalCode?: string; readonly lines?: readonly string[] }
/** A normalized physical pickup/drop-off point; native identifiers are not interchangeable across carriers. */
export interface ServicePoint {readonly id:string;readonly providerId:string;readonly name:string;readonly kind:'parcel_shop'|'locker'|'post_office'|'collection_point'|'unknown';readonly address:Address;readonly latitude?:number;readonly longitude?:number;readonly services?:readonly string[];readonly distanceKm?:number;readonly closed?:boolean;readonly deliveryIdentifier?:string;}
export type ServicePointSearch = {readonly countryCode?:string;readonly limit?:number;readonly radiusKm?:number;readonly kind?:ServicePoint['kind']} & ({readonly latitude:number;readonly longitude:number;readonly address?:never}|{readonly address:Address;readonly latitude?:never;readonly longitude?:never});
export interface ContactAddress extends Address { readonly name: string; readonly company?: string; readonly phone?: string; readonly email?: string }
export interface Parcel { readonly reference?: string; readonly weight: {value:number; unit:'g'|'kg'|'oz'|'lb'}; readonly dimensions?: {length:number;width:number;height:number;unit:'mm'|'cm'|'m'|'in'}; readonly description?: string }
export interface RateRequest { readonly from: Address; readonly to: Address; readonly parcels: readonly Parcel[]; readonly serviceId?: string }
/** Carrier-provided estimate in comparable calendar days from dispatch; absent when unknown. */
export interface DeliveryEstimate {readonly minDays:number;readonly maxDays:number;}
export interface Rate {readonly estimatedDelivery?:DeliveryEstimate; readonly providerId: string; readonly serviceId: string; readonly total: Money; readonly tax?: Money }
export interface RateCapability { quote(input: RateRequest, options?: CallOptions): Promise<readonly Rate[]> }
export interface CreateShipmentRequest { readonly from: ContactAddress; readonly to: ContactAddress; readonly parcels: readonly Parcel[]; readonly serviceId: string; readonly reference?: string }
/** Shared document request fields; individual carriers narrow their supported formats. */
export interface ShipmentLabelOptions<F extends string = LabelFormat> { readonly labelFormat: F }
export type Incoterm = 'EXW'|'FCA'|'CPT'|'CIP'|'DAP'|'DPU'|'DDP'|'FAS'|'FOB'|'CFR'|'CIF';
export interface CustomsCommodity {
  readonly description: string;
  readonly quantity: number;
  readonly unitValue: Money;
  readonly countryOfOrigin: string;
  /** Optional manufacturing country when distinct from customs origin. */
  readonly countryOfManufacture?: string;
  readonly hsCode: string;
  /** Per-unit weights in kilograms, not line totals. */
  readonly netWeightKg: number;
  readonly grossWeightKg: number;
}
export type CustomsPurpose = 'sale'|'gift'|'sample'|'return'|'repair'|'personal';
export interface CustomsDeclaration {
  readonly declaredValue: Money;
  readonly incoterm: Incoterm;
  readonly purpose?: CustomsPurpose;
  readonly invoice: { readonly number: string; readonly date: string };
  readonly commodities: readonly CustomsCommodity[];
}
export interface ShipmentWithLabels extends Shipment {
  readonly trackingNumber: string;
  readonly labels: readonly ShippingLabel[];
  readonly documents?: readonly ShipmentDocument[];
}
export interface ShipmentDocument { readonly type: string; readonly format: string; readonly content: DocumentContent; readonly shipmentRefs: readonly ResourceRef[] }
export interface ShippingIdentifier { readonly type: string; readonly value: string }
export type DeliveryStatus = 'not_started'|'in_transit'|'out_for_delivery'|'awaiting_collection'|'delivered'|'partially_delivered'|'returning'|'returned'|'exception'|'unknown';
export interface Shipment { readonly ref: ResourceRef; readonly reference?: string; readonly providerStatus?: string; readonly parcels: readonly {id?:string; identifiers:readonly ShippingIdentifier[]}[]; readonly total?: Money }
export interface ShipmentCapability { create(input: CreateShipmentRequest, options?: CallOptions):Promise<Shipment>; get?(ref: ResourceRef,options?: CallOptions):Promise<Shipment>; cancel?(ref: ResourceRef,options?:CallOptions):Promise<void> }
export interface TrackingEvent { readonly description: string; readonly occurredAt?: string; readonly location?: string; readonly articleId?: string; readonly providerCode?: string }
export interface TrackingResult { readonly trackingId:string; readonly status:DeliveryStatus; readonly providerStatus?:string; readonly events:readonly TrackingEvent[] }
export type BatchResult<T> = readonly ({id:string;ok:true;data:T}|{id:string;ok:false;error:{code:string;message:string}})[];
export interface TrackingCapability { track(id:string,options?:CallOptions):Promise<TrackingResult>; trackBatch?(ids:readonly string[],options?:CallOptions):Promise<BatchResult<TrackingResult>> }
export type FetchTransport = (input: Request, init?: RequestInit) => Promise<Response>;

/** Labels are optional provider capabilities; renderers are independently supplied. */
export type LabelFormat = 'pdf' | 'zpl' | 'png' | 'svg' | (string & {});
export type DocumentContent = {readonly type:'url';readonly url:string} | {readonly type:'binary';readonly data:Uint8Array} | {readonly type:'text';readonly data:string} | {readonly type:'base64';readonly data:string};
export interface ShippingLabel { readonly format:LabelFormat; readonly content:DocumentContent; readonly source:'carrier'|'custom'; readonly shipmentRefs:readonly ResourceRef[]; readonly trackingNumbers?: readonly string[]; readonly copiesToPrint?: number }
export type LabelJob = {readonly ref:ResourceRef;readonly format:LabelFormat;readonly shipmentRefs:readonly ResourceRef[]} & (
  {readonly status:'pending'} | {readonly status:'completed';readonly document:ShippingLabel} | {readonly status:'failed';readonly reason:string}
);
export interface LabelTarget {readonly shipment:ResourceRef;readonly parcelIds?:readonly string[]}
export interface CreateLabelsRequest {readonly targets:readonly LabelTarget[];readonly format:LabelFormat;readonly wait?:boolean}
export interface LabelCapability<R extends CreateLabelsRequest = CreateLabelsRequest> {create(input:R,options?:CallOptions):Promise<readonly LabelJob[]>;get(job:LabelJob,options?:CallOptions):Promise<LabelJob>}
export interface ParcelLabelMetadata<M extends object = Record<string,unknown>> {readonly parcelId:string;readonly data:Readonly<M>}
export interface PreparedLabels<M extends object = Record<string,unknown>> {readonly shipment:Shipment;readonly request:CreateShipmentRequest;readonly metadata:readonly ParcelLabelMetadata<M>[]}
export interface CustomLabelCapability<M extends object = Record<string,unknown>> {prepare(input:CreateShipmentRequest,options?:CallOptions):Promise<PreparedLabels<M>>}
export interface LabelRenderer<M extends object = Record<string,unknown>> {
  readonly id:string;
  /** Template revision, independent of carrier API version. */
  readonly version:string;
  render(input:PreparedLabels<M>,options?:CallOptions):Promise<readonly ShippingLabel[]>;
}
/** No printer, PDF engine or template dependency in core. The caller supplies an approved renderer. */
export async function renderLabels<M extends object>(input:PreparedLabels<M>,renderer:LabelRenderer<M>,options?:CallOptions):Promise<readonly ShippingLabel[]> {return renderer.render(input,options);}

/** A provider-specific constructor. Keep its exact config and return type. */
export type ShipmentProviderConstructor = (config: never) => ProviderIdentity;
export type ShipmentProviderConstructors = Record<string, ShipmentProviderConstructor>;
export type ShipmentProviderConfig<C extends ShipmentProviderConstructors> = {
  [K in Extract<keyof C,string>]: {provider: K; config: Parameters<C[K]>[0]}
}[Extract<keyof C,string>];
/** Build an isolated, typed factory from explicitly selected carrier packages.
 * The core never imports carriers. Unknown provider IDs fail without fallback.
 */
export function createShipmentProviderFactory<const C extends ShipmentProviderConstructors>(constructors: C) {
  const entries = new Map<string, ShipmentProviderConstructor>(Object.entries(constructors));
  return function createShipmentProvider<const I extends ShipmentProviderConfig<C>>(input: I): ReturnType<C[I['provider']]> {
    if (!input || typeof input.provider !== 'string') throw new ShippingError('INVALID_REQUEST','Provider ID is required');
    const construct = entries.get(input.provider);
    if (!construct) throw new ShippingError('UNKNOWN_PROVIDER',`Unknown provider: ${input.provider}`);
    if (!input.config || typeof input.config !== 'object') throw new ShippingError('INVALID_REQUEST','Provider configuration is required');
    // The discriminated input associates the config with the selected constructor.
    return construct(input.config as never) as ReturnType<C[I['provider']]>;
  };
}
