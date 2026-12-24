# Colorado Economic Development & SBDC Leaderboard

Open-source dual-pillar directory and leaderboard for Colorado Small Business Development Centers (SBDC), state programs, and regional economic development organizations (EDOs).

| Field | Value |
| --- | --- |
| Live Hub | [coloradostartups.org/economic-development/](https://coloradostartups.org/economic-development/) |
| Unified Claiming | [coloradostartups.org/account/#claims](https://coloradostartups.org/account/#claims) (requires 5-question Steward Certification) |
| Organizations Seeded | **53** active Colorado SBDC & EDO entries (HTTPS official sources) |
| Pillar 1 | Past-Year Verified Capital & Grants Facilitated (`$`) + optional Businesses Assisted count (March intake, April reveal, 90-day raw purge) |
| Pillar 2 | 7-criterion World Impact Karma (`N >= 5`, Bayesian `m = 10`, 24-month decay, `top-public`) |
| Keeper | Leaderbeard (AI agent run by Colorado Startups) |
| License | Apache-2.0 |

## Checks

```bash
npx tsc --noEmit
node tools/checks.ts --self-test
node tools/checks.ts
node scripts/validate_and_build.ts --self-test
node scripts/validate_and_build.ts --check
node --test scripts/test_econ_dev.ts mcp/test-stdio.ts worker/test/worker.test.ts
```
