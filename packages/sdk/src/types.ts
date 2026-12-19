import type { createShipEngine, ShipEngineConfig } from '@opencarriers/shipengine';
import type { createEasyPost, EasyPostConfig } from '@opencarriers/easypost';
import type { createSendle, SendleConfig } from '@opencarriers/sendle';
import type { createZoom2u, Zoom2uConfig } from '@opencarriers/zoom2u';
import type { createVeho, VehoConfig } from '@opencarriers/veho';
import type { createTNT, TNTConfig } from '@opencarriers/tnt';
import type { createTGE, TGEConfig } from '@opencarriers/tge';
import type { createSapient, SapientConfig } from '@opencarriers/sapient';
import type { createRoadie, RoadieConfig } from '@opencarriers/roadie';
import type { createNationex, NationexConfig } from '@opencarriers/nationex';
import type { createLocate2u, Locate2uConfig } from '@opencarriers/locate2u';
import type { createHayPost, HayPostConfig } from '@opencarriers/hay-post';
import type { createGeodis, GeodisConfig } from '@opencarriers/geodis';
import type { createFreightcom, FreightcomConfig } from '@opencarriers/freightcom';
import type { createEShipper, EShipperConfig } from '@opencarriers/eshipper';
import type { createEasyship, EasyshipConfig } from '@opencarriers/easyship';
import type { createCanpar, CanparConfig } from '@opencarriers/canpar';
import type { createBoxKnight, BoxKnightConfig } from '@opencarriers/boxknight';
import type { createAsendiaUS, AsendiaUSConfig } from '@opencarriers/asendia-us';
import type { createAmazonShipping, AmazonShippingConfig } from '@opencarriers/amazon-shipping';
import type { createAlliedExpressLocal, AlliedExpressLocalConfig } from '@opencarriers/allied-express-local';
import type { createAlliedExpress, AlliedExpressConfig } from '@opencarriers/allied-express';
import type { createUSPSInternational, USPSInternationalConfig } from '@opencarriers/usps-international';
import type { createTeleship, TeleshipConfig } from '@opencarriers/teleship';
import type { createSpring, SpringConfig } from '@opencarriers/spring';
import type { createSmartKargo, SmartKargoConfig } from '@opencarriers/smartkargo';
import type { createPurolator, PurolatorConfig } from '@opencarriers/purolator';
import type { createAustrianPost, AustrianPostConfig } from '@opencarriers/austrian-post';
import type { createParcelOne, ParcelOneConfig } from '@opencarriers/parcelone';
import type { createLandmark, LandmarkConfig } from '@opencarriers/landmark';
import type { createHermesHSI, HermesHSIConfig } from '@opencarriers/hermes-hsi';
import type { createGLSGroup, GLSGroupConfig } from '@opencarriers/gls-group';
import type { createDPDMeta, DPDMetaConfig } from '@opencarriers/dpd-meta';
import type { createDPDBenelux, DPDBeneluxConfig } from '@opencarriers/dpd-benelux';
import type { createDHLPoland, DHLPolandConfig } from '@opencarriers/dhl-poland';
import type { createDHLExpressXML, DHLExpressXMLConfig } from '@opencarriers/dhl-express-xml';
import type { createChronopost, ChronopostConfig } from '@opencarriers/chronopost';
import type { createBpost, BpostConfig } from '@opencarriers/bpost';
import type { createAsendia, AsendiaConfig } from '@opencarriers/asendia';
import type { createGLSCanada, GLSCanadaConfig } from '@opencarriers/gls-ca';
import type { createAramex, AramexConfig } from '@opencarriers/aramex';
import type { createLaPoste, LaPosteConfig } from '@opencarriers/la-poste';
import type { createDHLUniversal, DHLUniversalConfig } from '@opencarriers/dhl-universal';
import type { createOpenLogistics, OpenLogisticsConfig } from '@opencarriers/open-logistics';
import type { createGHTK, GHTKConfig } from '@opencarriers/ghtk';
import type { createGHN, GHNConfig } from '@opencarriers/ghn';
import type {createEvri, EvriConfig} from '@opencarriers/evri';
import type {createJTExpressID, JTExpressIDConfig} from '@opencarriers/jt-express-id';
import type {createColissimo, ColissimoConfig} from '@opencarriers/colissimo';
import type { createNinjaVan, NinjaVanConfig } from '@opencarriers/ninja-van';
import type { createPostNL, PostNLConfig } from '@opencarriers/postnl';
import type { createRoyalMail, RoyalMailConfig } from '@opencarriers/royal-mail';
import type { createCanadaPost, CanadaPostConfig } from '@opencarriers/canada-post';
import type { createUSPS, USPSConfig } from '@opencarriers/usps';
import type { createDHLFreight, DHLFreightConfig } from '@opencarriers/dhl-freight';
import type { createDeutschePost, DeutschePostConfig } from '@opencarriers/deutsche-post';
import type { createHermesDE, HermesDEConfig } from '@opencarriers/hermes-de';
import type { createDPDDE, DPDDEConfig } from '@opencarriers/dpd-de';
import type { createGLSDE, GLSDEConfig } from '@opencarriers/gls-de';
import type { createDHLPaket, DHLPaketConfig } from '@opencarriers/dhl-paket';
import type { createAramexAU, AramexAUConfig } from '@opencarriers/aramex-au';
import type { createSherpa, SherpaConfig } from '@opencarriers/sherpa';
import type { createCouriersPlease, CouriersPleaseConfig } from '@opencarriers/couriersplease';
import type { createAustraliaPost, AustraliaPostConfig } from '@opencarriers/australia-post';
import type { createSEKO, SekoConfig } from '@opencarriers/seko';
import type { createParcelPoint, ParcelPointConfig } from '@opencarriers/parcelpoint';
import type { createInterparcel, InterparcelConfig } from '@opencarriers/interparcel';
import type { createBorderExpress, BorderExpressConfig } from '@opencarriers/border-express';
import type { createDHLExpress, DHLExpressConfig } from '@opencarriers/dhl-express';
import type { createFedEx, FedExConfig } from '@opencarriers/fedex';
import type { createUPS, UPSConfig } from '@opencarriers/ups';

