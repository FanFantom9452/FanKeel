---
status: current
last_verified: 2026-11-26
---

# 快取重寫重量（11-26）：等子 agent、等背景指令

一句話：在 b0efa8a07（11-19，stage agent 把扇出交回主控）之後跑過扇出的 session 69d3790a 上重量，36 份 transcript 沒有一份的快取寫入到最大 context 的 ×1.5，等子 agent 與等背景指令造成的整份重寫都是 0。cache-2「閒置 agent｜等改版後重量」與 cache-3「stage 等子｜逐個喚醒等重量」照完成條件關檔。

## 量的是哪個 session

- session `69d3790a-cfb1-4b95-8dc6-948250145e5f`，transcript 第一筆時間戳 2026-11-19T06:41:49Z，本 repo（`projects/F--ymlab-fankeel`），主控加子 agent。
- 在 b0efa8a07 之後：該 commit 時間 2026-11-19 02:28 +0800，session 開始於其後；那個 commit 讓擋下訊息（heldReason）叫 stage agent 把下一次扇出交給主控，不再自己結束回合等子 agent 逐個喚醒。

## 量到的

指令：

    node scripts/conversation.js --session 69d3790a-cfb1-4b95-8dc6-948250145e5f --rewrites

印出：

    rewrites: 36 transcripts read, 0 at ×1.5 or more

`--rewrites` 對主控與每個 agent 算快取寫入相對最大 context 的倍數（Pane 的 ♻×N，`lib/rewrite.js`），到 ×1.5 才逐筆列出整份重寫的請求、間隔、原因與快取 TTL（`scripts/conversation.js:25-26`）。這次沒有一份到門檻，所以沒有任何一筆要歸因。

## 結論

| 條目 | 完成條件 | 量到 | 結果 |
|---|---|---|---|
| cache-2 | 等子 agent 與等背景指令造成的重寫都為 0 | 36 份、0 份到 ×1.5 | 關檔 |
| cache-3 | 等子 agent 造成的重寫為 0 | 同上 | 關檔 |

沒量到的：只量了一個 session。之後若 Pane 的 ♻×N 又在等待後跳高，用同一行指令重量，新開條目。
