import { createShipmentProviderFactory } from '@opencarriers/core';
import { createPurolator } from '@opencarriers/purolator';
export type { PurolatorConfig } from '@opencarriers/purolator';
export const createShipmentProvider = createShipmentProviderFactory({ 'purolator': createPurolator });
