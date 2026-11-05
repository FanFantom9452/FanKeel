# Verify 報告：自有圖引擎 Phase 1

結論：fast suite 全綠，五個變異裡四個被測試抓到，一個存活（`@`、`%` 的字寬沒有測試釘住）；決策頁有兩處字寬描述與程式碼不符，已在這裡修掉。其餘 I1–I6 與換行的主張都有證據。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session b0b1a789-8d25-4f6e-b600-0a5a72b5bc57 --fast   (FANKEEL_BROWSER=chrome.exe)
suite: 6481 pass, 0 fail @ 8e2cff05

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
7 references that no longer resolve   (全庫既有，與本次無關；沒有一項指向 diagram-guarantees 或 lib/diagram)
```

專案只宣告 `test`、`test:fast`、`clean`；沒有 build、lint，沒有 Makefile，故這兩項為 none declared。`--fast` 排除 `@slow` 的真 Chrome 測試，所以真瀏覽器量測沒有在這一輪重跑。

- fast suite 通過 6481、失敗 0 — held
- 變異：套用 4 個、抓到 3 個、存活 1 個 — 只有 `lib/diagram/measure.js:13`（`/[MW@%]/` 改成 `/[MW]/`）存活，`diagram-wrap.test.js` 仍是 9 通過。被抓到的是 `verify.js:15`（`HEAD` 24 改 0）、`wrap.js:55`（固定寬度限制被忽略）、`verify.js:74`（不查高度，2 個測試失敗）。每個檔案之後都用 `git diff --stat` 確認已還原 — held，唯一的缺口是 measure.js:13
- I1–I6 只回報不擋寫入（`checkBoard` 的幾何問題是 `level: 'warn'`，`ok` 只算 error）— held，有 reader 與對抗審查者各自讀過 `lib/board.js:149-157` 與 `scripts/station.js`
- 換行後標籤不超出節點 — 部分成立：寬度上 wrap 與 verify 對固定 w、`detail`、diamond、text size 一致；但節點有固定 h 時，多行標籤仍會被 I5 `text-overflow` 警告，這是真實警告，不是缺陷
- 真瀏覽器 `svgText`／`svgOverlap` — 只有 build 階段的一次手動實測（3 個 fixture）；這一輪沒有重跑，也沒有 emoji、diamond、`detail`、固定 w 的案例
- docs: `docs/03-decisions/2026-11-06-diagram-guarantees.md:14` 原本寫「M／W 1em」漏了 `@`、`%`，並把標點一律寫成 0.36；已修。另 `docs/90-agent/reference/station.md:712-713` 與 `:1283-1285` 說板用 vendored 的 `lib/chartroom/` 畫，現在多了換行與量字層，不算錯但不完整，未動
- fixed here: `docs/03-decisions/2026-11-06-diagram-guarantees.md:14-15`，commit 617fd77b；docs-check 重跑後沒有指向本頁的新發現。沒有碰 `docs/README.md`（鄰居的未提交變更）
- adversary: 一項要送 build — `lib/diagram/measure.js:13`，`@`、`%` 的寬度沒有任何測試釘住（變異存活）。另有三點不構成擋關：emoji 等符號落在 0.66 的預設欄（measure.js:15-20），只有真 Chrome 看得到；`checkBoard` 現在對每個 view 跑 `scene()` 且沒有 try/catch（board.js:149-157），沒有找到會丟例外的輸入；所有 `renderBoard` 呼叫端的 SVG 尺寸都變了，沒有逐一比對舊板的 SVG。我沒有重跑它的臨時板檢查。

未能檢查：`@slow` 真 Chrome 測試這輪未跑；沒有 ledger 範圍（plan 檔對應的 ledger 屬於另一個計畫），所以沒有派逐任務 verifier；沒有重跑對抗審查者的 20 個手建板。

reads:
- lib/diagram/measure.js — 第 13 行 `@`、`%` 的寬度，存活變異的位置，build 補測試或刪掉這兩個字元
- tests/diagram-wrap.test.js — 補 `@`／`%` 寬度案例的位置
- lib/board.js — 149-157 行 `checkBoard` 新跑 `scene()` 且沒有 try/catch
- tests/render-layout.test.js — 最後一個 `@slow` 測試只畫 3 個 fixture

```json gate
{"questions": [{"header": "Verify→Audit", "question": "Verify -> Audit | fankeel : 自有圖引擎 Phase 1（量測保守化、換行、I1–I7）", "options": [{"label": "Go to Audit (Recommended)", "description": "fast suite 6481 通過、0 失敗；4 個變異抓到 3 個。存活的 measure.js:13（@、% 字寬沒有測試）影響小，可在 audit 一併列為待辦。"}, {"label": "Back to Build", "description": "回 build 補一個釘住 @、% 字寬的測試（measure.js:13 變異存活），並視需要加 checkBoard 的 try/catch；再回 verify。"}, {"label": "暫停", "description": "先停在這裡，之後再繼續。"}], "multiSelect": false}], "next": "進入 audit：measure.js:13 的 @、% 字寬測試缺口與真 Chrome @slow 測試未重跑，列為待辦。"}
