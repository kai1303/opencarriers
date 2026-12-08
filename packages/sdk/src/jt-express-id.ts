import {createJTExpressID} from '@opencarriers/jt-express-id';
import {createShipmentProviderFactory} from '@opencarriers/core';
export type {JTExpressIDConfig} from '@opencarriers/jt-express-id';
export const createShipmentProvider=createShipmentProviderFactory({'jt-express-id':createJTExpressID});
