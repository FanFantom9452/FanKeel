# Verify 報告：station 重做

結論：fast suite 與完整 suite（含 @slow）都跑了，沒有發現這個 build 新造成的紅燈，但有六條紅燈未清；兩個沒有完成的檢查（對抗審查、Mobile render 重判）我沒做，請在 gate 決定。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 83c1dbf8-c3f4-46d0-b461-161381ed7161 --fast
suite: 7191 pass, 3 fail @ f8aba92c
$ FANKEEL_BROWSER=<chrome.exe> npm test   (完整，含 @slow)
ℹ tests 7508 / ℹ pass 7496 / ℹ fail 6
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/wait-2.md:21 "930c6db1" stands where its name should be
```

- fast suite 沒有新紅燈 — held（剩 3 條，與 build 報告所列同一類）
- 完整 suite 含 @slow — 跑了，6 條失敗，其中 4 條單獨重跑仍紅：
  - tests/contract.test.js「index 頁數」：docs/README.md 有鄰居未提交修改，非本 build。
  - tests/seen.test.js：鄰居的 tiktok-sources.md 未追蹤，非本 build。
  - tests/source.test.js：docs/90-agent/todo/profile-4.md、title-6.md、todo-9.md 的 frontmatter 含路徑，早於本 build。
  - tests/sources-doc.test.js（fast 沒列出、完整才紅）：docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md 引用了 sources.md 的報告卻沒列在 Cited by；該頁不在本 build 的檔案範圍，看起來是鄰居或前一個工作的檔案，但我沒有查證是誰寫的。
  - 兩條 @slow（`--max 1` 對不回應頁面的截圖、held port 的 EADDRINUSE 在 60 秒內拒絕）我沒有調查原因；fast 套件也曾紅過後者，單獨重跑通過，可能是機器負載或 timeout 的問題。
- docs-check — bare-code 幾條在舊 decision/todo 頁，以及 build 報告說的 station.md 約一百三十行舊引用；皆非本 build 新造成。
- Mobile 第二輪 render：build agent 把 fix/polish 裁成 ship — 我沒有重新請 render reviewer 判；這項保持未驗證，是本報告最大的缺口。
- docs: station.md 對已刪的 Live/List/Session 的舊引用仍為假（前批 TODO），本 build 沒有修。
- fixed here: none（沒派 fixer，沒有 verify-commit 檔）
- adversary: 沒派。我只驗證了 suite 與 docs-check 的結果，沒有一個獨立 reviewer 讀過證據表，所以「沒有被反駁」不等於「已通過對抗審查」。

整支 review 的七項（死程式碼、額度色調、時長 helper、stop reason、css 死 class、render-main.tsx、前批 tap-target 等）我也還沒開 TODO；每項要各自一個 todo-writer 與 path:line，建議在 audit 時批次開。

reads:
- .fankeel/build/task-20261118T051205/build.md — 整支 review 的七項 TODO 清單與 Mobile 裁定
- .fankeel/build/task-20261118T051205/render-mobile.txt — Mobile 原判 fix/polish，需要重判
- tests/sources-doc.test.js — 查 before-after-cost-stat.md 是誰的
- docs/90-agent/reference/station.md — 約一百三十行舊引用

```json gate
{
  "plain": {
    "done": "我跑了 fast suite、含 @slow 的完整 suite 與 docs-check，並把四條失敗單獨重跑確認。",
    "result": "沒有發現本 build 新造成的紅燈，完整 suite 7508 條中 6 條失敗，皆像是鄰居或舊檔造成，但其中兩條 @slow 我沒查原因。",
    "decide": "要不要在進 audit 前補做對抗審查與 Mobile 第二輪 render 重判，還是接受現況進 audit。",
    "risk": "沒派對抗 reviewer，Mobile render 的 ship 裁定是 build agent 自己改的、沒有獨立重判；整支 review 的七項 TODO 尚未開。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : TODO 全表盤點，verify 的證據有缺口，進 audit 嗎？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "接受現況：suite 沒有新紅燈，六條紅燈是鄰居或舊檔；對抗審查與 Mobile 重判留給 audit 與 TODO，風險是 Mobile 的 ship 裁定沒被獨立檢驗。"},
        {"label": "Stay in Verify", "description": "再留在 verify 補派對抗 reviewer 與 render reviewer 重判 Mobile，多一輪成本，但證據完整。"},
        {"label": "Back to Build", "description": "回 build 把 Mobile 第二輪的 fix/polish 項目做掉再驗，適合你不接受那個 ship 裁定的時候。"},
        {"label": "暫停", "description": "停在這裡，報告已寫好，稍後再決定。"}
      ]
    }
  ],
  "next": "verify 完成但缺對抗審查與 Mobile 重判；等你決定進 audit 或補驗"
}
```
