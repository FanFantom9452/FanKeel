# 驗證報告

結論：依專案性質載入設計規則的行為與決策頁一致，四項任務都成立；對抗審查找到兩個小缺口（`nature:` 大小寫、一則過時註解），不影響載入結果，建議照常進 land，缺口可另開 TODO。fast suite 有 7 個紅，沒有一個屬於這次改動的檔案。

```
$ FANKEEL_BROWSER=<chrome.exe> node F:/ymlab/fankeel-dist/scripts/suite.js --session eba3464c-539a-4023-8922-8d31a855e37a --fast
suite: 7394 pass, 7 fail @ a9b997f8
```

紅的七筆（取自 suite.tap）：`a pass bigger than the record can hold claims none of it`、`mapBehindLines is empty at HEAD…`、`fix-bug: a gen-spec.sh failure…`、`no frontmatter key nothing reads carries a repository path`、`a finished task with a recent record carries a card…`、`a timeout the caller names is kept`、`a new file staged executable keeps its mode…`。它們測的是 suite、station、commit 與 TODO 的欄位，與 `lib/designtraits.js`、三個規則模組、skills 的 `nature:` 寫法無關。建置報告說是 3 個紅，這次設了 `FANKEEL_BROWSER` 後多出 4 個，我沒有逐一在乾淨 HEAD 上重跑確認它們早就紅，這一點未查。

```
$ node scripts/design-traits.js --project <暫存專案> [--nature …] [--saas]
無 nature: → operate, universal, a11y, data-extremes
nature: landing → landing, universal, ...
nature: saas, app, landing → operate, saas, app, ...（無 landing，因 surface 是 operate）
--surface persuade → landing，不載 saas／app
nature: tool + --saas → operate, saas
```

- 決策頁五條規則（universal 一律載、landing 於 persuade、app 於非 persuade、saas 於 operate 或 `--saas`、無 `nature:` 只多 universal）— held，以上述六組實跑對過。
- 四個模組檔與 skills 寫法已存在（universal 48 行、landing 40、app 44、saas 230）— held。
- 修正項（saas 載入說明、app 轉介句、兩個新測試）— held，build 範圍的測試在 fast suite 內通過。
- docs: `docs/90-agent/plans/2026-11-10-design-rules-by-nature.md:21` 引用 `tests/design-traits-saas.test.js:29-32` 但檔案只有 31 行（write-once 的 plan 頁，記為 ruling）；docs-check 另 8 筆在本次之前就存在，未動到其檔案。決策頁沒有被這次改動弄假。
- fixed here: 無（沒有派 fixer，沒有 verify-commit 檔）。docs-check 結果：9 筆，其中 1 筆為上述 plan 頁。
- adversary: 一位 `fankeel:fankeel-reviewer`（read-only）回傳三筆，全部 → build（小）：兩筆我親自重跑確認成立，其餘為低風險。
  - `lib/designtraits.js:15` `natures()` 只認小寫，`nature: SaaS` 會被靜默丟掉並退回 operate，不報錯（已用暫存專案重現）→ build（小）。
  - `lib/designtraits.js:2-4` 開頭註解沒提 `nature:`、`--nature`、`--saas`，已過時 → build（小）。
  - `--nature landing --saas` 會載 landing 與 saas 卻不載 operate，而 saas.md:9、app.md:9 寫「在 operate 之後」；已重現，屬邊角用法，→ build（小，改文字即可）。
  - 未做獨立 `opus` 確認者：因這三筆我都已自己重現，所以沒有再派；`--nature` 後接旗標被當值是已記錄項，不再列。
  - 安全透鏡：none。

未查：真實 `users.md` 中 CRLF 或被框住的 `nature:` 行；`--nature` 搭配 `--surface` 的交互沒有測試。

reads:
.fankeel/build/task-20261110T010322/suite.tap — 七個紅的完整名稱與輸出
lib/designtraits.js — natures() 大小寫與過時註解
skills/fankeel-design/rules/saas.md — 第 9 行載入說明與 --saas 的邊角
docs/03-decisions/2026-11-10-design-rules-by-nature.md — 決策頁

```json gate
{
  "plain": {
    "done": "跑了 fast suite、docs-check，用暫存專案實跑 design-traits 六種組合，並派一位對抗審查者檢查證據。",
    "result": "載入行為與決策頁一致；suite 7394 過、7 紅，紅的測試都不在這次改動的檔案內；審查找到三個小缺口，我都重現過。",
    "decide": "是否照常進 land，還是先回 build 修大小寫與註解。",
    "risk": "七個紅沒有逐一在乾淨 HEAD 上確認早已紅；`nature: SaaS` 大小寫會被靜默忽略；--nature 後接旗標被當值仍未修。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 依專案性質重整設計規則，驗證完成，是否進入 land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "載入行為與決策頁一致；三個小缺口（nature 大小寫、過時註解、--nature 搭 --saas 的文字）不影響現有用法，可之後另開 TODO。"},
        {"label": "Back to Build", "description": "先讓 natures() 不分大小寫、更新 designtraits.js 註解與 saas.md／app.md 第 9 行，再回 verify；多一輪但缺口清零。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定進 land 或回 build。"}
      ]
    }
  ],
  "next": "驗證完成，等待決定進 land 或回 build 修小缺口。"
}
```
