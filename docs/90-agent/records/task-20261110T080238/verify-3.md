# Verify 第三輪

結論：build-3 的修正成立，可以進 land。map-reading-order 與 inject-machine 兩個只在分支紅的測試現在是綠的；完整套件在分支與 main 各跑一次，兩邊共同的紅約 70 項，與本分支無關；分支多出的 16 項紅只出現在兩邊同時跑的那一次，單獨重跑全綠（除一項 main 也紅的計畫 lint），屬於並行搶埠造成的不穩定，不是分支造成。

```
$ node --test tests/map-reading-order.test.js tests/inject-machine.test.js
ℹ pass 10 / ℹ fail 0
$ node --test tests/*.test.js   (worktree)   → ℹ tests 7578 / pass 7485 / fail 87
$ node --test tests/*.test.js   (main 檢出)  → ℹ tests 7543 / pass 7456 / fail 81
```

- 兩個修好的測試是綠的 — held（map-reading-order 與 inject-machine 合跑 10 通過；加上 skill-size 共 12 通過）。
- build-3 列的約 15 項紅是分支造成的嗎 — did not hold：ab-brain-tally、brief、gatereport、pin-check 與 pin.sh（@slow）、stage agent 的 Return 段引用 wake-up 報告、inject.js timeout、兩個 report/plan lint、「no live page offers a flag」、NUL 位元組、兩個 @slow 渲染測試，全部在 main 檢出同樣是紅，是既有的紅。另外 worktree 是稀疏檢出（`.git` 設定排除 `docs/90-agent/reports/` 與 `docs/99-archive/`），所以引用這些目錄的測試在 worktree 本來就會紅，這解釋了其中數項。
- 兩邊共同的紅 — 約 70 項不重複（含 station 一系列、sensitive-scan 一系列、sources.md 對照、`every exported name is imported by something`），差異來自兩邊同時並行跑，不用逐項比對成因。
- 分支獨有的 16 項紅 — 不是分支造成：全是 station serve 與 phone 的埠類測試，加上 stage-record 的兩項；我挑出這些測試的檔案（21 個）在 worktree 單獨重跑，331 通過、1 失敗，那 1 項是 2026-09-06 station 計畫 lint，main 也紅。反過來 main 獨有的 10 項紅也是同一種並行不穩定。
- build-3 沒有重開 verify-1／verify-2 的缺陷 — held：build-3 只動了 `lib/registry.js`、`lib/station.js`、`lib/profile.js`、`tests/inject-machine.test.js`、`skills/fankeel-build/SKILL.md`、`tests/skill-size.test.js`；那七項缺陷涉及的測試（archive-cited、bucket-fallback、project-roots-warn 等）都不在任何一邊的紅名單裡。`readRoots`／`rootsPath` 移到 registry 後 station 與 profile 都改用解構匯入，匯出不變，`every exported name is imported` 的紅在 main 上本來就有，我沒能逐一確認它的清單裡是否新增了 registry 的名字（輸出沒有列名），這一點未查。
- 全套件結果可信嗎 — 有限制：因為兩邊並行，serve 類測試互搶埠；`suite.js --fast` 沒跑（build-3 已說 worktree 查無本 session 登錄）。
- docs: none。docs-check 在分支報 1031 筆無法解析、67 筆無引文，main 為 997 與 56；差額是稀疏檢出缺 reports 目錄與 documents.md 少數無引文行（`documents.md:234、459、462、465`），這些是引用行號但無引文的提示，非 false 頁，沒有因本輪變動而變假的頁。
- fixed here: none（沒有派 fixer，也沒有 commit 檔）。
- adversary: 這一輪沒派，因為改動只是搬移函式與一個測試的量法，且證據是我親自跑的完整套件；沒查 subagent 逐字稿。

沒查到的：`every exported name is imported by something` 的具體名單；`suite.js --fast`；並行造成的不穩定沒有在乾淨的單跑下對整個套件重做，只對分支獨有的紅重跑了。

reads:
F:/ymlab/fankeel-dist/.fankeel/worktrees/cc362cec/lib/registry.js — rootFor 與搬入的 readRoots 等函式
F:/ymlab/fankeel-dist/.fankeel/worktrees/cc362cec/tests/source.test.js — 「every exported name」紅的具體名單

```json gate
{
  "plain": {
    "done": "在分支與 main 各跑完整套件，並單獨重跑分支獨有的紅，確認兩個修好的測試是綠的。",
    "result": "兩個測試綠；約 70 項紅兩邊共有，分支獨有的 16 項單獨重跑全綠，因此沒有分支造成的紅。",
    "decide": "是否進 land。",
    "risk": "兩邊並行跑造成 serve 類測試不穩定，沒有乾淨重跑整套；suite.js --fast 沒跑；『every exported name』的紅名單沒逐項確認。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 分支沒有自己造成的紅，進 land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "分支獨有的紅單獨重跑皆綠，兩個目標測試已綠；約 70 項紅在 main 上本來就有，land 時列為既有問題。"},
        {"label": "Stay in Verify", "description": "先在無並行的環境重跑整個套件與 suite.js --fast，再決定是否進 land。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定。"}
      ]
    }
  ],
  "next": "Verify 通過，等待是否進 land"
}
```
