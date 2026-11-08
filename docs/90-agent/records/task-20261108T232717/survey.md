fankeel map — 1902 份 markdown，6 份 planned not built，485 份 retired，370 份 undeclared（map 為 HEAD 543eaca28 快照）。
scanner：`survey.js mockup saas dashboard mobile native design-critique handoff`，source: git，skipped: 1 over the size cap、1559 no pattern；命中皆為 handoff 機制與 mobile.css（Station 自己的手機頁），沒有 SaaS 或原生 app 設計模組。

結論先說：判決「三個 skill 不用裝」本身仍成立，但它回答的是舊問題。你的新目標是用 fankeel 做桌面優先的 SaaS 與手機 app，這時真正的缺口不在那三個 skill，而在 fankeel 的設計規則只有「通用控制項與資料極端值」這一層，沒有 SaaS 頁型，也沒有原生 app 這一塊。

- skills/fankeel-design/rules/operate.md:27 — 儀表板有 KPI 列、圖表上限、數字對齊等規則，dashboard 是已涵蓋的
- skills/fankeel-design/design-guide.md:40-44 — 多角色已涵蓋：users.md 角色、每角色先看的三件事、無權限用 disabled 並說明原因
- skills/fankeel-design/design-guide.md:48-49 — 表格只涵蓋批次操作、識別欄不截斷；排序、篩選、分頁沒有規則
- skills/fankeel-design/rules/a11y.md:20-21 — 表單只有 label 與 inline error；多步驟表單、欄位分組、驗證時機沒有
- skills/fankeel-design/rules/operate.md:34 — 導覽只限頂層 5 項；側欄、頂欄、麵包屑、指令面板、搜尋沒有規則
- 未涵蓋（grep 零命中）：登入／註冊／重設／MFA、設定／帳務／方案頁、通知中心、深色模式 token 與切換、密度切換
- skills/fankeel-design/rules/mobile-web.md:4 — 手機規則是「給手機瀏覽器開的頁面」，從 mobile-native、ios-hig 蒸餾成 CSS 規則（safe-area、底部 tab、拇指區）
- skills/fankeel-design/catalog/include.json:2713 — `in-ui-platform`（iOS 與 Android 慣例）早被列為候選但未採用，理由寫「fankeel 目前是網頁」
- scripts/render.js:407 — render 只開 Chrome 並調視窗，`mobile: false`；沒有模擬器、emulator、裝置外框，原生 app 無法被實拍驗證
- lib/profile.js:31 — design.skill 只允許六個值；`interface-design`、`mobile-native` 不在其中，設定會被 `parseDesignSkill` 拒絕（:303-309），`profile show` 顯示 design.skill 未設定
- docs/90-agent/judgements/2026-11-04-design-skills-survey.md:73 — 那次 pick 的兩個 skill 並未安裝，內容改以蒸餾方式進了 operate.md 與 mobile-web.md；所以 design.skill 的 pick 是「沒落地」，而非「落地失敗」，operate.md 實際已含 interface-design 的 dashboard 規則
- C:\Users\user\.claude\plugins\cache — 已裝 impeccable 4.8.1（reference 有 ios.md、android.md、adapt.native.md、audit.native.md、operate.md），已裝 taste-skill；interface-design、mobile-native、ui-ux-pro-max、frontend-design 皆未安裝

對 design-handoff 與 design-critique 的重新判斷：以 SaaS 與手機 app 為目標，handoff 清單仍是 fankeel 已有規則的子集（狀態、token、a11y、極端資料都有），所以仍不需要；但它「breakpoints」與「互動規格」一項在桌面優先的 SaaS 上，fankeel 只有 mobile-web 一頁，沒有命名斷點表，是小缺口。design-critique 仍被 impeccable critique 涵蓋，且 impeccable 另有原生 iOS／Android 的 reference，對手機 app 反而是現成的資源，但它的 Setup 會跑 Rust 二進位，前一次判決因此不讓它進 design.skill。

planned, not built: 6 份 design-intent 頁，與設計能力無關（未逐一檢視，只讀 map 摘要）
not found: figma、native app 渲染、SaaS 頁型 recipe、auth／settings／billing 規則、sort／filter／pagination、sidebar／breadcrumb／command palette、dark-mode token
unknown: 你的 SaaS 技術棧（Web 前端框架）與手機 app 要用 React Native、Flutter 還是原生；這決定「手機」要補的是 Web 規則還是原生規則與實拍方式
skipped: 1 個超過大小上限、1559 個無對應副檔名 pattern 的檔，其中多為 docs 與資料，與本題無關，不逐一開啟；render-reviewer 與 mockup agent 只 grep 未全文讀（兩位 reader 皆已註明）
users: docs/02-architecture/users.md（存在，本階段未改動）
considerations: stops=none; away=n; neighbours=none
class: architectural — 把「SaaS 頁型規則」與「原生 app 設計與渲染」加進 fankeel 是新子系統，且 render 與 profile 介面都有依賴；改寫後的結果是「用 fankeel 設計 SaaS／app 時，缺的頁型有規則、有 mockup 範本、能被實拍驗證」
route: fankeel — route: survey；now: survey → design → plan → build → verify → land；skipping: audit

reads:
F:/ymlab/fankeel/skills/fankeel-design/rules/operate.md — 現有 SaaS 通用規則，新增頁型規則的落點與風格
F:/ymlab/fankeel/skills/fankeel-design/rules/mobile-web.md — 手機規則現況，原生 app 規則要接在這旁邊
F:/ymlab/fankeel/skills/fankeel-design/catalog/include.json — 看 in-ui-platform 與其他候選項，不必重新找來源
F:/ymlab/fankeel/scripts/render.js — 判斷原生實拍（模擬器）是否值得做
F:/ymlab/fankeel/lib/profile.js — design.skill 清單與是否擴充

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 強化 SaaS 與手機 app 前端設計能力，盤點完了，下一步？","options":[{"label":"Go to Design (Recommended)","description":"進 design 站，設計 SaaS 頁型與原生 app 規則；三個 skill 不裝。會產生 plan 與 mockup，工作量較大。"},{"label":"Stay in Survey","description":"先確認手機 app 用 React Native、Flutter 或原生，再補查；這決定補 Web 規則還是原生規則。"},{"label":"Wrap up — 收工","description":"收工，報告留作依據，不改程式；之後要補 SaaS 或手機再開新任務。"},{"label":"暫停","description":"先停在這裡，不進下一站；盤點保留，之後再決定。"}]}],"next":"暫停：盤點完成，缺口在 SaaS 頁型規則與原生 app 規則／實拍，待決定進 design 或收工"}
```
