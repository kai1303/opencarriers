import {ShippingError} from '@opencarriers/core';
export type XmlNode={name:string; children:XmlNode[]; text:string; nil:boolean};
const fail=():never=>{throw new ShippingError('INVALID_RESPONSE','Invalid or unsupported data XML');};
function decode(s:string):string {return s.replace(/&([^;\s<>&]+);|&/g,(full,key:string|undefined)=>{if(!key)return fail();const chars:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};if(Object.hasOwn(chars,key))return chars[key]!;if(!/^#(?:[0-9]+|x[0-9a-fA-F]+)$/.test(key))return fail();const n=key.startsWith('#x')?parseInt(key.slice(2),16):Number(key.slice(1));if(!Number.isInteger(n)||!(n===9||n===10||n===13||n>=32&&n<=0xD7FF||n>=0xE000&&n<=0xFFFD||n>=0x10000&&n<=0x10FFFF))return fail();return String.fromCodePoint(n);});}
export function parseDataXml(xml:string):XmlNode {
 if(xml.length>16_000_000||/<!DOCTYPE|<!ENTITY/i.test(xml))return fail();
 const input=xml.replace(/^\uFEFF?\s*<\?xml\s+[^?]*\?>/,'').replace(/^\uFEFF/,'');
 const root:XmlNode={name:'',children:[],text:'',nil:false},stack=[root];let count=0,pos=0;
 const tags=/<(?:!--[\s\S]*?-->|!\[CDATA\[[\s\S]*?\]\]>|\/?[A-Za-z_][\w.:-]*(?:\s+[\s\S]*?)?\s*\/?>)|[^<]+/gy;
 while(pos<input.length){tags.lastIndex=pos;const m=tags.exec(input);if(!m)return fail();pos=tags.lastIndex;const t=m[0],p=stack[stack.length-1]!;
  if(t.startsWith('<!--'))continue;
  if(t.startsWith('<![CDATA[')){p.text+=t.slice(9,-3);continue;}
  if(!t.startsWith('<')){p.text+=decode(t);continue;}
  if(t.startsWith('</')){if(stack.length===1||t.slice(2,-1).trim()!==p.name)return fail();stack.pop();continue;}
  const match=/^<([A-Za-z_][\w.:-]*)([\s\S]*?)(\/?)>$/.exec(t);if(!match)return fail();
  const attrs=match[2]!;const attr=/\s+([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/gy;let offset=0,nil=false;const seen=new Set<string>();
  while(attrs.slice(offset).trim()){attr.lastIndex=offset;const a=attr.exec(attrs);if(!a||seen.has(a[1]!))return fail();seen.add(a[1]!);const value=decode(a[2]??a[3]??'');if(a[1]==='xsi:nil'&&(value==='true'||value==='1'))nil=true;offset=attr.lastIndex;}
  const n:XmlNode={name:match[1]!,children:[],text:'',nil};if(++count>100000||stack.length>64)return fail();p.children.push(n);if(!match[3])stack.push(n);
 }
 if(stack.length!==1||root.children.length!==1||root.text.trim())return fail();
 return root.children[0]!;
}
export function local(n:XmlNode):string{return n.name.split(':').at(-1)!;}
export function one(n:XmlNode,name:string):XmlNode{const matches=n.children.filter(c=>local(c)===name);if(matches.length!==1)return fail();return matches[0]!;}
export function convert(n:XmlNode):unknown{if(n.nil){if(n.children.length||n.text.trim())return fail();return null;}if(!n.children.length)return n.text.trim();if(n.text.trim())return fail();const out:Record<string,unknown>=Object.create(null);const repeated=new Set<string>();for(const c of n.children){const key=local(c);if(['__proto__','prototype','constructor'].includes(key))return fail();const val=convert(c);if(Object.hasOwn(out,key)){if(repeated.has(key))(out[key] as unknown[]).push(val);else{out[key]=[out[key],val];repeated.add(key);}}else out[key]=val;}return out;}
