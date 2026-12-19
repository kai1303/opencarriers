import { createShipmentProviderFactory } from '@opencarriers/core';
import { createEasyPost } from '@opencarriers/easypost';
export type { EasyPostConfig } from '@opencarriers/easypost';
export const createShipmentProvider = createShipmentProviderFactory({ 'easypost': createEasyPost });
