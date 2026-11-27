---
status: current
last_verified: 2026-11-28
---

# 交棒/away 後 build⇄verify 來回盤點（away-17）

範圍：`docs/90-agent/records/task-*/` 全部 129 個任務目錄，加 `.fankeel/build/intercepts/*.jsonl` 的 `mode`。路線設計是 build 一次、verify 一次；verify 選了 `Back to Build` 一次就算超過。腳本：task-20261127T172551 的 scratch/loops.js（全文在 plan `docs/90-agent/plans/2026-11-28-todo-patrol-6-f-away.md` Task 2 第 1 步）。

「交棒」欄的判法：攔截日誌有該任務的 `mode: handover` 列（其中 task-20261126T085711、task-20261127T011637 另有 `away` 列）。腳本不分來回發生在交棒前或後，所以是「這個任務交棒過、也來回過」，不保證來回本身在人離開時。

## 清單

`Back to Build` 是答案檔裡選了這個標籤的次數；build 輪 − 1 才是實際退回次數（人選「暫停 Verify」再手動回 build 不會算進答案檔）。標 `*` 的任務目錄沒有第一輪的 `build.md`、`verify.md`，只有 `-2`、`-3`，實際退回至少兩次。

| 任務 | build 輪 | verify 輪 | Back to Build | 怎麼離開 | 每次退回漏掉的檢查 |
|---|---|---|---|---|---|
| task-20261112T021517 | 2 | 2 | 0 | 交棒 | 第 1 次：render-reviewer 的 `stuck:` 沒接進 `## Return`（adversary 才找到）；新斷言 12 個有 2 個刪掉規則仍綠 |
| task-20261112T033902 | 2 | 2 | 0 | 交棒 | 第 1 次：survey SKILL.md 超過位元組上限、設計檔 frontmatter 多了沒人讀的路徑（`skill-size` 與 frontmatter 測試 build 沒跑） |
| task-20261113T012037 | 2 | 2 | 1 | 交棒 | 第 1 次：adversary 找到兩處規格承諾的洞——四行重複、`Back to` 的修正走不到 |
| task-20261113T140853 | 2* | 2* | 1 | 交棒 | `tests/source.test.js` 被設計檔 `source:` 弄紅；`browsers.js` 的 owners 誤記 parentsError；11 條 docs 行號位移 |
| task-20261113T220349 | 3 | 3 | 1 | 交棒 | 第 1 次：audit 技能新段落擺錯位置（有測試釘位置）、`lib/landlog.js:53` 變異無測試抓到；第 2 次：pane 的 TODO 鍵沒走 `pkeyOf`、landlog 的 catch 太寬、land 文件那列沒有逐行證據檔 |
| task-20261115T015517 | 2 | 2 | 1 | 交棒 | 第 1 次：沒有基線時報告印「基線 不在前幾名」與 stall.md 說法不一致；突變檢查 0 個跑成 |
| task-20261115T061851 | 2 | 2 | 1 | 交棒 | 第 1 次：todo 按鈕的「開啟中…」與 stall 標記沒有測試 |
| task-20261115T080608 | 2 | 2 | 1 | 交棒 | 第 1 次：`requireConflicts` 漏算 Delete、手機回話不寫 `spokeAt`（adversary 對 spec）；手機卡片沒拍畫面 |
| task-20261115T170642 | 2* | 2* | 1 | 交棒 | 距離上限兩個 `>=` 邊界變異存活；分支讓十幾處文件引用行號失準（docs-check） |
| task-20261116T002344 | 2 | 2 | 1 | 交棒 | 第 1 次：兩個測試釘住的 skill 位置與日期被動到（2 個新紅）、2 個已確認缺陷、station render 沒做成 |
| task-20261116T163417 | 3 | 3 | 1 | 交棒 | 第 1 次：10 個 station-ui `.test.ts` 與頁數、lifetime 兩項被這次改動弄紅；第 2 次：v2 切換讓約 15 個舊頁測試紅，要等刪除批准（build 能做的已做） |
| task-20261117T232931 | 2 | 2 | 1 | 交棒 | 第 1 次：`lib/guard.js` 回歸（引號內以 `<`/`>` 開頭的 grep 樣式讓 `~/.claude` 遞迴搜尋不再被擋）；Pane 沒有 render reviewer 的 ship |
| task-20261118T155556 | 2 | 2 | 1 | 交棒 | 第 1 次：render 判 recapture——5 個 /m 格拍不到、專案頁拍到找不到 |
| task-20261120T223132 | 2 | 2 | 1 | 交棒 | 第 1 次：suite 10 敗（舊頁 9 個檔還在）、I 組與 render 審查沒做、B/C/D/E/K 沒有畫面證據 |
| task-20261123T160542 | 2 | 2 | 1 | 交棒 | 第 1 次：冷讀重跑兩次都是 0 MISSING，沒達規格；design 的檢查只看回覆檔存不存在 |
| task-20261124T070856 | 2 | 2 | 1 | 交棒 | 第 1 次：5 個確認的問題，暫存樹在使用中可能被另一個 session 的 sweep 刪掉 |
| task-20261124T130719 | 3 | 3 | 1 | 交棒 | 第 1 次：快測 6 紅、H/H2/J/L 未完成、render 判 fix；第 2 次：`skills/registry.json` 過期、render 仍判 fix（ledger 5 項沒記完成） |
| task-20261126T085711 | 2 | 2 | 1 | 交棒、away | 第 1 次：webpush 私鑰檔先寫後改權限（adversary 才找到）；沒逐 task 派 verifier |
| task-20261126T103141 | 2 | 2 | 1 | 交棒 | 第 1 次：`hooks/gate.js:801` 沒有測試，刪掉它測試仍全綠 |
| task-20261126T144538 | 3 | 3 | 1 | 交棒 | 第 1 次：`why.js` 多匯出兩個名稱、fankeel-ask 超過大小上限；第 2 次：verify-2 報告只寫兩項已修，第 3 輪的原因本盤點沒查明 |
| task-20261126T160536 | 3 | 3 | 1 | 交棒 | 第 1 次：沒跑 `tests/source.test.js`（design.md:5 的 upstream 路徑）、沒有 `gate.board` render fixture；第 2 次：修正輪沒派 render reviewer，412 寬被裁（build-2.md:18）。第 2 次 verify 選的是「暫停 Verify」不是 Back to Build，所以答案檔只算到 1 |
| task-20261126T170645 | 2 | 2 | 1 | 交棒 | 第 1 次：fast suite 3 條紅是這次造成（ask 兩條、git add 等），提醒行讓 ledger lint 失敗（adversary） |
| task-20261127T011637 | 2* | 2* | 1 | 交棒、away | render 審查判 fix；adversary 推翻測試結果與 `blocks.js` 兩列證據；Pane 頁、`--states`、`--stress` 沒拍 |

