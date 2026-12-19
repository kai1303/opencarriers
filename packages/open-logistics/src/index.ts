import { ShippingError, createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type {
  Address, CallOptions, ContactAddress, DeliveryStatus, FetchTransport, Money, Parcel, Rate,
  RateRequest, ResourceRef, Shipment, ShippingLabel, TrackingEvent, TrackingResult
} from '@opencarriers/core';
import {
  CarrierHttp, array, assertShipmentScope, bad, cancellationFailure, dateOnly, invalid, labelBytes,
  normalizationFailure, object, required, segment, text, writeFailure
} from '@opencarriers/carrier-http';
import type { Json } from '@opencarriers/carrier-http';

export interface OpenLogisticsConfig {
  readonly baseUrl: string;
  readonly apiKey: string;
  /** Stable identity for the API account so persisted references survive key rotation. */
  readonly accountId: string;
  readonly connectedAccount?: string;
  readonly shippingVersion?: string;
  readonly version?: 'draft-0.1';
  readonly transport?: FetchTransport;
}

type QuoteAddress = Address & Partial<ContactAddress> & ({ name: string } | { company: string });
type LabelFormat = 'pdf' | 'png' | 'zpl' | 'epl' | 'gif' | 'jpg';

export interface OpenLogisticsRateRequest extends RateRequest {
  readonly idempotencyKey?: string;
  readonly from: QuoteAddress;
  readonly to: QuoteAddress;
  readonly carrierId?: string;
}

export interface OpenLogisticsRate extends Rate {
  /** Additional fields the carrier requires before purchase. Update the request and re-quote. */
  readonly requires: readonly string[];
  readonly rateRef: ResourceRef;
  readonly carrierId: string;
  readonly connectionId?: string;
  readonly expiresAt: number;
}

export interface OpenLogisticsRateQuote {
  readonly id: string;
  readonly expiresAt: number;
  readonly rates: readonly OpenLogisticsRate[];
  readonly errors: readonly { readonly connection: string; readonly code: string; readonly carrier?: string }[];
}

export interface OpenLogisticsPurchase {
  readonly rate: ResourceRef;
  readonly idempotencyKey: string;
  readonly reference?: string;
  readonly labelFormat?: LabelFormat;
}

export interface OpenLogisticsShipment extends Shipment {
  readonly labels: readonly ShippingLabel[];
  readonly trackingNumber?: string;
  readonly trackerRef?: ResourceRef;
}

const providerId = 'open-logistics';
const apiVersion = 'draft-0.1';
const labelFormats = ['pdf', 'png', 'zpl', 'epl', 'gif', 'jpg'] as const;

function contact(value: QuoteAddress) {
  if (!/^[A-Z]{2}$/.test(value?.countryCode ?? '')) invalid('Two-letter country code is required');
  if (!optionalText(value.name) && !optionalText(value.company)) invalid('Contact name or company is required');
  if (['US', 'CA', 'AU', 'MX', 'BR', 'IN', 'CN'].includes(value.countryCode)) {
    if (!/^[A-Z0-9]{1,3}$/.test(value.region ?? '')) invalid('Subdivision code without a country prefix required');
    required(value.postalCode ?? '', 'Postal code');
  }
  const lines = value.lines;
  if (!lines?.length || lines.length > 2) invalid('One or two address lines are required');
  return {
    name: value.name, company: value.company, phone: value.phone, email: value.email,
    address: {
      country: value.countryCode, city: required(value.locality, 'City'), state: value.region,
      postal_code: value.postalCode, line1: required(lines![0]!, 'Street address'), line2: lines![1]
    }
  };
}

function positive(value: number): number {
  if (!Number.isFinite(value) || value <= 0) invalid('Parcel measurements must be finite and positive');
  return value;
}

function handlingUnit(parcel: Parcel) {
  const { weight, dimensions } = parcel;
  if (!weight || !['g', 'kg', 'oz', 'lb'].includes(weight.unit)) invalid('Invalid parcel weight unit');
  let size;
  if (dimensions) {
    const { unit, length, width, height } = dimensions;
    if (!['mm', 'cm', 'm', 'in'].includes(unit)) invalid('Invalid parcel dimension unit');
    const scale = unit === 'm' ? 100 : 1;
    size = { length: positive(length * scale), width: positive(width * scale), height: positive(height * scale), unit: unit === 'm' ? 'cm' : unit };
  }
  return {
    weight: { value: positive(weight.value), unit: weight.unit },
    dimensions: size, reference: parcel.reference, description: parcel.description
  };
}

function optionalText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function timestamp(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) return bad('Invalid resource timestamp');
  return value;
}

