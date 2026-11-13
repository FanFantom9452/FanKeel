---
status: decision
last_verified: 2026-11-14
---

# 背景瀏覽器紀錄器（11-14）

一句話：fankeel 自己每 60 秒讀一次本機程序表，依瀏覽器命令列的 `--user-data-dir` 分出每顆背景瀏覽器是哪個工具開的，寫到統一的機器層位置 `localDir('browsers')`；`node scripts/browsers.js show` 讀回來找元兇。

來由：使用者在整機卡住時看過上百個背景 msedge／chrome，但沒有紀錄可查（判決 [2026-11-13-playwright-alternatives.md](../90-agent/judgements/2026-11-13-playwright-alternatives.md)）。同一份判決實測過 Obscura、Lightpanda、agent-browser 與 chrome-headless-shell，結論是 Playwright 與 Chromium 留著，缺的是紀錄。使用者要求自己寫，不靠外部服務。設計規格：[2026-11-14-browser-recorder-design.md](../99-archive/2026-11-14-browser-recorder-design.md)。

## 決定

- 取樣：`lib/reap.js` 的 `processes()` 多回 `ppid` 與 `ws`；命令列沒有 `--type=` 的是根程序，子程序沿 `ppid` 歸到根。
- 分類只看命令列：`fankeel-render-`、`playwright_chromiumdev_profile-`（playwright-test）、`mcp-chrome`／`ms-playwright-mcp`／`playwright-mcp`（playwright-mcp）、`agent-browser`、其餘帶 `--headless`、其餘算使用者的視窗。
- 每筆一行 JSON，每天一個檔，14 天前的檔寫入時刪掉；headless 程序達 40 個時多記前 20 個根的明細；取樣失敗寫 `{ts, error}`。
- 定時：`scripts/station.js` serve 每 60 秒用非同步子程序取樣；`browsers.js record` 可手動跑一次。
- 位置：新增 `lib/localdir.js` 的 `localDir(...sub)`，預設 `<CLAUDE_CONFIG_DIR 或 ~/.claude>/fankeel/`，機器層 profile 鍵 `local.dir` 可覆寫。之後 fankeel 寫機器層資料都走它。

## 為什麼

- 只讀作業系統程序表，不連瀏覽器除錯埠、不打網路，符合「自己寫、不走 API 網路」。
- Edge 會自我重啟，父程序不可靠，所以分類看命令列的 profile 目錄，父程序只當旁證。
- 紀錄放專案資料夾會觸發 NAS 同步，正是卡頓的嫌疑之一；放在 Claude 設定目錄下，Claude 搬家時跟著搬，使用者也能自己指定。

## 放棄了什麼

- 換掉 Playwright：實測的替代品保真度不足或在並行下失敗，見上面的判決。
- 紀錄器順手殺程序：reap 已在做，紀錄器只記不動。
- 在監控站加畫面：先用 CLI 讀，等真的抓到一次元兇再決定要不要畫。
- 計時檔、pane 檔搬出專案：留給 stall-1 的設計，屆時走同一個 `localDir`。
