import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createSpring = nativeProfile('spring', 'Spring', 'mtapi', 'spring', {
  createShipment: { method: 'POST', path: '/', body: 'json', command: 'OrderShipment', type: 'text/json', testPath: '/?testMode=1', write: true },
  cancelShipment: { method: 'POST', path: '/', body: 'json', command: 'VoidShipment', type: 'text/json', testPath: '/?testMode=1', write: true },
  trackShipment: { method: 'POST', path: '/', body: 'json', command: 'TrackShipment', type: 'text/json', testPath: '/?testMode=1' },
});
export type SpringConfig = Parameters<typeof createSpring>[0];
