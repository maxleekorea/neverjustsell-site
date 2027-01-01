# P30 강의 관리자 UX 개선 후보 (2027-01-02 KST)

**상태:** 별도 후보, 운영 배포/실제 관리자 접근 없음. Base worker source 13592ddd8fe8dbf291c801ba70046f2f3c4c6c02 (worker current 9f539f49-75a9-47bd-9457-0f69c489cd9b). Registry S15/S28/S13 연관.

## 유지 및 개선
- 기존 course-admin의 기본 정보 → 콘텐츠 → 판매 페이지 → 판매 설정 → 수강생 순서, 제품/가격/환불/권한 확인 및 Vimeo 업로드/연결 계약 유지.
- 실제 목록의 제목/슬러그 검색과 상태 필터를 브라우저 내에서 동작시키므로 추가 GET/POST 없음. 콘텐츠 게시, 카탈로그 공개, 판매 상태를 구분하고 연결 영상 수, 정확한 진도를 확인.
- 결제 E2E 테스트를 일반 업무 아래 시스템 점검으로 배치. 실제 테스트 판매 중 또는 주문 검증/오류인 경우 자동으로 펼쳐서 놓치지 않도록 유지. 작업 버튼·서버 guard 변경 없음.
- 기존 관리자 목록 집계의 결함: 보관 차시가 진도 분모와 완료 분자에 들어감. 활성 2차시 중 1 완료+별도 archived 1 완료 fixture에서 baseline 2/3=67% 및 상세 1/2 불일치, 후보 1/2=50% 일치. 보관 기록은 삭제하지 않고 SELECT에서 제외.
- 모바일: 목록 열 삭제 방지, 표 자체 스크롤, 제목 줄바꿈, 포커스와 caption/scope, 필터 label 및 live result count. 길게 써야 하는 한국어 제목의 말줄임 제거.

## 연구 근거
- 기존 docs/course-admin-operation-flow.md와 docs/course-platform-benchmark.md를 우선 보존한다.
- GOV.UK design system [Details](https://design-system.service.gov.uk/components/details/): 낮은 우선순위 정보는 접어서 탐색성 확보.
- [Tag](https://design-system.service.gov.uk/components/tag/): 상태는 상호작용 버튼과 시각적으로 분리.
- [Table](https://design-system.service.gov.uk/components/table/): 열 비교, caption 및 scope.
- [Tabs](https://design-system.service.gov.uk/components/tabs/): 반복하는 작업자의 명확한 분류. 기존 서버 GET 탭 방식을 유지.

## 검증
- node tests/p30-course-admin-ux-contract.mjs: actual Worker handler + synthetic in-memory SQLite, 16/16, DB write=0, 외부 fetch=0, 실제 금융/관리자/수강 계정 없음.
- 기존 paid-course-commerce-contract, role-contract PASS; no schema migration, no configuration changes.
- 실제 로컬 isolated Chrome headless: 목록/콘텐츠/수강생/회원 진도 상세 × 1440/1280/390/360/320 20/20 geometry PASS. 페이지 가로 넘침0, 제목 잘림0, 표 열 숨김0; 표 내부 스크롤 유지. 필터 교차 조건·빈 결과·리셋, native details Enter 키 PASS. 후보 목록 390px axe WCAG2/2.1 A/AA 태그 위반0 (한 화면 검사, WCAG 인증 아님).
- baseline: 실제 동일 synthetic fixture의 목록 320px body 347px, 390/320px 5/6 열 표시, 콘텐츠 제목 white-space:nowrap; 후보 320 body 320px, 7/7 열, white-space:normal. 실제 운영 UI는 미검증.
- 재현: npm install --prefix _qa_deps --no-audit --no-fund --no-save playwright@1.51.1 @axe-core/playwright@4.10.2 ; node tests/p30-course-admin-ux-contract.mjs --serve ; 출력 로컬 URL을 node tests/p30-course-admin-ux-browser.mjs <URL> 로 실행. Windows 시스템 Chrome, 기타 플랫폼은 Playwright 설치 브라우저 또는 CHROME_PATH.

## 다음 순서 / 운영 주의
- /course-admin GET은 syncOnlineCommerceBasics와 selectedCourse Vimeo 동기화 UPDATE를 수행할 수 있고 e2e_order 조회가 program 권한 syncPurchases를 호출한다. 실제 관리자 운영 검수 전 데이터 변경 가능성을 검토할 것. 이번 후보는 해당 기존 동작을 바꾸지 않았으며 fixture에서는 실행되지 않음.
- S15: 실제 course-admin에는 지식 카드/퀘스트 결합이 아직 없음. 먼저 강의 시간구간/지식 사전 개념/미리보기/검수 revision 계약을 정의·시험하고 기존 작업흐름에 단계적으로 통합한다.
- S10: /course-admin/knowledge의 기존 원본 전환/작성·검수·버전 기능 유지, 고위험 source mode 전환을 일상 작업과 분리; 재검수 열 모바일 숨김 개선. /program-host는 별도 Cafe24 회원 역할 및 회차스코프 유지. 통합 로그인/권한 확장 금지.
- 검토 브랜치로 제공; 현재 root가 진행하는 별도 router.js 수강 진도 수정과 통합할 때 정확한 최신 실제 worker source에서 동일 파일 충돌 검수 후 scoped 배포. 실제 관리자/PC/M 검증 후 디자인 최종 판정.
