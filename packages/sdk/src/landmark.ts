import { createShipmentProviderFactory } from '@opencarriers/core';
import { createLandmark } from '@opencarriers/landmark';
export type { LandmarkConfig } from '@opencarriers/landmark';
export const createShipmentProvider = createShipmentProviderFactory({ 'landmark': createLandmark });
