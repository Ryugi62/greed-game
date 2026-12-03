# Load test — live deployment (2026-12-04, Asia/Seoul)

Tool: `node scripts/load.mjs <base> <path> <requests> <concurrency>` from one laptop on a home connection
against https://greed-game-iota.vercel.app. Raw JSON lines below; nothing edited.

| path | requests | concurrency | errors | p50 ms | p95 ms | max ms | req/s |
|---|---|---|---|---|---|---|---|
| /api/health | 500 | 50 | 0 | 234 | 927 | 1197 | 147 |
| / | 500 | 50 | 0 | 23 | 320 | 395 | 709 |
| /creator.html | 500 | 50 | 0 | 43 | 140 | 315 | 716 |
| /api/ledger (before CDN cache) | 100 | 10 | 0 | 305 | 1460 | 1560 | 22 |
| /api/ledger (after CDN cache, 06:2x deploy) | 500 | 50 | 0 | 21 | 166 | 254 | 1201 |

```
{"path":"/api/health","requests":500,"concurrency":50,"errors":0,"codes":{"200":500},"p50":234,"p95":927,"max":1197,"rps":147}
{"path":"/","requests":500,"concurrency":50,"errors":0,"codes":{"200":500},"p50":23,"p95":320,"max":395,"rps":709}
{"path":"/creator.html","requests":500,"concurrency":50,"errors":0,"codes":{"200":500},"p50":43,"p95":140,"max":315,"rps":716}
{"path":"/api/ledger","requests":100,"concurrency":10,"errors":0,"codes":{"200":100},"p50":305,"p95":1460,"max":1560,"rps":22}
{"path":"/api/ledger","requests":500,"concurrency":50,"errors":0,"codes":{"200":500},"p50":21,"p95":166,"max":254,"rps":1201}
```

Summary: requests: 2100, errors: 0. The CDN cache cut ledger p95 from 1460 ms to 166 ms (x-vercel-cache: HIT). Write limit checked live: the 11th POST in a minute from one IP returned 429. The client laptop, not the server, is the limit at ~700 req/s for static pages.
Limits of this test: one client location, 50 in flight; it is a spike check, not a sustained multi-region test.
