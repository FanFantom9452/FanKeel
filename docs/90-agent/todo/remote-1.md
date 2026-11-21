---
label: remote
title: 手機寫 profile｜無鍵白名單
description: 現在：`POST /profile` 不在 `lib/remote.js:31` 的 LOCAL，配對手機（policy device）能寫任何 profile 鍵，含 station 重新設計要自動儲存的機器層 ui.* 鍵。 缺什麼：沒有依來源裝置限制可寫鍵的白名單。 不補會怎樣：手機能改機器層設定，tailnet 上任一配對裝置都能動到本機偏好。
state: done
done:
  at: 2026-11-21
  sha: ad4ebf1bc
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：plan 階段, task-20261119T031644, `lib/remote.js:31`（判斷 `docs/90-agent/judgements/2026-11-19-station-profile-prefs.md` §4；spec `docs/90-agent/plans/2026-11-19-station-redesign-design.md` §9 延後）
要做成：為配對手機設一份可寫 profile 鍵的白名單（例如只有 phone.hold），其餘鍵經 tailnet 一律回 403。
完成條件：tailnet 的 POST /profile 帶白名單外的鍵回 403，且有測試斷言。

## 完成紀錄

手機只能寫 PHONE_KEYS 裡的設定鍵，/prose 刻意開放。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 4659629e3
- commit ad4ebf1bc
