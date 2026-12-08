import { createUSPS } from '@opencarriers/usps';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { USPSConfig } from '@opencarriers/usps';
export const createShipmentProvider=createShipmentProviderFactory({'usps':createUSPS});
