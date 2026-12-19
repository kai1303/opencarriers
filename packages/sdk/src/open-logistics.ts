import { createOpenLogistics } from '@opencarriers/open-logistics';
import { createShipmentProviderFactory } from '@opencarriers/core';

export type {
  OpenLogisticsConfig, OpenLogisticsPurchase, OpenLogisticsRate, OpenLogisticsRateQuote,
  OpenLogisticsRateRequest, OpenLogisticsShipment
} from '@opencarriers/open-logistics';
export const createShipmentProvider = createShipmentProviderFactory({ 'open-logistics': createOpenLogistics });
