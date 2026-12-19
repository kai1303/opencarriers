import { createShipEngine } from '@opencarriers/shipengine';
export type { ShipEngineConfig } from '@opencarriers/shipengine';
import { createEasyPost } from '@opencarriers/easypost';
export type { EasyPostConfig } from '@opencarriers/easypost';
import { createSendle } from '@opencarriers/sendle';
export type { SendleConfig } from '@opencarriers/sendle';
import { createZoom2u } from '@opencarriers/zoom2u';
export type { Zoom2uConfig } from '@opencarriers/zoom2u';
import { createVeho } from '@opencarriers/veho';
export type { VehoConfig } from '@opencarriers/veho';
import { createTNT } from '@opencarriers/tnt';
export type { TNTConfig } from '@opencarriers/tnt';
import { createTGE } from '@opencarriers/tge';
export type { TGEConfig } from '@opencarriers/tge';
import { createSapient } from '@opencarriers/sapient';
export type { SapientConfig } from '@opencarriers/sapient';
import { createRoadie } from '@opencarriers/roadie';
export type { RoadieConfig } from '@opencarriers/roadie';
import { createNationex } from '@opencarriers/nationex';
export type { NationexConfig } from '@opencarriers/nationex';
import { createLocate2u } from '@opencarriers/locate2u';
export type { Locate2uConfig } from '@opencarriers/locate2u';
import { createHayPost } from '@opencarriers/hay-post';
export type { HayPostConfig } from '@opencarriers/hay-post';
import { createGeodis } from '@opencarriers/geodis';
export type { GeodisConfig } from '@opencarriers/geodis';
import { createFreightcom } from '@opencarriers/freightcom';
export type { FreightcomConfig } from '@opencarriers/freightcom';
import { createEShipper } from '@opencarriers/eshipper';
export type { EShipperConfig } from '@opencarriers/eshipper';
import { createEasyship } from '@opencarriers/easyship';
export type { EasyshipConfig } from '@opencarriers/easyship';
import { createCanpar } from '@opencarriers/canpar';
export type { CanparConfig } from '@opencarriers/canpar';
import { createBoxKnight } from '@opencarriers/boxknight';
export type { BoxKnightConfig } from '@opencarriers/boxknight';
import { createAsendiaUS } from '@opencarriers/asendia-us';
export type { AsendiaUSConfig } from '@opencarriers/asendia-us';
import { createAmazonShipping } from '@opencarriers/amazon-shipping';
export type { AmazonShippingConfig } from '@opencarriers/amazon-shipping';
import { createAlliedExpressLocal } from '@opencarriers/allied-express-local';
export type { AlliedExpressLocalConfig } from '@opencarriers/allied-express-local';
import { createAlliedExpress } from '@opencarriers/allied-express';
export type { AlliedExpressConfig } from '@opencarriers/allied-express';
import { createUSPSInternational } from '@opencarriers/usps-international';
export type { USPSInternationalConfig } from '@opencarriers/usps-international';
import { createTeleship } from '@opencarriers/teleship';
export type { TeleshipConfig } from '@opencarriers/teleship';
import { createSpring } from '@opencarriers/spring';
export type { SpringConfig } from '@opencarriers/spring';
import { createSmartKargo } from '@opencarriers/smartkargo';
export type { SmartKargoConfig } from '@opencarriers/smartkargo';
import { createPurolator } from '@opencarriers/purolator';
export type { PurolatorConfig } from '@opencarriers/purolator';
import { createAustrianPost } from '@opencarriers/austrian-post';
export type { AustrianPostConfig } from '@opencarriers/austrian-post';
import { createParcelOne } from '@opencarriers/parcelone';
export type { ParcelOneConfig } from '@opencarriers/parcelone';
import { createLandmark } from '@opencarriers/landmark';
export type { LandmarkConfig } from '@opencarriers/landmark';
import { createHermesHSI } from '@opencarriers/hermes-hsi';
export type { HermesHSIConfig } from '@opencarriers/hermes-hsi';
import { createGLSGroup } from '@opencarriers/gls-group';
export type { GLSGroupConfig } from '@opencarriers/gls-group';
import { createDPDMeta } from '@opencarriers/dpd-meta';
export type { DPDMetaConfig } from '@opencarriers/dpd-meta';
import { createDPDBenelux } from '@opencarriers/dpd-benelux';
export type { DPDBeneluxConfig } from '@opencarriers/dpd-benelux';
import { createDHLPoland } from '@opencarriers/dhl-poland';
export type { DHLPolandConfig } from '@opencarriers/dhl-poland';
import { createDHLExpressXML } from '@opencarriers/dhl-express-xml';
export type { DHLExpressXMLConfig } from '@opencarriers/dhl-express-xml';
import { createChronopost } from '@opencarriers/chronopost';
export type { ChronopostConfig } from '@opencarriers/chronopost';
import { createBpost } from '@opencarriers/bpost';
export type { BpostConfig } from '@opencarriers/bpost';
import { createAsendia } from '@opencarriers/asendia';
export type { AsendiaConfig } from '@opencarriers/asendia';
import { createGLSCanada } from '@opencarriers/gls-ca';
export type { GLSCanadaConfig } from '@opencarriers/gls-ca';
import { createAramex } from '@opencarriers/aramex';
export type { AramexConfig } from '@opencarriers/aramex';
import { createLaPoste } from '@opencarriers/la-poste';
export type { LaPosteConfig } from '@opencarriers/la-poste';
import { createDHLUniversal } from '@opencarriers/dhl-universal';
export type { DHLUniversalConfig } from '@opencarriers/dhl-universal';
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
  'shipengine': createShipEngine,
  'easypost': createEasyPost,
  'sendle': createSendle,
  'zoom2u': createZoom2u,
  'veho': createVeho,
  'tnt': createTNT,
  'tge': createTGE,
  'sapient': createSapient,
  'roadie': createRoadie,
  'nationex': createNationex,
  'locate2u': createLocate2u,
  'hay-post': createHayPost,
  'geodis': createGeodis,
  'freightcom': createFreightcom,
  'eshipper': createEShipper,
  'easyship': createEasyship,
  'canpar': createCanpar,
  'boxknight': createBoxKnight,
  'asendia-us': createAsendiaUS,
  'amazon-shipping': createAmazonShipping,
  'allied-express-local': createAlliedExpressLocal,
  'allied-express': createAlliedExpress,
  'usps-international': createUSPSInternational,
  'teleship': createTeleship,
  'spring': createSpring,
  'smartkargo': createSmartKargo,
  'purolator': createPurolator,
  'austrian-post': createAustrianPost,
  'parcelone': createParcelOne,
  'landmark': createLandmark,
  'hermes-hsi': createHermesHSI,
  'gls-group': createGLSGroup,
  'dpd-meta': createDPDMeta,
  'dpd-benelux': createDPDBenelux,
  'dhl-poland': createDHLPoland,
  'dhl-express-xml': createDHLExpressXML,
  'chronopost': createChronopost,
  'bpost': createBpost,
  'asendia': createAsendia,
  'gls-ca': createGLSCanada,
  'aramex': createAramex,
  'la-poste': createLaPoste,
  'dhl-universal': createDHLUniversal,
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
