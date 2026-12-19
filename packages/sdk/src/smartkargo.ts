import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSmartKargo } from '@opencarriers/smartkargo';
export type { SmartKargoConfig } from '@opencarriers/smartkargo';
export const createShipmentProvider = createShipmentProviderFactory({ 'smartkargo': createSmartKargo });
