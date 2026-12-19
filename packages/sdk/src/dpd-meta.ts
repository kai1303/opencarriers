import { createShipmentProviderFactory } from '@opencarriers/core';
import { createDPDMeta } from '@opencarriers/dpd-meta';
export type { DPDMetaConfig } from '@opencarriers/dpd-meta';
export const createShipmentProvider = createShipmentProviderFactory({ 'dpd-meta': createDPDMeta });
