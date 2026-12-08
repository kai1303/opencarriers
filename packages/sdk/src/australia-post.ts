import { createAustraliaPost } from '@opencarriers/australia-post';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { AustraliaPostConfig } from '@opencarriers/australia-post';
/** Synchronous, isolated factory for australia-post. */
export const createShipmentProvider = createShipmentProviderFactory({'australia-post': createAustraliaPost});
