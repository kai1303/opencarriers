import { createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type { CallOptions, DeliveryStatus, TrackingResult } from '@opencarriers/core';
import { CarrierHttp, array, bad, invalid, object, required, segment, text } from '@opencarriers/carrier-http';
import type { TrackingConfig } from '@opencarriers/carrier-http/tracking';

export interface RoyalMailConfig extends TrackingConfig<'tracking-v2'> {
  credentials: { clientId: string; clientSecret: string };
  acceptTerms?: boolean;
}

function status(value: string): DeliveryStatus {
  switch (value.toUpperCase()) {
    case 'IN TRANSIT': return 'in_transit';
    case 'OUT FOR DELIVERY': return 'out_for_delivery';
    case 'DELIVERED': return 'delivered';
    case 'RETURNED TO SENDER': return 'returned';
    case 'READY FOR COLLECTION': return 'awaiting_collection';
    default: return 'unknown';
  }
}

export function createRoyalMail(config: RoyalMailConfig) {
  required(config.accountId, 'Account ID');
  if (!['test','production'].includes(config.environment)) invalid('Environment required');
  if (config.environment === 'test' && !config.baseUrl) invalid('Explicit authorized development URL required');
  const http = new CarrierHttp(config.baseUrl ?? 'https://api.royalmail.net/mailpieces/v2', config.transport);
  const headers = {
    'X-IBM-Client-Id': required(config.credentials.clientId, 'Client ID'),
    'X-IBM-Client-Secret': required(config.credentials.clientSecret, 'Client secret'),
    ...(config.acceptTerms === true ? { 'X-Accept-RMG-Terms': 'yes' } : {}), Accept: 'application/json'
  };
  async function getTrackingDetails(id: string, options?: CallOptions) {
    return object(await http.send('/' + segment(id) + '/events', { method: 'GET', headers }, options));
  }
  async function trackShipment(id: string, options?: CallOptions): Promise<TrackingResult> {
    const { mailPieces } = await getTrackingDetails(id, options);
    const pieces = Array.isArray(mailPieces) ? mailPieces : [mailPieces];
    if (pieces.length !== 1) return bad('Expected one Royal Mail piece');
    const piece = object(pieces[0]);
    const summary = object(piece.summary);
    if (![piece.mailPieceId, summary.uniqueItemId, summary.oneDBarcode].includes(id)) return bad('Mismatched Royal Mail piece');
    const providerStatus = text(summary.statusCategory);
    const events = array(piece.events ?? []).map(value => {
      const event = object(value);
      return { description: text(event.eventName), occurredAt: text(event.eventDateTime), providerCode: text(event.eventCode),
        ...(event.locationName ? { location: text(event.locationName) } : {}) };
    });
    return { trackingId: id, status: status(providerStatus), providerStatus, events };
  }
  const build = () => withFacade({ ...defineProvider({ id: 'royal-mail', name: 'Royal Mail',
    capabilities: { tracking: { track: trackShipment }, nativeTracking: { getTrackingDetails } },
    extensions: { client: { getTrackingDetails } } }), apiVersion: 'tracking-v2' as const }, { getTrackingDetails, trackShipment });
  const selector = createVersionSelector({ 'tracking-v2': build }, config.version ?? 'tracking-v2');
  return Object.freeze({ ...selector.default(), version: selector.version, defaultVersion: selector.defaultVersion,
    supportedVersions: selector.supportedVersions });
}
