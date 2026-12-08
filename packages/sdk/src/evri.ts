import {createEvri,type EvriConfig} from '@opencarriers/evri';
export type {EvriConfig} from '@opencarriers/evri';
export function createShipmentProvider<const V extends string>(input:{provider:'evri';config:EvriConfig<V>}){if(input.provider!=='evri')throw new Error('Expected evri provider');return createEvri(input.config);}
