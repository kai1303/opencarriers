import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createChronopost = nativeProfile('chronopost', 'Chronopost', 'cxf', 'embedded', {
  getRates: { method: 'POST', path: '/quickcost-cxf/QuickcostServiceWS', body: 'xml' },
  createShipment: { method: 'POST', path: '/shipping-cxf/ShippingServiceWS', body: 'xml', write: true },
  trackShipment: { method: 'POST', path: '/tracking-cxf/TrackingServiceWS', body: 'xml' },
  cancelShipment: { method: 'POST', path: '/tracking-cxf/TrackingServiceWS', body: 'xml', write: true },
});
export type ChronopostConfig = Parameters<typeof createChronopost>[0];
