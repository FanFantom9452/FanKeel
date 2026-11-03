# design — 修改 mobile 手機頁畫面設計

把手機頁 /m 的十一個畫面照已核准的 mockup 改成緊湊、少點一下的同一套樣式，只動 assets/station/mobile.js、mobile.css 與它們的測試；資料（lib/mobile.js 的 mobileModel）不改。

mockup（已核准）：.fankeel/build/2026-11-04-mobile-compact/mockup.html（每塊 data-block 名即實作要對的區塊）

## 1. 清單與首頁
- session 列改緊湊列（m-row-compact）：標題單行省略、第二行 project · stage · 狀態 chip、時間在標題行；拿掉 44px .sc-tog，改 48px 尾端箭頭展開；列高約 67px（原約 140）
- 首頁分組標頭 sticky（m-group-head）；頂部計數縮成一行，數字與分組實際筆數一致
- 只在「等你」分頁掛數字 badge（m-tab-badge），數字＝等你的 gate 數，0 時不顯示

## 2. gate：點進去作答
- 清單上的 gate 卡片（m-home-ask、m-ask-inline）整張是一顆 button（data-action="open-gate"）：標題＋倒數、project·stage、「N 個選項 ›」或「N 題 ›」、問題兩行截斷；清單上不能直接作答
- 點卡片開作答面板（m-ask-sheet，沿用 .rs 單層 sheet、有關閉鈕、≤76% 高、送出鈕貼底）：每個選項顯示 label 與完整 description；「自己寫答案」列與 48px 麥克風保留（沿用 .gmic、mic.* 字串）
- 送出走既有 answer()→POST /answer；送出後 5 秒可復原提示（m-undo）
- 詳情頁停在 gate 時照現在藏輸入框，只留 gate 卡片

## 3. 詳情頁
- 頂部（m-detail-head）一行：返回、標題、「NN% 用量」；TokenBar 預設收成 3px 細條，點開展開；六個窗格改可橫滑 chip 列並貼頂；左右滑切窗格保留
- 對話區（m-detail-cv）照 mockup：電腦訊息、手機訊息（含圖片縮圖可點開）、長回覆收成 3 行、步驟摘要列、尾端 gate 卡片
- 輸入區（m-detail-att）：手機接手後為 麥克風、文字框內附圖片、送出，皆 48px

## 4. RC 對話、完成
- 兩頁改用同一種緊湊列（m-rc-list、m-done-rows）

## 5. 機器與配對
- 機器面板（m-machine-sheet）：「全部」列、已配對電腦（正在看者標示，點列切換 data-action="switch-machine"）、底部固定「＋ 新增電腦 · 掃 QR 或輸入配對碼」與找到未配對的電腦
- 掃 QR（m-pair-camera）：左上「✕ 取消」回上一頁；點畫面重新對焦（data-action="focus"）：track.getCapabilities().focusMode 含 'single-shot' 時 applyConstraints({advanced:[{focusMode:'single-shot', pointsOfInterest?}]}) 後回 'continuous'；不支援時不做事、不顯示對焦提示
- 手動輸入碼（m-pair-code）：8 格、錯誤提示、配對鈕緊接其下、可回掃 QR；iPhone（無 BarcodeDetector）直接進這頁
- 連不到（m-offline）：Tailscale 未連線 badge、重試、重新配對

## 流程

| role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block |
|---|---|---|---|---|---|
| guest | 答一個 gate | 現在 3 → 2（點卡片 data-action="open-gate"、選項後送出 data-action="answer"） | 首頁或等你 | 作答面板沿用 .rs（新用法）；清單內答題移除 | m-ask-sheet |

| field | typical | extreme | 0 / 1 / many |
|---|---|---|---|
| session 標題 | 修改 mobile 手機頁畫面設計 | 評估 TeLung emu3000/1000 技術文件英文專有名詞→中文對照表並回填 | 0 gate（等你空狀態）／1／2 以上 |
| 機器 | 3 台 · 1 離線 | 6 台、長名換行 | 只有這台／多台 |

## 檔案

| file | change | dispatch |
|---|---|---|
| assets/station/mobile.js | card()/askCard()/homeHtml/tabbar/chatHtml/sheetHtml/machinesHtml/pairHtml 依上面五節改結構；open-gate 開 sheet、switch-machine、cancel-pair、focus 手勢 | implementer, sonnet |
| assets/station/mobile.css | 緊湊列、sticky 標頭、badge、sheet、chip 列、配對畫面樣式；觸控 ≥48px、8px 節奏 | implementer, sonnet |
| tests/station-mobile-*.test.js | 斷言 class/DOM 次序的測試（shell、cards、resize、refresh、page 等）照新結構改，並新增下列驗收測試 | implementer, sonnet |
| docs/02-architecture/users.md | guest 答 gate 的步數 3 → 2 | implementer, sonnet |

proves it done: 新測試現在失敗、做完通過——(1) screen() 的首頁與等你頁裡 gate 卡片沒有任何選項按鈕、整張是 data-action="open-gate"，點下去 sheet 列出每個選項的 description；(2) 等你分頁 badge 數字等於 mobileModel 的等你筆數，且頂部計數與各分組列數一致（同一來源兩個數字要對得上）；(3) 掃 QR 畫面有 data-action="cancel-pair"；(4) focusMode 不含 single-shot 的假 track 上點畫面不呼叫 applyConstraints、含的呼叫一次。全套 npm test 綠。
against the map: .fankeel/map.md 無衝突頁；docs/02-architecture/users.md 的 guest 答 gate 步數會變，已列入檔案表
unverified: 點擊對焦只在 Android Chrome 的 focusMode single-shot 有據（.fankeel/build/task-20261103T191422/research-focus.md），pointsOfInterest 是否真的對焦在點的位置、各機型行為都沒在真機驗過
spec: .fankeel/build/task-20261103T191422/design.md
不在範圍（已記 TODO）：iPhone 掃配對 QR（docs/90-agent/todo/phone-qr-1.md）、手機開 gate 的 HTML 頁（docs/90-agent/todo/phone-html-1.md）
另一個 session（station 加 token 組成圖）改的是 station.css、session-page.js 等，不碰 mobile.js／mobile.css；tests/station-mobile-shell.test.js 有不屬於本 session 的未提交修改，動它前先確認

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 修改 mobile 手機頁畫面設計","options":[{"label":"Go to Plan (Recommended)","description":"核准這個做法：照 mockup.html 改 mobile.js、mobile.css 與手機頁測試，十一個畫面、gate 改點進去作答、機器面板加新增電腦、掃 QR 可取消並點擊對焦；plan 拆成可交給 implementer 的任務。"},{"label":"Stay in Design","description":"沒有待決事項：mockup 已確認，iPhone QR 與手機開 HTML 已另記 TODO。"},{"label":"暫停","description":"先停在這裡，next 設為「從 design 核准進 plan」。"}],"multiSelect":false}]}
```
