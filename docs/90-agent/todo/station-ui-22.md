---
label: station-ui
title: 手機語音｜JUSSAY 怎麼裝沒定
description: 現在：/m 手機回覆框畫了麥克風鈕，語音要走 JUSSAY 語音轉文字自動轉，但 JUSSAY 是內建、選裝或偵測都沒定。 缺什麼：沒決定使用者要不要另外安裝 JUSSAY，也沒定沒裝時麥克風鈕的行為。 不補會怎樣：設計與實作無法照做，麥克風鈕可能做成點了沒反應。
state: decision
---

來源：build stage design, task-20261121T201432, .fankeel/build/task-20261121T201432/design.md:34
使用者原話：「語音功能是要透過 JUSSAY 語音轉文字 自動轉的 就是到時候看使用者要不要另外安裝等等 這個記錄到 TODO DECISION 裡面」
要做成：決定 JUSSAY 是內建、選裝或偵測，並定沒裝時麥克風鈕的行為（隱藏、灰掉或提示安裝）。
完成條件：決定 JUSSAY 是內建、選裝或偵測，並寫進 /m 設計；沒裝時麥克風鈕的行為也定下來
