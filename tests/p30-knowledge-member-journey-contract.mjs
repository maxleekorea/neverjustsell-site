import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {renderSavedKnowledgePage,injectMemberSaveControl} from '../site/src/knowledge-member.js';
import {renderKnowledgeEntry} from '../site/src/knowledge-runtime.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const SITE='https://www.neverjustsell.com';
const API='https://classroom.neverjustsell.com/knowledge/saves';
const entries=['a','b','c'].map(slug=>({slug,title:slug.toUpperCase(),type:'term',category:'marketing',summary:`Summary ${slug}`,body:`Body ${slug}`,keywords:['test'],updated:'2027-01-01'}));
const list=renderSavedKnowledgePage(entries);
const detail=await (await injectMemberSaveControl(new Response(renderKnowledgeEntry(entries[0],entries),{headers:{'Content-Type':'text/html'}}),new Request(SITE+'/knowledge/a'))).text();
assert.ok(detail.includes('data-save type="button" disabled aria-busy="true"'));
assert.ok(!detail.includes('localStorage'));
assert.ok(!detail.includes("action:'toggle'"));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXE?{executablePath:process.env.CHROMIUM_EXE}:{})});
const checks=[]; function ok(name,value){assert.ok(value,name);checks.push(name)}
try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});let mode='guest',saved=['b'],postMode='success',posts=[],getCount=0,getGate=null,resolveGate=null;
  const cors={'Access-Control-Allow-Origin':SITE,'Access-Control-Allow-Credentials':'true','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Content-Type':'application/json; charset=utf-8'};
  await page.route('**/*',async route=>{const url=route.request().url(),method=route.request().method();if(url===API){if(method==='OPTIONS')return route.fulfill({status:204,headers:cors});if(method==='GET'){getCount++;if(getGate)await getGate;if(mode==='guest')return route.fulfill({status:401,headers:cors,body:'{"authenticated":false}'});if(mode==='error')return route.fulfill({status:500,headers:cors,body:'{}'});return route.fulfill({status:200,headers:cors,body:JSON.stringify({authenticated:true,saved_slugs:saved})});}if(method==='POST'){const p=route.request().postDataJSON();posts.push(p.action);assert.equal(p.slug,'a');assert.ok(['save','remove'].includes(p.action));if(p.action==='save'&&!saved.includes('a'))saved.unshift('a');if(p.action==='remove')saved=saved.filter(s=>s!=='a');if(postMode==='lost')return route.fulfill({status:500,headers:cors,body:'{}'});return route.fulfill({status:200,headers:cors,body:JSON.stringify({authenticated:true,saved_now:saved.includes('a'),saved_slugs:saved})});}}
   if(url.startsWith(SITE+'/login?'))return route.fulfill({contentType:'text/html',body:'<h1>Fixture login</h1>'});if(url===SITE+'/knowledge/saved')return route.fulfill({contentType:'text/html; charset=utf-8',body:list});if(url===SITE+'/knowledge/a')return route.fulfill({contentType:'text/html; charset=utf-8',body:detail});return route.abort();});
  const visibleCards=()=>page.locator('[data-saved-card]:visible');const savedButton=()=>page.locator('[data-save]');const settled=()=>page.waitForFunction(()=>{const b=document.querySelector('[data-save]');return b&&!b.disabled;});
  getGate=new Promise(r=>resolveGate=r);await page.goto(SITE+'/knowledge/saved',{waitUntil:'domcontentloaded'});ok(`${width}: loading hides all cards`,await visibleCards().count()===0);resolveGate();getGate=null;await page.locator('#saved-empty').waitFor({state:'visible'});ok(`${width}: guest hides every card`,await visibleCards().count()===0);ok(`${width}: guest login exact return`,(await page.locator('#saved-empty-action').getAttribute('href'))==='/login?return_to=%2Fknowledge%2Fsaved');
  mode='member';await page.reload();await page.locator('#saved-status').waitFor({state:'visible'});ok(`${width}: member sees only saved B`,(await visibleCards().evaluateAll(els=>els.map(x=>x.dataset.slug))).join(',')==='b');
  saved=['c','a'];await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await page.locator('#saved-status').waitFor({state:'visible'});ok(`${width}: restored page rechecks identity and order`,(await visibleCards().evaluateAll(els=>els.map(x=>x.dataset.slug))).join(',')==='c,a');
  mode='error';await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await page.locator('#saved-error').waitFor({state:'visible'});ok(`${width}: error hides old member cards`,await visibleCards().count()===0);mode='member';saved=[];await page.locator('#saved-retry').click();await page.locator('#saved-empty').waitFor({state:'visible'});ok(`${width}: retry recovers true empty state`,await visibleCards().count()===0&&await page.locator('#saved-error').isHidden());
  getGate=new Promise(r=>resolveGate=r);await page.goto(SITE+'/knowledge/a',{waitUntil:'domcontentloaded'});ok(`${width}: initial save control disabled`,await savedButton().isDisabled());resolveGate();getGate=null;await settled();ok(`${width}: ready unsaved state`,(await savedButton().getAttribute('aria-pressed'))==='false');
  postMode='lost';await savedButton().click();await settled();ok(`${width}: ambiguous write happened once`,saved.join(',')==='a'&&posts.join(',')==='save');ok(`${width}: lost response indicates retry not wrong login`,(await savedButton().getAttribute('aria-pressed'))===null);await savedButton().click();await settled();ok(`${width}: retry reads authoritative result, no second write`,(await savedButton().getAttribute('aria-pressed'))==='true'&&posts.length===1);
  postMode='success';await savedButton().click();await settled();ok(`${width}: remove is explicit`,posts.join(',')==='save,remove'&&!saved.includes('a'));saved=['a'];await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await settled();ok(`${width}: detail restored from cache revalidates`,(await savedButton().getAttribute('aria-pressed'))==='true');mode='guest';await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await settled();ok(`${width}: detail guest state`,(await savedButton().getAttribute('aria-pressed'))===null);await savedButton().click();await page.waitForURL(SITE+'/login?return_to=%2Fknowledge%2Fa');ok(`${width}: detail login exact return`,page.url()===SITE+'/login?return_to=%2Fknowledge%2Fa');
  await page.close();
 }
 console.log(JSON.stringify({status:'PASS',checks:checks.length,details:checks,network:'intercepted local fixture only',productionMutation:0}));
}finally{await browser.close();}
