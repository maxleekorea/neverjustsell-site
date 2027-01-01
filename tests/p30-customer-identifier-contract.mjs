import assert from "node:assert/strict";
import app from "../worker/src/unified.js";
const AUTH="https://classroom.neverjustsell.com";
const CAFE="https://neverjustsell.cafe24.com";
let count=0;
const savedFetch=globalThis.fetch;
async function trial({name,first=200,firstMessage="",second=200,tokenType="Bearer",identifier=true,expected=302,schemes=["Basic"],missingToken=false}){
 const data=new Map([["cafe24:customer-oauth-state:test",JSON.stringify({return_to:AUTH+"/my-space"})]]);
 const writes=[]; const reqs=[];
 const env={CAFE24_CLIENT_ID:"fixture-client",CAFE24_CLIENT_SECRET:"fixture-secret",
 CAFE24_AUTH:{get:async k=>data.get(k),delete:async k=>data.delete(k),put:async(k,v)=>{writes.push(k);data.set(k,v)}}};
 globalThis.fetch=async(url,init)=>{
   assert.equal(new URL(url).origin,CAFE);
   const path=new URL(url).pathname;
   if(path==="/api/v2/oauth/token"){
     assert.equal(init.method,"POST");
     assert.match(init.headers.Authorization,/^Basic /);
     return Response.json({access_token:missingToken?undefined:"token-fixture",token_type:tokenType,user_id:"member-fixture",scopes:["mall.read_customer_identifier"],shop_no:1});
   }
   assert.equal(path,"/api/v2/customers/identifier");
   assert.equal(init.redirect,"manual");
   const scheme=String(init.headers.Authorization).split(" ")[0];reqs.push(scheme);
   assert.equal(init.headers.Authorization,scheme+" token-fixture");
   const code=reqs.length===1?first:second;
   if(code!==200)return Response.json({error:{code,message:reqs.length===1?firstMessage:"invalid_token"}},{status:code});
   return Response.json(identifier?{identifier:{user_identifier:"fixture-id",shop_no:1}}:{});
 };
 try{
   const res=await app.fetch(new Request(AUTH+"/oauth/cafe24/callback?state=test&code=fixture"),env,{});
   assert.equal(res.status,expected,name);
   assert.deepEqual(reqs,schemes,name);
   assert.equal(writes.filter(x=>x.startsWith("cafe24:customer-session:")).length,expected===302?1:0,name);
   assert.ok(!data.has("cafe24:customer-oauth-state:test"),name);
   if(expected===302){assert.equal(res.headers.get("Location"),AUTH+"/my-space");assert.match(res.headers.get("Set-Cookie"),/HttpOnly; Secure; SameSite=Lax/)}
   else {const body=await res.text();assert.ok(!body.includes("token-fixture"),name);}
   count++;console.log("PASS "+name);
 } finally {globalThis.fetch=savedFetch;}
}
await trial({name:"documented Basic accepted"});
await trial({name:"observed invalid_token → issued Bearer succeeds",first:401,firstMessage:"Invalid access_token (invalid_token)",schemes:["Basic","Bearer"]});
await trial({name:"both formats rejected; no session",first:401,firstMessage:"Invalid access_token (invalid_token)",second:401,expected:502,schemes:["Basic","Bearer"]});
await trial({name:"unrelated 401 no retry",first:401,firstMessage:"unauthorized application",expected:502});
await trial({name:"403 scope denial no retry",first:403,firstMessage:"invalid_token",expected:502});
await trial({name:"non-Bearer issued type no retry",first:401,firstMessage:"invalid_token",tokenType:"Basic",expected:502});
await trial({name:"identity absent no session",identifier:false,expected:502});
await trial({name:"missing access token no identifier call",missingToken:true,expected:502,schemes:[]});
await trial({name:"3xx redirect not followed or retried",first:302,firstMessage:"redirect",expected:502});
console.log("PASS "+count+"/9 customer OAuth contract");
