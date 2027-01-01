# P30 deployed source reconciliation review — 2027-01-01 (KST)

Status: review only. Do not merge or dispatch this branch without separately reviewing release controls. The live deployments have already succeeded; this branch preserves their source. It does not change active production.

## Exact source identity
- Base main: `efa53815ce521b78e8d5cd54aa908c483b608e5c`.
- Site: verified successful run [53128311487](https://github.com/maxleekorea/neverjustsell-site/actions/runs/53128311487), release head `ba021d2485ba17512ae96ed59d61630de1842daa`; every file under site/ equals that head.
- Classroom + community: verified successful run [53129106238](https://github.com/maxleekorea/neverjustsell-site/actions/runs/53129106238), release head `5cbfc883598329925e6736f61b543dd5d051b9a3`; every file under worker/ and community/ equals that head; source tests equal except the release-only test.
- No production workflow or release flag changed in this review branch. Excluded both branch-only variations of .github/workflows/site-production-deploy.yml, deploy/p30-auth-scoped-release.mjs, and its dependent tests/p30-scoped-release-contract.mjs. The latter pair were run locally as isolated fixture (47 checks PASS) but are not canonical source/runtime tests. PR104 and unrelated working trees are excluded.

## Reconciliation tests
Actual local source, isolated fixtures: site suite 7, site candidate contract 116; scoped auth customer journey 44 (mock Cafe24 provider, no real registration/payment), program login 15, review scope 5, worker boundary, visitor login continuity, member continuity, program-community, paid-course commerce, classroom mobile UX, program participant all PASS. The previous release rollback fixture (47) was also executed with exact release-only tooling, excluded from the review branch. Original release line endings and one pre-existing trailing blank line in the program login contract are preserved to retain exact blob identity.

## Residuals / not claimed as done
- Site public navigation/policy-readiness UI and the scoped auth/community release are live. The extra 39-check cross-domain navigation presentation wrapper that was previously tested locally is **not in the deployed auth release**. It would add home/knowledge/public courses/member library/member space/support menu labels in classroom and community; production.js, classroom-mobile-ux.js, production-v2.js and customer-journey-nav.js are not in the deployed auth diff. Evaluate as a separate candidate, not part of this canonical reconciliation.
- Real NJS privacy/terms/refund policy still needs approved final copy; Cafe24 samples are unconfirmed. Paid checkout activation and live membership/payment are not certified by fixture tests. No automatic production trigger or payment action should be used on this review branch.
- Site-specific deployed workflow uses a release-branch ref guard and active version safety checks; the scoped auth release workflow has its own approved guards. They deliberately are not merged into a generic main workflow because the latter has unrelated payment/system operations and incompatible smoke assumptions. A separately reviewed canonical deployment workflow is needed before future redeploy.
