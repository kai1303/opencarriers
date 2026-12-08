import { createSherpa } from '@opencarriers/sherpa';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { SherpaConfig } from '@opencarriers/sherpa';
export const createShipmentProvider=createShipmentProviderFactory({'sherpa':createSherpa});
