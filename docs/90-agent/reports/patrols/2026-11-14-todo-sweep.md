---
status: decision
last_verified: 2026-11-14
---

# TODO 全表盤點（11-14）：九組 23 個任務，專案清單、來源索引、判決修正記號、主控花費、計畫版本章、設計走查、引用核對

一句話：這輪把 11 條 do now 與「設計階段與Mockup」的四步驟排成九組計畫共 23 個任務，程式全部做完並提交，十二條 TODO 結案；使用者在 plan gate 交棒離開，station 的四格截圖只拍成兩格，那條 TODO 維持開放。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-14-todo-sweep-index.md` 與同日的九份分組計畫。

## 做了什麼

- 專案清單：登記簿資料夾的 `.fankeel/projects.json` 列出專案名稱與路徑，`task.js start --project` 照清單解析，資料夾以外的專案不再被丟掉；名字對不上時印出最接近的名字。weekly 與 station 在清單存在時讀清單。guide 的 concepts 頁並列兩種起點（record-6、docs-17）。
- 看過的外部來源：`scripts/seen.js find <網址>` 印出分析過它的判決與日期，`seen.js gen` 產生 `docs/90-agent/reference/seen.md`，取代已刪的 `tiktok-sources.md`；27 份判決補上 `sources:`（survey-7）。
- 判決修正：`judge.js record` 把 `sources:` 抄進判決，`--supersedes` 在舊判決蓋上 `superseded_by:`；`why.js` 經 `lib/seen.js` 比對網址，命中被修正的判決時印出修正記號（judge-8）。
- 主控花費：pane 多一列主控，顯示模型、effort 與金額；`spend.js --main` 依模型加 effort 列出已結束任務的主控花費（spend-7）。
- 計畫：表頭要有 `**Planned at:** <sha>`，`ledger.js lint` 缺了就報錯，brief 提醒計畫寫好後被改過的檔；畫面任務用 `**Flows:**` 認領 design 的流程，沒人認領的流程 lint 會列出（plan-4）。
- 設計走查：design 的流程表編號，render-reviewer 逐條走，卡住回 `stuck:`，`ledger.js complete --render` 讀到就拒絕；五個 skill 的大小上限隨之調整（design-17 的四步驟）。
- 引用核對：`scripts/cite-check.js` 讀 reader 的回報，逐條核對 path:line 與引句，20 份真實回報當固定測資；reader 引用附 sha 與逐字引句（reader-1）。安全 lens 結尾一定有 `looked:` 與 `not looked:`（stage-agents-19）。
- 小修：station 與 tune 三處文字框的 Enter 在選字中不送出（station-98）；wait.js 補三項測試（wait-1）；gate 首次通過率逐筆手對，扣掉兩筆非格式退件是 24/30，達標（gate-first-try-rate，見 `docs/90-agent/reports/2026-11-14-gate-first-try-check.md`）。

## 沒做什麼

- station 四格只拍成兩格：任務卡分頁與 docs-flow 拍成；Esc 退出鑽入與 412 寬麵包屑兩格找不到麵包屑元素，分不出是格子定位錯還是真的 bug。「station｜四項沒在瀏覽器看過」維持開放。
- verify 的對手沒跑靜默失敗、註解與安全三個 lens，也沒有逐一核對 ledger 記的 commit；render-reviewer 與逐任務 verifier 沒有派。
- `tests/fixture-start.test.js` 的 port 測試在快速套件中紅過，單獨重跑通過，沒有在舊提交上重現。
- `lib/seen.js` 的 candidates 仍讀已刪的 `tiktok-sources.md`（`tests/seen.test.js` 還測它）。
- `skills/fankeel-ask/SKILL.md` 沒提 `--supersedes`。
- 「land 紀錄｜原狀存檔續跑」照使用者的選擇只開設計任務，不進這輪 build；條目寫下要和平行 session 的鎖問題一起設計。
- 「設計階段與Mockup」驗收的第三點（三個有畫面的任務後缺漏留言降到一半以下）要等之後的任務才量得到，另開一條 watch 條目。

## 過程中的事

- B 組寫了一條新 TODO：session 頁的 key 對不上登記簿資料夾以外的清單專案（station-100）。
- build close 第一次跑快速套件 9 敗，其中 8 項是這輪造成（文件、seen、profile 表格、來源頁等），由一個實作者修好。
- 多組共用 `review-1.txt` 的檔名，G 組的審查檔被別組覆蓋過。
- verify 的 commit 檔第一次把 Co-Authored-By 寫成主旨，被 `commit.js` 拒收，改後提交。
