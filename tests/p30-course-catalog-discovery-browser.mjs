import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {catalogDiscoveryAllowed,classifyCatalogBadge,catalogMatches,courseCatalogDiscoveryStyles} from '../worker/src/course-catalog-discovery.js';
import {classroomMobileUxScript} from '../worker/src/classroom-mobile-ux.js';
const req=createRequire(import.meta.url);
const {chromium}=process.env.NJS_PLAYWRIGHT_MODULE ? req(process.env.NJS_PLAYWRIGHT_MODULE) : req('playwright');
const fixturePath=process.argv[2];
assert.ok(fixturePath,'supply read-only public catalog HTML capture');
const out=resolve(process.argv[3]||'catalog-discovery-receipt');
await mkdir(out,{recursive:true});
const orig=await readFile(fixturePath,'utf8');
assert.ok(orig.includes('meta name="njs-customer-journey" content="enabled"'));
assert.equal((orig.match(/<a class="course"/g)||[]).length,3);
const originalBody=orig.slice(orig.indexOf('<body'));
const withStyles=orig.replace('</head>','<style>'+courseCatalogDiscoveryStyles()+'</style></head>');
assert.equal(withStyles.slice(withStyles.indexOf('<body')),originalBody,'candidate leaves server body untouched');
let count=0;
const pass=(title,v)=>{assert.ok(v,title);count++;};
pass('gate loopback only', catalogDiscoveryAllowed({hostname:'127.0.0.1',pathname:'/courses'},true));
pass('gate production false', !catalogDiscoveryAllowed({hostname:'classroom.neverjustsell.com',pathname:'/courses'},true));
pass('gate route exact', !catalogDiscoveryAllowed({hostname:'127.0.0.1',pathname:'/courses/enroll'},true));
pass('gate missing marker false', !catalogDiscoveryAllowed({hostname:'localhost',pathname:'/courses'},false));
for(const [badge,kind] of [['무료','free'],['수강 중','enrolled'],['무료 · 수강 준비 중','preparing'],['49,000원 · 판매 준비 중','preparing'],['49,000원 · 사전판매 중','presale'],['49,000원 · 판매 중단','paused'],['49,000원 · 판매 중','selling'],['미지 상태','other']])pass('badge '+badge,classifyCatalogBadge(badge)===kind);
pass('no-spacing exact',catalogMatches('검색 의도와 상품명','검색의도'));
pass('all words',catalogMatches('네이버 쇼핑에서 키워드를 설계','네이버 키워드'));
pass('AND no false',!catalogMatches('네이버 쇼핑','네이버 의류'));
const server=createServer((request,response)=>{
 const u=new URL(request.url,'http://localhost');
 if(u.pathname==='/classroom/mobile-learning.js'){
  response.writeHead(200,{'content-type':'application/javascript; charset=utf-8','cache-control':'no-store'});
  response.end(classroomMobileUxScript());return;
 }
 if(u.pathname.startsWith('/courses/')){
  response.writeHead(200,{'content-type':'text/html; charset=utf-8'});
  response.end('<title>local detail fixture</title><h1>'+u.pathname+'</h1>');return;
 }
 if(u.pathname!=='/courses'){response.writeHead(404).end();return;}
 let body=withStyles;
 if(u.searchParams.get('flag')==='off')body=body.replace('<meta name="njs-customer-journey" content="enabled">','');
 if(u.searchParams.get('fixture')==='enrolled')body=body.replace('<div class="eyebrow">무료</div>','<div class="eyebrow">수강 중</div>');
 response.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'self' https://player.vimeo.com; frame-src https://player.vimeo.com; img-src 'self' data:; base-uri 'none'; form-action 'self'"});
 response.end(body);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.NJS_CHROME_EXE||undefined,args:['--no-first-run']});
