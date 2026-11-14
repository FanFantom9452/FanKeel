---
status: current
last_verified: 2026-11-14
---

# TODO 全表盤點（11-14 第二輪）：做了什麼、沒做什麼

一句話：這輪讓 land 中斷後能從紀錄續跑，並在合併前取鎖；audit 被拒的提議不再重提；監控站的專案鍵改走專案清單；why.js 能一次查多個專案；gate 卡住那份判決提的「重開後重問」與「等你計入開著的 gate」兩項也一起落地。共關掉五條 TODO，發版 0.223.0。

一份設計檔、五組計畫，全部在 main 上落地；verify 退回 build 兩次。

## 做了什麼

- 「land 紀錄｜原狀存檔續跑」：新的 `lib/landlog.js` 在每個 task 的 build 目錄寫 `land-log.jsonl`，merge、version、record、card 四步各記 begin 與 done。重跑時已完成的步驟直接略過。`land.js resume` 印出每步狀態與下一步指令。`land.js merge` 開跑前取 `.fankeel/land.lock`，並確認主 checkout 在 main。讀紀錄時只把「檔案不存在」當成沒做過，其他讀檔錯誤照常報出，免得 version 再升一次版。
- 「audit｜被拒的刪減會重提」：`docs-audit.js --reject <target> --kind <k>` 把被拒的提議記進 `.fankeel/audit.json` 的 `rejected`，下次列候選時略過，報告末印 `rejected earlier: N`。audit skill 的 gate 段改成收尾前對每條被拒提議跑一次。
- 「監控站｜清單專案的鍵」：`lib/station.js` 的 `pkeyOf` 經過專案清單，`--json` 與手機頁跟著改。verify 第二輪發現 `hooks/pane.ts` 還在自己組鍵，第三輪也改成同一套。
- 「跨專案查｜一次只查一個專案」：`why.js --projects` 一次列出專案清單上每個有 `docs.json` 的專案的命中列。
- 「收尾｜worktree 新順序沒走過」：land skill 與 `docs/01-guide/development.md` 的失敗段改成先跑 `land.js resume`。
- gate 卡住的判決（`docs/90-agent/judgements/2026-11-14-plan-gate-stuck.md`），使用者在 verify 中途要求這輪一起做：
  - app 重開後，SessionStart 的 `resume` 與下一個使用者提示都會檢查 record 裡還開著的 gate，有的話注入重問句；
  - pane 的「等你 N 分」會把還開著的 gate 算進去。

## 沒做什麼

- 「station｜四項沒在瀏覽器看過」不關：鑽入格的錯誤修好並重拍了，但平移後還原沒有量到位移數字。
- 「測試｜整套太慢，等閒時重量」維持 Blocked：verify 時機器上有 17 個 node.exe，閒置的條件不成立。
- 新開「slimmer、retro｜被拒會重提」：slimmer 與 retro 有同樣的被拒重提問題，這輪不做。

## 中途改了什麼

- verify 第一輪抓到 test-audit 因 audit skill 段落位置轉紅，以及 `lib/landlog.js` 一個存活的變異，退回 build 修好。
- verify 第二輪的 adversary 抓到 pane 組鍵與 landlog 的 catch 太寬兩處；build 的 review 漏掉，是因為搜尋只涵蓋 lib 與 scripts、沒看 hooks，也沒檢查 catch 有沒有看 `e.code`。
- verify 第三輪的四個變異殺掉三個；pane 在沒有 pending 檔時用 `gateAt` 補位那段（`openGateAt`），改成一律回 `null` 也沒有測試轉紅，這段目前沒有測試看得到。
- 第三輪沒派 adversary，land 文件那一列沒有逐行證據檔，兩條 file:// 測試沒用 Chrome 重跑。這些缺口在 verify gate 上列明後進 land。
