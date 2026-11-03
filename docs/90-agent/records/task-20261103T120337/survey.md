# Survey：前端設計：角色分畫面少點擊

fankeel map：1482 份 markdown，6 份 planned not built，427 份 retired，150 份 undeclared。

fankeel survey（mockup role click density framework）：3700 個檔案；skipped 1 份超過大小上限、1797 份無對應副檔名的宣告樣式；excluded 427 archive、2 plan、93 decision、311 report。名稱命中 agents/fankeel-mockup.md；其餘命中皆是 bench、station 的 onClick，與本任務無關。

結論先講：design 階段與 mockup 現在只規定「用專案自己的 stylesheet 與渲染後 DOM 畫」，完全沒有要求先看專案框架與內容、先列角色、算點擊數或限制單屏資訊量。下面是證據。

- skills/fankeel-design/SKILL.md:88-100 — mockup 是一頁 HTML，連結專案真實 stylesheet，從 render.js 抓到的 DOM 起手；這是「框架」唯一被考慮的地方，只到 CSS 與 DOM 層，沒有碰框架（元件庫、路由、既有導覽）與專案內容。
- skills/fankeel-design/SKILL.md:131-141 — 寬度跟著專案走（有無手機畫面），也只是尺寸，不是角色。
- skills/fankeel-design/design-guide.md:24-30 — Direction 區塊只有「operate 模式」與「state the read：畫面、誰看、語氣一行」；「誰看」是一行宣告，沒有角色清單，也沒有每個角色要看什麼。
- skills/fankeel-design/design-guide.md:41、70、72 — 密度只有字級（dense operate 螢幕 13px）、分隔線與全寬規則；沒有「一屏一任務」「最多幾個區塊」「點擊上限」。
- agents/fankeel-mockup.md:23-60 — 先讀 guide、再載入 prompt 指名的 skill、再取 catalog；data-block 命名規則，但不要求每個 block 標明哪個角色看得到。
- agents/fankeel-render-reviewer.md:14、65-70 — 已有「data-block × role」矩陣，並可檢查某角色不該見的區塊；也就是驗證端已經認得角色，來源是 .fankeel/render.json。設計端卻沒有先列角色，所以這個矩陣只在 build 之後才驗得到。
- docs/90-agent/todo/design-5.md:9 — 本任務的完成條件：先定案做法，design skill 與 mockup agent 寫成檢查項，在另一個專案實跑一次。與 design-2（只涉及 lib/stages.js 的 design 類別）不同。

## 網路研究（由一位 general-purpose 代理搜尋，只引用它實際開啟的頁面；其以 WebFetch 摘要，非原文逐字）

1. NN/g 漸進揭露：把常用的放第一屏，少用的收起，揭露最多兩層；一起用的功能放同一屏。https://www.nngroup.com/articles/progressive-disclosure/
2. NN/g dashboard：一個 dashboard 服務一個任務，只顯示關鍵資訊、一眼讀完；先選「立即行動」或「事後分析」。數值用長度與位置編碼，避免圓餅、雷達、3D。https://www.nngroup.com/articles/dashboards-preattentive/
3. NN/g 三擊規則：沒有資料支持「超過三擊就流失」。該優化的是連結標籤（資訊氣味）、麵包屑、重要任務直達，而不是點擊數字本身。這點要修正使用者「點擊少」的字面做法：目標是「每個角色最常做的事一擊到位」，不是硬性次數上限。https://www.nngroup.com/articles/3-click-rule/
4. Linear：角色看同一份資料的不同視角（我的、團隊的、跨團隊），不是分成兩個產品。https://linear.app/docs/conceptual-model
5. Emarsys 權限處理：主流程控制項對所有人可見，受限者用 disabled 加原因；只有次要功能才隱藏；受限整頁給說明權限的空狀態。https://designsystem.emarsys.net/docs/patterns/permission-handling/
6. Carbon 資料表：選取列後才出現批次操作列；全域動作最多五個其餘收進 overflow；列內動作少於三個用圖示，否則收選單；列高有固定檔位（24/32/40/48/64）。https://carbondesignsystem.com/components/data-table/usage/
7. GitHub Primer：chevron 只做展開收合，kebab 只做選單，圖示配文字。https://primer.style/product/ui-patterns/progressive-disclosure/
8. NN/g F 型閱讀：重點放前面，標題前幾字帶資訊，砍內容。https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/

沒查到或未開啟：行內編輯、command palette（NN/g 該頁 404）、Stripe、Notion、Atlassian、Salesforce、Fluent、Material、Shopify Polaris（導到泛用頁）。這些仍是缺口，design 階段可再補。

planned, not built: 6 份 design-intent 頁（與本任務無關，未逐一讀）
not found: click、density、角色（在 design skill、guide、mockup agent 內）無任何規則命中
unknown: 另一個要實跑的專案是哪一個、它的角色清單在哪；「框架」指前端框架（React 等）還是專案既有的導覽與元件慣例
skipped: 1797 份無宣告樣式的檔案多為 bench 與文件，與本任務無關，未開啟；1 份超過上限，未開
class: bounded — 改的是 design skill、design-guide 與 mockup agent 三份既有檔案；但「在另一個專案實跑」要在 design 才定案，若決定新增「角色清單」這種新步驟與檢查腳本則升為 architectural
route: unchanged

reads:
skills/fankeel-design/design-guide.md — Direction 區塊要加角色、點擊、單屏資訊規則的位置
skills/fankeel-design/SKILL.md — 第 3 步 mockup 要在畫之前加「先列角色與內容」
agents/fankeel-mockup.md — Before drawing 要加檢查項
agents/fankeel-render-reviewer.md — 現有 role 矩陣，可與設計端對齊

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 前端設計：角色分畫面少點擊","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類：design 階段定案做法，把『先列角色與其所需內容、一角色最常做的事一擊到位、一屏一任務』寫進 design-guide、SKILL 與 mockup agent 的檢查項；三擊規則依 NN/g 改成『資訊氣味』而非硬性次數。"},{"label":"Stay in Survey","description":"先補查未開啟的來源（Stripe、Notion、Atlassian、Shopify Polaris、行內編輯、command palette）再進 design。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"design：定案角色優先、少點擊、單屏從簡的做法"}
```
