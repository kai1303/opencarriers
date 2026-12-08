# Germany advanced research — 2026-12-07

| Family | Source | Current scope / gap |
| --- | --- | --- |
| DPD Cloud SOAP | https://cloud.dpd.com/services/v1/DPDCloudService.asmx?op=getOrderStatus | Current status; native full details, bundled restricted XML parser; live verification pending |
| Hermes PSF | https://psf.hermesworld.com/psfinder-api/v3/api-docs | Read-only shop/locker lookup |
| Hermes HSI | https://de-api.hermesworld.com/docs/ | Booking/labels require verified authorized schema |
| DHL Parcel DE Shipping | https://developer.dhl.com/api-reference/parcel-de-shipping-post-parcel-germany-v2 | Domestic locker and retail addressing; supplementary schema https://apis.io/schemas/dhl/dhl-shipment-order-request/ |
| DHL Location Finder | https://developer.dhl.com/api-reference/location-finder-unified | Location search/detail; separate API key and restrictive carrier data terms |
| DHL Parcel DE Returns | https://developer.dhl.com/api-reference/parcel-de-returns-post-parcel-germany | Domestic PDF label and native receiver list; supplementary request/response examples; full official schema inaccessible |
| Deutsche Post Products | https://developer.dhl.com/ | Internetmarke partner product catalogue GET /post/de/information/products/v1/products?profile=IM-PARTNER; no postage purchase |
| DHL Freight | https://developer.dhl.com/api-reference/shipment-tracking | Unified tracking service=freight; separate freight booking not implemented |

No live calls, certification or carrier distribution rights established. Review account-specific terms before release. Version profiles denote SDK implementations, not universal carrier API versions.
