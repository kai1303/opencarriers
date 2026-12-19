import type { OrderIdentity } from '@opencarriers/carrier-http';
import { ShippingError, createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type {
  Address, CallOptions, ContactAddress, CreateShipmentRequest, DeliveryStatus, FetchTransport,
  Money, Parcel, Rate, RateRequest, ResourceRef, Shipment, ShippingLabel, TrackingResult
} from '@opencarriers/core';
import {
  CarrierHttp, array, assertShipmentScope, bad, cancellationFailure, invalid, metric,
  normalizationFailure, object, orderIdentity, required, text, writeFailure
} from '@opencarriers/carrier-http';

export interface GHNConfig {
  readonly token: string;
  readonly shopId: number;
  readonly environment?: 'test' | 'production';
  readonly version?: 'shipping-v2';
  readonly transport?: FetchTransport;
}

export interface GHNAddress extends Address {
  readonly countryCode: 'VN';
  /** Province or municipality name from GHN's current address catalogue. */
  readonly region: string;
  /** Ward or commune name from GHN's current address catalogue. */
  readonly locality: string;
  readonly lines: readonly [string, ...string[]];
}

type GHNContact = GHNAddress & ContactAddress & { readonly phone: string };
type GHNQuoteAddress = GHNAddress & { readonly wardId: number };

interface GHNCharges {
  readonly codAmount?: number;
  readonly insuranceValue?: number;
}

export interface GHNRateRequest extends RateRequest, GHNCharges {
  readonly from: GHNQuoteAddress;
  readonly to: GHNQuoteAddress;
  readonly serviceId?: '2';
}

interface BookingFields extends CreateShipmentRequest, GHNCharges {
  readonly from: GHNContact;
  readonly to: GHNContact;
  readonly serviceId: '2';
  readonly content: string;
  readonly paymentBy: 'sender' | 'recipient';
  readonly requiredNote: 'KHONGCHOXEMHANG' | 'CHOXEMHANGKHONGTHU' | 'CHOTHUHANG';
}

export type GHNShipmentRequest = BookingFields & OrderIdentity<'reference'>;

export interface GHNShipment extends Shipment {
  readonly trackingNumber: string;
}

const providerId = 'ghn';
const apiVersion = 'shipping-v2';
const pathPrefix = '/shiip/public-api/v2';

function boundedText(input: string, name: string, maxLength: number): string {
  const value = required(input, name);
  if (value.length > maxLength) invalid(`${name} exceeds ${maxLength} characters`);
  return value;
}

function fullAddress(address: GHNAddress): string {
  if (address?.countryCode !== 'VN' || !address.lines?.length) invalid('A Vietnamese street address is required');
  const lines = address.lines.map(line => required(line, 'Street address'));
  return boundedText([
    ...lines, required(address.locality, 'Ward name'), required(address.region, 'Province name')
  ].join(', '), 'Full address', 1024);
}

function quoteWardId(address: GHNQuoteAddress): number {
  if (!Number.isSafeInteger(address.wardId) || address.wardId <= 0) invalid('GHN ward ID is required');
  return address.wardId;
}

function measurements(parcels: readonly Parcel[]) {
  if (parcels?.length !== 1 || !parcels[0]?.weight) invalid('GHN service type 2 requires one parcel');
  const { weight, dimensions } = metric(parcels[0]!);
  const grams = Math.round(weight * 1_000);
  if (grams <= 0 || grams >= 20_000 || Object.values(dimensions).some(value => value > 200)) {
    invalid('GHN service type 2 requires weight below 20 kg and dimensions at most 200 cm');
  }
  return { weight: grams, ...dimensions };
}

function validateCharges({ codAmount, insuranceValue }: GHNCharges): void {
  if (codAmount !== undefined && (!Number.isSafeInteger(codAmount) || codAmount < 0 || codAmount > 50_000_000)) {
    invalid('GHN COD must be a whole amount from 0 to 50,000,000 VND');
  }
  if (insuranceValue !== undefined && (!Number.isSafeInteger(insuranceValue) || insuranceValue < 0 || insuranceValue > 5_000_000)) {
    invalid('GHN insurance must be a whole amount from 0 to 5,000,000 VND');
  }
}

function vnd(value: unknown): Money {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) return bad('Invalid GHN fee');
  return { amount: String(value), currency: 'VND' };
}