export type BuiltInProviderConfig =
  | { provider: 'shipengine'; config: ShipEngineConfig }
  | { provider: 'easypost'; config: EasyPostConfig }
  | { provider: 'sendle'; config: SendleConfig }
  | { provider: 'zoom2u'; config: Zoom2uConfig }
  | { provider: 'veho'; config: VehoConfig }
  | { provider: 'tnt'; config: TNTConfig }
  | { provider: 'tge'; config: TGEConfig }
  | { provider: 'sapient'; config: SapientConfig }
  | { provider: 'roadie'; config: RoadieConfig }
  | { provider: 'nationex'; config: NationexConfig }
  | { provider: 'locate2u'; config: Locate2uConfig }
  | { provider: 'hay-post'; config: HayPostConfig }
  | { provider: 'geodis'; config: GeodisConfig }
  | { provider: 'freightcom'; config: FreightcomConfig }
  | { provider: 'eshipper'; config: EShipperConfig }
  | { provider: 'easyship'; config: EasyshipConfig }
  | { provider: 'canpar'; config: CanparConfig }
  | { provider: 'boxknight'; config: BoxKnightConfig }
  | { provider: 'asendia-us'; config: AsendiaUSConfig }
  | { provider: 'amazon-shipping'; config: AmazonShippingConfig }
  | { provider: 'allied-express-local'; config: AlliedExpressLocalConfig }
  | { provider: 'allied-express'; config: AlliedExpressConfig }
  | { provider: 'usps-international'; config: USPSInternationalConfig }
  | { provider: 'teleship'; config: TeleshipConfig }
  | { provider: 'spring'; config: SpringConfig }
  | { provider: 'smartkargo'; config: SmartKargoConfig }
  | { provider: 'purolator'; config: PurolatorConfig }
  | { provider: 'austrian-post'; config: AustrianPostConfig }
  | { provider: 'parcelone'; config: ParcelOneConfig }
  | { provider: 'landmark'; config: LandmarkConfig }
  | { provider: 'hermes-hsi'; config: HermesHSIConfig }
  | { provider: 'gls-group'; config: GLSGroupConfig }
  | { provider: 'dpd-meta'; config: DPDMetaConfig }
  | { provider: 'dpd-benelux'; config: DPDBeneluxConfig }
  | { provider: 'dhl-poland'; config: DHLPolandConfig }
  | { provider: 'dhl-express-xml'; config: DHLExpressXMLConfig }
  | { provider: 'chronopost'; config: ChronopostConfig }
  | { provider: 'bpost'; config: BpostConfig }
  | { provider: 'asendia'; config: AsendiaConfig }
  | { provider: 'gls-ca'; config: GLSCanadaConfig }
  | { provider: 'aramex'; config: AramexConfig }
  | { provider: 'la-poste'; config: LaPosteConfig }
  | { provider: 'dhl-universal'; config: DHLUniversalConfig }
  | { provider: 'open-logistics'; config: OpenLogisticsConfig }
  | { provider: 'ghtk'; config: GHTKConfig }
  | { provider: 'ghn'; config: GHNConfig }
  | { provider: 'evri'; config: EvriConfig }
  | { provider: 'jt-express-id'; config: JTExpressIDConfig }
  | { provider: 'colissimo'; config: ColissimoConfig }
  | { provider: 'ninja-van'; config: NinjaVanConfig }
  | { provider: 'postnl'; config: PostNLConfig }
  | { provider: 'royal-mail'; config: RoyalMailConfig }
  | { provider: 'canada-post'; config: CanadaPostConfig }
  | { provider: 'usps'; config: USPSConfig }
  | { provider: 'dhl-freight'; config: DHLFreightConfig }
  | { provider: 'deutsche-post'; config: DeutschePostConfig }
  | { provider: 'hermes-de'; config: HermesDEConfig }
  | { provider: 'dpd-de'; config: DPDDEConfig }
  | { provider: 'gls-de'; config: GLSDEConfig }
  | { provider: 'dhl-paket'; config: DHLPaketConfig }
  | { provider: 'australia-post'; config: AustraliaPostConfig }
  | { provider: 'seko'; config: SekoConfig }
  | { provider: 'parcelpoint'; config: ParcelPointConfig }
  | { provider: 'interparcel'; config: InterparcelConfig }
  | { provider: 'border-express'; config: BorderExpressConfig }
  | { provider: 'dhl-express'; config: DHLExpressConfig }
  | { provider: 'fedex'; config: FedExConfig }
  | { provider: 'ups'; config: UPSConfig }
  | { provider: 'aramex-au'; config: AramexAUConfig }
  | { provider: 'sherpa'; config: SherpaConfig }
  | { provider: 'couriersplease'; config: CouriersPleaseConfig };

