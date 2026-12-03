# 화면 흐름안 — Greed Game
흐름: Start(/) → (Play 3 rounds with bots) Round 1 Trust → Round result → Round 2 Greed → Round result → Round 3 Sneak → Round result → Final card → Creator view(팬이면 「You vs all fans」 카드) → Play a game(깨끗한 Start) · 뒤로 가기: Final → Start · 지난 결과는 Creator 「Back to my result」(/?result=1)에서만

| 화면 | 과업 수 | 과업 | 대안안(구성도) | 채택 |
|---|---|---|---|---|
| Start (/) | 2 | 봇과 바로 시작 · 친구와 하기로 이동 | A: Start(봇과 하기 주 버튼 + 친구와 하기 보조) → Friends 화면 분리 | 채택: 첫 화면 행동 2개를 하단 고정 버튼 2개로, 방 만들기/참가는 Friends로 분리 |
| Friends (방 만들기/참가) | 2 | 코드로 참가 · 새 방 만들기 | A: 한 화면에 참가·만들기 → B: 코드 칸+참가 버튼과 새 방 만들기 버튼 2개 분리 | 유지+사유: 같은 목적(친구와 같은 방) 2갈래. 닉네임은 두 갈래 공통 선택 입력(과업 아님). 첫 방문은 「Create a new room」이 주 버튼, 코드 4글자를 채우면 Join이 주 버튼으로 올라감 — 초대 링크(?room=) 손님은 한 화면에서 끝 |
| Room (host/guest 대기) | 1 | 코드 공유하고 시작 대기 | — | 유지 |
| Round 1 Trust | 1 | 신뢰/배신 고르기 | — | 유지 |
| Round 2 Greed · Round 3 Sneak | 1 | 숫자 고르고 잠그기 | — | 유지 |
| Round result | 1 | 결과 보고 다음 | — | 유지 |
| Final card | 2 | 결과 공유 · 전체 팬 통계 보기(다시 하기는 보조) | A: Final(공유 카드+Compare round 1 with all fans 하단 고정 주 버튼 1개 + Play again 텍스트 링크(불투명 바탕·윗선으로 순위와 분리)) → Creator view | 유지+사유: 공유는 카드 안 보조 버튼, 주 행동 1개 |
| Creator (/creator) | 1 | 팬 선택 장부 읽기 → 쇼츠 소재 문장 | — | 유지 |
| Pricing (/pricing) | 1 | 수익 경로 2개 읽기(결제 없음) | — | 유지 |
