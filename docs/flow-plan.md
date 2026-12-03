# Screen flow - Greed Game
Flow: Start(/) -> (Play 3 rounds with bots) Round 1 Trust -> Round result -> Round 2 Greed -> Round result -> Round 3 Sneak -> Round result -> Final card -> Creator view (fans see a "You vs all fans" card) -> Play a game (clean Start). Back: Final -> Start. A past result is reachable only from Creator "Back to my result" (/?result=1).

| Screen | Tasks | Task | Alternatives | Decision |
|---|---|---|---|---|
| Start (/) | 2 | Play with bots now / go to Play with friends | A: both modes on one screen → B: Start (bots = primary, friends = secondary) then a separate Friends screen | Adopted: two bottom buttons; create/join lives on Friends |
| Friends (create/join) | 2 | Join by code / create a new room | A: join+create on one screen → B: code field + Join, separate Create button | Kept: one goal (same room as friends), two paths. Nickname is optional and shared. First visit: "Create a new room" is primary; once 4 code letters are typed, Join becomes primary. Invite-link (?room=) guests finish on one screen |
| Room (host/guest lobby) | 1 | Share code, wait for start | - | Kept |
| Round 1 Trust | 1 | Pick trust or betray | - | Kept |
| Round 2 Greed / Round 3 Sneak | 1 | Pick a number and lock it | - | Kept |
| Round result | 1 | See result, go next | - | Kept |
| Final card | 2 | Share result / see all-fan stats (play again is secondary) | A: share and compare as two equal buttons → B: share card + one bottom primary "Compare round 1 with all fans" + "Play again" text link | Kept: share is a secondary button inside the card; one primary action |
| Creator (/creator) | 2 | Read the fan-choice ledger / copy a ready short script (or the fan link) | A: separate script page → B: script card on the same ledger screen, bottom primary = Copy script (Copy fan link while there are 0 fan games) | Adopted B. Order: script card (with fan link row) first, then charts, then more topic lines. Fans arriving from their final card (/creator.html?you=1) see only their own comparison card and a "Play again" primary; the Creator menu always opens the creator tools |
| Pricing (/pricing) | 1 | Read the two revenue paths (no payment) | - | Kept |
