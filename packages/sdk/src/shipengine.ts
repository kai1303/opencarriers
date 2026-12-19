import { createShipmentProviderFactory } from '@opencarriers/core';
import { createShipEngine } from '@opencarriers/shipengine';
export type { ShipEngineConfig } from '@opencarriers/shipengine';
export const createShipmentProvider = createShipmentProviderFactory({ 'shipengine': createShipEngine });
