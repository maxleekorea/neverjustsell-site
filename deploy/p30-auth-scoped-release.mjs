import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const REF='refs/heads/release/p30-auth-continuity-20270101';
export const SCOPES=['worker','community'];
const CONFIG={worker:'25e31c57bafd29b3a9efca34ec9c0436f9aaf2bb08b7a5a50b1e135c6857ebda',community:'121cbe48e571f47e19cb5c720dc2a82ddacdbf5054fde290ee7b72c5955f0e56'};
// Exact Git-blob LF digest, with only checkout CRLF accepted as equivalent.
export function configDigest(bytes){
 return createHash('sha256').update(Buffer.from(Buffer.from(bytes).toString('latin1').replace(/\r\n/g,'\n'),'latin1')).digest('hex');
}
export function configMatches(scope, bytes){
 return Object.hasOwn(CONFIG,scope)&&configDigest(bytes)===CONFIG[scope];
}
const NAMES={worker:'neverjustsell-course-access',community:'neverjustsell-community'};
export const validVersion=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
export function currentVersion(x){
 // Pinned Wrangler 4.177.0 deployments status --json returns one active deployment.
 const active=x?.result??x;
 const live=active?.versions;
 if(!Array.isArray(live)||live.length!==1||Number(live[0].percentage)!==100||!validVersion(live[0].version_id))throw Error('current deployment is not one verified 100% version');
 return live[0].version_id;
}
export async function runScoped(adapter, mode='dry-run'){
 if(!['dry-run','deploy'].includes(mode))throw Error('invalid mode');
 for(const scope of SCOPES)await adapter.dry(scope);
 if(mode==='dry-run')return {status:'DRY_RUN_PASS',deployed:false};
 const old={},fresh={},attempted=[];
 for(const s of SCOPES)old[s]=await adapter.current(s);
 for(const s of SCOPES){fresh[s]=await adapter.upload(s);if(!validVersion(fresh[s])||fresh[s]===old[s])throw Error('invalid new version '+s);}
 if(adapter.checkpoint)await adapter.checkpoint({old,fresh});
 try{
  for(const s of SCOPES){
   if(await adapter.current(s)!==old[s])throw Error('prepromotion concurrent deployment '+s);
   attempted.push(s);
   await adapter.promote(s,fresh[s]);
   if(await adapter.current(s)!==fresh[s])throw Error('postpromotion version mismatch '+s);
  }
  await adapter.smoke();
  for(const s of SCOPES)if(await adapter.current(s)!==fresh[s])throw Error('concurrent deployment during smoke '+s);
  return {status:'PROMOTED_VERIFIED',old,fresh};
 }catch(error){
  const rollback={};
  for(const s of attempted.reverse()){
   try{
    const current=await adapter.current(s);
    if(current===old[s]){rollback[s]='already-prior';continue;}
    if(current!==fresh[s]){rollback[s]='external-version-no-overwrite';continue;}
    await adapter.rollback(s,old[s]);
    rollback[s]=await adapter.current(s)===old[s]?'restored-prior':'restore-verification-failed';
   }catch{rollback[s]='rollback-failed-manual-review';}
  }
  const e=new Error('Promotion failed; rollback outcomes recorded');e.receipt={old,fresh,rollback};throw e;
 }
}
function realAdapter(binary,root){
 const tmp=mkdtempSync(join(tmpdir(),'p30-auth-release-'));
 function command(scope,args,{outFile=null}={}){
  const cwd=join(root,scope),config=join(cwd,'wrangler.production.jsonc');
  if(!configMatches(scope,readFileSync(config)))throw Error('configuration differs from reviewed baseline '+scope);
  const env={...process.env,WRANGLER_SEND_METRICS:'false'};
  delete env.WRANGLER_OUTPUT_FILE_PATH;
  if(outFile)env.WRANGLER_OUTPUT_FILE_PATH=outFile;
  const r=spawnSync(process.execPath,[binary,...args,'--config','wrangler.production.jsonc'],{cwd,env,encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024});
  if(r.status!==0)throw Error('Wrangler command failed '+scope+' '+args.slice(0,2).join(' '));
  return r.stdout;
 }
 return {
  async checkpoint(receipt){console.log(JSON.stringify({status:'PRE_PROMOTION_CHECKPOINT',...receipt}));},
  async dry(s){command(s,['versions','upload','--dry-run','--strict','--keep-vars','--outdir',join(tmp,s+'-dry')]);console.log(s+' dry-run PASS')},
  async current(s){return currentVersion(JSON.parse(command(s,['deployments','status','--json'])))},
  async upload(s){
   const f=join(tmp,s+'-upload.ndjson');
   command(s,['versions','upload','--strict','--keep-vars','--message','P30 auth continuity reviewed release'],{outFile:f});
   const records=readFileSync(f,'utf8').trim().split(/\r?\n/).map(JSON.parse).filter(x=>x.type==='version-upload');
   if(records.length!==1||records[0].worker_name!==NAMES[s]||!validVersion(records[0].version_id))throw Error('unexpected upload receipt '+s);
   return records[0].version_id;
  },
  async promote(s,id){command(s,['versions','deploy',id+'@100%','--yes'])},
  async rollback(s,id){command(s,['rollback',id,'--yes'])},
  async smoke(){
   const C='https://classroom.neverjustsell.com',M='https://community.neverjustsell.com';
   async function expect(){
    for(const path of ['/my-space','/library','/classroom','/classroom?course=online-commerce-basics&lesson=2','/programs']){
     const r=await fetch(C+path,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(12000)});
     const loc=r.headers.get('location');
     if(![302,303].includes(r.status)||!loc)throw Error('guest redirect missing '+path);
     const u=new URL(loc,C);
     if(u.origin!==C||u.pathname!=='/oauth/cafe24/customer/start'||u.searchParams.get('return_to')!==C+path)throw Error('guest return missing '+path);
    }
    const r=await fetch(C+'/courses/online-commerce-basics',{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(12000)});if(r.status!==200)throw Error('free course missing');
    const h=await r.text();if(!h.includes('return_to='+encodeURIComponent(C+'/courses/online-commerce-basics'))||h.includes('action="/courses/enroll"'))throw Error('free guest form invalid');
    const c=await fetch(M+'/login?return_to=%2Fwrite',{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(12000)});const u=new URL(c.headers.get('location')||'/',M);
    if(c.status!==302||u.origin!==C||u.pathname!=='/oauth/cafe24/customer/start')throw Error('community login bridge missing');
    const back=new URL(u.searchParams.get('return_to'));if(back.origin!==M||back.pathname!=='/auth/callback'||back.searchParams.get('return_to')!=='/write')throw Error('community return lost');
   }
   for(let attempt=0;attempt<3;attempt++){try{await expect();console.log('public guest smoke PASS');return}catch(e){if(attempt===2)throw e;await new Promise(r=>setTimeout(r,20000));}}
  }
 };
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const mode=process.argv[2]||'dry-run',binary=resolve(process.argv[3]||'');
 if(process.env.GITHUB_EVENT_NAME!=='workflow_dispatch'||process.env.GITHUB_REF!==REF||process.env.P30_EXPECT_SHA!==process.env.GITHUB_SHA||!(/^[a-f0-9]{40}$/i.test(process.env.GITHUB_SHA||'')))throw Error('dispatch/ref/SHA guard failed');
 if(mode==='deploy'&&process.env.P30_CONFIRM!=='DEPLOY_AUTH_ONLY')throw Error('typed deployment confirmation required');
 try{const receipt=await runScoped(realAdapter(binary,process.cwd()),mode);console.log(JSON.stringify(receipt));}catch(e){if(e.receipt)console.error(JSON.stringify(e.receipt));throw e;}
}
