import { createCanadaPost } from '@opencarriers/canada-post';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { CanadaPostConfig } from '@opencarriers/canada-post';
export const createShipmentProvider=createShipmentProviderFactory({'canada-post':createCanadaPost});
