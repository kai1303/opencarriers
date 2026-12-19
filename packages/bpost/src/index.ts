import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createBpost = nativeProfile('bpost', 'Belgian Post', 'shm-v5', 'basic', {
  createShipment: { method: 'POST', path: '/{accountId}/orders/', body: 'xml', type: 'application/vnd.bpost.shm-order-v5+XML', write: true },
  getLabel: { method: 'GET', path: '/{accountId}/orders/{reference}/labels/{format}', type: 'application/vnd.bpost.shm-labelRequest-v5+XML', accept: 'application/vnd.bpost.shm-label-pdf-v3+XML' },
  cancelShipment: { method: 'POST', path: '/{accountId}/orders/{reference}', body: 'xml', type: 'application/vnd.bpost.shm-orderUpdate-v3+XML', write: true },
  trackShipment: { method: 'GET', path: '/services/trackedmail/item/{itemNumber}/trackingInfo', trackingEndpoint: true },
});
export type BpostConfig = Parameters<typeof createBpost>[0];