const results=[];
try{
 for(const width of [320,390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/courses');const query=page.locator('#njs-course-query'),status=page.locator('#njs-course-status'),reset=page.getByRole('button',{name:'초기화',exact:true});
  await query.waitFor();
  const cards=page.locator('.grid > a.course'),visible=page.locator('.grid > a.course:visible');
  const refs=await cards.evaluateAll(list=>list.map(a=>({href:a.getAttribute('href'),title:a.querySelector('h2').textContent,badge:a.querySelector('.eyebrow').textContent,cta:a.querySelector('.action').textContent})));
  pass(width+' initial 3',await visible.count()===3);
  pass(width+' known options',(await status.locator('option').evaluateAll(o=>o.map(x=>x.value))).join(',')==='all,free,preparing');
  await query.fill('검색의도');pass(width+' Korean compact spacing',await visible.count()===1 && (await visible.first().getAttribute('href'))==='/courses/naver-keyword-strategy');
  await status.selectOption('free');pass(width+' AND status',await visible.count()===0&&await page.locator('.njs-catalog-empty').isVisible());
  pass(width+' no-result dictionary actual destination',await page.locator('.njs-catalog-empty a').getAttribute('href')==='https://www.neverjustsell.com/knowledge');
  await reset.click();pass(width+' reset all',await visible.count()===3&&!(new URL(page.url()).searchParams.has('q')));
  await status.selectOption('preparing');pass(width+' preparing preserves two',await visible.count()===2);
  await query.fill('키워드');pass(width+' topic search',await visible.count()===1);
  await page.reload();await query.waitFor();pass(width+' reload restores',await query.inputValue()==='키워드'&&await status.inputValue()==='preparing'&&await visible.count()===1);
  await visible.first().click();pass(width+' href clicked exact local fixture',new URL(page.url()).pathname==='/courses/naver-keyword-strategy');
  await page.goBack();await query.waitFor();pass(width+' back preserves filter',await query.inputValue()==='키워드'&&await status.inputValue()==='preparing'&&await visible.count()===1);
  await query.fill('의류 제조');pass(width+' no fabricated apparel course',await visible.count()===0);
  await reset.click();
  pass(width+' restored exact source cards',JSON.stringify(await cards.evaluateAll(list=>list.map(a=>({href:a.getAttribute('href'),title:a.querySelector('h2').textContent,badge:a.querySelector('.eyebrow').textContent,cta:a.querySelector('.action').textContent}))))===JSON.stringify(refs));
  const geometry=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,controls:Array.from(document.querySelectorAll('.njs-catalog-discovery input,.njs-catalog-discovery select,.njs-catalog-discovery button')).map(n=>({w:n.getBoundingClientRect().width,h:n.getBoundingClientRect().height}))}));
  pass(width+' no horizontal overflow',geometry.w===geometry.scroll);
  pass(width+' touch 44 or more',geometry.controls.every(x=>x.h>=44&&x.w>=44));
  await query.focus();pass(width+' keyboard focus outline',await query.evaluate(e=>getComputedStyle(e).outlineStyle!=='none'));
  await page.screenshot({path:resolve(out,'catalog-'+width+'.png'),fullPage:true});
  pass(width+' browser errors zero',errors.length===0);
  results.push({width,geometry,errors,refs});
  await page.goto(base+'/courses?flag=off');pass(width+' no flag no controls',await page.locator('[data-catalog-discovery]').count()===0);
  await page.goto(base+'/courses?fixture=enrolled');await query.waitFor();await status.selectOption('enrolled');pass(width+' synthetic enrolled state',await visible.count()===1&&await visible.first().getAttribute('href')==='/courses/online-commerce-basics');
  await context.close();
 }
 const receipt={source:'actual public catalog HTTP GET capture; local fixture for detail and enrolled; no real account, data writes, production deploy or payment',status:'PASS',count,results};
 await writeFile(resolve(out,'receipt.json'),JSON.stringify(receipt,null,2));
 console.log(JSON.stringify({status:'PASS',count,viewports:results.map(x=>x.width),source:receipt.source}));
}finally{await browser.close();server.close();}
