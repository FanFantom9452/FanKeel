> fankeel map — 3814 markdown files, 62 planned, not built, 963 retired, 1305 undeclared; HEAD 7b1bdf88b

> fankeel survey — 4741 files, matching: precedents, volume, situation, researcher
> source: git
> skipped: 3 over the size cap, 1699 with no pattern for their extension
> files whose name matches: agents/fankeel-researcher.md, lib/situation.js, tests/situation-volume.test.js 等 7 個；`precedents` 在 skills/ lib/ hooks/ scripts/ 零筆

- lib/situation.js:125-140 — `entryProblem` 依序查 `mockup:`、`none`、`volumeProblem`、草圖；新檢查接在 volume 之後、只在 `mockup.kind === 'sketches'` 時要求。
- lib/situation.js:87-120 — `VOLUME` 正則、`VOLUME_RULE`、`volumeProblem` 是要照抄的寫法。
- hooks/guard.js:496-502 — guard 只呼叫 `situationProblem` 與 `entryProblem`，所以 guard 不用改。
- skills/fankeel-design/direction.md:54-60 — 「只改既有區塊」把 `直接畫一張`（`mockup: one`）排第一，所以只查 sketches 就等於豁免 refine。例外：使用者在 refine 時仍選 `先看四個方向`，目前沒有一行機器讀得到的改動種類。
- skills/fankeel-design/direction.md:68-78 — Volume 段落格式；:112-126 四張草圖的規則，要加「至少兩張註明借自哪個、至少一張刻意不借」。
- skills/fankeel-design/SKILL.md:86 — researcher 現在只查平台與函式庫。
- agents/fankeel-researcher.md:30-32 — 已經只算打開過的頁面，所以「連結要真的打開過」不用改 agent。
- docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:203-207 — ② 的規格與兩支先紅後綠測試；:84 寫翻案條件：①（任務卡上的設計重來次數）若顯示每任務不到 1 次，② 就不做。lib/taskcard.js 沒有重來次數，① 還沒做。
- docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md:195-196 — 加嚴的第 1、2 項，與使用者給的內容一致。
- docs/01-guide/design.md:84-108 — 流程圖與步驟表要多一步「查先例」。

- modules: hooks/guard.js — not touched — 只轉呼叫 entryProblem
- modules: agents/fankeel-mockup.md — not touched — 草圖提示的格式不變，除非 design 決定要查草圖借自哪個先例
- modules: docs/01-guide/design.md — touched — 流程圖與步驟表加一步
- modules: skills/fankeel-design/SKILL.md — not touched — 只剩 55 bytes 空間，判決說只動步驟檔
- modules: skills/fankeel-design/design-guide.md — not touched — 只提 direction.md 的 Sketch reading
- modules: skills/fankeel-design/rules/a11y.md — not touched — 只提 Sketch reading
- modules: skills/fankeel-design/rules/data-extremes.md — not touched — 只提 Sketch reading
- modules: skills/fankeel-design/rules/motion.md — not touched — 只提 Sketch reading
- modules: skills/fankeel-design/rules/universal.md — not touched — 只提 Sketch reading
- modules: agents/fankeel-implementer.md — not touched — 沒有提到 situation.js、direction.md 或 researcher
- modules: agents/fankeel-reader.md — not touched — 沒有提到這三個檔
- modules: agents/fankeel-render-reviewer.md — not touched — 只讀 Situation 的 Q 行，不讀先例
- modules: agents/fankeel-verifier.md — not touched — 沒有提到這三個檔
- modules: docs/01-guide/troubleshooting.md — not touched — 沒有提到這三個檔
- modules: skills/fankeel-ask/SKILL.md — not touched — 沒有提到這三個檔
- modules: skills/fankeel-design/mockup.md — not touched — 管的是完整一張，不管方向草圖

planned, not built: none（這一區沒有 design-intent 頁）
not found: precedents、先例（只在無關處出現）
unknown: refine 卻選了四張草圖時要不要 `precedents:`；guard 要不要也查草圖提示有寫借自哪個先例（交給 design）
skipped: 1699 個無樣式檔是 json 與 jsonl 證據檔，與本題無關；3 個超過大小上限的檔不在本題範圍
users: none — 這個任務不改畫面，只改流程與檢查
scale: none — no screen
considerations: stops=none; away=n; neighbours=hooks/guard.js
branch: main，另一個 session（TODO 全表盤點）共用這個 checkout
class: bounded — 「畫方向草圖前一定先看過三個同類產品」；只改 lib/situation.js、direction.md、使用者指南與一支測試
route: unchanged

reads:
lib/situation.js — 87-140 的 volume 寫法與 entryProblem 順序
skills/fankeel-design/direction.md — 54-60 改動種類表、68-78 Volume 段、112-126 四張草圖
docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md — 203-209 ② 規格與失敗標準
docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md — 195-196 加嚴規則
tests/situation-volume.test.js — 測試寫法
docs/01-guide/design.md — 84-108 要多一步

```json gate
{
  "plain": {
    "done": "我確認了控制端找到的位置，也查了判決原文與九個相鄰檔。",
    "result": "這個任務是 bounded：要改 lib/situation.js、direction.md、使用者指南，再加一支測試；guard 不用改。",
    "decide": "你要決定是否照 bounded 進 design，兩個細節留給 design 處理。",
    "risk": "11-25 判決說 ① 的重來次數不到 1 次就不做 ②，可是 ① 還沒做，所以失敗標準沒有基準可比；main 也有另一個 session 在用。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 同類產品先例，照 bounded 進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：改 entryProblem、direction.md 和使用者指南，加一支測試。refine 例外與草圖提示要不要檢查，留給 design 決定。"
        },
        {
          "label": "Stay in Survey",
          "description": "先把 ①（任務卡上的設計重來次數）做出來，再回頭判斷 ② 要不要做。11-25 判決說重來不到 1 次就不做 ②，現在沒有這個數字。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，報告留在這個檔案，之後再接著做。"
        }
      ]
    }
  ],
  "next": "回來後從 survey 的報告接著進 design，先決定 refine 例外與草圖提示要不要檢查。"
}
```
