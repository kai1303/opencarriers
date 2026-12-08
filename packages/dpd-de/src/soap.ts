import {ShippingError} from '@opencarriers/core';
import type {DPDOperation} from './index.js';
import {parseDataXml, local, one, convert} from '@opencarriers/carrier-http';
export function decodeDPDSoap(xml:string,operation:DPDOperation):unknown {
 const envelope=parseDataXml(xml);
 if(local(envelope)!=='Envelope')throw new ShippingError('INVALID_RESPONSE','Expected SOAP envelope');
 const body=one(envelope,'Body');if(body.children.length!==1||local(body.children[0]!)==='Fault')throw new ShippingError('INVALID_RESPONSE','Invalid SOAP body');
 return convert(one(one(body,operation+'Response'),operation+'Result'));
}
