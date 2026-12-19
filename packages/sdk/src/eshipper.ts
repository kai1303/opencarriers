import { createShipmentProviderFactory } from '@opencarriers/core';
import { createEShipper } from '@opencarriers/eshipper';
export type { EShipperConfig } from '@opencarriers/eshipper';
export const createShipmentProvider = createShipmentProviderFactory({ 'eshipper': createEShipper });
