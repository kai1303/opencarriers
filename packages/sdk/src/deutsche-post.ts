import { createDeutschePost } from '@opencarriers/deutsche-post';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { DeutschePostConfig } from '@opencarriers/deutsche-post';
export const createShipmentProvider=createShipmentProviderFactory({'deutsche-post':createDeutschePost});
