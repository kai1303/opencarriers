import { createDHLFreight } from '@opencarriers/dhl-freight';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { DHLFreightConfig } from '@opencarriers/dhl-freight';
export const createShipmentProvider=createShipmentProviderFactory({'dhl-freight':createDHLFreight});
