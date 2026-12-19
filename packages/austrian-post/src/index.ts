import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createAustrianPost = nativeProfile('austrian-post', 'Austrian Post', 'shipping-soap', 'embedded', {
  createShipment: { method: 'POST', path: '', body: 'xml', action: 'http://post.ondot.at/IShippingService/ImportShipment', write: true },
  cancelShipment: { method: 'POST', path: '', body: 'xml', action: 'http://post.ondot.at/IShippingService/CancelShipments', write: true },
});
export type AustrianPostConfig = Parameters<typeof createAustrianPost>[0];
