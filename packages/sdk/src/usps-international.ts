import { createShipmentProviderFactory } from '@opencarriers/core';
import { createUSPSInternational } from '@opencarriers/usps-international';
export type { USPSInternationalConfig } from '@opencarriers/usps-international';
export const createShipmentProvider = createShipmentProviderFactory({ 'usps-international': createUSPSInternational });
