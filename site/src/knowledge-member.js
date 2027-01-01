const CLASSROOM_ORIGIN = "https://classroom.neverjustsell.com";
const API_URL = `${CLASSROOM_ORIGIN}/knowledge/saves`;

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function jsonForScript(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

export function renderSavedKnowledgePage(entries = []) {
  const cards = entries.map((item) => `
    <a class="saved-card" data-saved-card data-slug="${esc(item.slug)}" href="/knowledge/${encodeURIComponent(item.slug)}" hidden>
      <div class="saved-meta">${esc(item.type === "term" ? "용어" : item.type === "case" ? "사례" : "브리핑")} · ${esc(item.updated || "")}</div>
      <h2>${esc(item.title)}</h2>
      <p>${esc(item.summary)}</p>
      <span>다시 보기 →</span>
    </a>`).join("");

  const loginReturn = "/knowledge/saved";
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>내 학습함 | NEVER JUST SELL</title><style>
  :root{--ink:#171512;--muted:#746c64;--line:#ddd5cb;--paper:#f7f4ef;--accent:#765333}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:Arial,"Noto Sans KR",sans-serif;line-height:1.65}a{color:inherit}.shell{width:min(1040px,calc(100% - 32px));margin:auto}.top{height:64px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line)}.brand{text-decoration:none;font-size:13px;font-weight:850;letter-spacing:.13em}.back{font-size:13px;color:var(--muted)}main{padding:58px 0 80px}.kicker{font-size:11px;font-weight:850;letter-spacing:.14em;color:var(--accent)}h1{font-size:clamp(34px,6vw,58px);line-height:1.08;letter-spacing:-.045em;margin:11px 0 14px}.lead{max-width:650px;color:var(--muted);margin:0}.status{margin:28px 0 15px;padding:15px 17px;background:#fff;border:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:14px}.status strong{font-size:14px}.status span{font-size:12px;color:var(--muted)}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.saved-card{background:#fff;border:1px solid var(--line);padding:22px;text-decoration:none;min-height:210px;display:flex;flex-direction:column}.saved-card[hidden],.status[hidden]{display:none!important}.saved-card:hover{border-color:#a79583}.saved-meta{font-size:11px;font-weight:800;color:var(--accent)}.saved-card h2{font-size:20px;line-height:1.4;margin:14px 0 8px}.saved-card p{font-size:14px;color:var(--muted);margin:0 0 18px}.saved-card span{margin-top:auto;font-size:12px;font-weight:800}.empty{display:none;padding:42px 20px;border:1px dashed #cfc4b8;text-align:center;color:var(--muted);background:#fbfaf8}.empty strong{display:block;color:var(--ink);font-size:18px;margin-bottom:7px}.empty a{display:inline-block;margin-top:14px;padding:10px 14px;border-radius:999px;background:var(--ink);color:#fff;text-decoration:none;font-size:13px;font-weight:800}.error{display:none;margin-top:18px;color:#8b352d}.error button{margin-top:10px;display:block;border:1px solid currentColor;border-radius:999px;padding:10px 15px;background:#fff;color:inherit;font:inherit;cursor:pointer}.loading{margin-top:24px;color:var(--muted)}@media(max-width:620px){.shell{width:calc(100% - 20px)}.top{height:58px}main{padding:36px 0 60px}.grid{grid-template-columns:1fr}.status{align-items:flex-start;flex-direction:column}.saved-card{min-height:0;padding:18px}}
  </style></head><body><header class="shell top"><a class="brand" href="/">NEVER JUST SELL</a><a class="back" href="/knowledge">지식 허브</a></header><main class="shell"><div class="kicker">MY KNOWLEDGE</div><h1>내 학습함</h1><p class="lead">회원 계정에 저장한 용어·사례·브리핑을 다시 찾는 공간입니다. 브라우저가 바뀌어도 같은 계정으로 이어집니다.</p><div class="status" id="saved-status" role="status" hidden><strong id="saved-title">저장한 지식</strong><span id="saved-count"></span></div><p class="loading" id="saved-loading" role="status">저장한 지식을 불러오는 중입니다.</p><div class="error" id="saved-error" role="alert">학습함을 불러오지 못했습니다.<button type="button" id="saved-retry">다시 시도</button></div><div class="grid" id="saved-grid">${cards}</div><div class="empty" id="saved-empty"><strong id="saved-empty-title">저장한 지식이 없습니다.</strong><span id="saved-empty-copy">지식 허브에서 필요한 내용을 저장하면 여기에 모입니다.</span><br><a id="saved-empty-action" href="/knowledge">지식 둘러보기</a></div></main><script>
  (function(){
    const api=${jsonForScript(API_URL)},cards=[...document.querySelectorAll('[data-saved-card]')],loading=document.querySelector('#saved-loading'),error=document.querySelector('#saved-error'),empty=document.querySelector('#saved-empty'),status=document.querySelector('#saved-status'),count=document.querySelector('#saved-count'),emptyTitle=document.querySelector('#saved-empty-title'),emptyCopy=document.querySelector('#saved-empty-copy'),emptyAction=document.querySelector('#saved-empty-action'),grid=document.querySelector('#saved-grid');
    const cardBySlug=new Map(cards.map(c=>[c.dataset.slug,c]));let generation=0;
    function reset(){cards.forEach(c=>c.hidden=true);status.hidden=true;loading.style.display='';error.style.display='none';empty.style.display='none';emptyTitle.textContent='저장한 지식이 없습니다.';emptyCopy.textContent='지식 허브에서 필요한 내용을 저장하면 여기에 모입니다.';emptyAction.textContent='지식 둘러보기';emptyAction.href='/knowledge';}
    async function load(){const id=++generation;reset();try{const r=await fetch(api,{credentials:'include',headers:{Accept:'application/json'},cache:'no-store'});if(id!==generation)return;loading.style.display='none';
      if(r.status===401){status.hidden=false;count.textContent='로그인 필요';empty.style.display='block';emptyTitle.textContent='로그인하면 저장한 지식을 이어볼 수 있습니다.';emptyCopy.textContent='회원 계정으로 저장되므로 다른 기기에서도 같은 학습함을 이용할 수 있습니다.';emptyAction.textContent='로그인';emptyAction.href='/login?return_to='+encodeURIComponent(${jsonForScript(loginReturn)});return;}
      if(!r.ok)throw new Error('load_failed');const data=await r.json();if(id!==generation)return;if(!data.authenticated||!Array.isArray(data.saved_slugs))throw new Error('invalid_response');const saved=[...new Set(data.saved_slugs)];let shown=0;
      saved.forEach(slug=>{const c=cardBySlug.get(slug);if(c){grid.appendChild(c);c.hidden=false;shown++;}});status.hidden=false;count.textContent=shown+'개 저장';
      if(!shown){empty.style.display='block';if(saved.length){emptyTitle.textContent='현재 열람할 수 있는 저장 지식이 없습니다.';emptyCopy.textContent='일부 저장 지식은 공개 상태가 변경되었을 수 있습니다.';}}
    }catch(_){if(id!==generation)return;loading.style.display='none';error.style.display='block';}}
    document.querySelector('#saved-retry').addEventListener('click',load);window.addEventListener('pageshow',e=>{if(e.persisted)load()});load();
  })();
  </script></body></html>`;
}

export async function injectKnowledgeMemberIndex(response) {
  if (response.status !== 200 || !String(response.headers.get("Content-Type") || "").includes("text/html")) return response;
  const body = await response.text();
  if (body.includes('id="njs-knowledge-member-link"')) return new Response(body, { status: response.status, headers: response.headers });
  const marker = '<div class="meta">';
  if (!body.includes(marker)) return new Response(body, { status: response.status, headers: response.headers });
  const bar = `<div id="njs-knowledge-member-link" style="display:flex;justify-content:flex-end;padding:16px 0 0"><a href="/knowledge/saved" style="display:inline-flex;align-items:center;gap:7px;border:1px solid #ddd5cb;background:#fff;border-radius:999px;padding:9px 13px;text-decoration:none;font-size:13px;font-weight:800">내 학습함 <span aria-hidden="true">→</span></a></div>`;
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  return new Response(body.replace(marker, bar + marker), { status: response.status, headers });
}

export async function injectMemberSaveControl(response, request) {
  if (response.status !== 200 || !String(response.headers.get("Content-Type") || "").includes("text/html")) return response;
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/knowledge/") || url.pathname === "/knowledge/saved") return response;
  const slug = decodeURIComponent(url.pathname.slice("/knowledge/".length)).replace(/\/$/, "");
  if (!slug) return response;
  const body = await response.text();
  if (!body.includes("data-save") || body.includes("njs-member-knowledge-save")) return new Response(body, { status: response.status, headers: response.headers });

  const script = `<script id="njs-member-knowledge-save">(function(){
    const api=${jsonForScript(API_URL)},slug=${jsonForScript(slug)},b=document.querySelector('[data-save]'),toast=document.querySelector('#toast');if(!b)return;b.onclick=null;
    let state='loading',saved=false,generation=0;
    const say=t=>{if(!toast)return;toast.textContent=t;toast.setAttribute('role','status');toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1200)};
    function paint(){b.disabled=state==='loading'||state==='saving';b.setAttribute('aria-busy',String(b.disabled));if(state==='ready')b.setAttribute('aria-pressed',String(saved));else b.removeAttribute('aria-pressed');b.textContent=({loading:'저장 상태 확인 중',guest:'로그인 후 저장',saving:'저장 상태 변경 중',error:'저장 상태 다시 확인'})[state]||(saved?'저장됨 · 해제':'내 학습함에 저장');}
    const login=()=>{location.href='/login?return_to='+encodeURIComponent(location.pathname+location.search)};
    async function load(){const id=++generation;state='loading';paint();try{const r=await fetch(api,{credentials:'include',headers:{Accept:'application/json'},cache:'no-store'});if(id!==generation)return;if(r.status===401){state='guest';paint();return;}if(!r.ok)throw new Error('load_failed');const data=await r.json();if(id!==generation)return;if(!data.authenticated||!Array.isArray(data.saved_slugs))throw new Error('invalid_response');saved=data.saved_slugs.includes(slug);state='ready';paint();}catch(_){if(id!==generation)return;state='error';paint();}}
    b.addEventListener('click',async function(e){e.preventDefault();if(state==='guest'){login();return;}if(state==='error'){load();return;}if(state!=='ready')return;const action=saved?'remove':'save';state='saving';paint();const id=++generation;
      try{const r=await fetch(api,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({slug,action})});if(id!==generation)return;if(r.status===401){state='guest';paint();login();return;}if(!r.ok)throw new Error('save_failed');const data=await r.json();if(id!==generation)return;if(!data.authenticated||typeof data.saved_now!=='boolean')throw new Error('invalid_response');saved=data.saved_now;state='ready';paint();say(saved?'내 학습함에 저장했습니다.':'저장을 해제했습니다.');}catch(_){if(id!==generation)return;state='error';paint();say('저장 상태를 다시 확인해 주세요.');}
    });window.addEventListener('pageshow',e=>{if(e.persisted&&state!=='saving')load()});load();
  })();</script>`;
  const marker = "</body>";
  if (!body.includes(marker)) return new Response(body, { status: response.status, headers: response.headers });
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  return new Response(body.replace(marker, script + marker), { status: response.status, headers });
}
