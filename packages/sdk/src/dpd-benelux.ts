import { createShipmentProviderFactory } from '@opencarriers/core';
import { createDPDBenelux } from '@opencarriers/dpd-benelux';
export type { DPDBeneluxConfig } from '@opencarriers/dpd-benelux';
export const createShipmentProvider = createShipmentProviderFactory({ 'dpd-benelux': createDPDBenelux });
