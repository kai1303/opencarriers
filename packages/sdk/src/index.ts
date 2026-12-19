import { createOpenLogistics } from '@opencarriers/open-logistics';
export type { OpenLogisticsConfig } from '@opencarriers/open-logistics';
import { createGHTK } from '@opencarriers/ghtk';
export type { GHTKConfig } from '@opencarriers/ghtk';
import { createGHN } from '@opencarriers/ghn';
export type { GHNConfig } from '@opencarriers/ghn';
import {createEvri} from '@opencarriers/evri';
export type {EvriConfig} from '@opencarriers/evri';
import {createJTExpressID} from '@opencarriers/jt-express-id';
export type {JTExpressIDConfig} from '@opencarriers/jt-express-id';
import {createColissimo} from '@opencarriers/colissimo';
export type {ColissimoConfig} from '@opencarriers/colissimo';
import {createNinjaVan} from '@opencarriers/ninja-van';
export type {NinjaVanConfig} from '@opencarriers/ninja-van';
import {createPostNL} from '@opencarriers/postnl';
export type {PostNLConfig} from '@opencarriers/postnl';
import {createRoyalMail} from '@opencarriers/royal-mail';
export type {RoyalMailConfig} from '@opencarriers/royal-mail';
import {createCanadaPost} from '@opencarriers/canada-post';
export type {CanadaPostConfig} from '@opencarriers/canada-post';
import {createUSPS} from '@opencarriers/usps';
export type {USPSConfig} from '@opencarriers/usps';
import { createDHLFreight } from '@opencarriers/dhl-freight';
export type { DHLFreightConfig } from '@opencarriers/dhl-freight';
import { createDeutschePost } from '@opencarriers/deutsche-post';
export type { DeutschePostConfig } from '@opencarriers/deutsche-post';
import { createHermesDE } from '@opencarriers/hermes-de';
export type { HermesDEConfig } from '@opencarriers/hermes-de';
import { createDPDDE } from '@opencarriers/dpd-de';
export type { DPDDEConfig } from '@opencarriers/dpd-de';
import { createGLSDE } from '@opencarriers/gls-de';
export type { GLSDEConfig } from '@opencarriers/gls-de';
import { createDHLPaket } from '@opencarriers/dhl-paket';
export type { DHLPaketConfig } from '@opencarriers/dhl-paket';
import { createAramexAU } from '@opencarriers/aramex-au';
export type { AramexAUConfig } from '@opencarriers/aramex-au';
import { createSherpa } from '@opencarriers/sherpa';
export type { SherpaConfig } from '@opencarriers/sherpa';
import { createCouriersPlease } from '@opencarriers/couriersplease';
export type { CouriersPleaseConfig } from '@opencarriers/couriersplease';
import { createDHLExpress } from '@opencarriers/dhl-express';
import type { DHLExpressConfig } from '@opencarriers/dhl-express';
import { createFedEx } from '@opencarriers/fedex';
import type { FedExConfig } from '@opencarriers/fedex';
import { createUPS } from '@opencarriers/ups';
import type { UPSConfig } from '@opencarriers/ups';
import { createInterparcel } from '@opencarriers/interparcel';
import type { InterparcelConfig } from '@opencarriers/interparcel';
import { createBorderExpress } from '@opencarriers/border-express';
import type { BorderExpressConfig } from '@opencarriers/border-express';
import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAustraliaPost } from '@opencarriers/australia-post';
import type { AustraliaPostConfig } from '@opencarriers/australia-post';
import { createSEKO } from '@opencarriers/seko';
import type { SekoConfig } from '@opencarriers/seko';
import { createParcelPoint } from '@opencarriers/parcelpoint';
import type { ParcelPointConfig } from '@opencarriers/parcelpoint';

export const providerConstructors = Object.freeze({
  'open-logistics': createOpenLogistics,
  ghtk: createGHTK,
  ghn: createGHN,
  'evri': createEvri,
  'jt-express-id': createJTExpressID,
  'colissimo': createColissimo,
  'ninja-van': createNinjaVan,
  'postnl': createPostNL,
  'royal-mail': createRoyalMail,
  'canada-post': createCanadaPost,
  'usps': createUSPS,
  'dhl-freight': createDHLFreight,
  'deutsche-post': createDeutschePost,
  'hermes-de': createHermesDE,
  'dpd-de': createDPDDE,
  'gls-de': createGLSDE,
  'dhl-paket': createDHLPaket,
  'australia-post': createAustraliaPost,
  seko: createSEKO,
  parcelpoint: createParcelPoint,
  interparcel: createInterparcel,
  'border-express': createBorderExpress,
  'dhl-express': createDHLExpress,
  'fedex': createFedEx,
  'ups': createUPS,
  'aramex-au': createAramexAU,
  'sherpa': createSherpa,
  'couriersplease': createCouriersPlease,


});
import type { BuiltInProviderConfig, SelectedProvider, ValidateProfile } from './types.js';
export type { BuiltInProviderConfig } from './types.js';
const factory = createShipmentProviderFactory(providerConstructors);
/** Discriminated config supplies contextual completion; return type follows selected carrier. */
export function createShipmentProvider<const I extends BuiltInProviderConfig>(input: I & ValidateProfile<I>): SelectedProvider<I> {
  return factory(input) as SelectedProvider<I>;
}
export { createShipmentProviderFactory, OpenCarriers, ShippingError } from '@opencarriers/core';
export type { AustraliaPostConfig, SekoConfig, ParcelPointConfig, InterparcelConfig, BorderExpressConfig };

export type { DHLExpressConfig, FedExConfig, UPSConfig };
