import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createTGE = nativeProfile('tge', 'TGE', 'mytoll', 'tge', {
  getRates: { method: 'POST', path: '/calculatePrice', body: 'json' },
  createShipment: { method: 'POST', path: '/printlabel', body: 'json', write: true },
  createManifest: { method: 'POST', path: '/printmanifest', body: 'json', write: true },
});
export type TGEConfig = Parameters<typeof createTGE>[0];