交棒過的任務共 23 個，實際退回 31 次（build 輪 − 1 加總，含標 `*` 的三個至少各 2 次）。人在場時的來回另有 30 個任務（`loops.tsv` 的 `present` 行，全在攔截日誌開始的 2026-11-11 或更早），不在這條範圍，只記數字。

## 共同的漏法

數字由上表逐列歸納，一個任務可落在不只一類。

- verify 才跑到、build 沒跑或沒看的測試與大小上限：11 個任務（033902、140853、220349、002344、163417、144538、160536、170645、130719、223132、021517 的弱斷言）。其中 `source.test.js`、`skill-size`、pin 住位置或日期的測試，都是 fast suite 跑一次就會紅的。
- 靠 adversary 才找到的規格缺口或回歸：9 個任務（021517、012037、220349 第 2 次、080608、232931、070856、085711、160542、170642）。build 自審沒有逐條對規格的完成條件。
- 沒有畫面證據或 render 判 fix/recapture：6 個任務（118T155556、124T130719 連兩次、160536 第 2 次、127T011637、116T002344、120T223132）。
- 變異活下來或沒做：6 個任務（015517、021517、103141、170642、220349、061851），修正輪的 build 不會自己做變異。
- 修正輪的 build 報告完全沒提到 reviewer：31 份 `build-N.md` 裡 11 份（grep `reviewer` 無一命中，粗略計數，只表示報告沒寫，不等於沒派）：033902、012037、140853（兩份）、220349 第 2 輪、170642（兩份）、232931、160542、144538（兩份）。

## 規則修改

- 已另開 TODO `build-23`：沒有計畫的修正輪也照 build step 5 派 reviewer，改到頁面就派 render reviewer（skills/fankeel-build/SKILL.md:472-483 只寫了有計畫的頁面任務，沒說修正輪）。這一條對上「沒派 reviewer」與「render 沒拍」兩類；「verify 才跑到的測試」與「adversary 找到的規格缺口」兩類目前沒有單獨的規則，要不要另開，待這條規則上線後看來回次數有沒有降。

## 沒查到的

- 腳本不分來回發生在交棒前或後；`交棒` 欄表示任務整體交棒過。要分開要逐筆比攔截列的時間與 `verify-N.md` 的時間。
- task-20261113T140853、task-20261115T170642、task-20261127T011637 的第一輪 `build.md`、`verify.md` 不在記錄目錄，第一次退回的原因沒查。
- task-20261126T144538 的第 2 次退回與兩個 `-2` 報告之間的關係沒查明。
- 「每次漏掉的檢查」取自 verify 報告的 gate 區塊 `plain.result`；每份 build 報告沒有逐份讀完，只讀了 task-20261126T160536 的 build-2。
- 攔截日誌最早從 2026-11-11 開始，更早的任務一律算人在場，無法分辨。
- 沒有做過任何改碼或重跑；這份只是記錄讀報告的結論。
