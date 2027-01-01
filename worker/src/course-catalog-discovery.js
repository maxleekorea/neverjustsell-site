// P30/S12: search and status filtering of existing catalog links only.
// Loopback opt-in. No course, price, enrollment or access mutation.
export function catalogDiscoveryAllowed(loc, marker) {
  return !!marker && ['localhost','127.0.0.1','[::1]'].includes(loc.hostname) && loc.pathname === '/courses';
}
export function normalizeCatalogText(value) {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase('ko-KR').trim().replace(/\s+/gu,' ');
}
export function catalogMatches(value, query) {
  const q=normalizeCatalogText(query), compact=s=>s.replace(/\s/gu,'');
  const text=compact(normalizeCatalogText(value));
  return !q || text.includes(compact(q)) || q.split(' ').every(token=>text.includes(token));
}
export function classifyCatalogBadge(text) {
  const badge=normalizeCatalogText(text);
  if(badge==='수강 중')return 'enrolled';
  if(badge==='무료')return 'free';
  if(badge==='무료 · 수강 준비 중'||badge.endsWith(' · 판매 준비 중'))return 'preparing';
  if(badge.endsWith(' · 사전판매 중'))return 'presale';
  if(badge.endsWith(' · 판매 중단'))return 'paused';
  if(badge.endsWith(' · 판매 중'))return 'selling';
  return 'other';
}
function catalogBoot(){
  const marker=document.querySelector('meta[name="njs-customer-journey"][content="enabled"]');
  if(!catalogDiscoveryAllowed(window.location,Boolean(marker)))return;
  const grid=document.querySelector('.wrap > .grid');
  if(!grid||document.querySelector('[data-catalog-discovery]'))return;
  const rows=Array.from(grid.children).filter(card=>card.matches('a.course[href^="/courses/"]')).map(card=>({
    card,kind:classifyCatalogBadge(card.querySelector('.eyebrow')?.textContent),
    text:[card.querySelector('h2')?.textContent,card.querySelector('p')?.textContent].filter(Boolean).join(' ')
  }));
  if(!rows.length)return;
  const kinds=new Set(rows.map(row=>row.kind)),valid=new Set();
  const options=[['all','전체'],['free','무료'],['enrolled','수강 중'],['preparing','준비 중'],['presale','사전판매 중'],['selling','판매 중'],['paused','판매 중단'],['other','기타']];
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const form=make('form','njs-catalog-discovery');
  form.dataset.catalogDiscovery='candidate';form.setAttribute('role','search');form.setAttribute('aria-label','강의 검색');
  const label=make('label','','강의 제목·주제 검색');label.htmlFor='njs-course-query';
  const input=make('input');Object.assign(input,{id:'njs-course-query',type:'search',name:'q',maxLength:100,placeholder:'예: 검색 의도, 온라인 유통'});
  const kindLabel=make('label','','수강·판매 상태');kindLabel.htmlFor='njs-course-status';
  const select=make('select');Object.assign(select,{id:'njs-course-status',name:'status'});
  for(const [value,title] of options){if(value!=='all'&&!kinds.has(value))continue;const option=make('option','',title);option.value=value;valid.add(value);select.append(option);}
  const submit=make('button','','검색');submit.type='submit';
  const reset=make('button','','초기화');reset.type='button';
  const count=make('p','njs-catalog-count');count.setAttribute('role','status');count.setAttribute('aria-live','polite');
  const searchField=make('div','njs-catalog-field');searchField.append(label,input);
  const filterField=make('div','njs-catalog-field');filterField.append(kindLabel,select);
  const buttons=make('div','njs-catalog-buttons');buttons.append(submit,reset);
  form.append(searchField,filterField,buttons,count);
  const empty=make('div','njs-catalog-empty');empty.hidden=true;
  const message=make('p','','현재 등록된 강의 중 검색 조건과 맞는 강의가 없습니다. 다른 검색어를 사용하거나 초기화해 보세요.');
  const dict=make('a','','마케팅 사전 둘러보기');dict.href='https://www.neverjustsell.com/knowledge';
  empty.append(message,dict);grid.before(form,empty);
  function syncFromUrl(){
    const params=new URL(window.location.href).searchParams;
    input.value=(params.get('q')||'').slice(0,100);
    select.value=valid.has(params.get('status'))?params.get('status'):'all';
  }
  function run(persist){
    let visible=0;
    for(const row of rows){const match=(select.value==='all'||row.kind===select.value)&&catalogMatches(row.text,input.value);row.card.hidden=!match;if(match)visible++;}
    count.textContent='전체 '+rows.length+'개 강의 중 '+visible+'개';empty.hidden=visible!==0;
    if(persist){const url=new URL(window.location.href),q=input.value.trim();
      if(q)url.searchParams.set('q',q);else url.searchParams.delete('q');
      if(select.value!=='all')url.searchParams.set('status',select.value);else url.searchParams.delete('status');
      if(url.href!==window.location.href)history.replaceState(history.state,'',url);
    }
  }
  input.addEventListener('input',()=>run(true));select.addEventListener('change',()=>run(true));
  form.addEventListener('submit',e=>{e.preventDefault();run(true);});
  reset.addEventListener('click',()=>{input.value='';select.value='all';run(true);input.focus();});
  addEventListener('pageshow',()=>{syncFromUrl();run(false);});
  syncFromUrl();run(false);
}
export function courseCatalogDiscoveryScript() {
  const helpers=[catalogDiscoveryAllowed,normalizeCatalogText,catalogMatches,classifyCatalogBadge,catalogBoot].map(fn=>fn.toString()).join('\n');
  return '(function(){'+helpers+';if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",catalogBoot,{once:true});else catalogBoot();})();';
}
export function courseCatalogDiscoveryStyles() {
  return [
  '.njs-catalog-discovery{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end;gap:12px;margin:24px 0 0;padding:18px;background:#151515;border:1px solid #343434;border-radius:16px}',
  '.njs-catalog-field{display:flex;flex-direction:column;gap:8px;min-width:0}.njs-catalog-field label{font-size:14px;line-height:1.5;color:#ddd;font-weight:600}',
  '.njs-catalog-field input,.njs-catalog-field select,.njs-catalog-buttons button{box-sizing:border-box;min-width:0;min-height:48px;font:inherit;font-size:16px;line-height:1.4;padding:8px 12px;border:1px solid #666;border-radius:8px}',
  '.njs-catalog-field input,.njs-catalog-field select{width:100%;background:#0b0b0b;color:#f5f5f5}.njs-catalog-field input::placeholder{color:#aaa}.njs-catalog-field select{color-scheme:dark}',
  '.njs-catalog-buttons{display:flex;gap:8px}.njs-catalog-buttons button{background:#f5f5f5;color:#111;cursor:pointer;font-weight:700;white-space:nowrap}.njs-catalog-buttons button+button{background:#151515;color:#ddd}',
  '.njs-catalog-discovery :focus-visible,.njs-catalog-empty a:focus-visible{outline:3px solid #e8cc83;outline-offset:3px}',
  '.wrap:has([data-catalog-discovery]) .title,.wrap:has([data-catalog-discovery]) .grid>.course h2,.wrap:has([data-catalog-discovery]) .grid>.course .action{word-break:keep-all;overflow-wrap:anywhere}.wrap:has([data-catalog-discovery]) .desc,.wrap:has([data-catalog-discovery]) .grid>.course p{word-break:keep-all;overflow-wrap:anywhere;line-height:1.7}.wrap:has([data-catalog-discovery]) .grid>.course p{color:#b6b6b6;font-size:15px}.wrap:has([data-catalog-discovery]) .grid>.course .eyebrow{color:#ccc}',
  '.njs-catalog-count{grid-column:1/-1;color:#ccc;font-size:14px;line-height:1.5;margin:0}',
  '.njs-catalog-empty{margin-top:16px;padding:18px;border:1px solid #343434;border-radius:14px;color:#ddd;font-size:16px;line-height:1.65}.njs-catalog-empty p{margin:0}.njs-catalog-empty a{display:inline-flex;align-items:center;min-height:44px;color:#f5f5f5;text-decoration:underline;text-underline-offset:4px}',
  '[data-catalog-discovery] ~ .grid > a.course[hidden],.njs-catalog-empty[hidden]{display:none!important}',
  '@media(max-width:720px){.njs-catalog-discovery{grid-template-columns:minmax(0,1fr);padding:14px}.njs-catalog-buttons button{flex:1}.njs-catalog-buttons{width:100%}}'
  ].join('\n');
}
