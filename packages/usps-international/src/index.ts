import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createUSPSInternational = nativeProfile('usps-international', 'USPS International', 'v3', 'bearer', {
  getPaymentToken: { method: 'POST', path: '/payments/v3/payment-authorization', body: 'json' },
  getRates: { method: 'POST', path: '/shipments/v3/options/search', body: 'json' },
  createShipment: { method: 'POST', path: '/international-labels/v3/international-label', body: 'json', payment: true, binary: true, write: true },
  cancelShipment: { method: 'DELETE', path: '/international-labels/v3/international-label/{trackingNumber}', payment: true, write: true },
  trackShipment: { method: 'GET', path: '/tracking/v3/tracking/{trackingNumber}?expand=DETAIL' },
  schedulePickup: { method: 'POST', path: '/pickup/v3/carrier-pickup', body: 'json', write: true },
  createManifest: { method: 'POST', path: '/scan-forms/v3/scan-form', body: 'json', binary: true, write: true },
});
export type USPSInternationalConfig = Parameters<typeof createUSPSInternational>[0];
