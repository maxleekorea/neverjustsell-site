/** Read-only launch UI review. Never enabled on the production route here. */
export function renderLaunchHomeLinks({esc,course,communityOrigin}) {
  return `<section class="r37-section r39-route" aria-labelledby="r39-route-heading"><div class="r33-shell"><div class="r37-section-heading"><div><p class="r37-eyebrow">지금 필요한 것부터</p><h2 id="r39-route-heading">어디에서 시작할까요?</h2></div><p>무료 강의, 마케팅 사전, 커뮤니티에서 필요한 자료를 먼저 찾아보세요.</p></div>
  <div class="r39-route-grid">
    <a href="${esc(course)}"><strong>무료 강의로 시작</strong><p>온라인 유통의 기본을 이해하고 강의 목차를 살펴봅니다.</p><span>강의 내용 보기 →</span></a>
    <a href="/v33/knowledge"><strong>마케팅 사전</strong><p>검색 의도, 고객, 판매 비용처럼 필요한 개념과 사례를 찾아 읽습니다.</p><span>지식 찾아보기 →</span></a>
    <a href="${esc(communityOrigin)}/"><strong>질문과 경험</strong><p>다른 판매자의 사례를 읽고 해결하지 못한 문제를 나눕니다.</p><span>커뮤니티 둘러보기 →</span></a>
  </div></div></section>`;
}
const choices=Object.freeze({stage:[['start','처음 시작'],['launch','상품 등록·초기 판매'],['grow','운영·매출 개선']],business:[['unsure','아직 정하지 않음'],['resell','매입·재판매'],['consign','위탁판매'],['manufacture','자체기획·생산']],product:[['unsure','미정 또는 여러 품목'],['apparel','의류·패션'],['food','식품·소비재'],['durable','생활·내구재']],need:[['start','사업과 유통 이해'],['exposure','검색 노출'],['conversion','고객 선택·구매'],['profit','이익·운영']]});
const ladder=Object.freeze({start:[['온라인 유통과 판매자의 역할','상품·정보·돈·책임의 흐름을 구분합니다.','공개 무료 안내'],['상품 소싱과 공급 조건','품질·원가·재고·납기 조건을 비교합니다.','제작 구상'],['상품 정보와 고객 선택','고객이 무엇을 찾고 선택하는지 살펴봅니다.','제작 구상']],exposure:[['검색 구조와 상품 정보','노출의 원인을 먼저 진단하는 기준을 살핍니다.','관련 강의 판매 준비'],['고객의 검색 의도','검색어의 뜻과 구매 상황을 구분합니다.','공개 사전'],['상품 미노출 진단','내 상품의 상태를 확인하는 연습입니다.','제작 구상']],conversion:[['고객의 필요와 구매 과정','선택 기준과 구매 마찰을 살펴봅니다.','공개 사전'],['상품의 가치와 상세페이지','상품 정보가 고객 질문에 답하는지 확인합니다.','제작 구상'],['고객 기반 콘텐츠 기획','질문을 콘텐츠로 연결합니다.','제작 구상']],profit:[['주문별 손익과 비용','매출과 실제 주문의 이익을 구분합니다.','공개 사례'],['재고·정산·현금흐름','정산 간격과 재고 위험을 점검합니다.','제작 구상'],['데이터로 원인 찾기','판매 결과보다 무엇이 바뀌었는지 분석합니다.','제작 구상']]});
const related=Object.freeze({start:{course:'online-commerce-basics',courseLabel:'공개 무료 강의 안내',knowledge:'consignment',knowledgeLabel:'위탁판매 읽기'},exposure:{course:'naver-search-algorithm',courseLabel:'관련 강의 소개 · 판매 준비',knowledge:'search-intent',knowledgeLabel:'검색 의도 읽기'},conversion:{course:'naver-keyword-strategy',courseLabel:'관련 강의 소개 · 판매 준비',knowledge:'conversion-friction',knowledgeLabel:'구매 마찰 읽기'},profit:{course:'online-commerce-basics',courseLabel:'공개 무료 강의 안내',knowledge:'case-roas-high-profit-low',knowledgeLabel:'ROAS와 주문 손익 사례 읽기'}});
export function selectLearningTopics(state){
  const safe=Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v.some(([id])=>id===state?.[k])?state[k]:v[0][0]]));
  const topics=[...ladder[safe.need]];
  if(safe.stage==='start'&&safe.need!=='start')topics.unshift(ladder.start[0]);
  const context=safe.business==='manufacture'?(safe.product==='apparel'?'의류 자체기획·생산: 규격·샘플·원단·납기·검수 조건을 먼저 정리하세요.':'자체기획·생산: 사양·샘플·최소수량·검수·납기 조건을 먼저 확인하세요.'):
     safe.business==='consign'?'위탁판매: 재고 정보·발송·반품 책임의 경계를 먼저 확인하세요.':safe.business==='resell'?'매입·재판매: 매입 조건·재고 회전·가격과 현금흐름을 먼저 확인하세요.':'아래 순서는 선택에 따른 안내 후보입니다.';
  return {safe,topics,context,links:related[safe.need]};
}
export function renderLearningGuide({authOrigin,esc}){
  const fields=[['stage','01. 어느 단계인가요?'],['business','02. 판매 방식은 무엇인가요?'],['product','03. 어떤 상품을 다루나요?'],['need','04. 가장 해결하고 싶은 문제는?']];
  const fieldsHtml=fields.map(([name,title])=>`<fieldset><legend>${title}</legend><div class="r39-choice-grid">${choices[name].map(([value,label],i)=>`<label><input type="radio" name="r39-${name}" value="${value}"${i===0?' checked':''}>${label}</label>`).join('')}</div></fieldset>`).join('');
  const safeJson=v=>JSON.stringify(v).replaceAll('<','\\u003c');
  // The local walkthrough accepts only the enumerated values. Nothing leaves this page.
  return `<section class="r38-section r39-learning" id="learning-path" aria-labelledby="r39-learning-title"><div class="r33-shell">
    <p class="r38-eyebrow">선택형 학습 안내</p><h2 id="r39-learning-title">내 사업에 맞는 배움 찾기</h2><p class="r38-description">지금 상황을 선택하면 먼저 살펴볼 주제를 안내합니다. AI 상담이나 실제 수강권 발급이 아니며 입력 내용을 전송하지 않습니다.</p>
    <div class="r39-profile" id="r39-profile">${fieldsHtml}<button type="button" class="r38-button" id="r39-select-guide">선택하신 조건에 따른 학습 순서 보기 →</button></div>
    <section id="r39-guide-result" class="r39-guide-result" hidden aria-live="polite" aria-labelledby="r39-result-title"><h3 id="r39-result-title" tabindex="-1">선택하신 조건에 따른 학습 순서</h3><p id="r39-context"></p><ol id="r39-topics"></ol><p>현재 공개 자료와 판매 준비 중인 과정만 연결합니다. 제작 구상 주제는 수강 신청할 수 없습니다.</p><div class="r38-inline-actions"><a id="r39-course-link" class="r38-button" href="${esc(authOrigin)}/courses/online-commerce-basics">공개 무료 강의 안내</a><a id="r39-knowledge-link" class="r38-text-link" href="/knowledge/consignment">위탁판매 읽기</a></div></section>
    <noscript><p>선택형 안내는 자바스크립트를 지원하는 화면에서 사용할 수 있습니다. <a href="${esc(authOrigin)}/courses">공개 강의 목록</a>을 먼저 확인하세요.</p></noscript>
    <script>(function(){const choices=${safeJson(choices)},ladder=${safeJson(ladder)},related=${safeJson(related)},authOrigin=${safeJson(String(authOrigin))};
      ${selectLearningTopics.toString()}
      const button=document.getElementById('r39-select-guide'); if(!button)return;
      button.addEventListener('click',()=>{const state={};for(const k of Object.keys(choices))state[k]=document.querySelector('input[name="r39-'+k+'"]:checked')?.value;
      const x=selectLearningTopics(state),result=document.getElementById('r39-guide-result'),list=document.getElementById('r39-topics');document.getElementById('r39-context').textContent=x.context;list.replaceChildren();
      for(const [title,desc,status] of x.topics){const item=document.createElement('li'),h=document.createElement('strong'),p=document.createElement('p'),s=document.createElement('small');h.textContent=title;p.textContent=desc;s.textContent=status;item.append(h,p,s);list.append(item);}
      const c=document.getElementById('r39-course-link'),k=document.getElementById('r39-knowledge-link');c.href=authOrigin+'/courses/'+x.links.course;c.textContent=x.links.courseLabel+' →';k.href='/knowledge/'+x.links.knowledge;k.textContent=x.links.knowledgeLabel+' →';result.hidden=false;document.getElementById('r39-result-title').focus();});
    })();</script>
  </div></section>`;
}
export function renderProgramsGuide(){
  return `<section class="r38-section r38-muted r39-programs" id="programs-guide" aria-labelledby="r39-programs-title"><div class="r33-shell"><p class="r38-eyebrow">프로그램 안내</p><h2 id="r39-programs-title">혼자 읽고, 배운 것을 함께 써봅니다.</h2><p class="r38-description">완독·강의·코칭은 목적과 참여 방식이 다릅니다. 모집과 예약 일정은 아직 정해지지 않았습니다.</p><div class="r39-route-grid">
    <article><small>모집 일정 미확정</small><h3>완독 프로그램</h3><p>책을 읽고 질문과 경험을 나눕니다. 읽기 기록과 토론을 중심으로 합니다.</p></article>
    <article><small>운영 준비</small><h3>강의 프로그램</h3><p>학습 순서와 실습을 수행하고 피드백을 받습니다. 일반 녹화 강의와 구분합니다.</p></article>
    <article><small>운영 준비</small><h3>코칭 프로그램</h3><p>내 사업의 목표를 정하고 회차별 과제를 거쳐 개인 피드백을 받는 방식입니다.</p></article>
  </div><p class="r38-fineprint">현재 신규 신청·결제·예약을 제공하지 않습니다. 운영 조건이 확정되면 안내합니다.</p></div></section>`;
}
export function renderPolicyReadiness(shopOrigin,esc){
  // 2027-01-01 public read: these are real vendor URLs carrying unadapted samples.
  // Keep them accessible as evidence of the current storefront, never present them as NJS-approved contracts.
  const verifiedStore=String(shopOrigin).replace(/\/$/,"")==="https://neverjustsell.cafe24.com";
  const samples=verifiedStore?`<details class="r39-policy-samples"><summary>현재 스토어 서식 확인 (미확정)</summary><p>아래는 Cafe24에 현재 표시되는 샘플입니다. NJS 서비스에 맞춘 정식 이용약관이나 개인정보처리방침·취소 및 환불 기준으로 확정된 내용이 아닙니다.</p><ul><li><a href="https://neverjustsell.cafe24.com/member/mall_agreement.html" target="_blank" rel="noopener noreferrer">현재 이용약관 서식 (미확정) ↗</a></li><li><a href="https://neverjustsell.cafe24.com/member/privacy.html" target="_blank" rel="noopener noreferrer">현재 개인정보처리방침 서식 (미확정) ↗</a></li><li><a href="https://neverjustsell.cafe24.com/shopinfo/guide.html" target="_blank" rel="noopener noreferrer">현재 이용안내 서식 (실물 배송 기본 내용) ↗</a></li></ul></details>`:"";
  return `<section class="r38-section r39-policy" id="service-policy" aria-labelledby="r39-policy-title"><div class="r33-shell"><p class="r38-eyebrow">이용정책 안내</p><h2 id="r39-policy-title">이용약관·개인정보·취소 및 환불</h2><p class="r39-policy-status">정식 정책 확인 중</p><p class="r38-description">NJS 이용 방식에 맞는 정식 이용약관, 개인정보처리방침, 디지털 콘텐츠의 취소 및 환불 기준을 확인 중입니다. 구매 및 가입 조건으로 확정된 안내가 아닙니다.</p><p class="r38-description">현재 주문과 결제 내역을 확인하려면 위의 주문 내역 경로를 이용하세요. 그 밖의 문의는 <a class="r38-text-link" href="#business-info">확인된 고객센터 연락처</a>로 문의할 수 있습니다.</p>${samples}</div></section>`;
}
