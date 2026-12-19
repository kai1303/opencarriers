import { createShipmentProviderFactory } from '@opencarriers/core';
import { createParcelOne } from '@opencarriers/parcelone';
export type { ParcelOneConfig } from '@opencarriers/parcelone';
export const createShipmentProvider = createShipmentProviderFactory({ 'parcelone': createParcelOne });
