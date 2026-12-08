import {createShipmentProvider} from '@opencarriers/sdk/usps';
const vars=['USPS_SANDBOX_CLIENT_ID','USPS_SANDBOX_CLIENT_SECRET','USPS_SANDBOX_TRACKING_ID'];
if(process.env.OPENCARRIERS_LIVE_SANDBOX!=='1'||vars.some(k=>!process.env[k])){console.log('Skipped: explicit opt-in and USPS sandbox credentials required. No network call performed.');process.exit(0);}
const p=createShipmentProvider({provider:'usps',config:{credentials:{clientId:process.env.USPS_SANDBOX_CLIENT_ID,clientSecret:process.env.USPS_SANDBOX_CLIENT_SECRET},accountId:'sandbox-smoke',environment:'test'}});
try{await p.trackShipment(process.env.USPS_SANDBOX_TRACKING_ID);console.log('USPS sandbox tracking request passed. No booking performed.');}catch(e){console.error('USPS sandbox tracking check failed:',e?.code??'UNKNOWN');process.exitCode=1;}
