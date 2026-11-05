# 驗證報告

結論：程式與測試都過，長內容的 gate 頁在桌機與手機的截圖上可讀、摺疊與全螢幕都能用；但「整張 7 節點圖與其餘 120 行的最底端」沒有任何一張圖直接拍到，這是證據缺口，不是已發現的缺陷。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a8ffa107-2ca1-480a-af25-d5947703259c --fast
suite: 6450 pass, 0 fail @ 93bdee34
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/notify-2.md:18  "a233443d" stands where its name should be  [todo]
```

```
$ CLAUDE_CONFIG_DIR=<新目錄> node scripts/compact-window.js sync 350000
changed unset → 350000   （settings.json 寫入 CLAUDE_CODE_AUTO_COMPACT_WINDOW=350000）
$ sync(<已有 123456 的目錄>, '350000', {keep:true})   （task.js:773 在 builtin 層傳的就是 keep:true）
state: 'same'，settings.json 仍為 123456
```

- 九項任務逐列的範圍（ledger ranges）互不重疊，另有兩筆 fix 範圍，快速測試 6450 項全過，build 時那項偶發失敗這次沒有再出現 — held
- gate 頁在 7 節點、每個標籤 330 字以上、138 行其餘區塊、約 90 字標題下，桌機（1280）與手機（412）都能顯示，標題折行不破版 — held（截圖在 C:/Users/user/AppData/Local/Temp/gl-verify/out-desktop 與 out-phone）
- 圖沒有 85vh 上限，摺疊（約 500px 視窗、80% 縮放）與全螢幕 dialog 都能開，節點 C 到 E 的整段標籤完整可讀 — held
- 新的 `task.js start` 在內建 `compact.at`（350000）時，空設定目錄會寫入 350000，已有的值不會被改寫；專案或機器明確設定時才會覆寫 — held（repo 版 scripts/task.js:768-774）
- 整張圖一次可讀、節點 G 與其餘區塊末行在圖上可見 — 未直接驗證：這兩項只在 DOM 文字裡找到，沒有截圖；「全螢幕看整張」縮到 23%，文字看不清（預期行為）
- 舊程式碼在同一個 fixture 下確實會被截斷 — 未驗證：沒有拍舊版對照
- docs: none（docs-check 剩下的項目是舊有的，與本次無關）
- fixed here: none，沒有派 fixer，沒有 verify-commit.md
- adversary（1 個 reviewer，未派 render-reviewer，因為截圖已另行拍過；dispatch 共 3 個 sonnet 類）：推翻「節點 G 與末行已被看到」與「舊版會失敗」這兩個說法，兩者已在上面改寫成「未直接驗證」；另提出 compact 同步只讀 settings.json，若 shell 環境變數已設視窗值，仍會寫入 350000，尚未測試。另注意：F:/ymlab/fankeel-dist 內的 compact-window.js 是較舊版，不會對內建層寫預設值，要讓另一台電腦寫入 350000，需先更新外掛。

不能檢查的：沒有拍到圖的最底端與節點 G、沒有舊版對照、手機摺疊畫面未開圖查看、整支分支的總審查在 build 就沒做。

reads:
F:/ymlab/fankeel/scripts/task.js — 768-774 行，compact 視窗的 keep 判斷
F:/ymlab/fankeel/assets/station/diagram.js — 摺疊與全螢幕行為，若要補拍看這裡

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 驗證完成，帶著兩項未直接拍到的畫面進 land？","options":[{"label":"Go to Land (Recommended)","description":"快速測試 6450 通過、0 失敗；長內容圖、摺疊、全螢幕截圖可讀，compact 在空目錄寫 350000、已有值不動。節點 G 與其餘區塊末行沒有截圖、也沒有舊版對照，這兩項照實留下。"},{"label":"Stay in Verify","description":"補拍節點 G 與其餘區塊末行的畫面，再加一張舊版對照。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"驗證完成，快速測試全過；兩項畫面缺口已寫明，進 land"}
```
