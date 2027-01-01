import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runScoped,currentVersion,validVersion,configMatches} from '../deploy/p30-auth-scoped-release.mjs';
const V=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const old={worker:V(1),community:V(2)},fresh={worker:V(3),community:V(4)};
let checks=0;const ok=(v)=>{assert.ok(v);checks++};
ok(currentVersion({versions:[{version_id:old.worker,percentage:100}]})===old.worker);
ok(currentVersion({result:{versions:[{version_id:old.worker,percentage:100}]}})===old.worker);
assert.throws(()=>currentVersion({versions:[{version_id:old.worker,percentage:50},{version_id:fresh.worker,percentage:50}]} ));checks++;
assert.throws(()=>currentVersion({versions:[{version_id:'unknown',percentage:100}]} ));checks++;
assert.throws(()=>currentVersion([{versions:[{version_id:old.worker,percentage:100}]},{versions:[{version_id:fresh.worker,percentage:100}]}]));checks++;
for(const scope of ['worker','community']){
 const local=readFileSync(new URL('../'+scope+'/wrangler.production.jsonc',import.meta.url));
 const lf=Buffer.from(local.toString('latin1').replace(/\r\n/g,'\n'),'latin1');
 const crlf=Buffer.from(lf.toString('latin1').replace(/\n/g,'\r\n'),'latin1');
 ok(configMatches(scope,lf));ok(configMatches(scope,crlf));ok(configMatches(scope,local));
 const changed=Buffer.from(lf);changed[0]^=1;ok(!configMatches(scope,changed));
 ok(!configMatches(scope,Buffer.concat([lf,Buffer.from('\n')])));
 ok(!configMatches(scope,Buffer.from(lf.toString('latin1').replace('\n','\r'),'latin1')));
}
ok(!configMatches('unknown',Buffer.from('')));
function fixture({failDry=false,failUpload=false,failPromote=false,smokeFail=false,externalAfter=false,concurrent=false,rollbackFail=false}={}){
 const active={...old};const log=[];const a={
 async dry(s){log.push('dry:'+s);if(failDry&&s==='community')throw Error('dry fail')},
 async current(s){log.push('current:'+s);return active[s]},
 async upload(s){log.push('upload:'+s);if(failUpload&&s==='community')throw Error('upload failure');if(concurrent&&s==='community')active.community=V(5);return fresh[s]},
 async promote(s,id){log.push('promote:'+s);active[s]=id;if(failPromote&&s==='community')throw Error('ambiguous promote failed after effect')},
 async rollback(s,id){log.push('rollback:'+s);if(rollbackFail&&s==='community')throw Error('rollback failure');active[s]=id},
 async smoke(){log.push('smoke');if(externalAfter)active.worker=V(5);if(smokeFail||externalAfter)throw Error('smoke failed')}
 };return{active,log,a};
}
let f=fixture();ok((await runScoped(f.a)).status==='DRY_RUN_PASS');ok(f.log.join(',')==='dry:worker,dry:community');ok(f.active.worker===old.worker);
for(const o of [{failDry:true},{failUpload:true}]){f=fixture(o);await assert.rejects(runScoped(f.a,'deploy'));checks++;ok(!f.log.some(x=>x.startsWith('promote')));ok(f.active.worker===old.worker&&f.active.community===old.community);}
f=fixture();ok((await runScoped(f.a,'deploy')).status==='PROMOTED_VERIFIED');ok(f.active.worker===fresh.worker&&f.active.community===fresh.community);ok(f.log.indexOf('current:community')<f.log.indexOf('upload:worker'));
for(const o of [{failPromote:true},{smokeFail:true}]){f=fixture(o);await assert.rejects(runScoped(f.a,'deploy'),e=>{ok(e.receipt.rollback.worker==='restored-prior'&&e.receipt.rollback.community==='restored-prior');return true});checks++;ok(f.active.worker===old.worker&&f.active.community===old.community);}
f=fixture({concurrent:true});await assert.rejects(runScoped(f.a,'deploy'),e=>{ok(e.receipt.rollback.worker==='restored-prior');return true});checks++;ok(f.active.community===V(5)&&!f.log.includes('rollback:community'));
f=fixture({externalAfter:true});await assert.rejects(runScoped(f.a,'deploy'),e=>{ok(e.receipt.rollback.worker==='external-version-no-overwrite');return true});checks++;ok(f.active.worker===V(5)&&f.active.community===old.community);ok(!f.log.includes('rollback:worker'));
f=fixture({smokeFail:true,rollbackFail:true});await assert.rejects(runScoped(f.a,'deploy'),e=>{ok(e.receipt.rollback.community==='rollback-failed-manual-review');ok(e.receipt.rollback.worker==='restored-prior');return true});checks++;ok(f.active.worker===old.worker);
console.log(JSON.stringify({status:'PASS',checks,realNetworkCalls:0,realDeployment:false,realRollback:false}));
