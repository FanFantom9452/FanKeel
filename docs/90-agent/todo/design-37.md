---
label: design
title: 四模型草圖｜沒重測
description: 現在：fankeel 0.261.2 時 Fable、Opus、Sonnet、Haiku 各畫了一張全新 Station 草圖當基準。 缺什麼：design skill 改過之後，用同一份 prompt 再畫四張來對照。 不補會怎樣：不知道 design skill 的修改讓四個模型畫的結果變好還是變差。
state: watch
link: docs/90-agent/reports/evidence/2026-11-27-four-model-station/compare.html
group: 四模型 Station 重測
timing: if: `skills/fankeel-design/` 有改動並發版（例如 design-21 總整或 design-31 scenes 落地）
stamp: 2026-11-27
---

來源：task-20261126T183809（2026-11-27），使用者：「之後 FANKEEL DESIGN SKILL 有改變後再來測試變化」。
基準：docs/90-agent/reports/evidence/2026-11-27-four-model-station/ — sketch-F/O/S/H.html（fable/opus/sonnet/haiku）、compare.html 並排、design.md（Situation、Loading、Result 表：組織方式、第一眼最大、tokens、秒數）。
重測做法：同一份 ## Situation（Q1–Q4）與同一份 sketch prompt（direction sketch: <字母> 自由設計、grain: detail、不沿用 station-ui 樣式、假資料 3 等 12 跑 950 停），四個 fankeel-mockup 各帶 model fable/opus/sonnet/haiku 一次派出；寫到新目錄，compare.html 加一欄舊版對照。
完成條件：新版四張與 0.261.2 基準並排在同一頁，並寫下每個模型組織方式、第一眼最大區塊、tokens、秒數的變化。
