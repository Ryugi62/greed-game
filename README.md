# Greed Game - a fan party game built from GodDot's own prize shorts

**Play now (no install, no account):** https://greed-game-iota.vercel.app
Creator view (what fans chose): https://greed-game-iota.vercel.app/creator · Pricing: https://greed-game-iota.vercel.app/pricing

Hack the Audience 2026 (Extriver) entry for creator partner **GodDot**, who wrote "I leave it up to you."
So we did not guess. We counted his channel: **31 of his latest 48 shorts are prize-format**, and those shorts have a **median of 1.7M views vs 755K for the rest (2.25x)**. The 8 trust/greed/sneak shorts behind our rounds (3 trust + 4 greed + 1 sneak: "If you trust someone you don't know", "If you're not greedy", "If you take less than the person next to you, we'll give you money!") have a median of 1.9M. Measured 2026-11-25, one snapshot.

**Why now:** YouTube announced on Aug 10, 2026 that, beginning February 1, 2027, Shorts ad and subscription revenue sharing requires "10 million qualified Shorts views over the last 90 days"; channels below that keep long-form earnings and get milestone incentives for Shopping, brand deals and trends instead ([YouTube Official Blog](https://blog.youtube/news-and-events/youtube-partner-program-updates-2027-new-opportunities-earn/)). The platform itself is pushing Shorts creators toward brand deals and non-ad income - a fan game with a brand-sponsored round is that kind of income.

Greed Game turns those three formats into a 3-round browser party game (4-8 seats, bots fill empty seats).
The product is not the game. It is the **fan-choice ledger**: every finished game adds what real fans chose, and `/creator` turns it into the next short's opening line, e.g. "Out of 1,240 fans, 62% betrayed in round 1."

## 30-second tour
1. Open the link on a phone, tap **Play now (with bots)** - round 1 starts in 2 taps.
2. Round 1 Trust: trust or betray. Round 2 Greed: ask 0-100 coins from a shared pool; if the room asks too much, everyone gets 0. Round 3 Sneak: take coins; the lowest take wins a bonus.
3. Final card -> **Compare round 1 with all fans** -> `/creator` shows the ledger and topic lines.
4. Friends: "Play with friends" -> share a 4-letter code; up to 8 people in one room in realtime.

## Compared with
| Product | Link | How it works | What Greed Game has that it does not |
|---|---|---|---|
| Jackbox Games | https://www.jackboxgames.com | Paid party-game packs, generic content | Rounds are one creator's proven formats, and every game feeds his next short |
| Fourthwall | https://fourthwall.com | Creator shop and memberships | Monetizes the format fans already watch, not merch |
| Patreon | https://www.patreon.com | Recurring fan support | One-off $2.99 private room pack plus a $100 brand-sponsored round; fans get a game, not a perk list |
| Kahoot! | https://kahoot.com | Live quiz rooms for groups | Social-dilemma rounds with real choices; results are a content source for the creator |

**What only we have:** a loop from the creator's measured top format -> a game fans play -> a ledger of real choices -> the creator's next short -> new players. Recent research says simulated audiences predict real reactions poorly (LLM personas lost to a plain baseline on headline ranking, arXiv 2609.25010, 2026-07-27); the ledger records real fans instead of guessing.

## Business model (prices are assumptions; willingness to pay not measured)
| Payer | What | Price | When they pay |
|---|---|---|---|
| Fans | Private room pack (unlimited private rooms, own room code; free today) | $2.99 one-off | When creating a private room after launch |
| Brands | Sponsor a public round: brand name on one round, sponsor-funded giveaway (players never pay) | $100 per round | Before the sponsored round goes live |
| Creator | No fee; revenue share with the creator partner | - | - |

Both plans are marked "Coming soon" on `/pricing`. There is no payment code in this repo.
Market context: the 2026 creator-economy report says 62% of creators have under 3 years of experience and most earn under $10K (Tubefilter, 2026-03-03) - income outside ads is the open problem. A game made from the creator's own format gives fans a reason to pay that a sponsorship read does not.

## Evidence (measured)
| Claim | Number | How to check |
|---|---|---|
| Live and up | `/`, `/creator`, `/pricing`, `/api/health`, `/api/ledger` answer 200 (2026-12-03) | Open the links above |
| Realtime 2-human room works | Two separate browsers on the live URL: room 1.5s, join 1.3s, 3 rounds 14.3s, 0 console errors, ledger +1, passed 2 runs in a row | `scripts/e2e_duo.py https://greed-game-iota.vercel.app` · screenshots in `docs/evidence/` |
| Rules are correct | Domain and app tests: `npm test` (round rules, bots, stats, topic lines, game flow, ledger validation, repo hygiene) | `npm test` |
| Fit to channel | 31/48 prize shorts, median 1.7M vs 755K views | Counted from the channel's public shorts list, 2026-11-25 |

**Current ledger = test games.** The games now in the ledger (3 at the time of writing) were played by the builder while testing; no outside player data exists yet.

## Run locally
```
npm install
npm run build   # copies src/ into public/core for the browser
npm test
npx vercel dev  # or any static server for public/ (the ledger API needs Vercel Blob)
```

## Architecture
`src/domain` (pure rules, bots, stats, topic lines - no I/O) <- `src/application` (game flow, record validation) <- adapters: `public/` (UI, PeerJS WebRTC, host-authoritative) and `api/` (Vercel serverless + Vercel Blob ledger). Spec: `SPEC.md`.

## Operations
- Hosting: Vercel (static + serverless). Health: `/api/health`. Ledger writes are idempotent by game id (a duplicate id is stored once) and validated for shape and ranges; reads keep the latest 2,000 games.
- If the public PeerJS broker fails, solo games with bots still work and still write to the ledger; friends rooms show cause + retry.
- Scale plan: move the ledger to a database with per-room rate limits before any paid launch.

## Known limits
- Willingness to pay and real player numbers are **not measured**; prices are assumptions.
- The view-count gap is one snapshot of one channel; it shows correlation, not that games will sell.
- Public PeerJS broker (not self-hosted); if the host leaves, the room ends.
- Ledger records come from the host browser; they are shape- and range-checked, but a modified client can post fake records.
- Not deployed on Render (no Render account), so the Render DevOps bonus is not claimed.
- Own art only; no third-party trademarks or game assets.

## License
MIT - see `LICENSE`. Own art only; PeerJS (MIT) is loaded as a library.
