import { createAramexAU } from '@opencarriers/aramex-au';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { AramexAUConfig } from '@opencarriers/aramex-au';
export const createShipmentProvider=createShipmentProviderFactory({'aramex-au':createAramexAU});
