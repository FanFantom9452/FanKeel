# 第二輪 build 報告：handoff-upstream（TODO handoff-5）

結論：verify 退回的四項都改了，快速 suite 7519 過、0 敗（上一輪 7511，多出的 8 個是這輪新測試）。冷讀重跑這次抓到 33 筆 MISSING，不再是 0。

- scripts/task.js +16/-2 — design 離開時讀回覆檔並重跑 `tally`：回覆沒有任何判定行（OK／MISSING／CHANGED／clean）、`upstream:` 行的數字與重算不符、或引用的行不在上游，都擋下；不要求 0 MISSING。只有使用者原話、沒有判決的 TODO 也照樣擋（與 skill 第 303 行一致）。
- tests/task-upstream.test.js +51 — 空回覆、數字不符、壞引用、純 OK 行放行、words-only 的 design 與 verify 都有案例。
- lib/upstream.js +7/-3 — `brief` 改成每條上游回一行 `OK:`／`MISSING:`／`CHANGED:`，拿掉可以只回 `clean` 的捷徑，並點名小細節（確切標籤、「不要」、數字、每個選項各算一條）都算。
- tests/upstream.test.js +14/-1 — 釘住新 brief 的要求，以及 `tally` 忽略 OK 行。
- docs/02-architecture/layout.md +2 — 補 `scripts/upstream.js`、`lib/upstream.js` 兩列。

## 為什麼原本冷讀回 0

原 brief 有「全都沒問題只回 `clean`」的出口，又只要求「逐條列出」卻不要求把逐條的結果寫進回覆，reader 不用交出列舉就能草率回答；原冷讀 prompt 則明講「要窮盡、小細節也算（確切標籤、不要、改變行為的理由）」。現在每條上游都要回一行，沒有一行答案可用。我沒有把「一題多選」寫進 brief，免得洩漏答案。

## 冷讀重跑（只跑一次）

reader（sonnet）回覆：33 MISSING、0 CHANGED。其中含 108:140-143 不用多選的四個理由與 108:75 的 would flip 條件（原本漏掉的「一題多選」那一塊現在抓到了）。並列：原冷讀 21 MISSING／7 CHANGED（handoff-5 記 16／7）；上一輪重跑 0／1、0／3；本輪 33／0。差異：這次 reader 不回 CHANGED，因為它把「寫了但走樣」多半歸為 MISSING；MISSING 數量更高是因為 brief 要求逐條，理由段落也各算一條。限制：這份回覆我沒存檔跑 `tally`，33 是我手數的，bad cite 沒驗；reader 只讀兩份判決與草稿，沒開判決引用的原始碼。

## 其他

- 新測試的 red-when：實作者回報兩個 brief／tally 測試做過 mutation 變紅；`task-upstream` 的純 OK 行測試（拿掉 `OK:` 判定）只是推理，沒實際變紅過；其餘 task.js 測試的 mutation 實作者回報只留下 placeholder，我只確認測試全過，沒逐個重做。
- 沒碰 lib/stages.js、hooks/gate.js、lib/stagegate.js、enforcement.md。

done: 無 plan 台帳，四項 fix 全做（4 of 4）
docs-check: clean（layout.md 無新 finding）
task-check: none
listed: none

reads:
scripts/task.js — 第 1105-1130 行，design 的回覆重算
lib/upstream.js — `brief` 與 `tally`
tests/task-upstream.test.js — 新增案例，注意只有部分做過 mutation
.fankeel/build/task-20261123T160542/scratch/brief2.txt — 新 brief 全文

```json gate
{
  "plain": {
    "done": "我讓 design 離開時讀冷讀回覆並重算、讓只有使用者原話的 TODO 也被擋、補了 layout.md，並改寫冷讀 brief 後重跑一次；派了 4 位 sonnet（3 位實作者、1 位 reader）。",
    "result": "快速 suite 7519 過、0 敗；冷讀重跑抓到 33 筆 MISSING，包含上次漏掉的「一題多選」理由。",
    "decide": "是否回 verify 重驗這四項。",
    "risk": "冷讀回覆沒存檔跑 tally，33 筆是手數、引用沒驗；部分新測試沒實際做 mutation 驗證變紅。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 換手｜四項退回都改完、冷讀重跑抓到 33 筆 MISSING，進 verify 重驗嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：重驗 design 檢查會擋空回覆、words-only 一致、layout 補齊，並用 mutation 補驗新測試。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：我先把冷讀回覆存檔跑 tally，並為剩下的測試做 mutation，再進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從這份 build 報告接手。"
        }
      ]
    }
  ],
  "next": "第二輪 build 完成，等你決定進 verify、留在 build 或暫停"
}
```
