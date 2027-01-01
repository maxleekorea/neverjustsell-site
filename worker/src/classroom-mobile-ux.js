import { courseCatalogDiscoveryScript, courseCatalogDiscoveryStyles } from "./course-catalog-discovery.js";
/** The nav-only marker is opt-in and never alters non-GET or non-classroom routes. */
export function customerNavEnabled(request,env){
  if(request.method!=='GET')return false;
  const url=new URL(request.url);
  const hostOk=(env?.NJS_CUSTOMER_NAV_UI==='enabled'&&url.origin==='https://classroom.neverjustsell.com')||(env?.NJS_CUSTOMER_NAV_UI==='candidate'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname));
  if(!hostOk)return false;
  const p=url.pathname;
  return ['/courses','/classroom','/library','/my-space'].includes(p)||(/^\/courses\/[A-Za-z0-9_-]{1,160}$/.test(p)&&p!=='/courses/enroll');
}

export function classroomMobileUxScript() {
  return `(function(){
    function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn,{once:true});else fn();}
    ready(function(){
      var top=document.querySelector('.top');
      var desktopNav=top&&top.querySelector(':scope > span');
      var journey=!!document.querySelector('meta[name="njs-customer-journey"][content="enabled"]');
      if(journey&&top&&desktopNav){
        top.setAttribute('data-njs-customer-journey','enabled');
        desktopNav.setAttribute('aria-label','NJS 서비스 메뉴');
        var routes=[['https://www.neverjustsell.com/','홈'],['https://www.neverjustsell.com/knowledge','마케팅 사전'],['/courses','강의 찾기'],['/classroom','학습 홈'],['/library','내 강의'],['/my-space','내 공간'],['https://community.neverjustsell.com/','커뮤니티'],['https://www.neverjustsell.com/support','고객지원']];
        var existing=Array.from(desktopNav.querySelectorAll('a'));
        var used=new Set();
        routes.forEach(function(pair){
          var a=existing.find(function(x){return x.getAttribute('href')===pair[0];});
          if(!a){a=document.createElement('a');a.className='home';a.href=pair[0];a.textContent=pair[1];}
          else if(a.textContent.trim()!==pair[1])a.textContent=pair[1];
          if(['/classroom','/library','/my-space'].includes(pair[0]))a.setAttribute('title','회원 로그인 후 이용');
          used.add(a);desktopNav.appendChild(a);
        });
        existing.forEach(function(a){if(!used.has(a))desktopNav.appendChild(a);});
        if((location.pathname==='/courses'||location.pathname.startsWith('/courses/'))&&!document.querySelector('.njs-journey-member-note')){
          var note=document.createElement('p');note.className='njs-journey-member-note';note.textContent='강의 찾기는 공개입니다. 내 공간·학습 홈·내 강의는 회원 로그인 후 이용합니다.';top.insertAdjacentElement('afterend',note);
        }
      }

      if(top&&desktopNav&&!top.querySelector('.mobile-service-nav')){
        var details=document.createElement('details');
        details.className='mobile-service-nav';
        var summary=document.createElement('summary');
        summary.textContent='메뉴';
        var panel=document.createElement('div');
        panel.className='mobile-service-panel';
        Array.from(desktopNav.querySelectorAll('a')).forEach(function(a){panel.appendChild(a.cloneNode(true));});
        details.appendChild(summary);details.appendChild(panel);top.appendChild(details);
        if(journey){summary.setAttribute('aria-label','NJS 서비스 메뉴 열기');details.addEventListener('keydown',function(e){if(e.key==='Escape'&&details.open){details.open=false;summary.focus();}});panel.addEventListener('click',function(e){if(e.target.closest('a'))details.open=false;});}
      }

      var player=document.querySelector('[data-learning-player]');
      if(!player)return;
      var card=player.closest('.card');
      if(!card)return;
      var video=card.querySelector('.video');
      var curriculum=card.querySelector('.curriculum');
      var nav=card.querySelector('.nav-row');
      if(video&&curriculum&&!card.querySelector('.curriculum-drawer')){
        var drawer=document.createElement('details');
        drawer.className='curriculum-drawer';
        var head=document.createElement('summary');
        head.innerHTML='<span>전체 커리큘럼</span><span class="curriculum-drawer-hint">펼쳐보기</span>';
        curriculum.parentNode.insertBefore(drawer,curriculum);
        drawer.appendChild(head);drawer.appendChild(curriculum);
        if(nav&&nav.parentNode===card){nav.insertAdjacentElement('afterend',drawer);}
        else{video.insertAdjacentElement('afterend',drawer);}
        drawer.addEventListener('toggle',function(){var hint=drawer.querySelector('.curriculum-drawer-hint');if(hint)hint.textContent=drawer.open?'접기':'펼쳐보기';});
      }
      if(video&&nav&&video.parentNode===card&&nav.parentNode===card){video.insertAdjacentElement('afterend',nav);}
    });
  })();${courseCatalogDiscoveryScript()}`;
}

