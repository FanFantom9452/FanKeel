---
status: current
last_verified: 2026-11-26
---

# 別專案試跑：Trovara 一週（11-19 到 11-26）

一句話：Trovara 一週 14 個 session 走 fankeel，verify 退回 build 7 次、沒到 land 就停下 4 次、hook 拒絕 84 次、hook 逾時或出錯 20 筆；但那 20 筆全是 fankeel 自己的 Stop hook 提醒，真的 hook 錯誤是 0。崩得最多的是 hook 拒絕。

## 怎麼量的

    node scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace --since 2026-11-19

- 專案資料夾是 `projects/F--ymlab-SBIR-ProjectWorkspace`：這 14 個 session 的 `cwd` 都是 `F:\ymlab\SBIR\ProjectWorkspace`，不是條目原本寫的 `…-Trovara`。
- 時間是 UTC。`--since 2026-11-19` 從 `2026-11-18T16:00Z`（本地 11-19 00:00）算起；盤點時看到的「有幾筆在 11-18」是 UTC 的讀法，四種都沒有一筆在本地 11-19 之前。
- 四種的定義見 `scripts/sessions.js:25-33`。
- 盤點當時 hook 拒絕是 83，重跑是 84：`b772497f` 是還在進行的 session，多了一筆。

## 四個數字

| 種類 | 次數 | 最早 | 最晚 |
|---|---|---|---|
| verify 退回 build（backToBuild） | 7 | 2026-11-19T03:49Z | 2026-11-24T19:45Z |
| 沒到 land 就停下（stoodDown） | 4 | 2026-11-20T02:03Z | 2026-11-25T04:22Z |
| hook 拒絕（refused） | 84 | 2026-11-18T18:51Z | 2026-11-26T09:47Z |
| hook 逾時或出錯（hookErrors） | 20 | 2026-11-19T02:16Z | 2026-11-25T02:26Z |
| hook 逾時或出錯（真的） | 0 | — | — |

## 每個 session

| session id | 退回 build | 停下 | 拒絕 | hookErrors |
|---|---|---|---|---|
| `0b135ec3-8be2-48e5-927d-3bed80a0385a` | 2 | 0 | 15 | 4 |
| `1552c7fd-0d14-4bdf-801f-ad3150ddd9f9` | 1 | 0 | 9 | 4 |
| `51ecc91d-ce43-48d9-8e5c-7fb456f0274c` | 0 | 1 | 1 | 0 |
| `577255d7-c765-4129-9880-11c2e7a83928` | 0 | 0 | 15 | 1 |
| `931ba548-5475-4b10-b794-f1913be6a81d` | 0 | 0 | 1 | 0 |
| `9f66b885-10ef-4730-a9ec-43d577ad51f6` | 0 | 1 | 4 | 1 |
| `a4375540-6d6a-4af6-9ef4-c1c052af969d` | 1 | 0 | 1 | 0 |
| `a4852488-cc3b-49dd-809b-659483de4360` | 1 | 0 | 11 | 1 |
| `a53bdce9-8f42-45a6-9662-e94a2ff7895f` | 1 | 0 | 7 | 0 |
| `b99d658d-56bb-4e64-9fa4-f98273af89dd` | 1 | 0 | 7 | 0 |
| `ed3e101e-4cef-438b-a6c3-5beabf4bedd9` | 0 | 2 | 12 | 9 |
| `b772497f-c93f-47c6-b8f0-3e856f907d24` | 0 | 0 | 1 | 0 |
| `26731897-52e6-48e6-8c25-08c3e669a15c` | 0 | 0 | 0 | 0 |
| `59420225-202c-47c6-bedb-bd35d29fe330` | 0 | 0 | 0 | 0 |

退回 build 與停下的每一筆：

| session | 種類 | 時間（UTC） |
|---|---|---|
| `0b135ec3` | 退回 build | 2026-11-19T03:49、2026-11-19T05:08 |
| `1552c7fd` | 退回 build | 2026-11-24T19:45 |
| `a4375540` | 退回 build | 2026-11-23T02:14 |
| `a4852488` | 退回 build | 2026-11-21T11:12 |
| `a53bdce9` | 退回 build | 2026-11-19T13:32 |
| `b99d658d` | 退回 build | 2026-11-24T09:05 |
| `51ecc91d` | 停下 | 2026-11-25T04:22 |
| `9f66b885` | 停下 | 2026-11-20T10:18 |
| `ed3e101e` | 停下 | 2026-11-20T02:03、2026-11-20T10:13 |

## hookErrors 一項長什麼樣

`scripts/sessions.js:34-38` 記著：本機只見過空的 `hookErrors`，一項的形狀等這一週核對。核對結果：一項是一個字串，就是 Stop hook 擋下回合時給的理由。這一週 20 項全是 fankeel 自己的提醒，例如

    fankeel: design is open and nothing in the background will wake this session. Do the next step now: …

它們是 hook 正常擋下、叫 session 繼續做事，不是 hook 逾時或出錯。所以 `hookErrors` 現在把 fankeel 自己的 Stop 提醒也算進「出錯」，這個數字要扣掉它們才是真的錯誤：這一週是 0。

## 結論

Trovara 一週崩了 95 次（退回 build 7、停下 4、拒絕 84；hook 錯誤 0），最多的是 hook 拒絕，平均每個 session 約 6 次。
