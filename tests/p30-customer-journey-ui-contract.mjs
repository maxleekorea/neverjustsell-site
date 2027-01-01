import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
registerHooks({resolve(spec,context,next){if(spec==='cloudflare:workers')return{url:'data:text/javascript,export%20class%20WorkerEntrypoint%20%7B%7D',shortCircuit:true};return next(spec,context);}});
const {default:app}=await import('../worker/src/entrypoint.js');
const {default:unified}=await import('../worker/src/unified.js');
const {CLASSROOM_ORIGIN:C,validCustomerReturn}=await import('../worker/src/config.js');
const db=new DatabaseSync(':memory:'); const checks=[];
function ok(name,v){assert.ok(v,name);checks.push(name);}
for(const f of ['0001_course_admin','0002_course_commerce_fields','0003_course_login_policy','0004_course_curriculum_progress','0005_lesson_descriptions','0006_course_enrollments','0007_user_roles_course_ownership','0009_course_entitlements','0014_course_catalog_visibility','0015_course_entitlement_events','0016_manual_course_access','0017_course_sales_page_content','0018_course_sales_state','0020_learning_policy_foundation','0021_entitlement_duration_snapshot','0022_general_vod_policy_v1','0023_simple_purchase_date_access'])db.exec(await readFile(new URL('../worker/migrations/'+f+'.sql',import.meta.url),'utf8'));
const refund='첫 번째 본강의 차시는 구매 전 무료로 공개합니다. 결제 후 7일 이내 유료 차시를 이용하지 않았다면 전액 환불합니다.';
db.prepare("INSERT INTO courses(id,slug,title,access_type,visible,catalog_visible,status,refund_policy_text) VALUES (?,?,?,?,?,?,?,?)").run('free','online-commerce-basics','무료 강의','public',1,1,'published',null);
db.prepare("INSERT INTO courses(id,slug,title,access_type,visible,catalog_visible,status,refund_policy_text) VALUES (?,?,?,?,?,?,?,?)").run('draft','draft-free','초안 과정','public',0,1,'draft',null);
db.prepare("INSERT INTO courses(id,slug,title,access_type,visible,catalog_visible,status,refund_policy_text) VALUES (?,?,?,?,?,?,?,?)").run('paid','paid-pending','판매 준비 과정','paid',0,1,'draft',refund);
db.prepare("INSERT INTO courses(id,slug,title,access_type,visible,catalog_visible,status,refund_policy_text) VALUES (?,?,?,?,?,?,?,?)").run('ready','paid-ready','미리보기 공개 과정','paid',1,1,'published',refund);
db.prepare("INSERT INTO courses(id,slug,title,access_type,visible,catalog_visible,status,refund_policy_text) VALUES (?,?,?,?,?,?,?,?)").run('hidden','paid-hidden','숨김 공개 후보','paid',0,1,'published',refund);
db.exec("INSERT INTO lessons(id,course_id,title,status,sort_order,vimeo_id) VALUES ('lesson1','free','첫 차시','published',1,NULL),('lesson2','free','둘째 차시','published',2,NULL),('lesson3','ready','실제 구매 없는 합성 미리보기','published',1,'99999999'),('lesson4','hidden','숨겨진 합성 차시','published',1,'99999998');");
const d1={prepare(sql){const bound=args=>{let st;try{st=db.prepare(sql)}catch(e){console.error("fixture SQL",e.message,sql.slice(0,100));throw e;}return{first:async()=>st.get(...args)??null,all:async()=>({results:st.all(...args)}),run:async()=>({success:true,meta:{changes:Number(st.run(...args).changes)}})}};return{...bound([]),bind:(...args)=>bound(args)}}};
let kv=new Map(),mockCalls=[],otherCalls=0;
const env={NJS_CUSTOMER_NAV_UI:"enabled",COURSE_DB:d1,CAFE24_CLIENT_ID:'synthetic_client',CAFE24_CLIENT_SECRET:'synthetic_secret',CAFE24_AUTH:{get:async k=>kv.get(k)??null,put:async(k,v)=>kv.set(k,v),delete:async k=>kv.delete(k)}};
globalThis.fetch=async(input,init)=>{const u=new URL(String(input instanceof Request?input.url:input));if(u.hostname==='neverjustsell.cafe24.com'&&u.pathname==='/api/v2/oauth/token'&&init?.method==='POST'){mockCalls.push('token');return Response.json({access_token:'synthetic_token',user_id:'fixture-member',shop_no:1,scopes:['mall.read_customer_identifier']});}if(u.hostname==='neverjustsell.cafe24.com'&&u.pathname==='/api/v2/customers/identifier'){mockCalls.push('identifier');return Response.json({identifier:{user_identifier:'fixture-id',shop_no:1}});}otherCalls++;throw Error('unexpected external fetch');};
const req=(path,init={})=>app.fetch(new Request(C+path,init),env,{});
const oauth=(url)=>unified.fetch(new Request(url),env,{});
import {writeFile} from 'node:fs/promises';
import {injectCustomerJourneyNav,rewriteCommunityJourneyNav} from '../community/src/customer-journey-nav.js';
import {classroomMobileUxScript} from '../worker/src/classroom-mobile-ux.js';
import vm from 'node:vm';
new vm.Script(classroomMobileUxScript());
for(const [route,name] of [['/courses','catalog'],['/courses/online-commerce-basics','detail']]){
 const r=await req(route),html=await r.text();
 ok(name+' source actual runtime',r.status===200);
 ok(name+' candidate meta',html.includes('name="njs-customer-journey"'));
 await writeFile(new URL('../'+name+'_source.html',import.meta.url),html.replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/g,'<script>'+classroomMobileUxScript()+'</script>'));
}
const original='<html><head></head><body><header class="site-header"><nav><a href="https://classroom.neverjustsell.com/classroom">old classroom</a><a href="/login?return_to=%2F">Login</a><a href="/course-questions">Local questions</a></nav></header></body></html>';
const fixture=()=>new Response(original,{headers:{"Content-Type":"text/html"}});
const path='https://community.neverjustsell.com/';
const env2={NJS_CUSTOMER_NAV_UI:'enabled'};
const h=await (await injectCustomerJourneyNav(fixture(),new Request(path),env2)).text();
ok('community scoped public source wrapper',h.includes('data-njs-customer-journey="enabled"'));
ok('community member links exact',h.includes('https://classroom.neverjustsell.com/library')&&h.includes('https://classroom.neverjustsell.com/my-space'));
ok('community local destinations unmodified',h.includes('/login?return_to=%2F')&&h.includes('/course-questions'));
ok('community login visible group exact URL',h.indexOf('/login?return_to=%2F')<h.indexOf('class="njs-community-links"'));
ok('community legacy duplicated learning removed',!h.includes('href="https://classroom.neverjustsell.com/classroom"'));
ok('community no flag untouched',await (await injectCustomerJourneyNav(fixture(),new Request(path),{})).text()===original);
ok('community POST untouched',await (await injectCustomerJourneyNav(fixture(),new Request(path,{method:'POST'}),env2)).text()===original);
ok('community admin untouched',await (await injectCustomerJourneyNav(fixture(),new Request(path+'admin'),env2)).text()===original);
ok('community foreign host untouched',await (await injectCustomerJourneyNav(fixture(),new Request('https://example.invalid/'),env2)).text()===original);
ok('community idempotent',rewriteCommunityJourneyNav(h)===h);
ok('zero external calls',otherCalls===0);