export type SelectedProvider<I extends BuiltInProviderConfig> =
  I extends {provider:'shipengine'} ? ReturnType<typeof createShipEngine> :
  I extends {provider:'easypost'} ? ReturnType<typeof createEasyPost> :
  I extends {provider:'sendle'} ? ReturnType<typeof createSendle> :
  I extends {provider:'zoom2u'} ? ReturnType<typeof createZoom2u> :
  I extends {provider:'veho'} ? ReturnType<typeof createVeho> :
  I extends {provider:'tnt'} ? ReturnType<typeof createTNT> :
  I extends {provider:'tge'} ? ReturnType<typeof createTGE> :
  I extends {provider:'sapient'} ? ReturnType<typeof createSapient> :
  I extends {provider:'roadie'} ? ReturnType<typeof createRoadie> :
  I extends {provider:'nationex'} ? ReturnType<typeof createNationex> :
  I extends {provider:'locate2u'} ? ReturnType<typeof createLocate2u> :
  I extends {provider:'hay-post'} ? ReturnType<typeof createHayPost> :
  I extends {provider:'geodis'} ? ReturnType<typeof createGeodis> :
  I extends {provider:'freightcom'} ? ReturnType<typeof createFreightcom> :
  I extends {provider:'eshipper'} ? ReturnType<typeof createEShipper> :
  I extends {provider:'easyship'} ? ReturnType<typeof createEasyship> :
  I extends {provider:'canpar'} ? ReturnType<typeof createCanpar> :
  I extends {provider:'boxknight'} ? ReturnType<typeof createBoxKnight> :
  I extends {provider:'asendia-us'} ? ReturnType<typeof createAsendiaUS> :
  I extends {provider:'amazon-shipping'} ? ReturnType<typeof createAmazonShipping> :
  I extends {provider:'allied-express-local'} ? ReturnType<typeof createAlliedExpressLocal> :
  I extends {provider:'allied-express'} ? ReturnType<typeof createAlliedExpress> :
  I extends {provider:'usps-international'} ? ReturnType<typeof createUSPSInternational> :
  I extends {provider:'teleship'} ? ReturnType<typeof createTeleship> :
  I extends {provider:'spring'} ? ReturnType<typeof createSpring> :
  I extends {provider:'smartkargo'} ? ReturnType<typeof createSmartKargo> :
  I extends {provider:'purolator'} ? ReturnType<typeof createPurolator> :
  I extends {provider:'austrian-post'} ? ReturnType<typeof createAustrianPost> :
  I extends {provider:'parcelone'} ? ReturnType<typeof createParcelOne> :
  I extends {provider:'landmark'} ? ReturnType<typeof createLandmark> :
  I extends {provider:'hermes-hsi'} ? ReturnType<typeof createHermesHSI> :
  I extends {provider:'gls-group'} ? ReturnType<typeof createGLSGroup> :
  I extends {provider:'dpd-meta'} ? ReturnType<typeof createDPDMeta> :
  I extends {provider:'dpd-benelux'} ? ReturnType<typeof createDPDBenelux> :
  I extends {provider:'dhl-poland'} ? ReturnType<typeof createDHLPoland> :
  I extends {provider:'dhl-express-xml'} ? ReturnType<typeof createDHLExpressXML> :
  I extends {provider:'chronopost'} ? ReturnType<typeof createChronopost> :
  I extends {provider:'bpost'} ? ReturnType<typeof createBpost> :
  I extends {provider:'asendia'} ? ReturnType<typeof createAsendia> :
  I extends {provider:'gls-ca'} ? ReturnType<typeof createGLSCanada> :
  I extends {provider:'aramex'} ? ReturnType<typeof createAramex> :
  I extends {provider:'la-poste'} ? ReturnType<typeof createLaPoste> :
  I extends {provider:'dhl-universal'} ? ReturnType<typeof createDHLUniversal> :
  I extends {provider:'open-logistics'} ? ReturnType<typeof createOpenLogistics> :
  I extends {provider:'ghtk'} ? ReturnType<typeof createGHTK> :
  I extends {provider:'ghn'} ? ReturnType<typeof createGHN> :
  I extends {provider:'evri';config:{versions:infer M}} ? ReturnType<typeof createEvri<Extract<keyof M,string>>> :
  I extends {provider:'jt-express-id'} ? ReturnType<typeof createJTExpressID> :
  I extends {provider:'colissimo'} ? ReturnType<typeof createColissimo> :
  I extends {provider:'ninja-van'} ? ReturnType<typeof createNinjaVan> :
  I extends {provider:'postnl'} ? ReturnType<typeof createPostNL> :
  I extends {provider:'royal-mail'} ? ReturnType<typeof createRoyalMail> :
  I extends {provider:'canada-post'} ? ReturnType<typeof createCanadaPost> :
  I extends {provider:'usps'} ? ReturnType<typeof createUSPS> :
  I extends {provider:'dhl-freight'} ? ReturnType<typeof createDHLFreight> :
  I extends {provider:'deutsche-post'} ? ReturnType<typeof createDeutschePost> :
  I extends {provider:'hermes-de'} ? ReturnType<typeof createHermesDE> :
  I extends {provider:'dpd-de'} ? ReturnType<typeof createDPDDE> :
  I extends {provider:'gls-de'} ? ReturnType<typeof createGLSDE> :
  I extends {provider:'dhl-paket'} ? ReturnType<typeof createDHLPaket> :
  I extends {provider:'australia-post'} ? ReturnType<typeof createAustraliaPost> :
  I extends {provider:'seko'} ? ReturnType<typeof createSEKO> :
  I extends {provider:'interparcel'} ? ReturnType<typeof createInterparcel> :
  I extends {provider:'border-express'} ? ReturnType<typeof createBorderExpress> :
  I extends {provider:'dhl-express'} ? ReturnType<typeof createDHLExpress> :
  I extends {provider:'fedex'} ? ReturnType<typeof createFedEx> :
  I extends {provider:'ups'} ? ReturnType<typeof createUPS> :
  I extends {provider:'aramex-au'} ? ReturnType<typeof createAramexAU> :
  I extends {provider:'sherpa'} ? ReturnType<typeof createSherpa> :
  I extends {provider:'couriersplease';config:{versions:infer M}} ? ReturnType<typeof createCouriersPlease<Extract<keyof M,string>>> :
  I extends {provider:'parcelpoint';config:{versions:infer M}} ? ReturnType<typeof createParcelPoint<Extract<keyof M,string>>> : never;
export type ValidateProfile<I> = I extends {provider:'parcelpoint'|'couriersplease'|'evri';config:{versions:infer M}} ? {config:{defaultVersion:Extract<keyof M,string>;version?:Extract<keyof M,string>}} : unknown;
