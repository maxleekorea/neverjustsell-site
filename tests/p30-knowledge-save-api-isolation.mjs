import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';
registerHooks({resolve(spec,context,next){if(spec==='cloudflare:workers')return{url:'data:text/javascript,export%20class%20WorkerEntrypoint%20%7B%7D',shortCircuit:true};return next(spec,context);}});
const {handleKnowledgeSaves}=await import('../worker/src/knowledge-saves.js');
const db=new DatabaseSync(':memory:');
const d1={prepare(sql){const bind=args=>{const st=db.prepare(sql);return {first:async()=>st.get(...args)??null,all:async()=>({results:st.all(...args)}),run:async()=>({success:true,meta:{changes:Number(st.run(...args).changes)}})}};return {...bind([]),bind:(...args)=>bind(args)}}};
const kv=new Map([['cafe24:customer-session:a',JSON.stringify({member_id:'fixture-a'})],['cafe24:customer-session:b',JSON.stringify({member_id:'fixture-b'})]]);
const env={COURSE_DB:d1,CAFE24_AUTH:{get:async k=>kv.get(k)??null}};
const site='https://www.neverjustsell.com',endpoint='https://classroom.neverjustsell.com/knowledge/saves';
const req=(session,method='GET',payload=null,origin=site)=>handleKnowledgeSaves(new Request(endpoint,{method,headers:{Origin:origin,...(session?{Cookie:`njs_session=${session}`}:{}) ,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{})}),env);
let checks=[];const ok=(name,value)=>{assert.ok(value,name);checks.push(name)};
let r=await req(null);ok('guest 401 and CORS',r.status===401&&r.headers.get('Access-Control-Allow-Origin')===site&&r.headers.get('Cache-Control')==='no-store');
r=await req(null,'POST',{slug:'alpha',action:'save'});ok('guest mutation denied',r.status===401);
r=await req('a','POST',{slug:'alpha',action:'save'},'https://evil.example');ok('alien origin denied, no CORS',r.status===403&&!r.headers.has('Access-Control-Allow-Origin'));
r=await req('a','POST',{slug:'../alpha',action:'save'});ok('invalid slug denied',r.status===400);
for(let i=0;i<3;i++){r=await req('a','POST',{slug:'alpha',action:'save'});let j=await r.json();ok(`explicit save replay ${i+1}`,r.status===200&&j.saved_now&&j.count===1);}
r=await req('b');ok('second member sees none',(await r.json()).count===0);
r=await req('b','POST',{slug:'beta',action:'save'});ok('second member own item',(await r.json()).saved_slugs.join(',')==='beta');
r=await req('a');ok('first member only own item',(await r.json()).saved_slugs.join(',')==='alpha');
ok('single actual DB row per member/slug',db.prepare('select count(*) n from knowledge_saves').get().n===2);ok('single value event per member/slug',db.prepare('select count(*) n from value_events').get().n===2);
for(let i=0;i<3;i++){r=await req('a','POST',{slug:'alpha',action:'remove'});let j=await r.json();ok(`explicit remove replay ${i+1}`,r.status===200&&!j.saved_now&&j.count===0);}
r=await req('b');ok('remove preserves other member',(await r.json()).saved_slugs.join(',')==='beta');
kv.delete('cafe24:customer-session:b');r=await req('b');ok('revoked member denied',r.status===401);
ok('readback and owner preservation',db.prepare('select count(*) n from knowledge_saves').get().n===1);
console.log(JSON.stringify({status:'PASS',checks:checks.length,details:checks,source:'actual handler + isolated SQLite, no network',productionMutation:0}));db.close();
