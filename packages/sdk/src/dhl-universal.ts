import { createShipmentProviderFactory } from '@opencarriers/core';
import { createDHLUniversal } from '@opencarriers/dhl-universal';
export type { DHLUniversalConfig } from '@opencarriers/dhl-universal';
export const createShipmentProvider = createShipmentProviderFactory({ 'dhl-universal': createDHLUniversal });
