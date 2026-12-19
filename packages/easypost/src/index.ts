import { ShippingError, createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type { CallOptions, ContactAddress, DeliveryStatus, Rate, ResourceRef, ShipmentWithLabels, TrackingResult } from '@opencarriers/core';
import { array, assertShipmentScope, bad, invalid, location, money, normalizationFailure, object,
  required, text } from '@opencarriers/carrier-http';
import type { Json } from '@opencarriers/carrier-http';
import { purchaseClient, singleDomesticParcel, urlLabel, type ParcelQuote, type PurchaseConfig } from '@opencarriers/carrier-http/purchase';

export type EasyPostConfig = PurchaseConfig<'v2'>;
export interface EasyPostRate extends Rate {
  readonly carrierId: string;
  readonly carrierAccountId: string;
  readonly rateRef: ResourceRef & { readonly shipmentId: string };
}
export interface EasyPostShipment extends ShipmentWithLabels {
  readonly trackerRef: ResourceRef;
}
const providerId = 'easypost';

function id(value: unknown, prefix: string, fail = bad): string {
  if (typeof value !== 'string' || !value.startsWith(prefix) || !/^[a-zA-Z0-9_-]+$/.test(value.slice(prefix.length))) {
    return fail('Invalid EasyPost identifier');
  }
  return value;
}

function address(a: ContactAddress) {
  return { name: a.name, company: a.company, street1: a.lines![0], street2: a.lines![1], city: a.locality,
    state: a.region, zip: a.postalCode, country: a.countryCode, phone: a.phone, email: a.email };
}

function status(code: string): DeliveryStatus {
  switch (code) {
    case 'pre_transit': return 'not_started';
    case 'delivered': case 'out_for_delivery': case 'in_transit': return code;
    case 'available_for_pickup': return 'awaiting_collection';
    case 'return_to_sender': return 'returning';
    case 'failure': case 'error': return 'exception';
    default: return 'unknown';
  }
}

export function createEasyPost(config: EasyPostConfig) {
  const key = required(config.apiKey, 'EasyPost API key');
  const { environment } = config;
  if (!/^[A-Za-z0-9_-]+$/.test(key) || (environment === 'test' && !key.startsWith('EZTK')) ||
    (environment === 'production' && key.startsWith('EZTK'))) invalid('Check EasyPost key and environment');
  const { scope, send } = purchaseClient(config, providerId, 'v2', 'https://api.easypost.com/v2',
    { Authorization: 'Basic ' + btoa(key + ':') });

  function checkMode(row: Json) {
    if (row.mode !== environment) bad('Unexpected EasyPost mode');
  }
  async function getRates(input: ParcelQuote, options?: CallOptions): Promise<readonly EasyPostRate[]> {
    const parcel = singleDomesticParcel(input);
    const w = parcel.weight;
    const weight = w.value * ({ kg: 1000/28.349523125, g: 1/28.349523125, oz: 1, lb: 16 }[w.unit]);
    const d = parcel.dimensions;
    if (!d) return invalid('Dimensions required');
    const scale = { mm: 1/25.4, cm: 1/2.54, m: 100/2.54, in: 1 }[d.unit];
    const values = { weight, length: d.length * scale, width: d.width * scale, height: d.height * scale };
    if (Object.values(values).some(n => !Number.isFinite(n) || n <= 0)) invalid('Invalid parcel measurements');
    // Setting service on this request can buy postage. Select only on the explicit buy call.
    const response = object(await send('/shipments', 'POST', { shipment: {
      from_address: address(input.from), to_address: address(input.to), parcel: values,
      reference: input.reference, options: { label_format: 'PNG' }
    } }, options));
    checkMode(response);
    const shipmentId = id(response.id, 'shp_');
    return array(response.rates).map(value => {
      const row = object(value);
      if (row.shipment_id !== shipmentId) return bad('Rate belongs to another shipment');
      return { providerId, carrierId: text(row.carrier), carrierAccountId: text(row.carrier_account_id),
        serviceId: text(row.service), total: money(row.rate, row.currency),
        rateRef: { ...scope('rate'), shipmentId, id: id(row.id, 'rate_') } };
    }).filter(rate => !input.serviceId || input.serviceId === rate.serviceId);
  }

  async function createShipment(input: { rate: EasyPostRate['rateRef'] }, options?: CallOptions): Promise<EasyPostShipment> {
    assertShipmentScope(input.rate, scope('rate'));
    const shipmentId = id(input.rate.shipmentId, 'shp_', invalid);
    const rateId = id(input.rate.id, 'rate_', invalid);
    const result = await send('/shipments/' + shipmentId + '/buy', 'POST', { rate: { id: rateId } }, options);
    try {
      const row = object(result);
      checkMode(row);
      const rate = object(row.selected_rate);
      if (row.id !== shipmentId || rate.id !== rateId) return bad('Unexpected EasyPost purchase');
      const ref = { ...scope('shipment'), id: shipmentId };
      const trackingNumber = text(row.tracking_code);
      const tracker = object(row.tracker);
      if (tracker.tracking_code !== trackingNumber || tracker.shipment_id !== shipmentId) return bad('Unexpected tracker');
      const label = object(row.postage_label);
      if (!['image/png', 'png'].includes(text(label.label_file_type).toLowerCase())) return bad('Expected PNG postage');
      return { ref, trackingNumber, trackerRef: { ...scope('tracker'), id: id(tracker.id, 'trk_') },
        total: money(rate.rate, rate.currency), parcels: [{ identifiers: [{ type: 'tracking', value: trackingNumber }] }],
        labels: [urlLabel(ref, trackingNumber, 'png', label.label_url)] };
    } catch (error) { return normalizationFailure(error, providerId, shipmentId); }
  }

  async function trackShipment(trackerId: string, options?: CallOptions): Promise<TrackingResult> {
    const row = object(await send('/trackers/' + id(trackerId, 'trk_', invalid), 'GET', undefined, options));
    checkMode(row);
    if (row.id !== trackerId) return bad('Unexpected EasyPost tracker');
    const providerStatus = text(row.status);
    return { trackingId: text(row.tracking_code), providerStatus, status: status(providerStatus),
      events: array(row.tracking_details).map(value => {
        const scan = object(value);
        const place = object(scan.tracking_location ?? {});
        const city = location(place.city, place.state, place.country);
        return { description: text(scan.message), occurredAt: text(scan.datetime),
          ...(city ? { location: city } : {}), providerCode: text(scan.status) };
      }) };
  }

  async function requestRefund(ref: ResourceRef, options?: CallOptions) {
    assertShipmentScope(ref, scope('shipment'));
    const shipmentId = id(ref.id, 'shp_', invalid);
    const result = await send('/shipments/' + shipmentId + '/refund', 'POST', undefined, options);
    try {
      const row = object(result);
      checkMode(row);
      if (row.id !== shipmentId) return bad('Unexpected EasyPost refund');
      switch (row.refund_status) {
        case 'submitted': case 'refunded': case 'rejected': case 'not_applicable': return row.refund_status;
        default: return bad('Unexpected EasyPost refund status');
      }
    } catch {
      throw new ShippingError('INVALID_RESPONSE', 'Reconcile EasyPost refund before retrying',
        { outcomeUnknown: true, providerId, resourceId: shipmentId });
    }
  }

  const build = () => withFacade({ ...defineProvider({ id: providerId, name: 'EasyPost', capabilities: {
    rates: { quote: getRates }, shipments: { create: createShipment }, tracking: { track: trackShipment },
    refunds: { request: requestRefund }
  } }), apiVersion: 'v2' as const }, { getRates, createShipment, trackShipment, requestRefund });
  const selector = createVersionSelector({ v2: build }, config.version ?? 'v2');
  return Object.freeze({ ...selector.default(), version: selector.version, defaultVersion: selector.defaultVersion,
    supportedVersions: selector.supportedVersions });
}
