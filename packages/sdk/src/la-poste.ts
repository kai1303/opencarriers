import { createShipmentProviderFactory } from '@opencarriers/core';
import { createLaPoste } from '@opencarriers/la-poste';
export type { LaPosteConfig } from '@opencarriers/la-poste';
export const createShipmentProvider = createShipmentProviderFactory({ 'la-poste': createLaPoste });