function money(input: unknown): Money {
  const value = object(input);
  if (typeof value.amount !== 'number' || !Number.isSafeInteger(value.amount) || value.amount < 0
    || typeof value.currency !== 'string' || !/^[a-z]{3}$/.test(value.currency)) return bad('Invalid amount in minor units');
  const currency = value.currency.toUpperCase();
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits!;
  const amount = String(value.amount).padStart(digits + 1, '0');
  return { amount: digits === 0 ? amount : amount.slice(0, -digits) + '.' + amount.slice(-digits), currency };
}

function resourceId(value: unknown, prefix: string, fail = bad): string {
  if (typeof value !== 'string' || !value.startsWith(prefix) || value.length === prefix.length || value.length > 255) {
    return fail('Unexpected Open Logistics resource identifier');
  }
  return value;
}

function idempotencyKey(value: string): string {
  const key = required(value, 'Idempotency key');
  if (key.length > 255 || !/^[!-~]+$/.test(key)) invalid('Invalid Open Logistics idempotency key');
  return key;
}

function httpsUrl(value: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { return invalid('An HTTPS URL is required'); }
  if (url.protocol !== 'https:' || url.username || url.password) invalid('An HTTPS URL without credentials is required');
  return url;
}

function labelContent(document: Json, format: string): ShippingLabel['content'] {
  const inline = optionalText(document.data);
  if (inline) return { type: 'base64', data: labelBytes(inline, format) };
  const value = text(document.url);
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return { type: 'url', url: value };
  } catch { /* An invalid carrier document URL is reported below. */ }
  return bad('Invalid Open Logistics label URL');
}

function normalizeStatus(status: string): DeliveryStatus {
  switch (status) {
    case 'pre_transit': return 'not_started';
    case 'available_for_pickup': return 'awaiting_collection';
    case 'return_to_sender': return 'returning';
    case 'cancelled': return 'exception';
    case 'in_transit': case 'out_for_delivery': case 'delivered': case 'returned': case 'exception': return status;
    default: return 'unknown';
  }
}

function trackingEvent(value: unknown): TrackingEvent {
  const data = object(value);
  const providerCode = optionalText(data.carrier_code);
  const location = data.location == null ? undefined : object(data.location);
  const place = location && [location.city, location.state, location.country].map(optionalText).filter(Boolean).join(', ');
  return {
    description: optionalText(data.description) ?? text(data.status),
    occurredAt: text(data.occurred_at),
    ...(providerCode ? { providerCode } : {}),
    ...(place ? { location: place } : {})
  };
}

