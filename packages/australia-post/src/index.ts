import { createVersionSelector, ShippingError } from '@opencarriers/core';
import { createAustraliaPostV1 } from './shipping/v1/index.js';
import type { AustraliaPostConfig } from './config.js';
export type { AustraliaPostConfig } from './config.js';
export { createAustraliaPostV1, AustraliaPostV1Client } from './shipping/v1/index.js';
export function createAustraliaPost(config:AustraliaPostConfig) {
  // Snapshot credentials and selections; caller mutations cannot change version-bound instances.
  const snapshot={...config,credentials:{...config.credentials}};
  if(config.version&&config.versions?.shipping&&config.version!==config.versions.shipping)throw new ShippingError('INVALID_REQUEST','Conflicting shipping API versions');
  const selector=createVersionSelector({v1:()=>createAustraliaPostV1(snapshot)},config.versions?.shipping??config.version??'v1');
  const selected=selector.default();
  return Object.freeze({...selected,version:selector.version,supportedVersions:selector.supportedVersions,defaultVersion:selector.defaultVersion,getSupportedVersions:()=>({shipping:{default:selector.defaultVersion,supported:selector.supportedVersions}})});
}
export type { AustraliaPostLabelRequest, AustraliaPostLabelMetadata } from './shipping/v1/index.js';

export type { StarTrackParcel, StarTrackShipmentRequest } from './shipping/v1/index.js';
export type { AustraliaPostParcel, AustraliaPostShipmentRequest, AustraliaPostRateRequest } from './shipping/v1/index.js';
