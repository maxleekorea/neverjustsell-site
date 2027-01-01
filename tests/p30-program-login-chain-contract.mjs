import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(spec,context,next){if(spec==='cloudflare:workers')return{url:'data:text/javascript,export%20class%20WorkerEntrypoint%20%7B%7D',shortCircuit:true};return next(spec,context);}});
const {default:app}=await import('../worker/src/entrypoint.js');
import unified from '../worker/src/unified.js';
import {validCustomerReturn,CLASSROOM_ORIGIN as C,SITE_ORIGIN as W} from '../worker/src/config.js';
let writes=[];let dbReads=0;let external=0;
globalThis.fetch=async()=>{external++;throw new Error('No external fetch');};
const env={CAFE24_CLIENT_ID:'synthetic_client',CAFE24_CLIENT_SECRET:'synthetic_secret_not_real',CAFE24_AUTH:{get:async()=>null,put:async(k,v)=>writes.push({k,v:JSON.parse(v)})},COURSE_DB:{prepare(){dbReads++;throw new Error('guest DB access');}}};
const request=(path,method='GET')=>app.fetch(new Request(C+path,{method}),env,{});
const start=(url)=>unified.fetch(new Request(url),env,{});
const baseline=process.argv.includes('--baseline');
let checks=0;
const verified=async(path,expected,method='GET')=>{
 const r=await request(path,method);assert.ok([302,303].includes(r.status),path+':'+r.status);const loc=new URL(r.headers.get('location'));const ret=loc.searchParams.get('return_to');
 const before=writes.length;const next=await start(loc);const nextloc=next.headers.get('location');
 console.log(JSON.stringify({path,method,initial_status:r.status,return_to:ret,oauth_status:next.status,stored:writes.length-before}));
 if(baseline){return {ret,status:next.status};}
 assert.equal(ret,C+expected);assert.equal(next.status,302);assert.equal(new URL(nextloc).hostname,'neverjustsell.cafe24.com');assert.equal(writes.length,before+1);assert.equal(writes.at(-1).v.return_to,C+expected);checks++;
};
await verified('/programs','/programs');await verified('/programs/run-1?from=my-space','/programs/run-1?from=my-space');await verified('/programs/run-1/missions/mission-1/submit','/programs','POST');
await verified('/program-host','/program-host');await verified('/program-host/run-create','/program-host','POST');await verified('/program-host/review?run=run1','/program-host/review?run=run1');await verified('/program-host/review/action','/program-host/review','POST');
if(!baseline){for(const evil of ['/programs','//evil.example/programs','http://classroom.neverjustsell.com/programs','https://evil.example/programs',C+'/program-host/run-create',C+'/program-host/review/action',C+'/programs/r/missions/m/submit',C+'/program-host/review/other']){assert.equal(validCustomerReturn(evil),null);const before=writes.length;const r=await start(C+'/oauth/cafe24/customer/start?return_to='+encodeURIComponent(evil));assert.equal(r.status,400);assert.equal(writes.length,before);checks++;}}
assert.equal(dbReads,0);assert.equal(external,0);console.log(JSON.stringify({checks,dbReads,external,writes:writes.length,baseline}));

