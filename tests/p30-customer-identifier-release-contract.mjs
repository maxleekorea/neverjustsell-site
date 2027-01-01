import assert from "node:assert/strict";
import {runScoped,SCOPES,EXPECTED_LIVE} from "../deploy/p30-customer-identifier-release.mjs";
assert.deepEqual(SCOPES,["worker"]);
const old=EXPECTED_LIVE.worker,newV="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
function fake(fail=false){let actual=old;const calls=[];return {calls,get actual(){return actual},async dry(s){calls.push(["dry",s])},async current(){return actual},async upload(s){calls.push(["upload",s]);return newV},async promote(s,v){calls.push(["promote",s,v]);actual=v},async smoke(){if(fail)throw Error("smoke failed")},async rollback(s,v){calls.push(["rollback",s,v]);actual=v}}}
let a=fake();assert.equal((await runScoped(a,"dry-run",EXPECTED_LIVE)).status,"DRY_RUN_PASS");assert.deepEqual(a.calls,[["dry","worker"]]);
a=fake();assert.equal((await runScoped(a,"deploy",EXPECTED_LIVE)).status,"PROMOTED_VERIFIED");assert.equal(a.actual,newV);assert.deepEqual(a.calls.map(x=>x[1]),["worker","worker","worker"]);
a=fake(true);await assert.rejects(()=>runScoped(a,"deploy",EXPECTED_LIVE),e=>e.receipt?.rollback?.worker==="restored-prior");assert.equal(a.actual,old);
a=fake();await assert.rejects(()=>runScoped(a,"deploy",{worker:newV}),/baseline/);assert.deepEqual(a.calls,[["dry","worker"]]);
console.log("PASS 4/4 single worker promotion/rollback");
