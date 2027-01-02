import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const base="e806c1511ce031c656ad8addad7b3071f2853701";
const before=execFileSync("git",["show",base+":site/src/v33.js"],{cwd:root,encoding:"utf8"});
const after=readFileSync(new URL("./src/v33.js",import.meta.url),"utf8");
const css=readFileSync(new URL("./public/v33.css",import.meta.url),"utf8");
function runCompactNavContract(before,after,css){
  const extract=(source)=>{
    const esc=source.slice(source.indexOf("const esc ="),source.indexOf("function decodeXml"));
    const begin=source.includes("function launchNav(")?source.indexOf("function launchNav("):source.indexOf("function nav(");
    const chrome=source.slice(begin,source.indexOf("function publicStructuredData"));
    return Function("const renderNjsBusinessIdentity=()=> 'IDENTITY_FIXTURE';\n"+esc+"\n"+chrome+"\nreturn {nav,footer,productionizeLinks};")();
  };
  const old=extract(before),candidate=extract(after);
  const C="https://community.neverjustsell.com",A="https://classroom.neverjustsell.com";
  const paths=["/","/content","/knowledge","/class","/book","/about","/lecture","/store","/support"];
  const checks=[];
  const check=(name,value)=>{if(!value)throw Error(name);checks.push(name);};
  const urls=(html)=>[...new Set([...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]))].sort();
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const path of paths){
    const prev=old.nav(C,A,path,true),now=candidate.nav(C,A,path,true);
    const newFoot=candidate.footer(C,A,true);
    check(path+" header destinations identical",equal(urls(prev),urls(now)));
    check(path+" footer destinations identical",equal(urls(old.footer(C,A,true)),urls(newFoot)));
    check(path+" flag-off header byte-identical",old.nav(C,A,path,false)===candidate.nav(C,A,path,false));
    check(path+" flag-off footer byte-identical",old.footer(C,A,false)===candidate.footer(C,A,false));
    const desktop=now.split('<nav class="r33-nav"')[1].split("</nav>")[0];
    const primary=desktop.split('<details class="r33-more"')[0];
    const direct=[...primary.matchAll(/<a href="[^"]+"(?: aria-current="page")?>([^<]+)<\/a>/g)].map(m=>m[1]);
    check(path+" five primary links",equal(direct,["콘텐츠","마케팅 사전","강의","커뮤니티","맥작가"]));
    const mobile=now.split('<details class="r33-mobile-menu"')[1].split("</details>")[0];
    check(path+" one current per navigation",([...desktop.matchAll(/aria-current="page"/g)].length === (path==="/" ? 0:1)) && ([...mobile.matchAll(/aria-current="page"/g)].length === (path==="/" ? 0:1)));
    check(path+" native disclosure and exact member destinations",desktop.includes("<summary>더보기</summary>")&&mobile.includes('summary aria-label="전체 메뉴 열기"')&&now.includes('href="'+A+'/my-space">내 공간</a>')&&mobile.includes('href="'+A+'/library">내 강의 · 회원</a>'));
    check(path+" search and marketing dictionary",now.includes('href="/v33/knowledge" aria-label="마케팅 사전 검색"')&&mobile.includes("마케팅 사전·검색"));
    check(path+" programs truthful",now.includes('/v33/class#programs-guide">프로그램 안내 · 준비 중')&&!now.includes(A+"/programs"));
    check(path+" no preview href in canonical shell",!candidate.productionizeLinks(now+newFoot).includes('href="/v33'));
    check(path+" footer identity and policy retained",newFoot.includes('id="business-info">IDENTITY_FIXTURE')&&newFoot.includes('/v33/support#service-policy'));
    check(path+" no placeholder/cart",!(now+newFoot).includes('href="#"')&&!(now+newFoot).includes("장바구니"));
  }
  const oldShell=before.slice(before.indexOf("function shell("),before.indexOf("function homePage("));
  const newShell=after.slice(after.indexOf("function shell("),after.indexOf("function homePage("));
  check("native Escape disclosure and link close shell exactly preserved",oldShell===newShell&&newShell.includes('e.key==="Escape"'));
  check("desktop overflow menu 44px",css.includes('.r33-more>div a { min-height: 44px;'));
  check("mobile links 44px from prior canonical CSS",css.includes('.r33-mobile-menu a,body[data-launch-ui="candidate"] .r33-myspace{min-height:44px'));
  check("mobile grouped footer 44px",css.includes('.r33-footer-group a { min-height: 44px;'));
  return {status:"PASS",count:checks.length,checks,fixtureExtraction:true,browserGeometry:false,actualMember:false};
}

console.log(JSON.stringify(runCompactNavContract(before,after,css),null,2));
