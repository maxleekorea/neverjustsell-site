# P30 전체 메뉴 및 사용자 경로 리뷰 — 2027-01-03 KST

Status: **review candidate only**, no deploy, no account changes, no DB/PG writes. Exact www baseline `e806c1511ce031c656ad8addad7b3071f2853701` (site production release 13fe8dfd-aa8a-463b-a03d-7fe11aca1b35 from project Registry). Classroom and community are separately deployed; do not replace their source or authorization boundaries.

## Existing visitor tasks and observed public pages
Live Chrome public desktop 1363px, 2027-01-03 ~01:09–01:13. This is a site navigation/read-only audit, not member or transaction acceptance.

| Task / existing links | Observed destination and capability | Proposed placement / gap |
|---|---|---|
| 콘텐츠 — /content | Recent YouTube 1 (1/2), briefing 1 (9/27), 3 cases; direct video links and knowledge article links | Primary. Actual current media + long-lived cases still overlap dictionary; make content specifically media/current editorial, not duplicate all dictionary. |
| 마케팅 사전 — /knowledge | Public index; current guest save gating previously verified. /knowledge/<slug> and /knowledge/saved use separate focused header with “지식 허브” return | Primary explicit label. Keep canonical pages & access. Dictionary specialist owns index taxonomy/content; contextual name harmonization separate. |
| 배우기 — /class | Guide, existing 4-condition learning path selector (not AI/instruction sending), free course, paid prep, 3 program types | Primary label “강의”, preserve /class and contextual learning path. |
| 강의 찾기 — classroom /courses | 3 courses: free one, paid two selling-preparation; no search/filter visible (separate tested candidate exists) | Secondary via guide, header More and mobile; no sales change. |
| 무료 course — classroom /courses/online-commerce-basics | Accessible public 8 lessons; guest login-return to exact course, explicit free enrollment after sign-in; previously actual test enrollment/progress verified | Preserve exact CTA and existing return_to, no new enrollment. |
| 유료 course details — classroom /courses/naver-search-algorithm and /courses/naver-keyword-strategy | Public catalog shows 49,000원 and sales-preparation; pricing/transaction availability not assumed | Keep accurate preparation and no buying CTA until owner approved. Existing guide references exact URLs. |
| 프로그램 — /class#programs-guide | Not standalone published program listing. 3 separated programs: 완독 (모집 일정 미확정), 강의/코칭 (운영 준비); no enrollment/payment/booking | Move from top nav to grouped secondary, explicit “프로그램 안내 · 준비 중”; preserve fragment and page body. |
| 커뮤니티 — community / | Public home shows topics and question/case paths; actual recent list 24 entries, five duplicate pairs remain (35/34,33/32,31/30,29/28,27/26). p15 content mixed-language. Homepage features canonical p28/p26, not duplicates. | Primary. No deletions or structural data changes. Separate known S22 content remedy preserves comments/refs. |
| 내 공간 /my-space, 학습 홈 /classroom, 내 강의 /library | Classroom header distinguishes these; guest login gate; prior real test account free course journey passed | “내 공간” utility remains always visible. Direct existing library in grouped More/mobile and classroom nav preserved; not substitute member state. |
| 책 — /book | Published print/ebook links (YES24), related dictionary | Keep direct via More/mobile/footer/home/author profile. Books are still actual purchase destinations. |
| 맥작가 — /about | Author, three experience sections, book/media/lectures links | Primary to retain author-owned identity, not generic platform marketing. |
| 강연·컨설팅 — /lecture | Actual topics, no inquiry CTA beyond content link; online application pending | Secondary; do not invent bookings or active request forms. |
| 스토어 — /store | Repeat of print/ebook external retailers, free course, My Space; no native product purchase CTA | Secondary accurate label “스토어 · 이용 안내”; do not remove existing route. |
| 고객지원 — /support | My library, Cafe24 orders/cancellation info (same destination by intent), course Q&A, verified contact section; policies explicitly provisional | Secondary + footer, always reachable; no false cancellation links or policy claims. |
| 이용정책 안내 — /support#service-policy | Visible “정식 정책 확인 중”; existing Cafe24 formats under collapsed provisional disclosure | Footer, never relabel as final legal policy. |
| 처음이라면 — /start | Actual live onboarding page, member signup/login CTA /login?return_to=%2Fstart, dictionary/free course/community/My Space paths; source runtime 302 to classroom OAuth with sanitized returnTo. | Separate onboarding utility/landing is preserved; no signup performed and no external login initiated in this audit. Potential stale hardcoded 23 Q&A count should be independently checked before promoting. |

