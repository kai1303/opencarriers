import { createUPS } from '@opencarriers/ups';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { UPSConfig } from '@opencarriers/ups';
/** Synchronous, isolated factory for ups. */
export const createShipmentProvider = createShipmentProviderFactory({'ups': createUPS});
