---
label: preanswer
title: 預答不認 Back to Build 排首
description: verify 紅 gate 選項一是 Back to Build (Recommended) 時，isGate 不認，退回 build 照樣問人
state: done
done:
  at: 2026-11-11
  sha: 0c9c8c3a3
  disposition: done
  session: 2624ae72-988f-4968-b5cb-ea36a0771433
---

來源：docs/90-agent/judgements/2026-11-10-state-machines-time-waste-rejudge.md 第四節 A，及 records/2026-11.md 的 cef42791 紀錄。
原因（推論，未重現）：hooks/gate.js:289-301 isGate 只在選項一點名下一站時才認，preanswerFor 在 hooks/gate.js:195-196 回 null，題目開給使用者，等了約 552 秒。
會失敗的測試，放 tests/gate-preanswer.test.js，仿 :77 那則：seed stage verify，route survey,plan,build,verify,land，preanswer.answers.verify = 'Recommended'；verify.md 的 json gate 題目為 `Verify -> Build | …`，選項依序 Back to Build (Recommended)、Stay in Verify、Go to Land、暫停；斷言 permissionDecision 為 allow，updatedInput.answers 等於 {題目: 'Back to Build (Recommended)'}，preanswered.verify.label 相同；今天的結果（推論）輸出空字串、照問。
開工前先定：預答自動走 Back to Build 的圈數上限（docs/90-agent/records/2026-11.md 記過預答 gate 無人看著跑了五輪）。
完成條件：上述測試先紅後綠；五個 away 測試檔 36 則維持全綠；skills/fankeel-verify/SKILL.md 的紅 gate 順序與 isGate 認得的形狀一致。

## 完成紀錄

第一個選項是 Back to 某站的 gate 也能預答，同一站只預答一次，第二次停下來問人。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-2624ae72)

- commit 0c9c8c3a3
- commit 92c346c63
