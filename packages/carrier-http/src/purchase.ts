import { ShippingError, uncertainWrite } from '@opencarriers/core';
import type { CallOptions, ContactAddress, FetchTransport, RateRequest, ResourceRef, ShippingLabel } from '@opencarriers/core';
import { CarrierHttp, bad, invalid, required, text, validateShippingAddress } from './index.js';

export interface PurchaseConfig<V extends string> {
  readonly accountId: string;
  readonly apiKey: string;
  readonly environment: 'test' | 'production';
  readonly transport?: FetchTransport;
  readonly baseUrl?: string;
  readonly version?: V;
}
export interface ParcelQuote extends RateRequest {
  readonly from: ContactAddress;
  readonly to: ContactAddress;
  readonly reference?: string;
}

export function singleDomesticParcel(input: ParcelQuote) {
  for (const address of [input.from, input.to]) {
    validateShippingAddress(address);
    if (address.lines!.length > 2) invalid('At most two address lines supported');
    required(address.postalCode ?? '', 'Postal code');
  }
  if (input.from.countryCode !== input.to.countryCode || 'customs' in input) invalid('Domestic shipments only');
  if (input.parcels.length !== 1) return invalid('Exactly one parcel required');
  return input.parcels[0]!;
}

export function purchaseClient(config: PurchaseConfig<string>, providerId: string, apiVersion: string,
  endpoint: string, auth: Record<string,string>) {
  const { accountId, environment } = config;
  if (!['test','production'].includes(environment)) invalid('Environment required');
  required(accountId, 'Account ID');
  const base = config.baseUrl ?? endpoint;
  const http = new CarrierHttp(base, config.transport);
  const accountScope = JSON.stringify([environment, accountId, new URL(base).href]);
  const scope = (apiFamily: string) => ({ providerId, apiVersion, apiFamily, accountScope });
  async function send(path: string, method: 'POST' | 'GET' | 'PUT', data: unknown, options?: CallOptions) {
    if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted');
    const init = { method, headers: { ...auth, Accept: 'application/json', 'Content-Type': 'application/json' },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }) };
    try { return await http.send(path, init, options); }
    catch (error) {
      if (method !== 'GET' && error instanceof ShippingError && uncertainWrite(error)) {
        throw new ShippingError(error.code, 'Operation outcome unknown. Reconcile before retrying.',
          { ...error.context, providerId, outcomeUnknown: true });
      }
      throw error;
    }
  }
  return { scope, send };
}

export function urlLabel(ref: ResourceRef, trackingNumber: string, format: string, value: unknown): ShippingLabel {
  const url = text(value);
  let parsed: URL;
  try { parsed = new URL(url); } catch { return bad('Invalid label URL'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return bad('Expected HTTPS label URL');
  return { format, source: 'carrier', shipmentRefs: [ref], trackingNumbers: [trackingNumber],
    content: { type: 'url', url } };
}
