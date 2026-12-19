import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createCanpar = nativeProfile('canpar', 'Canpar', 'soap', 'embedded', {
  validateAddress: { method: 'POST', path: '/CanparRatingService.CanparRatingServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:searchCanadaPost' },
  getRates: { method: 'POST', path: '/CanparRatingService.CanparRatingServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:rateShipment' },
  trackShipment: { method: 'POST', path: '/CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:trackByBarcodeV2' },
  createShipment: { method: 'POST', path: '/CanshipBusinessService.CanshipBusinessServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:processShipment', write: true },
  getLabel: { method: 'POST', path: '/CanshipBusinessService.CanshipBusinessServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:getLabels' },
  cancelShipment: { method: 'POST', path: '/CanshipBusinessService.CanshipBusinessServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:voidShipment', write: true },
  schedulePickup: { method: 'POST', path: '/CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:schedulePickupV2', write: true },
  cancelPickup: { method: 'POST', path: '/CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/', body: 'xml', action: 'urn:cancelPickup', write: true },
});
export type CanparConfig = Parameters<typeof createCanpar>[0];
