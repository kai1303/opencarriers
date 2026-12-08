import { createFedEx } from '@opencarriers/fedex';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { FedExConfig } from '@opencarriers/fedex';
/** Synchronous, isolated factory for fedex. */
export const createShipmentProvider = createShipmentProviderFactory({'fedex': createFedEx});
