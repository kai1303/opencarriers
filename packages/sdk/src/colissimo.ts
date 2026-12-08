import {createColissimo} from '@opencarriers/colissimo';
import {createShipmentProviderFactory} from '@opencarriers/core';
export type {ColissimoConfig} from '@opencarriers/colissimo';
export const createShipmentProvider=createShipmentProviderFactory({'colissimo':createColissimo});
