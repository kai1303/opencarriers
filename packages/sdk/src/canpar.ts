import { createShipmentProviderFactory } from '@opencarriers/core';
import { createCanpar } from '@opencarriers/canpar';
export type { CanparConfig } from '@opencarriers/canpar';
export const createShipmentProvider = createShipmentProviderFactory({ 'canpar': createCanpar });
