import { createSEKO } from '@opencarriers/seko';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { SekoConfig } from '@opencarriers/seko';
/** Synchronous, isolated factory for seko. */
export const createShipmentProvider = createShipmentProviderFactory({'seko': createSEKO});
