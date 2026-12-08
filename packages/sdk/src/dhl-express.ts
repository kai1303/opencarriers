import { createDHLExpress } from '@opencarriers/dhl-express';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { DHLExpressConfig } from '@opencarriers/dhl-express';
/** Synchronous, isolated factory for dhl-express. */
export const createShipmentProvider = createShipmentProviderFactory({'dhl-express': createDHLExpress});
