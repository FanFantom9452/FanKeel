---
status: decision
last_verified: 2026-11-27
---

# gate 關卡圖由程式從紀錄自動生成；plan index 不再撞名（11-27）

一句話：關卡停下來時，gate 頁報告上方的白板由程式從任務紀錄畫出：plan 關卡畫拆解樹，verify／design／ask 關卡畫選項去向流程圖，build／audit 關卡畫變更分區；gate 頁的版面不動。

設計在 [../99-archive/2026-11-27-gate-diagram-fix-design.md](../99-archive/2026-11-27-gate-diagram-fix-design.md)，計畫索引在 [../99-archive/2026-11-27-gate-diagram-fix-index.md](../99-archive/2026-11-27-gate-diagram-fix-index.md)。判決在 [../90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md](../90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md)（pick C）。

## 決定

- 新檔 `lib/gateboard.js` 產生 `gate.board`，放在任務的 build 目錄。`hooks/gate-write.js` 每次寫入這一站的 handoff 檔時重畫一次。`GatePage` 選板子時先找名為 `gate` 的。
- 流程圖走 Mermaid 加 vendored pele，在 Node 用 vm 載入；pele 載入失敗就改用 `renderBoard` 畫同一份 board，並印一行錯誤（相同的錯誤只印一次）。拆解樹與變更分區走 `renderBoard`。
- 菱形放 20 字以內的短句：gate json 的 question 帶 `short` 就用它，沒有就從題目截取。
- `parseIndex` 回傳每組的 `name`、`dependsOn` 與整份的 `buildOrder`；`ledger.js lint` 擋下撞名的 index（改用 `-2`、`-3`）與指到不存在的依賴。
- chartroom 的 TB view 每排最多 4 個節點、折成子排；往下的線從底部出、頂部進。11 組的總覽寬 723px，不超過 760。
- 手機 412 寬時板子以 86% 打開、靠左，提示「往右滑看更多」。

## 為什麼

- 真實任務 task-20261126T085711 實測找到四個擋路的問題：index 撞名、組名與依賴讀不到、上層的組不折行（1266px）、菱形塞進整個題目。
- 使用者在 design 關卡選了 D「維持現狀」：只換白板內容，不改 gate 頁的版面。
- 412 寬一打開就符合畫面時縮放約 0.5，組標題只剩約 8px。使用者說：「標題可讀比較重要，照 86% 就好」。

## 放棄了什麼

- 所有 view 都走 Mermaid 加 pele（11-25 的 board-mermaid 設計），已標為被本設計取代。
- 手機 /m 的關卡圖、雲形手繪的變更圈、plan 站結束時自動 commit index，都不在這次範圍。
- 412 寬一眼看全：右側要往右滑才看得到。
- verify 與 build 關卡的 render fixture 這次沒補，只拍了 plan 關卡的板子。
