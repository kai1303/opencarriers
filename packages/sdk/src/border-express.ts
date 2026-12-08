import { createBorderExpress } from '@opencarriers/border-express';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { BorderExpressConfig } from '@opencarriers/border-express';
/** Synchronous, isolated factory for border-express. */
export const createShipmentProvider = createShipmentProviderFactory({'border-express': createBorderExpress});