export function classroomMobileUxMarkup(journeyUi=false) {
  return `<style>
  .mobile-service-nav{display:none}
  .curriculum-drawer{margin-top:18px;border:1px solid #303030;border-radius:14px;background:#111;overflow:hidden}
  .curriculum-drawer>summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;cursor:pointer;font-size:14px;font-weight:700;list-style:none}
  .curriculum-drawer>summary::-webkit-details-marker{display:none}.curriculum-drawer-hint{font-size:12px;color:#888;font-weight:400}
  .curriculum-drawer>.curriculum{margin:0;padding:0 14px 14px;border-top:1px solid #292929}
  @media(max-width:560px){
    .top>span{display:none!important}.mobile-service-nav{display:block;position:relative;margin-left:auto}.mobile-service-nav>summary{list-style:none;border:1px solid #343434;border-radius:999px;padding:8px 12px;color:#ddd;font-size:12px;cursor:pointer}.mobile-service-nav>summary::-webkit-details-marker{display:none}
    .mobile-service-panel{position:absolute;right:0;top:42px;z-index:30;width:min(240px,calc(100vw - 32px));background:#151515;border:1px solid #343434;border-radius:14px;padding:8px;box-shadow:0 14px 35px rgba(0,0,0,.35)}
    .mobile-service-panel a{display:block;padding:11px 12px;border-radius:9px;text-decoration:none;color:#ddd;font-size:14px}.mobile-service-panel a:active{background:#242424}
    [data-learning-player]~*{}.video:has([data-learning-player]){order:4}.nav-row{order:5;margin-top:14px}.curriculum-drawer{order:6}.card:has([data-learning-player]){display:flex;flex-direction:column}.card:has([data-learning-player])>.eyebrow{order:1}.card:has([data-learning-player])>.title{order:2}.card:has([data-learning-player])>.desc,.card:has([data-learning-player])>.note,.card:has([data-learning-player])>.progress,.card:has([data-learning-player])>.progress-label{order:3}.card:has([data-learning-player])>.action{order:7}
    .card:has([data-learning-player]) .video{margin-top:16px}.card:has([data-learning-player]) .nav-row .action,.card:has([data-learning-player]) .nav-row form,.card:has([data-learning-player]) .nav-row button{flex:1;width:auto;margin-top:0}.card:has([data-learning-player]) .nav-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}.card:has([data-learning-player]) .nav-row:has(> :only-child){grid-template-columns:1fr}
    .curriculum-drawer .lesson-row{align-items:stretch}.curriculum-drawer .lesson-link{text-align:left}.curriculum-drawer .module-title{margin-top:14px}
  }
  ${journeyUi?`
  .top[data-njs-customer-journey] > span{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px!important}
  .top[data-njs-customer-journey] .home{display:inline-flex;align-items:center;min-height:44px;padding:5px 8px;white-space:nowrap}
  .top[data-njs-customer-journey] .mobile-service-nav summary{display:flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}
  .top[data-njs-customer-journey] .mobile-service-panel a{min-height:44px;display:flex;align-items:center}
  .njs-journey-member-note{margin:-26px 0 18px;color:#bbb;font-size:14px;line-height:1.6}
  @media(max-width:900px){.top[data-njs-customer-journey]>span{display:none!important}.top[data-njs-customer-journey] .mobile-service-nav{display:block;position:relative;margin-left:auto}.njs-journey-member-note{margin:0 0 14px}.top[data-njs-customer-journey] .mobile-service-panel{max-height:70vh;overflow:auto;top:50px}}
  `:""}
  ${courseCatalogDiscoveryStyles()}
  </style>${journeyUi?'<meta name="njs-customer-journey" content="enabled">':""}<script src="/classroom/mobile-learning.js" defer></script>`;
}

export function injectClassroomMobileUx(response,journeyUi=false) {
  const type=String(response.headers.get('Content-Type')||'');
  if(response.status!==200||!type.includes('text/html'))return Promise.resolve(response);
  return response.text().then(function(body){
    if(body.includes('/classroom/mobile-learning.js'))return new Response(body,{status:response.status,headers:response.headers});
    const marker='</head>';
    if(!body.includes(marker))return new Response(body,{status:response.status,headers:response.headers});
    const headers=new Headers(response.headers);headers.delete('Content-Length');
    return new Response(body.replace(marker,classroomMobileUxMarkup(journeyUi)+marker),{status:response.status,headers});
  });
}