function build(config: OpenLogisticsConfig) {
  const url = httpsUrl(config.baseUrl);
  if (url.pathname !== '/' || url.search || url.hash) invalid('Use the implementer origin without a path, query, or fragment');
  const key = required(config.apiKey, 'Open Logistics API key');
  if (!/^[sr]k_(test|live)_[A-Za-z0-9._~+/-]+=*$/.test(key)) invalid('An Open Logistics test or live API key is required');
  const live = /^[sr]k_live_/.test(key);
  const account = required(config.accountId, 'Open Logistics account ID');
  const connected = config.connectedAccount;
  if (connected !== undefined && (!/^acct_[!-~]+$/.test(connected) || connected.length > 255)) invalid('Invalid connected account ID');
  const shippingVersion = config.shippingVersion === undefined ? undefined : dateOnly(config.shippingVersion);
  const http = new CarrierHttp(url.origin, config.transport);
  const headers = {
    Accept: 'application/json', Authorization: 'Bearer ' + key,
    ...(connected ? { 'Shipping-Account': connected } : {}),
    ...(shippingVersion ? { 'Shipping-Version': shippingVersion } : {})
  };
  const accountScope = JSON.stringify([url.origin, account, connected, live, shippingVersion]);
  const scope = (apiFamily: string) => ({ providerId, apiVersion, apiFamily, accountScope });
  const ref = (id: string, family: string): ResourceRef => ({ ...scope(family), id });

  function resource(value: unknown, name: string): Json {
    const data = object(value);
    if (data.object !== name || data.livemode !== live || (connected && data.account !== connected)) {
      bad('Unexpected Open Logistics object, account, or test mode');
    }
    return data;
  }

  function init(body?: object, key?: string): RequestInit {
    return body === undefined ? { method: 'GET', headers } : {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', ...(key ? { 'Idempotency-Key': key } : {}) },
      body: JSON.stringify(body)
    };
  }

  async function write(path: string, body: object, key: string, options?: CallOptions): Promise<Json> {
    const response = await http.response(path, init(body, key), options, [409, 422]);
    let payload: unknown;
    try { payload = await response.json(); } catch { return bad('Invalid Open Logistics response'); }
    if (response.ok) return object(payload);

    const error = object(object(payload).error);
    const code = text(error.code);
    const id = optionalText(error.shipment);
    const pending = response.status === 409 && code === 'request_in_progress';
    const retryAfter = response.headers.get('Retry-After');
    throw new ShippingError('PROVIDER_ERROR', pending
      ? 'Open Logistics is still processing this key. Reconcile or retry with the same key.'
      : 'Open Logistics rejected the request', {
      ...(pending ? { outcomeUnknown: true } : {}),
      ...(retryAfter ? { retryAfter } : {}),
      providerId, apiVersion, httpStatus: response.status, providerCode: code,
      ...(id?.startsWith('shp_') ? { resourceId: id } : {})
    });
  }

  async function getRateQuote(input: OpenLogisticsRateRequest, options?: CallOptions): Promise<OpenLogisticsRateQuote> {
    const shipFrom = contact(input.from);
    const shipTo = contact(input.to);
    if (input.from.countryCode !== input.to.countryCode || ('customs' in input && input.customs !== undefined)) {
      invalid('The Open Logistics draft adapter currently quotes domestic parcels only');
    }
    if (!input.parcels?.length || input.parcels.length > 99) invalid('Provide one to 99 parcels');
    if (input.carrierId !== undefined && !/^[a-z][a-z0-9_-]*$/.test(input.carrierId)) invalid('Invalid carrier ID');
    const reply = await http.send('/v1/rates', init({
      ship_from: shipFrom, ship_to: shipTo, handling_units: input.parcels.map(handlingUnit),
      ...(input.carrierId ? { carrier_configs: { [input.carrierId]: { service: input.serviceId } } } : {})
    }, input.idempotencyKey === undefined ? undefined : idempotencyKey(input.idempotencyKey)), options);
    const quote = resource(reply, 'rate_quote');
    const rates = array(quote.rates).map(value => {
      const rate = object(value);
      if (rate.object !== 'rate') bad('Unexpected Open Logistics rate object');
      const service = object(rate.service);
      const carrierId = text(service.carrier);
      const connectionId = optionalText(service.connection);
      const delivery = rate.delivery == null ? undefined : object(rate.delivery);
      const days = delivery?.days;
      return {
        providerId, carrierId, serviceId: text(service.code),
        rateRef: ref(resourceId(rate.id, 'rate_'), 'rate'),
        expiresAt: timestamp(rate.expires_at),
        total: money(rate.total),
        requires: rate.requires === undefined ? [] : array(rate.requires).map(text),
        ...(connectionId ? { connectionId } : {}),
        ...(delivery?.business_days === false && typeof days === 'number' && Number.isSafeInteger(days) && days >= 0
          ? { estimatedDelivery: { minDays: days, maxDays: days } } : {})
      };
    }).filter(rate => (!input.carrierId || rate.carrierId === input.carrierId)
      && (!input.serviceId || rate.serviceId === input.serviceId));
    const errors = array(quote.errors).map(value => {
      const item = object(value);
      const carrier = optionalText(item.carrier);
      return { connection: text(item.connection), code: text(item.code), ...(carrier ? { carrier } : {}) };
    });
    return { id: resourceId(quote.id, 'rq_'), expiresAt: timestamp(quote.expires_at), rates, errors };
  }

  async function getRates(input: OpenLogisticsRateRequest, options?: CallOptions): Promise<readonly OpenLogisticsRate[]> {
    return (await getRateQuote(input, options)).rates;
  }

  function normalizeShipment(data: Json, id: string): OpenLogisticsShipment {
    const shipmentRef = ref(id, 'shipment');
    const parcels = array(data.handling_units ?? []).map(value => {
      const unit = object(value);
      const number = optionalText(unit.tracking_number);
      return { id: resourceId(unit.id, 'hu_'), identifiers: number ? [{ type: 'tracking_number', value: number }] : [] };
    });
    const tracking = data.tracking == null ? undefined : object(data.tracking);
    const tracker = tracking?.tracker;
    const trackerId = tracker == null ? undefined : resourceId(typeof tracker === 'string' ? tracker : object(tracker).id, 'trk_');
    const trackingNumber = optionalText(tracking?.number);
    const purchase = data.purchase == null ? undefined : object(data.purchase);
    const reference = optionalText(data.reference);
    const labels = array(data.documents ?? []).map(object).filter(document => document.type === 'label').map(document => {
      const format = text(document.format);
      const identifiers = parcels.find(unit => unit.id === document.handling_unit)?.identifiers;
      const trackingNumbers = identifiers?.map(identifier => identifier.value);
      return {
        source: 'carrier' as const, format, content: labelContent(document, format), shipmentRefs: [shipmentRef],
        ...(trackingNumbers?.length ? { trackingNumbers } : {})
      };
    });
    return {
      ref: shipmentRef, parcels, labels, providerStatus: text(data.status),
      ...(reference ? { reference } : {}),
      ...(trackingNumber ? { trackingNumber } : {}),
      ...(trackerId ? { trackerRef: ref(trackerId, 'tracker') } : {}),
      ...(purchase?.amount != null ? { total: money(purchase.amount) } : {})
    };
  }

  async function createShipment(input: OpenLogisticsPurchase, options?: CallOptions): Promise<OpenLogisticsShipment> {
    assertShipmentScope(input.rate, scope('rate'));
    const rate = resourceId(input.rate.id, 'rate_', invalid);
    const key = idempotencyKey(input.idempotencyKey);
    if (input.reference !== undefined && (typeof input.reference !== 'string' || input.reference.length > 35)) {
      invalid('Open Logistics references may have at most 35 characters');
    }
    if (input.labelFormat !== undefined && !labelFormats.includes(input.labelFormat)) invalid('Unsupported Open Logistics label format');
    if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted before dispatch');
    let data: Json;
    try {
      data = resource(await write('/v1/shipments', {
        purchase: { rate, ...(input.labelFormat ? { label_format: { format: input.labelFormat } } : {}) },
        reference: input.reference
      }, key, options), 'shipment');
    } catch (error) {
      return writeFailure(error, providerId);
    }
    let id: string | undefined;
    try {
      id = resourceId(data.id, 'shp_');
      if (data.status === 'purchasing') throw new ShippingError('TIMEOUT', 'Open Logistics is still reconciling the purchase', {
        providerId, apiVersion, outcomeUnknown: true, resourceId: id
      });
      if (data.status !== 'purchased') bad('Open Logistics did not report a completed purchase');
      return normalizeShipment(data, id);
    } catch (error) {
      if (error instanceof ShippingError && error.context.outcomeUnknown) throw error;
      return normalizationFailure(error, providerId, id);
    }
  }

  async function getShipment(shipment: ResourceRef | string, options?: CallOptions): Promise<OpenLogisticsShipment> {
    if (typeof shipment !== 'string') assertShipmentScope(shipment, scope('shipment'));
    const id = resourceId(typeof shipment === 'string' ? shipment : shipment.id, 'shp_', invalid);
    const data = resource(await http.send('/v1/shipments/' + segment(id), init(), options), 'shipment');
    if (data.id !== id) bad('Unexpected Open Logistics shipment ID');
    return normalizeShipment(data, id);
  }

  async function getTracking(tracker: ResourceRef, options?: CallOptions): Promise<TrackingResult> {
    assertShipmentScope(tracker, scope('tracker'));
    const id = resourceId(tracker.id, 'trk_', invalid);
    const data = resource(await http.send('/v1/trackers/' + segment(id), init(), options), 'tracker');
    if (data.id !== id) bad('Unexpected Open Logistics tracker ID');
    const providerStatus = text(data.status);
    return {
      trackingId: text(data.tracking_number), providerStatus, status: normalizeStatus(providerStatus),
      events: array(data.events ?? []).map(trackingEvent)
    };
  }

  async function cancelShipment(shipment: ResourceRef, keyOrOptions: string | (CallOptions & { idempotencyKey: string }), options?: CallOptions): Promise<void> {
    assertShipmentScope(shipment, scope('shipment'));
    const id = resourceId(shipment.id, 'shp_', invalid);
    const key = idempotencyKey(typeof keyOrOptions === 'string' ? keyOrOptions : keyOrOptions?.idempotencyKey);
    if (typeof keyOrOptions !== 'string') options = keyOrOptions;
    if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted before dispatch');
    try {
      const data = resource(await write('/v1/shipments/' + segment(id) + '/void', { reason: 'customer_cancelled' }, key, options), 'shipment');
      if (data.id !== id) bad('Unexpected Open Logistics shipment ID');
      const voidStatus = object(object(data.purchase).void).status;
      if (data.status === 'void_failed' && voidStatus === 'failed') throw new ShippingError('PROVIDER_ERROR', 'Open Logistics declined the void', {
        providerId, apiVersion, resourceId: id
      });
      if (data.status !== 'voided' || voidStatus !== 'succeeded') bad('Open Logistics has not confirmed the void');
    } catch (error) {
      return cancellationFailure(error, shipment);
    }
  }

  const capabilities = {
    rates: { quote: getRates, getQuote: getRateQuote },
    shipments: { create: createShipment, get: getShipment, cancel: cancelShipment },
    tracking: { get: getTracking }
  };
  return withFacade(
    { ...defineProvider({ id: providerId, name: 'Open Logistics Specs', capabilities }), apiVersion },
    { getRates, getRateQuote, createShipment, getShipment, getTracking, cancelShipment }
  );
}

export function createOpenLogistics(config: OpenLogisticsConfig) {
  const snapshot = { ...config };
  const selector = createVersionSelector({ [apiVersion]: () => build(snapshot) }, config.version ?? apiVersion);
  return Object.freeze({
    ...selector.default(), version: selector.version, defaultVersion: selector.defaultVersion,
    supportedVersions: selector.supportedVersions
  });
}
