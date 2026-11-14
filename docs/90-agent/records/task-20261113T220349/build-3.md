# Build 第三輪：TODO 全表盤點

結論：verify 退回的兩處和使用者加的兩處都做完了，已進 main（範圍 3ffa3168..f4bc48a3）。fast suite 8406 過 4 敗，這 4 敗和上一輪 verify 列的同一組，不是這輪造成；docs-check 只剩 `docs/90-agent/todo/model-3.md:12` 一條，早於本 task。

- hooks/pane.ts — `pkeyOf` 改成讀 `<root>/.fankeel/projects.json`，和 `lib/station.js` 的 `pkeyOf` 一致（清單在 root 外就用絕對路徑，在 root 下但路徑不同名就用 `root/<路徑>`）；`openGateAt` 在沒有 pending 檔時改讀 entry 的 `gateAt`
- hooks/pane-band.ts — 「等你」加上目前 stage 的 now − `gateAt`
- tests/pane.test.js、tests/pane-band.test.js — 清單專案在 root 外、在 root 下但路徑不同名各一條；開著的 gate 算進「等你」
- lib/landlog.js — `entries()` 只把 ENOENT 當空，其他讀檔錯誤丟出並帶 `e.landlog`
- scripts/version.js、scripts/land.js、scripts/record.js — 讀不到 land-log 時印出檔名與錯誤碼、退出碼非零，不升版也不寫更正；其他錯誤保留原本的堆疊
- tests/landlog.test.js、tests/land.test.js、tests/record.test.js — EISDIR 的 log 會丟；version.js 連跑兩次不升版；其他有 code 的錯誤不被冒認成「讀不到 land-log」
- lib/registry.js — `gateLeftOpen`、`GATE_REOPENED`；hooks/carry.js 與 `.claude-plugin/plugin.json` — SessionStart 的 matcher 加 `resume`，resume 時只重問，不做孤兒或交棒提示；hooks/inject.js — 同一檢查放在使用者下一句話，防 resume 沒被送達
- tests/gate-reask.test.js (new)、tests/carry.test.js、docs/90-agent/reference/registry.md:451 — 重問的測試與 matcher 句子
- tests/fixtures/flows/hooks.mmd、docs/02-architecture/pipeline.md — 因 matcher 變了，用生成器重生

done: 4 of 4 項（本輪新增；原計畫帳本維持上一輪的完成數）
docs-check: 1 條早於本 task 留下（`docs/90-agent/todo/model-3.md:12`），0 修
派出：3 個 sonnet implementer（worktree）加 1 個修正輪 implementer，1 個 reviewer。

**verify 抓到、build 的 review 沒抓到的，以及加進 review 的檢查**
- 搜尋範圍：上一輪 t6 查「`root + '/' + project`」只搜 lib 與 scripts，沒搜 hooks，所以 pane 漏掉。這輪 reviewer 被明確要求搜 hooks/、lib/、scripts/ 三處，又找到 `lib/docsearch.js:30` 同類問題（早於本 task，未改，列為後續）。之後 review 一個「改了鍵或路徑的算法」的 diff，要搜整個倉庫（含 hooks/），不只搜改動檔所在目錄。
- catch 沒看 `e.code`：上一輪 landlog 的 `catch { return [] }` 沒人問「哪些錯誤該當空」。之後 review 任何新增或改動的 `catch`，要逐個問：哪些錯誤碼被吞了、吞了之後呼叫端會誤判成什麼。這輪同一個問題又在 land.js 與 record.js 的外層 catch 出現（reviewer 抓到，已改成只認 `e.landlog`）。
- 改 manifest 的 matcher 會讓 flow 快照與架構頁變舊：implementer 單跑自己的測試沒看到，全套 fast suite 才紅兩條，已重生。之後改 `.claude-plugin/plugin.json` 就一併跑 `tests/flows.test.js` 與 `tests/docs-audit-flows.test.js`。

Ruling：reviewer 說 `hooks/pane.ts` 的 `openGateAt` 三處備援是這輪造成的死碼（band 自己讀 `entry.gateAt`，Pane 檔沒有「等你」那一列）。我留著，因為使用者的要求明寫 `hooks/pane.ts:197` 要備援；代價是三處目前沒有測試觀察得到。若 verify 要求刪，一行就能刪。

reviewer 另外指出的 pane `pkeyOf` 兩個差異我沒修：不做 Windows 磁碟代號大小寫折疊（路徑照寫的比對），以及不處理絕對路徑的 `entry.project`（`task.js start` 存的是清單名稱，不是絕對路徑）。reviewer 沒能跑變異（唯讀 hook 擋寫入），所以「換掉就變紅」是讀測試推的，沒有實際變異；我也沒另外變異。

suite 4 敗未變：held-port、`tests/sources-doc.test.js`（Cited by 列，與未提交的 `2026-11-14-plan-gate-stuck` 判決頁有關，未確認）、兩條 `index.html opened from file://`（`FANKEEL_BROWSER` 沒設，未用 Chrome 重跑）。

reads:
hooks/pane.ts — `pkeyOf` 與 `openGateAt`，核對與 lib/station.js 的差異
lib/registry.js — `gateLeftOpen` 的條件
hooks/carry.js — resume 分支
lib/landlog.js — `entries()` 的 ENOENT 判斷與 `e.landlog`
scripts/land.js — 外層 catch 只認 `e.landlog`
scripts/record.js — 同上
tests/gate-reask.test.js — 重問七加五條測試
docs/90-agent/judgements/2026-11-14-plan-gate-stuck.md — 重問與等你的來由

```json gate
{
  "plain": {
    "done": "我派了 3 個 sonnet implementer 做四項修補。之後再派 1 個修正輪，重生 flow 快照並縮小 land.js 與 record.js 的 catch，最後由 1 個 reviewer 審過。",
    "result": "fast suite 8406 過 4 敗，4 敗與上一輪 verify 相同；docs-check 只剩一條早於本 task 的引用。",
    "decide": "是否進 verify 重驗這四項。",
    "risk": "沒有實際變異驗證；兩條 file:// 測試沒用 Chrome 重跑；pane 的 openGateAt 備援目前沒有測試觀察得到。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，第三輪四項修補都完成，進 verify 重驗？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗：pane 鍵、landlog 只吞 ENOENT、重啟重問、等你計入開著的 gate 都已做完並過測試。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build：例如刪掉 openGateAt 備援，或補 pkeyOf 的磁碟代號大小寫，再進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在 build，等你回來再決定是否進 verify；程式與報告都已在 main。"
        }
      ]
    }
  ],
  "next": "暫停在 build：四項修補已進 main，待進 verify 重驗"
}
```
