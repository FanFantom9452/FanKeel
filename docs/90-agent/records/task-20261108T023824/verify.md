```
$ npm run test:fast   (在 worktree F:/ymlab/fankeel/.fankeel/worktrees/1e1e18e7 直接跑；suite.js --fast 回報 no active entry，無法使用)
ℹ pass 7091
ℹ fail 19
$ node --test tests/pane-*.test.js tests/pane.test.js
ℹ pass 255
ℹ fail 0
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
statusline.md 無發現（其餘為 station.md 等既有項目）
```

結論：pane 版本顯示的程式與測試成立，但快速套件有 19 個失敗、且真實 CLI 與 Desktop 沒有實測，兩件事我都不能說已證實。

- pane band 與 Pane 顯示版本，讀自 `$.plugin.root/package.json` — held：pane 相關 255 則測試全過；經過 pane.ts 的測試（tests/pane.test.js:1671）若拿掉 hooks/pane.ts:705 的讀取就會失敗，null 與非字串版本都落到 `v?`。
- 快速套件 — did not hold（但看來與本變更無關）：19 個失敗是 drive、stage 預算、skills/registry.json、gate-frame.css、docs/sources.md、注入規則大小等測試，沒有一個在 pane 範圍；本變更只動 pane 的 hooks、測試與 statusline.md。我沒有在 main 上重跑對照，所以「既有失敗」是推論，不是實測；也可能是 worktree 路徑較長造成（例如預算與 registry 類測試）。
- `$.plugin.root` 在真實 CLI 與 Desktop 指向載入的那份 — 未能檢查：repo 內找不到引擎自己的 `$` 實作，只有 hooks/compact.ts:176 以同樣方式使用它；我無法開真實的兩邊 session。
- docs: none（statusline.md:77 與程式一致；docs-check 對它無發現）
- fixed here: none
- adversary: nothing（一個 fankeel-reviewer，檔案指定的模型；含 Security 視角，回 clean，security: none；它也說明沒跑測試、沒找到引擎的 `$`）

派出：1 個 reviewer（adversary）。

reads:
hooks/pane.ts — 701-708 行讀版本、771/823 行傳入
tests/pane.test.js — 1671 行經過 pane.ts 的版本測試
docs/90-agent/reference/statusline.md — 第 77 行

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : pane 顯示當前 fankeel 版本","options":[{"label":"Go to Land (Recommended)","description":"進入 land：pane 測試 255 通過、審查 clean、文件一致。快速套件 19 個失敗都在 pane 以外，land 會跑完整套件並在合併後確認；CLI 與 Desktop 的實機顯示尚未看過。"},{"label":"Stay in Verify","description":"留在 verify：先在 main 上重跑那 19 個失敗確認是既有的，再決定。"},{"label":"Back to Build","description":"退回 build：只在你認為那 19 個失敗是本分支造成時才選。"},{"label":"暫停","description":"停在 verify，next 設為「Land：合併後在 CLI 與 Desktop 各看一次 pane 版本」。"}],"multiSelect":false}],"next":"Land：合併後在 CLI 與 Desktop 各看一次 pane 版本，並確認快速套件 19 個失敗為既有"}
```
