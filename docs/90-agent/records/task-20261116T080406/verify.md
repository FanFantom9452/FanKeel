# Verify：交棒任務在 profile 下自己走完 land

結論：build 的主張都成立，沒有退回 build 的項目。重跑的 fast suite 剩 5 條紅，其中 4 條在 BASE（5f8b4397f）上同樣紅，第 5 條是環境造成，不是這次改動。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 192385dd-... --fast --root F:/ymlab/fankeel --tree <worktree>
suite: 8888 pass, 5 fail @ 7b29d082 — workers: 31

$ node .../suite.js --baseline 5f8b4397f --command "node --test tests/{land-clean-procs,land,agents,sources-doc,todo-check,source}.test.js"
suite: baseline 147 pass, 4 fail @ 5f8b4397 — red at base: no frontmatter key nothing reads carries a repository path; every top-level report has exactly one row in docs/sources.md ...; every docs/ page that cites a sources.md report ...; this project's own TODO.md is an index

$ node --test tests/land-baseline.test.js
ℹ pass 3  ℹ fail 0   (2793 同名測試 "a recorded land removes the task's scratch directory" 在乾淨環境全過)
```

- fast suite 的 5 條紅逐條對 BASE — 4 條（5102、5104、5105、8319）在 BASE 同樣紅，所以不是這次造成；2793（`tests/land.test.js:243`）在我這邊穩定紅，輸出多一行 `left 44156 ... node.exe`，是有 node 行程的命令列含這個 worktree 路徑；BASE 的乾淨 worktree 上它是綠的。held（2793 屬環境，因為 `scripts/land.js:72` 印 `left` 的程式沒被改動）
- 三份判決 Summary 的「今天會失敗的測試」現在都過、「必須保持綠的對照」仍綠 — 每條都對到 tests/ 裡的測試（`tests/guard-preanswer.test.js:312-345`、`tests/guard-split.test.js`、`tests/land-release.test.js`、`tests/land-skill-handover.test.js`、`tests/wrap-up-spoke.test.js` 等），且都在 8888 過之內。held。land-stall 的 A、B 兩案因判決選 C 而沒寫，屬預期
- 決定頁 `docs/03-decisions/2026-11-16-handover-profile-order.md:8` 記了 人當下的話 > profile > 交棒預答 > hook 預設，`tests/decision-handover-order.test.js` 釘住。held
- 與判決有一處不同：判決建議用 `suite.js --tree <main>` 留紀錄，實作改成 `land.js release` 寫 land-log 的 `test` 行，決定頁已寫明理由。held
- docs: none 是這次造成的。`docs-check` 的 moved 與 bare-code 項目（`docs/90-agent/reference/subagents.md` 一批、`2026-10-02-worktree-habit.md` 的 sha）指向本次沒碰的行號；未逐條對 BASE 比對，這點沒查
- fixed here: none, 沒有寫 commit 檔
- adversary: nothing（一位 sonnet 審查員，未駁倒任何一列；安全面 0 項；已檢查 `LAND_MERGE` 與自清 regex 有錨定、`PROFILE_KEY` 多認 `land.integration` 與 `land.push`、profile 讀不到時沿用凍結規則）

沒做到的：`tests/skill-size.test.js` 的 `fankeel` 上限在合併 main 後會紅，屬 land 要改的 39500，這裡沒動；render 測試因 `FANKEEL_BROWSER` 指到 Chrome 才跑，環境與正式不一定相同；`@slow` 測試不在 fast 內，只跑了其中 `tests/land-baseline.test.js` 與 land.test.js 的一部分。

reads:
- docs/90-agent/judgements/2026-11-16-handover-land-stall.md — 合併 main 與落地時的順序與 skill-size 上限
- docs/03-decisions/2026-11-16-handover-profile-order.md — 落地要遵守的順序與兩個例外
- .fankeel/build/task-20261116T080406/suite.json — BASE 比對紀錄（4 條既有紅）
- .fankeel/build/task-20261116T080406/build.md — 落地時要留意的 skill-size 39500

```json gate
{
  "plain": {
    "done": "重跑 fast suite 並把紅燈逐條對 BASE，檢查三份判決的測試與對照、決定頁順序，再派一位審查員挑錯。",
    "result": "8888 過、5 敗：4 條在 BASE 同樣紅，1 條因 worktree 內有 node 行程而紅，與這次改動無關；審查員沒有駁倒任何一列。",
    "decide": "是否進 Audit。",
    "risk": "docs-check 的 moved 項目沒有逐條對 BASE 比對；@slow 測試只跑了部分；land 合併 main 後 skill-size 的 fankeel 上限要改成 39500。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 交棒任務在 profile 下自己走完 land，是否進 Audit？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "進 Audit：5 條紅已確認 4 條 BASE 就紅、1 條是環境造成，三份判決的測試與決定頁順序都成立，審查員無異議。"},
        {"label": "Stay in Verify", "description": "留在 Verify：要再把 docs-check 的 moved 項目逐條對 BASE，或把 @slow 測試整批跑完，才往下走。"},
        {"label": "暫停", "description": "暫停：不進下一步，之後再回來決定。"}
      ]
    }
  ],
  "next": "Verify 完成，等你決定是否進 Audit。"
}
```
