import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createAmazonShipping = nativeProfile('amazon-shipping', 'Amazon Shipping', 'shipping-v2', 'amazon', {
  getRates: { method: 'POST', path: '/shipping/v2/shipments/rates', body: 'json' },
  createShipment: { method: 'POST', path: '/shipping/v2/oneClickShipment', body: 'json', write: true },
  cancelShipment: { method: 'PUT', path: '/shipping/v2/shipments/{shipmentId}/cancel', type: 'application/json', write: true },
  trackShipment: { method: 'GET', path: '/shipping/v2/tracking?trackingId={trackingId}&carrierId={carrierId}' },
});
export type AmazonShippingConfig = Parameters<typeof createAmazonShipping>[0];
