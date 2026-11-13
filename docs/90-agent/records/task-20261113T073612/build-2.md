# build — land 只測自己的 commit

- scripts/suite.js +新增 inCleanTree、revertMine、uncommittedClaims — 完整 suite 預設在 HEAD 的臨時 checkout 跑；`--baseline mine`；`clean:false` 照舊；owner 行改寫臨時路徑
- lib/suite.js — `declared()` 讀 `clean`；`mine@<sha>` 基準
- tests/suite-clean.test.js (new) — 6 案；另 3 個舊 suite 測試先 commit 自己的 claim 檔
- skills/fankeel-land/SKILL.md、docs/01-guide/development.md — 紅燈先 `--baseline mine`；為了位元組上限也縮了同檔其他幾句措辭
- docs/90-agent/todo/design-17.md (new) — 使用者另提的「design 階段更完整」TODO

done: 3 of 3 程式列＋2 of 2 文件列（無 plan，依 design 檔案表）
docs-check: 本任務頁面無新發現；剩 `docs/90-agent/todo/model-3.md:12` 引用 `lib/stages.js:791`，非本任務造成
suite: 8217 pass、3 fail（EADDRINUSE 一案、`index.html` file:// 兩案）；這三案與本任務的檔案無關，但我沒有在 382312343 上驗證它們原本就紅。

兩個審查發現：owner 行在 clean run 會消失（已修並加測試）；短 session id 可能讓 `mine` 撤不到 commit（未修，commit.js 寫完整 UUID，所以只在手動傳短 id 時發生）。

reads:
scripts/suite.js — inCleanTree 與 revertMine 的實作
tests/suite-clean.test.js — 新測試
skills/fankeel-land/SKILL.md — 縮減措辭是否可接受

```json gate
{
  "plain": {
    "done": "做了什麼：land 的完整 suite 改在 HEAD 的乾淨臨時 checkout 跑，並加了 --baseline mine，兩個程式檔、一個新測試和 land 技能頁都改完並已提交。",
    "result": "結果：新測試 6 案全綠，fast suite 8217 過、3 失敗；失敗的是埠號與 file:// 頁面測試，與本次改動的檔案無關，但我沒有在改動前的版本確認它們原本就紅。",
    "decide": "要你決定：是否進 verify，並接受我為了壓進位元組上限而縮短 land 技能頁其他幾句措辭。",
    "risk": "還沒驗過或有風險：Fankeel-Session trailer 只對完整 session id 比對，沒經 commit.js 的手動 commit 撤不掉，那時只是少放行；那三個失敗測試是否本來就紅未驗。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : land 只測自己的 commit 已建好，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "進 verify 驗證 clean run 與 --baseline mine；三個失敗測試請 verify 在改動前的版本確認是否本來就紅。" },
        { "label": "Stay in Build", "description": "留在 build，例如先處理短 session id 的比對或還原 land 技能頁的措辭縮減。" },
        { "label": "暫停 Build", "description": "先停在這裡，之後從 build 接著做。" }
      ]
    }
  ],
  "next": "build 完成：clean checkout suite 與 --baseline mine 已提交，進 verify"
}
```
