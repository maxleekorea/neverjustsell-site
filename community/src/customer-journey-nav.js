/** UI-only customer navigation. No authentication, entitlement, post or order logic. */
const routes=Object.freeze([
 ["https://www.neverjustsell.com/","홈",false],
 ["https://www.neverjustsell.com/knowledge","마케팅 사전",false],
 ["https://classroom.neverjustsell.com/courses","강의 찾기",false],
 ["https://classroom.neverjustsell.com/library","내 강의",true],
 ["https://classroom.neverjustsell.com/my-space","내 공간",true],
 ["https://www.neverjustsell.com/support","고객지원",false]
]);
const scopedPath=p=>['/','/course-questions','/spaces','/notifications'].includes(p)||/^\/spaces\/[A-Za-z0-9_-]{1,160}(?:\/p\/\d+)?$/.test(p)||/^\/c\/[A-Za-z0-9_-]{1,160}$/.test(p)||/^\/p\/\d+$/.test(p);
export function journeyUiEnabled(request,env){
 if(request.method!=='GET')return false;
 const u=new URL(request.url);
 return scopedPath(u.pathname)&&((env?.NJS_CUSTOMER_NAV_UI==='candidate'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))||(env?.NJS_CUSTOMER_NAV_UI==='enabled'&&u.origin==='https://community.neverjustsell.com'));
}
export function rewriteCommunityJourneyNav(body){
 if(body.includes('data-njs-customer-journey="enabled"'))return body;
 const markup=routes.map(([url,label,member])=>`<a href="${url}"${member?' title="회원 로그인 후 이용"':''}>${label}</a>`).join("");
 const global=new Set(routes.map(x=>x[0]));
 // Only modify the known service headers. Preserve category, login/logout, member controls verbatim.
 let changed=false;
 const html=body.replace(/(<header class="(?:site-header|shell top)"[^>]*>[\s\S]*?<nav\b[^>]*>)([\s\S]*?)(<\/nav>)/,(_,a,m,z)=>{
   const auth=[];const local=m.replace(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g,(anchor,url)=>{
     if(global.has(url)||url==="https://classroom.neverjustsell.com/classroom")return "";
     if(/^\/(?:login|logout)(?:[?#]|$)/.test(url)){auth.push(anchor);return "";}
     return anchor;
   });
   changed=true;
   return a.replace(/<nav\b/,'<nav data-njs-customer-journey="enabled"')+'<div class="njs-service-links">'+markup+auth.join('')+'</div><div class="njs-community-links">'+local+'</div>'+z;
 });
 if(!changed)return body;
 return html.replace("</head>",`<style>
 nav[data-njs-customer-journey="enabled"]{flex-wrap:wrap;gap:4px 12px}
 .njs-service-links,.njs-community-links{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}
 .njs-service-links{border-bottom:1px solid currentColor;padding-bottom:5px}
 .njs-service-links a,.njs-community-links a{display:inline-flex;align-items:center;min-height:44px;padding:4px 6px;white-space:normal}
 .community-mobile-panel:has(.njs-service-links){max-height:70vh;overflow-y:auto}
 .community-mobile-panel .njs-service-links,.community-mobile-panel .njs-community-links{display:grid;gap:0;border-bottom:1px solid #ddd;padding-bottom:5px}
 .community-mobile-panel .njs-service-links a,.community-mobile-panel .njs-community-links a{min-height:44px}
 @media(max-width:760px){.shell.top{flex-wrap:wrap}.shell.top nav[data-njs-customer-journey="enabled"]{width:100%;display:grid;gap:4px}.shell.top .njs-service-links,.shell.top .njs-community-links{gap:2px 6px}.shell.top .njs-service-links a,.shell.top .njs-community-links a{font-size:13px}}
 </style></head>`);
}
export async function injectCustomerJourneyNav(response,request,env){
 if(!journeyUiEnabled(request,env)||response.status!==200||!String(response.headers.get("Content-Type")||"").includes("text/html"))return response;
 const body=await response.clone().text(),html=rewriteCommunityJourneyNav(body);if(html===body)return response;const headers=new Headers(response.headers);headers.delete("Content-Length");
 return new Response(html,{status:response.status,headers});
}