function status(code: string): DeliveryStatus {
  switch (code) {
    case 'ready_to_pick': case 'picking': case 'money_collect_picking': return 'not_started';
    case 'picked': case 'storing': case 'sorting': case 'transporting': return 'in_transit';
    case 'delivering': case 'money_collect_delivering': return 'out_for_delivery';
    case 'delivered': return 'delivered';
    case 'waiting_to_return': case 'return': case 'return_transporting': case 'return_sorting': case 'returning':
      return 'returning';
    case 'returned': return 'returned';
    case 'delivery_fail': case 'return_fail': case 'cancel': case 'exception': case 'lost': case 'damage': case 'scrap':
      return 'exception';
    default: return 'unknown';
  }
}

function checkAbort(options?: CallOptions): void {
  if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted before dispatch');
}

function build(config: GHNConfig) {
  const token = required(config.token, 'GHN token');
  const shopId = config.shopId;
  if (!Number.isSafeInteger(shopId) || shopId <= 0) invalid('A positive GHN shop ID is required');
  if (config.environment !== undefined && config.environment !== 'test' && config.environment !== 'production') {
    invalid('Invalid GHN environment');
  }
  const base = config.environment === 'production'
    ? 'https://online-gateway.ghn.vn'
    : 'https://dev-online-gateway.ghn.vn';
  const http = new CarrierHttp(base, config.transport);
  const scope = { providerId, apiFamily: 'shipping', apiVersion, accountScope: JSON.stringify([base, shopId]) };
  const ref = (id: string): ResourceRef => ({ ...scope, id });

  async function request(path: string, options?: CallOptions, body?: object, mutates = false): Promise<unknown> {
    const headers = { Accept: 'application/json', Token: token, ShopId: String(shopId) };
    const init = body === undefined
      ? { method: 'GET', headers }
      : { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    const envelope = object(await http.send(pathPrefix + path, init, options));
    const code = envelope.code;
    if (code === 200) return envelope.data;
    if (typeof code !== 'number' || !Number.isInteger(code) || code < 400 || code > 599) return bad('Invalid GHN response code');
    throw new ShippingError('PROVIDER_ERROR', 'GHN rejected the request', {
      providerId, apiVersion, providerCode: String(code),
      ...(mutates && (code === 408 || code >= 500) ? { outcomeUnknown: true } : {})
    });
  }

  async function getRates(input: GHNRateRequest, options?: CallOptions): Promise<readonly Rate[]> {
    if (input.serviceId !== undefined && input.serviceId !== '2') invalid('GHN service type 2 is required');
    validateCharges(input);
    const fromAddress = fullAddress(input.from);
    const toAddress = fullAddress(input.to);
    const data = object(await request('/shipping-order/fee', options, {
      is_new_from_address: true, from_ward_id_v2: quoteWardId(input.from), from_address_v2: fromAddress,
      is_new_to_address: true, to_ward_id_v2: quoteWardId(input.to), to_address_v2: toAddress,
      ...measurements(input.parcels), service_type_id: 2, cod_value: input.codAmount, insurance_value: input.insuranceValue
    }));
    return [{ providerId, serviceId: '2', total: vnd(data.total) }];
  }

  async function createShipment(input: GHNShipmentRequest, options?: CallOptions): Promise<GHNShipment> {
    if (input.serviceId !== '2') invalid('GHN service type 2 is required');
    if ('customs' in input && input.customs !== undefined) invalid('GHN only accepts domestic bookings here');
    if (input.paymentBy !== 'sender' && input.paymentBy !== 'recipient') invalid('Choose who pays the shipping fee');
    if (!['KHONGCHOXEMHANG', 'CHOXEMHANGKHONGTHU', 'CHOTHUHANG'].includes(input.requiredNote)) {
      invalid('Choose a valid GHN inspection instruction');
    }
    validateCharges(input);
    const reference = boundedText(orderIdentity(input.reference, input.idempotencyKey, 'reference'), 'Client order reference', 50);
    const fromAddress = fullAddress(input.from);
    const toAddress = fullAddress(input.to);
    const body = {
      from_name: boundedText(input.from.name, 'Sender name', 1024),
      from_phone: required(input.from.phone, 'Sender phone'),
      from_address: fromAddress, from_ward_name: input.from.locality, from_province_name: input.from.region,
      is_new_from_address: true,
      to_name: boundedText(input.to.name, 'Recipient name', 1024),
      to_phone: required(input.to.phone, 'Recipient phone'),
      to_address: toAddress, to_ward_name: input.to.locality, to_province_name: input.to.region,
      is_new_to_address: true,
      ...measurements(input.parcels), service_type_id: 2, client_order_code: reference,
      content: boundedText(input.content, 'Goods description', 2000),
      payment_type_id: input.paymentBy === 'sender' ? 1 : 2, required_note: input.requiredNote,
      cod_amount: input.codAmount, insurance_value: input.insuranceValue
    };

    checkAbort(options);
    let response: unknown;
    try {
      response = await request('/shipping-order/create', options, body, true);
    } catch (error) {
      return writeFailure(error, providerId);
    }
    let trackingNumber: string | undefined;
    try {
      const data = object(response);
      trackingNumber = text(data.order_code);
      return {
        ref: ref(trackingNumber), trackingNumber, reference,
        parcels: [{ identifiers: [{ type: 'tracking_number', value: trackingNumber }] }],
        ...(data.total_fee !== undefined ? { total: vnd(data.total_fee) } : {})
      };
    } catch (error) {
      return normalizationFailure(error, providerId, trackingNumber);
    }
  }

  async function orderDetail(path: string, query: Record<string, string>, options?: CallOptions) {
    const data = object(await request(path + '?' + new URLSearchParams(query), options));
    if (data.shop_id !== shopId) bad('GHN returned an order outside the configured shop');
    return data;
  }

  async function trackShipment(id: string, options?: CallOptions): Promise<TrackingResult> {
    const data = await orderDetail('/shipping-order/detail', { order_code: required(id, 'GHN tracking code') }, options);
    if (data.order_code !== id) bad('GHN returned an unexpected tracking code');
    const providerStatus = text(data.status);
    return { trackingId: id, status: status(providerStatus), providerStatus, events: [] };
  }

  async function getShipmentByReference(reference: string, options?: CallOptions): Promise<GHNShipment> {
    const data = await orderDetail('/shipping-order/detail-by-client-code', {
      client_order_code: boundedText(reference, 'Client order reference', 50)
    }, options);
    if (data.client_order_code !== reference) bad('GHN returned an unexpected client order reference');
    const trackingNumber = text(data.order_code);
    return {
      ref: ref(trackingNumber), trackingNumber, reference, providerStatus: text(data.status),
      parcels: data.service_type_id === 2 ? [{ identifiers: [{ type: 'tracking_number', value: trackingNumber }] }] : []
    };
  }

  async function getLabel(shipment: ResourceRef, options?: CallOptions): Promise<ShippingLabel> {
    assertShipmentScope(shipment, scope);
    const data = object(await request('/a5/gen-token', options, { order_codes: [shipment.id] }));
    const url = new URL('/a5/public-api/printA5', base);
    url.searchParams.set('token', text(data.token));
    return { format: 'html', source: 'carrier', content: { type: 'url', url: url.href }, shipmentRefs: [shipment] };
  }

  async function cancelShipment(shipment: ResourceRef, options?: CallOptions): Promise<void> {
    assertShipmentScope(shipment, scope);
    checkAbort(options);
    try {
      const rows = array(await request('/switch-status/cancel', options, { order_codes: [shipment.id] }, true));
      if (rows.length !== 1) bad('Expected exactly one GHN cancellation result');
      const result = object(rows[0]);
      if (result.order_code !== shipment.id || typeof result.result !== 'boolean') bad('Invalid GHN cancellation result');
      if (!result.result) throw new ShippingError('PROVIDER_ERROR', 'GHN declined cancellation', {
        providerId, apiVersion, resourceId: shipment.id
      });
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
    { ...defineProvider({ id: providerId, name: 'GHN', capabilities }), apiVersion },
    { getRates, createShipment, trackShipment, getShipmentByReference, getLabel, cancelShipment }
  );
}

export function createGHN(config: GHNConfig) {
  const snapshot = { ...config };
  const selector = createVersionSelector({ [apiVersion]: () => build(snapshot) }, config.version ?? apiVersion);
  return Object.freeze({
    ...selector.default(), version: selector.version, defaultVersion: selector.defaultVersion,
    supportedVersions: selector.supportedVersions
  });
}
