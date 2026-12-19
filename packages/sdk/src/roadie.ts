import { createShipmentProviderFactory } from '@opencarriers/core';
import { createRoadie } from '@opencarriers/roadie';
export type { RoadieConfig } from '@opencarriers/roadie';
export const createShipmentProvider = createShipmentProviderFactory({ 'roadie': createRoadie });
