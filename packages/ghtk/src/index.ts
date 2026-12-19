import type { OrderIdentity } from '@opencarriers/carrier-http';
import { ShippingError, createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type {
  Address, CallOptions, ContactAddress, CreateShipmentRequest, DeliveryStatus, FetchTransport, Money,
  Parcel, Rate, RateRequest, ResourceRef, Shipment, ShippingLabel, TrackingResult
} from '@opencarriers/core';
import {
  CarrierHttp, assertShipmentScope, bad, cancellationFailure, invalid, normalizationFailure,
  object, orderIdentity, required, segment, text, weightInGrams, writeFailure
} from '@opencarriers/carrier-http';
import type { Json } from '@opencarriers/carrier-http';

export interface GHTKConfig {
  readonly token: string;
  readonly partnerCode: string;
  /** Stable identifier for the GHTK account, independent of token rotation. */
  readonly accountId: string;
  readonly environment?: 'test' | 'production';
  readonly version?: 'open-api';
  readonly transport?: FetchTransport;
}

export interface GHTKAddress extends Address {
  readonly countryCode: 'VN';
  /** Province or municipality. */
  readonly region: string;
  readonly district: string;
  /** Ward or commune. */
  readonly locality: string;
  readonly lines: readonly [string, ...string[]];
  readonly street?: string;
}

type GHTKContact = GHTKAddress & ContactAddress & { readonly phone: string };
type GHTKDestination = GHTKContact & ({ readonly street: string } | { readonly hamlet: string });
type Transport = 'road' | 'fly';

export interface GHTKRateRequest extends RateRequest {
  readonly from: GHTKAddress;
  readonly to: GHTKAddress;
  readonly serviceId?: Transport;
  readonly declaredValue?: number;
}

interface BookingFields extends CreateShipmentRequest {
  readonly from: GHTKContact;
  readonly to: GHTKDestination;
  readonly serviceId: Transport;
  readonly products: readonly { readonly name: string; readonly weightKg: number; readonly quantity: number }[];
  readonly declaredValue: number;
  readonly paymentBy: 'sender' | 'recipient';
  readonly codAmount?: number;
}

export type GHTKShipmentRequest = BookingFields & OrderIdentity<'reference'>;

export interface GHTKShipment extends Shipment {
  readonly trackingNumber: string;
  readonly shippingFee?: Money;
  readonly insuranceFee?: Money;
}

const providerId = 'ghtk';
const apiVersion = 'open-api';

function address(input: GHTKAddress) {
  if (input?.countryCode !== 'VN' || !input.lines?.length) invalid('A Vietnamese street address is required');
  return {
    address: input.lines.map(line => required(line, 'Street address')).join(', '),
    province: required(input.region, 'Province name'),
    district: required(input.district, 'District name'),
    ward: required(input.locality, 'Ward name'),
    ...(input.street !== undefined ? { street: required(input.street, 'Street name') } : {})
  };
}

function pickup(input: GHTKAddress) {
  const from = address(input);
  return {
    pick_address: from.address, pick_province: from.province, pick_district: from.district, pick_ward: from.ward,
    ...(from.street !== undefined ? { pick_street: from.street } : {})
  };
}

function parcelWeight(parcels: readonly Parcel[]): number {
  const weight = parcels?.[0]?.weight;
  if (parcels?.length !== 1 || !weight) return invalid('One GHTK parcel is required');
  return weightInGrams(weight);
}

function transportMode(value: Transport): Transport {
  if (value !== 'road' && value !== 'fly') invalid('Choose GHTK road or air transport');
  return value;
}

function wholeVnd(value: number, name: string): number {
  if (!Number.isSafeInteger(value) || value < 0) invalid(`${name} must be a nonnegative whole amount in VND`);
  return value;
}

function vnd(value: unknown): Money {
  const amount = typeof value === 'number' ? String(value) : value;
  if (typeof amount !== 'string' || !/^\d+$/.test(amount) || !Number.isSafeInteger(Number(amount))) {
    return bad('Invalid GHTK fee');
  }
  return { amount, currency: 'VND' };
}

function referenceValue(reference: string): string {
  const value = required(reference, 'Order reference');
  if (value.length > 250 || value === '.' || value === '..') invalid('Invalid GHTK order reference');
  return value;
}

function statusCode(value: unknown): string {
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  const code = text(value);
  if (!/^-?\d+$/.test(code)) bad('Invalid GHTK status code');
  return code;
}

function normalizedStatus(code: string): DeliveryStatus {
  switch (code) {
    case '1': case '2': case '8': case '12': return 'not_started';
    case '3': return 'in_transit';
    case '4': return 'out_for_delivery';
    case '5': case '6': return 'delivered';
    case '20': return 'returning';
    case '11': case '21': return 'returned';
    case '-1': case '7': case '9': case '10': case '13': return 'exception';
    default: return 'unknown';
  }
}

function build(config: GHTKConfig) {
  const token = required(config.token, 'GHTK token');
  const partnerCode = required(config.partnerCode, 'GHTK partner code');
  const accountId = required(config.accountId, 'GHTK account ID');
  if (config.environment !== undefined && config.environment !== 'test' && config.environment !== 'production') {
    invalid('Invalid GHTK environment');
  }
  const base = config.environment === 'production'
    ? 'https://services.giaohangtietkiem.vn'
    : 'https://services-staging.ghtklab.com';
  const http = new CarrierHttp(base, config.transport);
  const scope = { providerId, apiFamily: 'shipping', apiVersion, accountScope: JSON.stringify([base, accountId, partnerCode]) };
  const headers = { Token: token, 'X-Client-Source': partnerCode };
  const ref = (id: string): ResourceRef => ({ ...scope, id });

  async function request(path: string, options?: CallOptions, method = 'GET', body?: object) {
    const response = object(await http.send(path, {
      method,
      headers: { ...headers, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    }, options));
    if (typeof response.success !== 'boolean') bad('Missing GHTK success indicator');
    return response;
  }

  function rejected(resourceId?: string): never {
    throw new ShippingError('PROVIDER_ERROR', 'GHTK rejected the request', {
      providerId, apiVersion, ...(resourceId ? { resourceId } : {})
    });
  }

  async function getRates(input: GHTKRateRequest, options?: CallOptions): Promise<readonly Rate[]> {
    const serviceId = transportMode(input.serviceId === undefined ? 'road' : input.serviceId);
    const query = new URLSearchParams({
      ...pickup(input.from), ...address(input.to),
      weight: String(parcelWeight(input.parcels)), transport: serviceId,
      ...(input.declaredValue !== undefined ? { value: String(wholeVnd(input.declaredValue, 'Declared value')) } : {})
    });
    const response = await request('/services/shipment/fee?' + query, options);
    if (!response.success) rejected();
    const fee = object(response.fee);
    if (fee.delivery === false) return [];
    if (fee.delivery !== true) bad('Missing GHTK delivery availability');
    const total = vnd(fee.fee);
    return Number(total.amount) === 0 ? [] : [{ providerId, serviceId, total }];
  }

  async function createShipment(input: GHTKShipmentRequest, options?: CallOptions): Promise<GHTKShipment> {
    if ('customs' in input && input.customs !== undefined) invalid('GHTK only accepts domestic bookings here');
    const reference = referenceValue(orderIdentity(input.reference, input.idempotencyKey, 'reference'));
    const weightKg = parcelWeight(input.parcels) / 1000;
    const from = pickup(input.from);
    const to = address(input.to);
    const hamlet = 'hamlet' in input.to ? required(input.to.hamlet, 'Delivery hamlet') : undefined;
    if (!to.street && !hamlet) invalid('A GHTK delivery street or hamlet is required');
    if (input.paymentBy !== 'sender' && input.paymentBy !== 'recipient') invalid('Choose who pays the shipping fee');
    if (!input.products?.length) invalid('At least one GHTK product is required');
    const products = input.products.map(product => {
      if (!Number.isFinite(product.weightKg) || product.weightKg <= 0
        || !Number.isSafeInteger(product.quantity) || product.quantity <= 0) invalid('Invalid GHTK product weight or quantity');
      return { name: required(product.name, 'Product name'), weight: product.weightKg, quantity: product.quantity };
    });
    if (products.reduce((total, product) => total + product.weight * product.quantity, 0) > weightKg + 1e-9) {
      invalid('GHTK product weights exceed the parcel weight');
    }
    const order = {
      id: reference, ...from, pick_name: required(input.from.name, 'Sender name'),
      pick_tel: required(input.from.phone, 'Sender phone'),
      name: required(input.to.name, 'Recipient name'), tel: required(input.to.phone, 'Recipient phone'),
      ...to, ...(hamlet ? { hamlet } : {}),
      use_return_address: 0, pick_money: wholeVnd(input.codAmount === undefined ? 0 : input.codAmount, 'COD amount'),
      value: wholeVnd(input.declaredValue, 'Declared value'), is_freeship: input.paymentBy === 'sender' ? 1 : 0,
      transport: transportMode(input.serviceId), total_weight: weightKg, total_box: 1
    };

    if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted before dispatch');
    let response: Json;
    try {
      response = await request('/services/shipment/order', options, 'POST', { products, order });
    } catch (error) {
      return writeFailure(error, providerId);
    }
    if (!response.success) {
      const details = response.error;
      if (details && typeof details === 'object' && 'code' in details && details.code === 'ORDER_ID_EXIST') {
        const existing = object(details);
        const resourceId = typeof existing.ghtk_label === 'string' && existing.partner_id === reference
          ? existing.ghtk_label
          : undefined;
        throw new ShippingError('PROVIDER_ERROR', 'GHTK already has an order with that reference', {
          providerId, apiVersion, providerCode: 'ORDER_ID_EXIST', ...(resourceId ? { resourceId } : {})
        });
      }
      return rejected();
    }
    let trackingNumber: string | undefined;
    try {
      const data = object(response.order);
      if (data.partner_id !== reference) bad('GHTK returned an unexpected order reference');
      trackingNumber = text(data.label);
      return {
        ref: ref(trackingNumber), trackingNumber, reference,
        parcels: [{ identifiers: [{ type: 'tracking_number', value: trackingNumber }] }],
        ...(data.status_id !== undefined ? { providerStatus: statusCode(data.status_id) } : {}),
        ...(data.fee !== undefined ? { shippingFee: vnd(data.fee) } : {}),
        ...(data.insurance_fee !== undefined ? { insuranceFee: vnd(data.insurance_fee) } : {})
      };
    } catch (error) {
      return normalizationFailure(error, providerId, trackingNumber);
    }
  }

  async function orderDetail(id: string, options?: CallOptions) {
    const response = await request('/services/shipment/v2/' + segment(id), options);
    if (!response.success) rejected();
    return object(response.order);
  }

  async function trackShipment(id: string, options?: CallOptions): Promise<TrackingResult> {
    const order = await orderDetail(id, options);
    if (order.label_id !== id) bad('GHTK returned an unexpected label ID');
    const providerStatus = statusCode(order.status);
    return { trackingId: id, status: normalizedStatus(providerStatus), providerStatus, events: [] };
  }

  async function getShipmentByReference(reference: string, options?: CallOptions): Promise<GHTKShipment> {
    const order = await orderDetail(referenceValue(reference), options);
    if (order.partner_id !== reference) bad('GHTK returned an unexpected order reference');
    const trackingNumber = text(order.label_id);
    return {
      ref: ref(trackingNumber), trackingNumber, reference, providerStatus: statusCode(order.status), parcels: [],
      ...(order.ship_money !== undefined ? { shippingFee: vnd(order.ship_money) } : {}),
      ...(order.insurance !== undefined ? { insuranceFee: vnd(order.insurance) } : {})
    };
  }

  async function getLabel(shipment: ResourceRef, options?: CallOptions): Promise<ShippingLabel> {
    assertShipmentScope(shipment, scope);
    const response = await http.response('/services/label/' + segment(shipment.id) + '?page_size=A6', {
      method: 'GET', headers: { ...headers, Accept: 'application/pdf' }
    }, options);
    if (response.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/pdf') {
      bad('GHTK did not return a PDF label');
    }
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch {
      throw new ShippingError(options?.signal?.aborted ? 'ABORTED' : 'NETWORK_ERROR',
        'GHTK label download interrupted', { providerId, apiVersion, resourceId: shipment.id });
    }
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') bad('Invalid GHTK PDF label');
    return { format: 'pdf', source: 'carrier', content: { type: 'binary', data: bytes }, shipmentRefs: [shipment] };
  }

  async function cancelShipment(shipment: ResourceRef, options?: CallOptions): Promise<void> {
    assertShipmentScope(shipment, scope);
    const path = '/services/shipment/cancel/' + segment(shipment.id);
    if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted before dispatch');
    try {
      const response = await request(path, options, 'POST');
      if (!response.success) rejected(shipment.id);
    } catch (error) {
      return cancellationFailure(error, shipment);
    }
  }

  const capabilities = {
    rates: { quote: getRates },
    shipments: { create: createShipment, cancel: cancelShipment, getByReference: getShipmentByReference },
    tracking: { track: trackShipment },
    labels: { get: getLabel }
  };
  return withFacade(
    { ...defineProvider({ id: providerId, name: 'GHTK', capabilities }), apiVersion },
    { getRates, createShipment, trackShipment, getShipmentByReference, getLabel, cancelShipment }
  );
}

export function createGHTK(config: GHTKConfig) {
  const snapshot = { ...config };
  const selector = createVersionSelector({ [apiVersion]: () => build(snapshot) }, config.version ?? apiVersion);
  return Object.freeze({
    ...selector.default(), version: selector.version, defaultVersion: selector.defaultVersion,
    supportedVersions: selector.supportedVersions
  });
}