### Current hierarchy
- Actual www top seven: 콘텐츠 / 마케팅 사전 / 배우기 / 프로그램 / 커뮤니티 / 책 / 맥작가; More five: 강의 찾기 / 내 강의 / 강연·컨설팅 / 스토어 / 고객지원. Search and My Space utilities.
- Actual desktop More links open with text and 32px element height; existing desktop primary targets larger. Mobile reflow not newly measured; prior registry mobile checks exist and must not be reported as candidate QA.
- Classroom global nav eight and community service nav/section navigation differ intentionally from discovery UI; role-safe links should be harmonized later only after goal tests, not force member page actions into public nav.
- Duplicate public discovery routes: /class versus /courses (guide vs catalog, not same function), /book versus /store (published book vs currently available assets), /class#programs-guide versus eventual programs member service (unlaunched, not interchangeable), /knowledge versus /content (reference vs current editorial). Group these logically instead of deleting destinations.

## Candidate recommendation — five top tasks
`콘텐츠 | 마케팅 사전 | 강의 | 커뮤니티 | 맥작가` + Search + My Space + one More disclosure. More groups "강의·내 학습" (강의 찾기, 프로그램 안내 · 준비 중, 내 강의) and "책·이용 안내" (책, 강연·컨설팅, 스토어 · 이용 안내, 고객지원). Mobile groups: 내 학습, 읽고 보기, 배우기, 함께하기, 맥작가와 이용 안내. Footer 3 task groups with all twelve existing destinations and exact identity component. No nested dropdown. Exact link targets unchanged. Greater priority for 책 could be chosen in feedback, but current design preserves homepage/author page/More/footer direct entry.

Source basis: project Registry S01–S43 and existing branch `docs/njs-ui-component-system-v1.md` (DESIGN SPEC / non-production: one primary action, progressive disclosure, 44px target); `docs/SITE_UNIFICATION.md` domain contracts; approved live launch code. Existing older draft design was not treated as a mandate to expose unlaunched program as primary.

## Tests and limits
- Exact source extracted nav/footer functions and evaluated using isolated V8, nine route keys × 12 checks plus four cross-cutting checks = **112/112**, destination sets identical; launch-off output byte-identical; current links, fixed exact member and search targets, native disclosure and existing shell Escape/click closure code, no new payment links, no preview URLs in canonical shell, no identity change, scoped CSS.
- Reproduce: `node site/p30-compact-navigation-test.mjs` from checkout containing exact baseline commit, then `cd site && npm test && node v33-launch-candidate-test.mjs`. Full application/browser execution not performed on candidate in current read-only cloud environment.
- Next browser acceptance on isolated fixture of runtime `SITE_RELEASE=v33`, `NJS_LAUNCH_UI=approved-ui` or localhost preview candidate: 1440/1280/768/390/360/320×home/content/knowledge/class/book/about/lecture/store/support; desktop More opens/closes on keyboard Enter/Escape, correct focus restoration and visible targets; mobile Menu opens and all links reachable, scroll and panel containment, no page overflow or heading clipping; 200% zoom and keyboard order; no auth submit, external purchases or data mutation. Validate link endpoints separately incl guest/member login return using existing authorized tests. User approval required before integrating/deploying.
