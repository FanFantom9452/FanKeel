# Verify 報告 · gate 圖真實測試四問題

結論：這條分支有一個真的失敗要退回 build 修：`design.md` 檔頭的 `upstream:` 欄位寫了 repo 路徑，讓 `source` 測試變紅。其餘 4 個紅測試不是這條分支造成的。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 960fee83-c9aa-4f7f-882d-da21686deba5 --fast
{"sha":"db99b2fa9...","pass":8019,"fail":5,"ok":false}  (suite.json)
```

```
$ cd station-ui && npx vitest run src/components/GatePage.test.tsx   (node_modules 用接點指向主工作樹的，跑完已移除)
 Test Files  1 passed (1)
      Tests  60 passed (60)
```

```
$ node --test tests/source.test.js
'docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md — upstream: docs/90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md'
```

- 快速測試 5 個失敗都不在這條分支的 diff — **有一個不成立**。`enforcement-handover`（頁面 `last_verified` 日期）、`tmp`、`skill-size` 的 `fankeel-ask`、`sources-doc` 的檔案都不在 diff，成立。`source` 有兩個失敗：舊的 `scripts/why.js` 那個與分支無關，新的一個來自這條分支加入的 `docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md:5`（`upstream:` 寫了路徑）— 不成立，→ build。
- `GatePage.test.tsx` 新測試 — held，60 個全過（build 沒跑到的缺口已補）。
- `AskUserQuestion` 是否接受 `short` — 沒有直接查證。`lib/handoff.js:824-835` 的 `gateMatches` 兩邊都忽略 `short`，主機丟掉它也對得上；但 `lib/stages.js:672` 的規則句「AskUserQuestion may leave `short` out」仍是沒驗證過的說法。
- 渲染：render reviewer 回 `disposition: fix`、`quality: polish`。fixture 沒有名為 `gate` 的板子，三條流程 F1、F2、F3 都是 `stuck:`（看不到 11 組總覽、流程菱形、build 分區），所以 717px 與菱形 20 字上限在頁面上沒被看過，只靠單元測試（`gateboard`、`gate-short`、`chartroom-wrap` 共 29 個過）。→ build 補一個帶 `gate.board` 的 fixture 再拍。
- 對手另提：`lib/board.js` 的 `mermaidSvg` 載入 pele 失敗只寫 `pele.lastError`，沒人讀，會靜默退回舊排版（`lib/board.js:139`，是設計的退路，但沒有痕跡）；四個設計問題的新測試沒有在 base 上觀察到紅（只讀了測試，推論會紅）。
- docs: 沒有因這次改動變假的頁面；docs-check 只列舊的 bare-code／gone 項目，都不在這條分支。
- fixed here: 無（沒有 docs-only 修正）
- adversary: 「5 個紅測試都不在 diff」被打破（`design.md:5`）→ build；`lib/stages.js:672` 的 `short` 說法未驗證；pele 失敗無痕 → build（可選）。我已自己開 `design.md:5`、`lib/board.js:139`、`lib/stages.js:672` 確認，沒另派確認者。
- 沒查到：對手沒跑舊 base 看新測試是否變紅；render 沒跑 `--stress`、mockup 比對。

reads:
docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md — 第 5 行 upstream 欄位要改
lib/board.js — mermaidSvg 的 catch（約 139 行）
lib/stages.js — 672 行 GATE_SHORT_RULE 的說法
tests/source.test.js — 重跑看是否只剩舊失敗
station-ui/src/components/GatePage.tsx — 555 行的 gate 板子優先

```json gate
{
  "plain": {
    "done": "我跑了快速測試（8019 過、5 失敗）、GatePage 的 60 個測試（全過）、docs-check，並派了 1 個對手與 1 個 render reviewer。",
    "result": "有 1 個失敗是這條分支造成的：design.md 檔頭 upstream 欄位寫了路徑，讓 source 測試變紅；另外 4 個紅測試與分支無關。",
    "decide": "你要決定退回 build 修 design.md 並補 gate 板子的渲染 fixture，還是照現況進 audit。",
    "risk": "頁面上沒有人看過新的 gate 板子（fixture 沒有，render 回 fix），717px 與菱形 20 字只靠單元測試；short 欄位被 AskUserQuestion 接受與否沒查證。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : gate 圖真實測試四問題，有一個真失敗與渲染缺口，要退回 build 嗎？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "改掉 design.md 第 5 行的 upstream 欄位讓 source 測試轉綠，並補一個帶 gate.board 的 fixture 重拍；之後再回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，我再補查 base 上新測試是否變紅，不改程式。"
        },
        {
          "label": "Go to Audit",
          "description": "不修，直接進 audit；source 測試帶著 1 個新失敗、gate 板子沒在頁面上看過。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，之後回來決定是否退回 build。"
        }
      ]
    }
  ],
  "next": "verify 完成，回來決定退回 build 或進 audit"
}
```
