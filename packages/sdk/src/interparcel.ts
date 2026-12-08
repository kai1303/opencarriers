import { createInterparcel } from '@opencarriers/interparcel';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { InterparcelConfig } from '@opencarriers/interparcel';
/** Synchronous, isolated factory for interparcel. */
export const createShipmentProvider = createShipmentProviderFactory({'interparcel': createInterparcel});
