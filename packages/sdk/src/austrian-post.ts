import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAustrianPost } from '@opencarriers/austrian-post';
export type { AustrianPostConfig } from '@opencarriers/austrian-post';
export const createShipmentProvider = createShipmentProviderFactory({ 'austrian-post': createAustrianPost });
