import { createShipmentProviderFactory } from '@opencarriers/core';
import { createTNT } from '@opencarriers/tnt';
export type { TNTConfig } from '@opencarriers/tnt';
export const createShipmentProvider = createShipmentProviderFactory({ 'tnt': createTNT });
