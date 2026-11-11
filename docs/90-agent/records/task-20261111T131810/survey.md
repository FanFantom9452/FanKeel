fankeel map — .fankeel/map.md: 2154 markdown files, 6 planned not built, 519 retired, 514 undeclared (HEAD 67490bd10)

fankeel survey — 3945 files, terms: intercept, preanswer, awayAnswers, setStopped, queued; source: git; skipped: 1 over the size cap, 1535 with no pattern for their extension (設定檔與 yml，與本題無關，只報數)

結論：這站沒有再派 reader，因為判官（fankeel-judge）已讀完全部路徑並寫成 `docs/90-agent/judgements/2026-11-11-intercept-ledger-flow.md`，使用者對兩題都照它的 pick 回答。我只重開它的關鍵行逐一核對，行號全部相符。攔截全表（796KB、2378 行）已從系統暫存檔複製到 `.fankeel/build/ask/1-intercept-ledger-flow-table.md`，判官要求記的九條事實已用 context.js 寫入 context.md。

- hooks/guard.js:220 — `away = Boolean(stop) && Number.isFinite(mine.leavingAt)`，只有 `leavingAt` 有值才 deny 並排隊，否則 ask 等人；沒有「人在但沒盯著」的狀態。
- hooks/gate.js:190 — `preanswerFor` 只答單題且是站關卡（`isGate`／`backGate`），站內題與 hands 題永遠不被預答。
- lib/stages.js:642 — 預答是 plan 關卡核可後的另一題（header `預答`）；643 寫站內題 never pre-answered。
- scripts/task.js:927 — `cmdStage` 只驗站名有效與在路線上，不擋錯序換站（gate-29 的缺口）。
- lib/hook.js:84 — `refuse()` 是 deny 的共同出口，攔截日誌可掛在這裡，guard 另在 hooks/guard.js:224 等處直接寫 stdout。
- docs/03-decisions/2026-10-19-no-unattended-gate.md:2 — status 仍是 decision，「離開時 gate 仍要問人」已被 11-05 away 推翻，需補狀態並新開一頁交棒決定。
- 判官數據：修正後 282 次攔截、88 次誤攔；硬停詢問 40 次中 31 次誤攔；127 次詢問全被核准、0 次拒絕；預答後仍有 55 題等人。

planned, not built: 6 頁 design-intent（map.md 列出，與本題無關）
not found: 無（`intercept` 沒有程式宣告，攔截日誌 `lib/intercepts.js` 尚不存在，這就是要建的東西）
unknown: 判官 §8 的未驗證點——mod 執行期是否載入、lib/render.js 的關卡標籤文字（交棒選項的實際出處）、11-09 是哪條路徑進入 away、verify 的 `Back to Build (Recommended)` 洞是否已修、已消失的 ad5edafe session 引用行無法複核。這些留給 design 站讀。
skipped: 1535 個無宣告樣式的檔案（設定、yml、md 以外）與 1 個超大檔，皆與 hooks／lib 無關，不開；判官自述 120 個 fankeel session 的 transcript 已被釋出刪除，無法補讀。
users: none — 無前端（本題只動 hooks、lib、scripts 與規則頁）
considerations: stops=none; away=y; neighbours=none
class: architectural — 要改 gate／guard／stop 的共用出口、task.js 換站順序與 registry 欄位（`handoverAt`），別的 hook 與 skill 都依賴這些介面；目標改寫成結果：「離開後的自動工作流不再被誤攔，且 plan 關卡之後的順序與作答由程式強制」。
route: fankeel — route: survey → design → plan → build → verify → land（audit 略過，本題沒有要整理的檔案樹）

三件事依序做：先攔截日誌（`lib/intercepts.js`，每次 deny／ask／block 記一行），再修判官列的 11 種誤判樣式，最後是 plan 關卡交棒（選項一改為之後全部走 Recommended、hands 題取「晚點做」並排進收工清單、不可逆動作不分在場一律排隊、`cmdStage` 擋錯序）。對應 TODO「離開後自動工作流不被誤攔截」（away-9）與「預答與 gate 要程式強制」（gate-29）。

reads:
docs/90-agent/judgements/2026-11-11-intercept-ledger-flow.md — Summary §7 的改動清單與可失敗測試、§3 的 11 種誤判、§8 未驗證點
.fankeel/build/ask/1-intercept-ledger-flow-table.md — 攔截全表（已複製），要驗誤判樣式時 grep 它
hooks/guard.js — 220-224 的 away／ask 分支與硬停輸出
hooks/gate.js — 190-211 的 preanswerFor，交棒後站內題代答要改這裡
lib/stages.js — 642-647 的預答題文字與站內題規則
lib/render.js — 判官沒讀的關卡標籤，交棒選項文字出處
scripts/task.js — 927 的 cmdStage，加錯序拒絕
docs/90-agent/todo/gate-29.md — 完成條件與規則頁要求

```json gate
{
  "plain": {
    "done": "我核對了判官報告的關鍵程式行，把攔截全表複製到 .fankeel/build/ask，並把九條事實寫進 context.md。沒有另外派 reader。",
    "result": "這件事屬於 architectural，要做三件事：每次攔截記一行的日誌、修剩下 11 種誤判、plan 關卡交棒並由程式強制換站順序；使用者對判官兩題都選了建議做法。",
    "decide": "是否照這個分類與三件事的順序進入 design。",
    "risk": "mod 是否在執行期載入、lib/render.js 的關卡標籤、verify 的 Back to Build 洞是否已修，這三點沒人驗證過，design 要先讀；120 個舊 session 的 transcript 已消失，攔截數字是下限。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 離開後工作流強化：攔截盤點與預答規則，用 architectural 分類、三件事依序做可以嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 分類，design 依日誌、誤判、交棒三件事設計；你已選的做法（站內題取 Recommended、不可逆動作排進收工清單）當前提。"
        },
        {
          "label": "Stay in Survey",
          "description": "分類或三件事的順序要改（例如只做誤判修正、先不做交棒），先在 survey 再談，不進 design。"
        },
        {
          "label": "暫停 Survey",
          "description": "先停在這裡，之後再回來；目前報告與攔截全表都已存檔，不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Survey 完成，等你同意 architectural 分類後進 Design，三件事依序設計。"
}
```
