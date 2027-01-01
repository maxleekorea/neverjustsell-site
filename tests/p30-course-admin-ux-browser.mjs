import assert from "node:assert/strict";
import { chromium } from "../_qa_deps/node_modules/playwright/index.mjs";
import AxeBuilder from "../_qa_deps/node_modules/@axe-core/playwright/dist/index.mjs";
import { writeFile } from "node:fs/promises";
const base=process.argv[2];
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : process.platform==="win32" ? {executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe"} : {}),args:["--disable-background-networking"]});
const context=await browser.newContext({viewport:{width:1440,height:900}});const page=await context.newPage();
const outside=[];
await page.route("**/*",route=>{if(route.request().url().startsWith(base+"/")) return route.continue();outside.push(route.request().url());return route.abort();});
const records=[];
try{
 for(const route of ["list","content","students","student-detail"]){
  for(const width of [1440,1280,390,360,320]){
    await page.setViewportSize({width,height:900});
    await page.goto(base+"/"+route);
    const geometry=await page.evaluate(()=>({
       viewport:innerWidth,body:document.documentElement.scrollWidth,
       headings:[...document.querySelectorAll("h1,h2,h3")].filter(el=>el.getClientRects().length).map(el=>({text:el.textContent,clipped:el.scrollWidth>el.clientWidth+1})),
       tables:[...document.querySelectorAll(".course-list,.student-table")].filter(el=>el.getClientRects().length).map(el=>({cols:el.querySelectorAll("thead th").length,visibleCols:[...el.querySelectorAll("thead th")].filter(x=>getComputedStyle(x).display!=="none").length,scroll:el.parentElement.scrollWidth>el.parentElement.clientWidth,overflow:getComputedStyle(el.parentElement).overflowX})),
       longLesson:document.querySelector(".lesson-summary-title strong")?getComputedStyle(document.querySelector(".lesson-summary-title strong")).whiteSpace:null
    }));
    const report={route,width,...geometry,pass:geometry.body<=width+1&&!geometry.headings.some(x=>x.clipped)&&geometry.tables.every(t=>t.cols===t.visibleCols&&(!t.scroll||["auto","scroll"].includes(t.overflow)))};
    records.push(report);
    if([1440,390].includes(width)) await page.screenshot({path:"audit/admin-ux-fixtures/"+route+"-"+width+".png",fullPage:true});
    console.log(JSON.stringify(report));
  }
 }
 await page.setViewportSize({width:390,height:900});await page.goto(base+"/list");
 await page.getByLabel("강의 검색").fill("유통");
 assert.equal(await page.locator("[data-admin-course-row]:visible").count(),1);
 await page.getByLabel("보기").selectOption("paid");assert.equal(await page.locator("[data-admin-course-row]:visible").count(),0);assert.equal(await page.locator("[data-admin-no-results]").isVisible(),true);
 await page.getByLabel("강의 검색").fill("");assert.equal(await page.locator("[data-admin-course-row]:visible").count(),2);
 await page.getByLabel("보기").selectOption("all");assert.equal(await page.locator("[data-admin-course-row]:visible").count(),4);
 const details=page.locator("details.admin-diagnostic");assert.equal(await details.evaluate(el=>el.open),false);
 await details.locator(":scope > summary").focus();await page.keyboard.press("Enter");assert.equal(await details.evaluate(el=>el.open),true);
 await page.keyboard.press("Enter");assert.equal(await details.evaluate(el=>el.open),false);
 const ax=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
 const axe=ax.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));
 const out={records,filter:"PASS",keyboardDetails:"PASS",axe,externalBlocked:outside};
 await writeFile("audit/admin-ux-fixtures/browser-report.json",JSON.stringify(out,null,2));
 console.log(JSON.stringify({geometryPass:records.filter(r=>r.pass).length,total:records.length,filter:"PASS",keyboardDetails:"PASS",axe,externalBlocked:outside}));
} finally {await browser.close();}
