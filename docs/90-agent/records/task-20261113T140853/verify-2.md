結論：這次變更不能直接進 Land，有兩個缺陷要先回 build 修。第一，設計規格的 `source:` 指向一個未進版控的 judgement，讓 `tests/source.test.js` 變紅，而 build 說這與本變更無關是錯的。第二，`lib/browsers.js` 的 `owners` 把「空清單」當成失敗，會在上層行程都已結束時記下假的 `parentsError`。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 42edf8e4-b5e9-4126-aa00-261719799fb2 --fast
suite: 8259 pass, 2 fail @ 4e07b1f4
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
moved: 12 條（profile.md:79、station.md:247/251、subagents.md:600-911 為本次行號位移；model-3.md:12 為既有）
```

- 8259 過 2 敗，fast suite 為新跑（不是沿用 build 的數字）— held（數字屬實）
- 兩敗「皆非本變更造成」— did not hold。`tests/todo-check.test.js` 的 `survey-7.md` 在 9f12aea6c 之前就已最後更動，確為既有；但 `tests/source.test.js` 把 `docs/90-agent/plans/2026-11-14-browser-recorder-design.md:4` 的 `source:` 列為第一個「沒人讀的路徑」。該檔由本任務的 5ddcfce69 加入，且 `2026-11-13-playwright-alternatives.md` 至今未被 git 追蹤（`git ls-files` 無輸出），所以是本任務造成。另外 audit-13.md、station-98.md 是鄰居的，不屬本任務。
- 取樣器符合設計規格（每 60 秒、子行程、CROWD=40、14 天修剪、不走網路）— held。審查員跑了 browsers、browsers-cli、station-browsers、localdir 四組測試，20 過 0 敗，斷言是真的（station 測試檢查 close 後檔案大小不再增長）。
- 關閉輪修正（c4ae16177..e3aea2a9d）沒有審查員 — 本階段補審了，結果見下列 adversary；render 審查員未派，因為該段 `scripts/station.js` 與 `scripts/browsers.js` 的 diff 只有 stderr 輸出與註解，沒有任何頁面變動。這一點我自己讀 diff 確認，沒有跑 render。
- docs: `docs/01-guide/profile.md:79`、`docs/90-agent/reference/station.md:247`、`:251`、`docs/90-agent/reference/subagents.md:600-911` 的行號引用因本次在 `lib/profile.js` 與 `scripts/station.js` 加行而位移，共 11 條（三個檔，超過 fixer 的兩檔上限，所以不在此修）。內容沒有變假，只有行號要更新。
- fixed here: 無（沒有派 fixer，沒有 commit 檔）
- adversary: 兩點，皆送 build。
  1. 設計規格 `docs/90-agent/plans/2026-11-14-browser-recorder-design.md:4` 的 `source:` 要刪掉或改成文字，或讓該 judgement 進版控，否則 `tests/source.test.js` 持續紅（我已自行讀該行並對照 suite 結果，確認屬實）。
  2. `lib/browsers.js:122-129` 的 `owners`：`Get-CimInstance -Filter` 在所有上層 pid 都已結束時，會以結束碼 0 回空輸出，`!r.stdout.trim()` 卻走 `fail('powershell exited 0')`，造成假的 `parentsError`，表格印出「parent listing failed」。修法是空輸出且 status 為 0 時直接回 `[]`，不呼叫 `fail`（我開檔讀過該行，確認屬實）。
  另有一點低風險：`scripts/station.js:1511-1530` 的 `close()` 不會殺掉進行中的取樣子行程，它會自行結束且只附加一筆紀錄，故不要求修。
  這一輪沒有再派 opus 確認員，因為兩點我都已自己開檔核對，沒有靠審查員一句話。
  沒檢查到：其他 `tests/station-*.test.js`（48 個呼叫者）我沒有逐一跑，只有 suite 全部通過這一層證據。

reads:
lib/browsers.js — owners 在 122-129 行，空清單不該算失敗
docs/90-agent/plans/2026-11-14-browser-recorder-design.md — 第 4 行 source: 要處理
tests/source.test.js — 228 行附近，看它怎麼判「沒人讀的路徑」
tests/browsers.test.js — 要補一個「上層都已結束」的測試

```json gate
{
  "plain": {
    "done": "我重跑 fast suite 與 docs-check，並派一位審查員讀整段範圍，再自己開檔核對它提出的兩點。",
    "result": "fast suite 8259 過 2 敗。其中 source.test.js 的敗是本任務的設計規格 source: 造成，另外 browsers.js 的 owners 會誤記 parentsError。",
    "decide": "要不要把這兩個缺陷退回 build 修，修完再驗證。",
    "risk": "我沒有跑 render 審查員，因為 diff 只有 stderr 與註解；48 個 station 呼叫者的測試只靠 suite 整體通過。11 條 docs 行號位移還沒更新。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 背景瀏覽器紀錄器有兩個缺陷，source.test.js 變紅與 owners 誤報，要退回 build 嗎？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "退回 build：刪或改設計規格 source:，讓 owners 在空輸出時回 []，補測試，並更新 11 條 docs 行號引用，修完再驗證。"},
        {"label": "Stay in Verify", "description": "留在驗證：先決定 judgement 檔要不要進版控，再回頭處理 source: 那一點。"},
        {"label": "Go to Land", "description": "直接進 Land：suite 仍有 source.test.js 一個紅燈與 owners 的誤報，land 會被紅燈擋下，不建議。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定。"}
      ]
    }
  ],
  "next": "Verify 發現兩個缺陷，等你決定退回 build 修或先處理 judgement 檔。"
}
```
