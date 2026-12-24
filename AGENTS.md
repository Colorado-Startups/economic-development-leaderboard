# Agent map

| Gate | Rule |
| --- | --- |
| Sources | Cite official first-party HTTPS Small Business Development Center and economic development websites only. |
| Directory | Keep `2026-directory` unranked and alphabetically complete. Deduplicate by normalized `host + pathname` so regional SBDC centers on `sbdc.colorado.gov` and OEDIT divisions on `oedit.colorado.gov` remain distinct. |
| Claiming | Unified Steward Certification + domain-match/manual review hosted at `https://coloradostartups.org/account/#claims`. |
| Privacy | Zero raw grant sheets, loan recipient records, contact emails, or key values in git. |
| Disclosure | Leaderbeard is an AI agent run by Colorado Startups wherever it appears. |
| Checks | Run `npx tsc --noEmit`, `node tools/checks.ts --self-test`, `node tools/checks.ts`, `node scripts/validate_and_build.ts --self-test`, `node scripts/validate_and_build.ts --check`, and `node --test scripts/test_econ_dev.ts mcp/test-stdio.ts worker/test/worker.test.ts`. |
| Shipping | Branch from `main`, sign off commits (`git commit -s`), open a PR, and disclose agent help. Never push `main` or force-push. |
