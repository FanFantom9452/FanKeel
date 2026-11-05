# Design：gate 頁長文看得全，新機器自動設 compact 視窗

保留 pele，不換渲染器：gate 頁的圖框跟著圖長高（拿掉 85vh 上限，加 收合／展開全部 與 全螢幕），報告其餘預設展開，任務標題最多三行；`task.js start` 在 settings.json 沒有 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 時寫入 350000。

| file | change | dispatch |
|---|---|---|
| F:/ymlab/fankeel-dist/assets/station/diagram.css | `.gt-frame .dg-pan` 拿掉 85vh 上限；收合狀態 70svh 加底部漸層；全螢幕 dialog 樣式含 safe-area | implementer, sonnet |
| F:/ymlab/fankeel-dist/assets/station/diagram.js | 收合／展開全部、全螢幕（showModal，關閉回焦點）按鈕；全螢幕內重畫 | implementer, sonnet |
| F:/ymlab/fankeel-dist/assets/station/gate-tab.js | `報告其餘` details 一律 open | implementer, sonnet |
| F:/ymlab/fankeel-dist/assets/station/gate-frame.css / gate-frame.js | `.gt-task` 三行 line-clamp，被截時顯示「看完整標題」 | implementer, sonnet |
| F:/ymlab/fankeel-dist/scripts/task.js（:771）與 scripts/compact-window.js | builtin 來源也同步：只在鍵不存在時寫 350000，已有值不覆蓋 | implementer, sonnet |
| 對應測試：tests/station-diagram.test.js、station-gate-tab.test.js、station-gate-frame.test.js、compact-window.test.js | 先寫會失敗的測試 | 同上 |

mockup 審查（3 個 reviewer，皆為靜態讀碼、未開瀏覽器）：
- a11y：clean。
- data-extremes：clean；412px 下 SVG 縮放與「沒有圖」的空狀態未畫，未判。
- mobile-web：9 項不合格，build 時一併修——`.gh-link:hover`、`.btn:hover` 未包 `(hover:hover) and (pointer:fine)`；`.gh-link`、`.dg-full-x`、`<summary>` 缺 `:active`；`.gh-link`、`<summary>` 缺 `touch-action:manipulation`；`.dg-full` 底部與兩側沒有 `env(safe-area-inset-*)`；`<summary>` 在 `(pointer:coarse)` 下觸控區不到 44px。

proves it done: 新測試——gate 頁 `.dg-pan` 的 CSS 不再含 `85vh`、沒有 mermaid 的報告其餘 details 帶 `open`、`.gt-task` 不是 `nowrap`、全新 config 目錄跑 `task.js start` 後 settings.json 有 `CLAUDE_CODE_AUTO_COMPACT_WINDOW=350000` 而已有值者不變——現在都失敗，改完通過；外加 render 截圖：7 個 300 字節點的圖整張可讀。
against the map: docs/90-agent/judgements/2026-10-19-chartroom-mermaid-station.md 與 2026-11-05-own-diagram-engine.html（結論：只改 pele 的框）——不衝突。
unverified: 上個任務使用者看到的那一頁已不在，85vh 上限是否就是當時唯一的截斷原因，只能靠 build 後用同長度內容在真頁截圖確認。
spec: F:/ymlab/fankeel/.fankeel/build/2026-11-06-gate-longtext/mockup.html（http://127.0.0.1:7843/.fankeel/build/2026-11-06-gate-longtext/mockup.html?state=extreme）

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 照 mockup 改 gate 頁長文與 compact 自動設定？","options":[{"label":"Go to Plan (Recommended)","description":"核准 mockup（2026-11-06-gate-longtext/mockup.html）：圖框不設 85vh 上限加收合與全螢幕、報告其餘預設展開、標題三行；mobile-web 的 9 項在 build 一併修；task.js start 沒有值時寫 350000。"},{"label":"Stay in Design","description":"還要調 mockup：例如收合高度 70svh、全螢幕的樣子，或要先把 9 項手機問題在 mockup 上修好再核准。"},{"label":"暫停","description":"暫停：next 設為「design 待核准 gate-longtext mockup」。"}],"multiSelect":false}]}
```
