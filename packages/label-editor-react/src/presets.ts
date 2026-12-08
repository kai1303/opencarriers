import type { LabelElement, LabelTemplate, LabelValue } from '@opencarriers/labels';
/** Sources describe carrier layouts or workflows, not permission to reproduce branding or issue labels. */
export interface LabelPreset {
  readonly id: string;
  readonly carrier: string;
  readonly name: string;
  readonly sourceUrl: string;
  readonly reference: 'published-layout' | 'workflow-only' | 'generic';
  readonly template: LabelTemplate;
}
const binding=(path:string,fallback:string):LabelValue=>({path,fallback});
const text=(id:string,x:number,y:number,width:number,height:number,value:LabelValue,fontSize=3,bold=false):LabelElement=>({id,type:'text',x,y,width,height,value,fontSize,bold});
const line=(id:string,x:number,y:number,width:number):LabelElement=>({id,type:'line',x,y,width,height:1});
const barcode=(id:string,x:number,y:number,width:number,height:number,path:string,symbology:string):LabelElement=>({id,type:'barcode',x,y,width,height,value:binding(path,'DEMO-NOT-VALID'),symbology});
const to=()=>[text('to',5,21,90,5,'To:'),text('recipient',5,27,90,6,binding('recipient.name','Alex Example'),4.2),text('address',5,34,90,15,binding('recipient.address','123 Example Avenue\nSYDNEY NSW 2000'),4.2)];
const from=(y:number)=>[text('from',5,y,90,5,'From:'),text('sender',5,y+5,90,5,binding('sender.name','Example Warehouse'),3.5),text('sender-address',5,y+10,90,12,binding('sender.address','42 Example Street\nMELBOURNE VIC 3000'),3.5)];
const ref=(y:number)=>text('reference',5,y,90,5,binding('shipment.reference','DEMO-ORDER-001'),3);
const ausSource='https://developers.auspost.com.au/apis/shipping-and-tracking/info/api-resources/labels';
const ppSource='https://docs.shipstation.com/apis/docs/carriers/parcelpoint-guide';
const sekoSource='https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118881/3.0%2BConsignment%2BCreation%2BAPI';
function preset(id:string,carrier:string,name:string,width:number,height:number,sourceUrl:string,reference:LabelPreset['reference'],elements:LabelElement[]):LabelPreset {
  return {id,carrier,name,sourceUrl,reference,template:{schemaVersion:'1.0',id,version:'1.0.0',name,width,height,elements,...(carrier==='Generic'?{}:{carrier:{id:carrier}})}};
}
function aus(id:string,name:string,heading:string):LabelPreset {
  return preset(id,'australia-post',name,105,148,ausSource,'published-layout',[
    text('heading',5,5,95,10,heading,5,true),line('top',5,17,95),...to(),line('address-divider',5,51,95),
    text('article',5,55,60,6,binding('shipment.tracking','DEMO-ARTICLE'),3.5),barcode('matrix',72,54,26,26,'shipment.barcodeData','GS1 Data Matrix'),
    barcode('linear',5,83,95,25,'shipment.linearBarcode','GS1-128'),line('sender-divider',5,111,95),...from(115),ref(139)
  ]);
}
function parcelpoint(id:string,name:string,heading:string):LabelPreset {
  return preset(id,'parcelpoint',name,100,150,ppSource,'workflow-only',[
    text('heading',5,5,90,10,heading,4.8,true),line('top',5,17,90),...to(),line('address-divider',5,51,90),
    text('point',5,55,90,9,binding('shipment.servicePoint','Example collection point'),3.5),text('service',5,66,90,8,binding('shipment.service','DEMO SERVICE'),4,true),
    barcode('tracking',5,77,90,28,'shipment.tracking','Code 128'),line('sender-divider',5,109,90),...from(114),ref(139)
  ]);
}
export const builtInLabelPresets:readonly LabelPreset[]=[
  aus('australia-post.parcel-post.a6','Parcel Post — A6','PARCEL POST'),
  aus('australia-post.express-post.a6','Express Post — A6','EXPRESS POST'),
  aus('australia-post.returns.a6','Returns — A6','PARCEL RETURN'),
  parcelpoint('parcelpoint.returns','Returns — preview','PARCELPOINT RETURN'),
  parcelpoint('parcelpoint.click-collect','Click & Collect — preview','CLICK & COLLECT'),
  preset('seko.omniparcel.100x150','seko','OmniParcel — preview',100,150,sekoSource,'workflow-only',[
    text('heading',5,5,90,10,'OMNIPARCEL',5,true),line('top',5,17,90),...to(),line('address-divider',5,51,90),text('service',5,55,90,10,binding('shipment.service','DEMO SERVICE'),4,true),barcode('tracking',5,68,90,30,'shipment.tracking','Code 128'),line('sender-divider',5,102,90),...from(107),ref(138)
  ]),
  preset('generic.4x6','Generic','Standard 4 × 6 inch',101.6,152.4,'','generic',[
    text('heading',5,5,90,10,'SHIPPING LABEL',5,true),line('top',5,17,90),...to(),line('address-divider',5,51,90),text('service',5,55,90,10,binding('shipment.service','STANDARD PARCEL'),4,true),barcode('tracking',5,68,90,30,'shipment.tracking','Code 128'),line('sender-divider',5,102,90),...from(107),ref(138)
  ])
];
/** Select a fresh copy; editing a preset never mutates the library. */
export function createPresetTemplate(id:string,presets:readonly LabelPreset[]=builtInLabelPresets):LabelTemplate {
  const match=presets.find(p=>p.id===id);
  if(!match)throw new Error(`Unknown label preset: ${id}`);
  return structuredClone(match.template);
}
