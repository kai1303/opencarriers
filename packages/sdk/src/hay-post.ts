import { createShipmentProviderFactory } from '@opencarriers/core';
import { createHayPost } from '@opencarriers/hay-post';
export type { HayPostConfig } from '@opencarriers/hay-post';
export const createShipmentProvider = createShipmentProviderFactory({ 'hay-post': createHayPost });
