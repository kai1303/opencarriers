// Demonstration only: never use this artwork to lodge freight.
const escape = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const previewRenderer = {
  id:'example.preview', version:'1.0.0',
  async render(prepared) {
    return prepared.metadata.map((parcel)=>({format:'svg',source:'custom',shipmentRefs:[prepared.shipment.ref],content:{type:'text',data:`<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="150mm" viewBox="0 0 400 600"><rect width="400" height="600" fill="white"/><rect x="12" y="12" width="376" height="576" fill="none" stroke="black"/><g font-family="sans-serif" fill="black"><text x="25" y="55" font-size="22" font-weight="bold">PREVIEW — NOT FOR SHIPPING</text><text x="25" y="100" font-size="16">Parcel: ${escape(parcel.parcelId)}</text><text x="25" y="135" font-size="16">Destination: ${escape(prepared.request.to.locality)}</text><text x="25" y="165" font-size="16">Postcode: ${escape(prepared.request.to.postalCode??'')}</text><text x="25" y="220" font-size="14">No routing or scannable barcode supplied.</text></g></svg>`}}));
  }
};
