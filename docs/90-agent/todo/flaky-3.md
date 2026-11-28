---
label: flaky
title: 測試｜inject 髒檔偶發紅
description: 現在：inject.test.js 的「a file dirty before the task started is not claimed」（任務開始前就改過的檔，不算進這個任務）在整套測試裡失敗過一次，單獨跑都是綠的；git 逾時會讓它通過，所以不是逾時造成的。 缺什麼：那次沒留下錯誤訊息，原因查不到；10-16 在安靜的機器上連跑整套三次也沒重現。 不補會怎樣：整套偶爾會紅，每次都得重跑才知道是不是真的壞了，真正的原因一直藏著。
state: watch
link: tests/inject.test.js
group: 整套再紅一次
timing: if: 整套測試再出現一次重跑不見的失敗
stamp: 2026-11-07
accept: e39ca5e058adde3302d987ac0f48908dd267edaa2a74841480b5a171f754e718
---

來源：10-16 修完 git 逾時（FANKEEL_GIT_TIMEOUT）之後，在乾淨的 worktree 裡把整套測試跑了五次，三次全綠；這個測試在其中一次失敗，單獨跑都是綠的，原因還沒查。那次跑沒有留下錯誤訊息。應該變成：找出它在整套測試負載下失敗的原因並修掉，或證明是測試本身的時間假設太緊而放寬。

2026-10-16：在 0.111.7（53953e18）安靜的機器上連跑整套三次，三次都是 4418 過、0 失敗，這條測試約 13.6 到 14.0 秒，沒有重現。它沒有自己的時間上限，沒有失敗輸出就沒有可修的地方；四次紅燈都在並行負載下，而 0.111.7 起 suite.js 讓一台機器同時只跑一套。轉 watch，併入「整套再紅一次」；再紅時先讀那次存檔的錯誤訊息。

## 要做的
- tests/inject.test.js — 下次整套測試裡「a file dirty before the task started is not claimed」再紅時，先把整份輸出存檔讀出錯誤訊息；原因是測試本身的時間假設太緊就在這裡放寬，原因在被測的程式就修那支程式。

## 驗收
- run: node --test tests/inject.test.js
- user: tests/inject.test.js 「修好之後在乾淨 worktree 連跑整套測試數次，這個測試都沒再失敗」

## 不算完成
- skip: tests/inject.test.js

驗收改過：2026-11-29 改成三段驗收
