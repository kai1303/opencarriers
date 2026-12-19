import { ShippingError, createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type { CallOptions, ContactAddress, DeliveryStatus, Rate, ResourceRef, ShipmentWithLabels, TrackingResult } from '@opencarriers/core';
import { array, assertShipmentScope, bad, cancellationFailure, invalid, location, metric, money, normalizationFailure,
  object,  required, text } from '@opencarriers/carrier-http';
import type { Json } from '@opencarriers/carrier-http';
import { purchaseClient, singleDomesticParcel, urlLabel, type ParcelQuote, type PurchaseConfig } from '@opencarriers/carrier-http/purchase';

export type ShipEngineConfig = PurchaseConfig<'v1'>;
export interface ShipEngineRate extends Rate {
  readonly carrierId: string;
  readonly rateRef: ResourceRef;
}
const providerId = 'shipengine';

function id(value: unknown, fail = bad): string {
  if (typeof value !== 'string' || !/^se-[\w-]+$/.test(value)) return fail('Invalid ShipEngine identifier');
  return value;
}
function address(a: ContactAddress) {
  return { name: a.name, company_name: a.company, address_line1: a.lines![0], address_line2: a.lines![1],
    city_locality: a.locality, state_province: required(a.region ?? '', 'State or province'),
    postal_code: a.postalCode, country_code: a.countryCode, phone: a.phone, email: a.email };
}

// Add itemized amounts in decimal units without floating point accumulation.
function total(row: Json) {
  const currency = text(object(row.shipping_amount).currency).toUpperCase();
  const parts = [row.shipping_amount, row.insurance_amount, row.confirmation_amount, row.other_amount]
    .filter(x => x != null).map(value => {
      const part = object(value);
      const price = money(part.amount, text(part.currency).toUpperCase());
      if (price.currency !== currency || price.amount.length > 30) return bad('Invalid ShipEngine charge');
      return price.amount.split('.');
    });
  const digits = Math.max(...parts.map(([, fraction]) => fraction?.length ?? 0));
  const sum = parts.reduce((value, [whole, fraction = '']) =>
    value + BigInt(whole! + fraction.padEnd(digits, '0')), 0n).toString().padStart(digits + 1, '0');
  return money(digits ? sum.slice(0, -digits) + '.' + sum.slice(-digits) : sum, currency);
}
function status(code: string): DeliveryStatus {
  switch (code) {
    case 'AC': case 'NY': return 'not_started';
    case 'IT': return 'in_transit';
    case 'DE': return 'delivered';
    case 'EX': case 'AT': return 'exception';
    case 'SP': return 'awaiting_collection';
    default: return 'unknown';
  }
}

export function createShipEngine(config: ShipEngineConfig) {
  const key = required(config.apiKey, 'ShipEngine API key');
  if (!/^[!-~]+$/.test(key) || (config.environment === 'test') !== key.startsWith('TEST_')) {
    invalid('Check ShipEngine key and environment');
  }
  const { scope, send } = purchaseClient(config, providerId, 'v1', 'https://api.shipengine.com/v1', { 'API-Key': key });

  async function getRates(input: ParcelQuote & { carrierIds: readonly string[] }, options?: CallOptions): Promise<readonly ShipEngineRate[]> {
    const parcel = metric(singleDomesticParcel(input));
    if (!Array.isArray(input.carrierIds) || !input.carrierIds.length) invalid('Carrier IDs required');
    const carrierIds = input.carrierIds.map(value => id(value, invalid));
    const result = object(await send('/rates', 'POST', { rate_options: { carrier_ids: carrierIds }, shipment: {
      ship_from: address(input.from), ship_to: address(input.to), external_shipment_id: input.reference,
      packages: [{ weight: { value: Math.round(parcel.weight * 1000), unit: 'gram' }, dimensions: { ...parcel.dimensions, unit: 'centimeter' } }]
    } }, options));
    const response = object(result.rate_response);
    if (response.status && response.status !== 'completed') throw new ShippingError('PROVIDER_ERROR', 'ShipEngine rating incomplete');
    return array(response.rates).map(object).filter(row => row.validation_status !== 'error').map(row => {
      const carrierId = id(row.carrier_id);
      if (!carrierIds.includes(carrierId)) return bad('Unexpected ShipEngine carrier');
      return { providerId, carrierId, serviceId: text(row.service_code), total: total(row),
        rateRef: { ...scope('rate'), id: id(row.rate_id) } };
    }).filter(rate => !input.serviceId || rate.serviceId === input.serviceId);
  }

  async function createShipment(input: { rate: ResourceRef; labelFormat?: 'pdf' | 'png' | 'zpl' }, options?: CallOptions): Promise<ShipmentWithLabels> {
    assertShipmentScope(input.rate, scope('rate'));
    const format = input.labelFormat ?? 'pdf';
    if (!['pdf','png','zpl'].includes(format)) invalid('Unsupported label format');
    const result = await send('/labels/rates/' + id(input.rate.id, invalid), 'POST',
      { label_format: format, label_layout: '4x6' }, options);
    let labelId: string | undefined;
    try {
      const row = object(result);
      labelId = id(row.label_id);
      if (row.status !== 'completed' || row.voided === true || row.label_format !== format) return bad('Label unavailable');
      const ref = { ...scope('label'), id: labelId };
      const trackingNumber = text(row.tracking_number);
      return { ref, trackingNumber, parcels: [{ identifiers: [{ type: 'tracking', value: trackingNumber }] }],
        labels: [urlLabel(ref, trackingNumber, format, object(row.label_download)[format])] };
    } catch (error) { return normalizationFailure(error, providerId, labelId); }
  }

  async function trackShipment(labelId: string, options?: CallOptions): Promise<TrackingResult> {
    const row = object(await send('/labels/' + id(labelId, invalid) + '/track', 'GET', undefined, options));
    if (row.label_id !== undefined && row.label_id !== labelId) return bad('Unexpected ShipEngine label');
    const providerStatus = text(row.status_code);
    return { trackingId: text(row.tracking_number), providerStatus, status: status(providerStatus),
      events: array(row.events ?? []).map(value => {
        const event = object(value);
        const city = location(event.city_locality, event.state_province, event.country_code);
        return { description: text(event.description), occurredAt: text(event.occurred_at),
          ...(city ? { location: city } : {}), ...(event.event_code ? { providerCode: text(event.event_code) } : {}) };
      }) };
  }

  async function cancelShipment(ref: ResourceRef, options?: CallOptions): Promise<void> {
    assertShipmentScope(ref, scope('label'));
    const labelId = id(ref.id, invalid);
    if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted');
    try {
      const row = object(await send('/labels/' + labelId + '/void', 'PUT', undefined, options));
      if (row.approved === false) throw new ShippingError('PROVIDER_ERROR', 'ShipEngine denied the void');
      if (row.approved !== true) bad('ShipEngine void unconfirmed');
    } catch (error) { return cancellationFailure(error, ref); }
  }

  const build = () => withFacade({ ...defineProvider({ id: providerId, name: 'ShipEngine', capabilities: {
    rates: { quote: getRates }, shipments: { create: createShipment, cancel: cancelShipment },
    tracking: { track: trackShipment }
  } }), apiVersion: 'v1' as const }, { getRates, createShipment, trackShipment, cancelShipment });
  const selector = createVersionSelector({ v1: build }, config.version ?? 'v1');
  return Object.freeze({ ...selector.default(), version: selector.version, defaultVersion: selector.defaultVersion,
    supportedVersions: selector.supportedVersions });
}
