# verify — Pane TODO 列表 hover 漂移（範圍 955fc6372..HEAD）

結論：有一條沒過，要回 build：新檔 `hooks/pane-steps.ts` 讓 `claude plugin validate . --strict` 失敗。其餘都過。

```
$ node --test tests/pane*.test.js
ℹ tests 526 / ℹ pass 525 / ℹ fail 0   (一個為 skip，非失敗)
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 7f59036c-1a93-418c-8b0e-28e5093e81e9 --fast
suite: no active entry for 7f59036c-… under …\intelligent-lichterman-33e12f
```

這個 session 沒登記 suite 項目，--fast 跑不起來；先前它只記到 "2 pass"（不是整個 suite）。所以測試證據是上面的 pane 測試 526 個，不是整個 tests/。

```
$ claude plugin validate . --strict
⚠ Found 3 warnings: hooks/pane-steps.ts line 40 col 24 / line 44 col 85 / line 45 col 71: TS2532 Object is possibly 'undefined'.
✘ Validation failed (--strict treats warnings as errors)
```

三個警告都只在新檔 `hooks/pane-steps.ts`，對應的程式是 `list[at].status = …`、`list[n - 1].status = …`、`list[input.start - 1].status = …`（陣列索引可能是 undefined）。其他檔沒有警告，所以這是這次改動帶進來的，不是舊的。

```
$ tsc --noEmit --ignoreConfig --strict … hooks/pane*.ts   （這個 worktree 與 955fc6372~1 各跑一次）
pane.ts 50 → 56 個錯；pane-tabs.ts 2 → 2；pane-svg.ts 2 → 2；pane-status.ts 0 → 0
新增的 6 個全是 TS2304 "Cannot find name 'h'"
```

編輯器的 implicit-any（TS7006，共 33 個）改動前就有，同樣的 33 個在 955fc6372~1 就在。原因是 `claude-code` 型別模組找不到（`hooks/pane.ts:1` 報 TS2307），所以 `$`、`on` 等參數沒有型別。這次新增的 6 個 `h` 錯誤同源：`h` 是那個模組提供的全域。所以：implicit-any 只是缺型別模組，不是程式寫錯。pane.ts 的 TS2322/TS2345/TS18048（約 671–706 行）與 pane-svg.ts:890 的 TS2783 改動前也在，這次沒變多。真正會被驗證器抓到的是上面 pane-steps.ts 那 3 條。

- 用詞改成新字串（11 個測試檔斷言） — held（526 個中 525 過、0 失敗）
- probe 尺規、本站步驟、分組說明行有畫出來 — held（render reviewer `disposition: ship`、`quality: ship`，見 scratch/render-ship.md；它自己註明沒拍 base、沒跑 mockup-match）
- `claude plugin validate . --strict` 乾淨（docs/01-guide/development.md:15 的三道指令之一） — did not hold，pane-steps.ts 三處 → build
- hover 漂移真的修好 — 不在這站證明：build 沒修漂移，等使用者在桌面版量（pane-40）。桌面量測是使用者的，不當證據，也不等它。
- `$.session.messages()` 在桌面版帶不帶 update_plan — 沒驗；讀不到時顯示「這個 session 讀不到步驟清單」。
- docs: `docs/01-guide/profile.md` build 已修；`docs-check` 另有 `moved:` 發現（`docs/02-architecture/users.md:34,35` 指到 `hooks/pane-status.ts:1223`、`hooks/pane-svg.ts:1278`、`:1344`，是這次移動行號造成）。build 報告說 users.md 的發現早於改動；我只確認這三行現在對不到字串，沒比對基準。屬 docs/，可在 build 順手改。`docs/03-decisions/2026-11-25-pane-todo-tab.md` 仍寫舊詞，是寫完不改的決策頁，維持 Ruling。
- fixed here: none，沒派 fixer，沒有 commit 檔。
- adversary: 沒派。我自己交叉檢查了證據（pane 測試、validate、兩次 tsc），已有一條確定的回 build 項目；沒有再多派 reviewer。沒做：lenses.js、blocks.js、mockup-match、整個 tests/ 全跑。

reads:
hooks/pane-steps.ts — 第 40、44、45 行要補索引檢查
.fankeel/build/task-20261129T022603/scratch/tsc.txt — 現在的 strict tsc 輸出
.fankeel/build/task-20261129T022603/scratch/tsc-base.txt — 改動前同一指令的輸出
docs/02-architecture/users.md — 第 34、35 行的行號參照
docs/90-agent/todo/pane-40.md — 使用者的桌面量測

```json gate
{
  "plain": {
    "done": "做了什麼：我跑了 pane 測試、plugin validate --strict 和改動前後各一次 strict tsc。",
    "result": "結果：pane 測試 525 過 0 敗，但 plugin validate --strict 失敗，三個警告都在新檔 hooks/pane-steps.ts。",
    "decide": "要你決定：先回 build 補 pane-steps.ts 的三處索引檢查，還是不管它直接進 land。",
    "risk": "還沒驗：桌面版量格高（你的）、update_plan 讀不讀得到、整個 tests/、沒派獨立 adversary。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : Pane TODO 列表 hover 漂移，validate --strict 失敗，怎麼走？",
      "short": "strict 失敗",
      "multiSelect": false,
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 補 pane-steps.ts 第 40、44、45 行的索引檢查，再跑 validate --strict 到乾淨；其餘測試都過。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補跑整個 tests/ 或派 adversary 再查，不改程式。"
        },
        {
          "label": "Go to Land — 不補直接進",
          "description": "validate --strict 會是紅的，三條新警告來自這次改動；development.md 列的檢查之後會失敗。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在 verify 等你決定；桌面量測 pane-40 仍是你的。"
        }
      ]
    }
  ],
  "next": "verify 發現 pane-steps.ts 的 validate --strict 三個警告，等回 build 修；桌面量測 pane-40 是使用者的"
}
```
