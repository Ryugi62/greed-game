# SPEC - Greed Game (Hack the Audience 2026)

## Purpose
A browser party game built from a creator's own prize-short formats ("trust each other and I pay", "don't be greedy and you keep money", "take less than your neighbour and I pay"), whose real product is the **fan-choice ledger**: every finished game appends what real fans chose, and `/creator` turns the ledger into the next short's topic sentence.

Target creator: GodDot (@d_name0). Evidence: 31 of the latest 48 shorts are prize-format, median 1.7M views vs 755K (2.25x); 8 trust/greed shorts median 1.9M (measured 2026-11-25, one sample, no willingness-to-pay measured).

## Ubiquitous language (code names = these words)
Room, Player (human | bot), Bot persona (`trusting`, `betraying`, `random`), Round (`trust`, `greed`, `sneak`), Choice, Payout, Pool, Game record, Ledger, Topic line.

## Success conditions (numbers)
- S1 domain tests: all pass; >= 30 tests covering the three round rules, bots, stats, topic lines, game flow, record validation.
- S2 a solo player reaches round 1 in <= 2 taps / 10 s from the landing page (button "Play now (with bots)").
- S3 a bot-filled game completes 3 rounds with no other human; on finish exactly 1 record is appended to the ledger, `/creator` total games +1.
- S4 two real browsers play a 2-human room in realtime (host-authoritative over WebRTC, PeerJS public broker).
- S5 production URL answers HTTP 200 on `/`, `/creator`, `/pricing`, `/api/health`, `/api/ledger`.
- S6 no payment code; pricing page marks both plans "Coming soon".

## Rules (domain)
Room size 4 to 8 players, humans fill seats, bots fill the rest. Virtual coins only, no real money, no cash-out.
- R1 Trust: each player picks `trust` or `betray`. All trust: every player gets 100. Otherwise only betrayers are paid, they split 200 (integer floor); trusters get 0.
- R2 Greed: each player asks 0..100 (integer, clamped). Pool = 50 x players. If the sum of asks > pool, everyone gets 0, else everyone gets their ask.
- R3 Sneak: each player takes 1..100. Everyone gets their take. The lowest take(s) also split a 150 bonus (integer floor).
- Timeout default: trust / ask 25 / take 50.
- Bots: `trusting` trusts always; `betraying` betrays always; `random` is 50/50. Greed asks: trusting 30..45, betraying 55..90, random 0..100. Sneak: trusting 10..30, betraying 40..70, random 1..100. Randomness is injected (no global random in domain).
- Ledger counts **human choices only**. A game record = {id, ts, players, humans, bots, r1:{trust,betray}, r2:{asks[] (humans), busted, pool, players}, r3:{takes[] (humans)}}. No names, no personal data.
- Stats: total games, total human choices, round-1 betray %, round-2 busted % and mean/median ask, round-3 mean/median take, per-bucket ask histogram.
- Topic lines (English): "Out of 1,240 fans, 62% betrayed in round 1", "N% of rooms went bust on greed, the median ask was M of 100", "The lowest take in round 3 averaged X coins". Empty ledger returns a "No games yet" line, never a fabricated number.

## Given / When / Then
- Given an empty ledger, When one bot game finishes, Then ledger total = 1 and the first topic line mentions fans counts from that game only.
- Given 4 players all trust, When R1 resolves, Then each +100.
- Given sum of asks 201 with pool 200, When R2 resolves, Then everyone 0.
- Given two lowest takes tie, When R3 resolves, Then each gets floor(150/2) bonus.
- Given a duplicate record id, When posted twice, Then the ledger stores it once.

## UI acceptance — UI 수용기준 (mobile first, 375/390px)
Main screen: mobile
- 1 Mobile first: no horizontal scroll at 390px, normal at 1280, viewport meta, zoom not blocked.
- 2 One screen, one question: a round screen has one choice (two Trust/Betray buttons, or slider + lock); the lobby has one primary action "Play now (with bots)".
- 3 Type: body 17px, secondary 15px, title >= 28px bold, at most 3 levels, line height 1.5.
- 4 Spacing: multiples of 4, 20px side margins, card radius >= 16px.
- 5 Bottom CTA: full-width primary button >= 52px, touch targets >= 44px.
- 6 Numbers first: the result card starts with my coin total as a big number; the creator view starts with games played and betray %.
- 7 Details folded: detailed round rules and stat limits are folded or one line.
- 8 Microcopy: plain active English; errors give cause + fix in one line.
- 9 Color and contrast: white/grey background + one brand color #1B64DA + status colors, text >= 4.5:1, visible focus, dark mode.
- 10 Performance: no external fonts or CDN (PeerJS is vendored locally), loading and error states shown.
- One screen, one action; two big buttons for Trust/Betray (>= 56px tall); slider + big number for greed/sneak; countdown visible; one-line plain English status.
- Body >= 16px, title >= 28px, two text sizes, 2-3 colors, side margin >= 16px, touch targets >= 44px, no horizontal scroll at 375px.
- Flow: landing -> "Play now (with bots)" -> round 1 -> result -> next ... -> result card -> "See what all fans chose" -> /creator.
- Own art only: no third-party trademarks, no block-style game assets.

## Architecture
`src/domain` (pure) <- `src/application` (game flow, record validation) <- `public/` adapters (UI, PeerJS net) and `api/` infrastructure (Vercel Blob ledger). `scripts/sync.mjs` copies src into `public/core` for the browser.

## Non-goals
Payments, accounts, real-money prizes, chat, anti-cheat beyond host authority, persistent rooms.

## Known limits (stated honestly)
Public PeerJS broker (not self hosted), host leaves = room ends, ledger writes come from the host browser (a malicious client can post fake records - validated for shape and caps only), 1.7M-view sample is one measurement, willingness to pay not measured.