const {customerNavEnabled,injectClassroomMobileUx}=await import('../worker/src/classroom-mobile-ux.js');
const {journeyUiEnabled}=await import('../community/src/customer-journey-nav.js');
const flag={NJS_CUSTOMER_NAV_UI:'enabled'};
for(const path of ['/courses','/courses/online-commerce-basics','/classroom','/library','/my-space'])ok('worker allow '+path,customerNavEnabled(new Request(C+path),flag));
for(const path of ['/courses/enroll','/courses/foo/action','/course-access','/system-check','/classroom/progress','/oauth/cafe24/customer/start','/programs','/admin','/migration-health','/session/logout'])ok('worker deny '+path,!customerNavEnabled(new Request(C+path),flag));
for(const method of ['POST','PUT','DELETE','HEAD'])ok('worker deny '+method,!customerNavEnabled(new Request(C+'/courses/online-commerce-basics',{method}),flag));
ok('worker deny unrelated legacy flag',!customerNavEnabled(new Request(C+'/courses'),{NJS_LAUNCH_UI:'approved-ui'}));
ok('worker deny foreign host',!customerNavEnabled(new Request('https://example.invalid/courses'),flag));
ok('worker deny http canonical host',!customerNavEnabled(new Request('http://classroom.neverjustsell.com/courses'),flag));
ok('worker loopback candidate only',customerNavEnabled(new Request('http://127.0.0.1/courses'),{NJS_CUSTOMER_NAV_UI:'candidate'})&&!customerNavEnabled(new Request('http://127.0.0.1/courses'),flag));
for(const path of ['/', '/course-questions','/spaces','/notifications','/spaces/slug','/spaces/slug/p/42','/c/retail','/p/42'])ok('community allow '+path,journeyUiEnabled(new Request('https://community.neverjustsell.com'+path),flag));
for(const path of ['/write','/spaces/slug/write','/spaces/slug/p/42/comment','/course-questions/1/reply','/notifications/4/open','/moderation','/admin','/auth/callback','/public/activity','/api/posts'])ok('community deny '+path,!journeyUiEnabled(new Request('https://community.neverjustsell.com'+path),flag));
ok('community deny legacy flag',!journeyUiEnabled(new Request('https://community.neverjustsell.com/'),{NJS_LAUNCH_UI:'approved-ui'}));
ok('community deny nonGET',!journeyUiEnabled(new Request('https://community.neverjustsell.com/',{method:'POST'}),flag));
for(const [status,ctype] of [[302,'text/html'],[403,'text/html'],[503,'text/html'],[200,'application/json']]){
 const r=new Response('unchanged',{status,headers:{'Content-Type':ctype,'X-Original':'yes'}});
 ok('worker original response preserved '+status+ctype,await injectClassroomMobileUx(r,true)===r);
 ok('community original response preserved '+status+ctype,await injectCustomerJourneyNav(r,new Request(path),flag)===r);
}
const noHeader=new Response('<html><head></head><body>same</body></html>',{headers:{'Content-Type':'text/html','Content-Length':'40'}});
ok('community unknown header original response',await injectCustomerJourneyNav(noHeader,new Request(path),flag)===noHeader);
for(const route of ['/courses','/courses/online-commerce-basics','/courses/paid-pending','/courses/paid-ready','/courses/paid-hidden?preview=1']){
 env.NJS_CUSTOMER_NAV_UI='disabled';let baseline=await req(route);const before=await baseline.text();
 env.NJS_CUSTOMER_NAV_UI='enabled';let candidate=await req(route);const after=await candidate.text();
 ok('actual runtime unchanged status and body '+route,baseline.status===candidate.status&&before.slice(before.indexOf('<body'))===after.slice(after.indexOf('<body')));
 ok('actual runtime marker confined to candidate '+route,!before.includes('<meta name="njs-customer-journey"')&&after.includes('<meta name="njs-customer-journey"'));
}
for(const route of ['/library','/my-space','/classroom','/programs']){
 env.NJS_CUSTOMER_NAV_UI='disabled';let before=await req(route);
 env.NJS_CUSTOMER_NAV_UI='enabled';let after=await req(route);
 ok('actual guest redirect unchanged '+route,before.status===after.status&&before.headers.get('Location')===after.headers.get('Location'));
}
ok('provider still never called',otherCalls===0);
console.log(JSON.stringify({status:'PASS',checks:checks.length,names:checks,actualProvider:false,actualPayment:false}));
