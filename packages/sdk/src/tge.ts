import { createShipmentProviderFactory } from '@opencarriers/core';
import { createTGE } from '@opencarriers/tge';
export type { TGEConfig } from '@opencarriers/tge';
export const createShipmentProvider = createShipmentProviderFactory({ 'tge': createTGE });
