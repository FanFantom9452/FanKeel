# survey（補讀附檔）— 提煉 71 個設計 skill 進 fankeel-design

fankeel map: 1684 markdown files, 7 planned, not built, 433 retired, 323 undeclared（此輪未改程式，只補讀判官沒讀完的附檔；掃描器 survey.js 不適用，因為標的是 .fankeel/tmp 下的第三方複本，不是專案程式）。

結論：附檔讀完了，六位 reader（sonnet）各讀一個鏡頭，我抽查了 6 處引用（STANDARDS.md:41-49、operate.md:14/16、type.md:73/98、WCAG.md:54、CATALOG.md:19-20、anthropics LICENSE）都吻合。附檔沒有推翻 spec 的五模組切法，但有三處數字要在 spec 定案，另外多出一批可直接收進清單的檢查項。所有來源都沒有 CJK 行高或字距數字，所以 CJK 規則仍只能由 fankeel 自己的 Type 段決定。

## 與 spec 衝突、需要決定的數字

- 動畫時長：emil STANDARDS.md:41-49 寫 modal/drawer 200–500ms，只有「UI 低於 300ms」；impeccable operate.md:41 是 150–250ms，motion.md:100 對話框 250–450ms。spec 的「UI 上限 150–250ms」只適用工具介面，modal 要另外例外，否則 reviewer 會誤報。
- 點擊目標：WCAG 2.5.8 下限 24px（impeccable audit.md:50、Addy），啟發式 44px（adapt.md:46），Android 48dp（android.md:20）。建議模組寫「硬性 24、建議 44」，並標明 44 是啟發式不是違規（better-accessibility SKILL.md:16）。
- 間距尺度：layout.md:49 主張 4 為底而非只用 8；ceorkm 的 SKILL.md:58-62 區塊內距 24–96px 與高密度 dashboard 衝突。operate 模組以 interface-design 的 4 為底，不收 ceorkm 的大間距。

## 各模組新增（附 path:line；路徑起點 .fankeel/tmp/design-skills/repos/）

- operate：impeccable reference/operate.md:32（控制項 7 態）、:34-37（skeleton、可教學的空狀態、被 overflow 裁切的下拉改用 dialog/popover）、mode-operate.md:7/15/17（單一灰加一個強調色不算克制；mockup 要用真資料、單位與一個值得看的狀態）；taste-skill references/app-screens.md:17-31、:498-526（控制高 28–40、KPI 值 16–40、答案數字 ≥1.3 倍同級）、:547-555（delta 用好壞不用升降）、:602-641（圖表 3–5 條格線、一圖一色相）、:685-700（表格列高 36–53）、:1033-1065（零、缺值、載入、錯誤四種狀態）；interface-design reference/examples/system-precision.md（密集版 4px 底、按鈕 32、卡片內距 12）；critique.md:374-394（每決策點 ≤4 選項、主按鈕 1 個、頂層 nav ≤5）。
- mobile-web：mobile-native SKILL.md:112/124/156/228/251/259（inputmode、touch-action、overscroll、theme-color、interactive-widget、text-size-adjust）；impeccable adapt.md:221-264（pointer:coarse 加大內距、safe-area 的 max()）、:302（表格變卡片）；app-screens.md:1071-1116（側欄收成 48px 頂欄或 4–5 項底欄、KPI 手機版兩欄、表格變兩行列且不橫向捲動、圖表 160–200px）。
- motion：STANDARDS.md:7-14（頻率決定要不要動畫、鍵盤觸發不動畫）、:53（不從 scale(0) 起）、:106-107（長按與放開不對稱）、:176 與 animate.md:77（reduced-motion 是變溫和不是歸零，全域 0.01ms 要標為缺陷，audit.md:15）、animate-RECIPES.md:161-166（不對 auto 做高度動畫）。
- a11y：better-accessibility（jakubkrehel_skills）hit-areas.md:155/161、SKILL.md:30（焦點環對相鄰色 3:1）、:77（大字 24px 或 18.67px 粗體）、motion-and-zoom.md:262-280（400% 縮放只允許垂直捲動、timed toast ≥5s 且懸停暫停）、semantics-and-aria.md:279-322（landmark 標籤、可見標籤須在可存取名稱內）、forms.md:300-326。Addy WCAG.md:54 的 1.4.12 只說「內容須能適應文字間距變動」，沒有 1.5/0.12em 數字，是容忍覆寫的測試，不是要我們設的值。注意 Addy SKILL.md:105-107 的大字門檻（18px/14px 粗）與 WCAG 定義不同，不要採用。
- data-extremes：break-ui CATALOG.md:19-28（疊加變音符被緊行高裁切、emoji 與 ZWJ 被 slice 拆開）、:41-42（版本號不可用尾端截斷）、:52-59、:65-75（0、1、千分位、緊湊記法、負數、null）、:81-111（集合、時間、圖片極端比例、全狀態並存）；harden.md:68-70/222/233；onboard.md:187-192（空狀態五種）；build-dashboard 資料量表（<1k 內嵌…>100k 不在前端，行號未能核實）。

## 授權（可否散布）

- MIT：emilkowalski（LICENSE:1-13）、taste-skill（Leonxlnx，CHANGELOG.md:130 要求找到的圖片須註明出處）、interface-design（Damola Akinleye）、addyosmani 兩個 repo、jakubkrehel_skills。重述規則、附來源標籤即可。
- Apache-2.0：impeccable（NOTICE.md:3-9 說 ios.md、android.md 改寫自 ehmo/platform-design-skills，MIT，故這兩檔若要借用須註明出處）；anthropics_knowledge-work-plugins（Apache 2.0，著作權欄是未填樣板，LICENSE:190）。
- ceorkm_mobile-app-ui-design：沒有 LICENSE 檔，只有 README.md:5 的 MIT 徽章與 :129 一句話，沒有著作權人。建議當作授權不明，不收進模組。
- jakubantalik/transitions.dev：判官已排除；本輪未重讀。

## CJK 風險（不可原樣匯入）

taste-skill type.md:73/98（字距 -0.035em、行高 0.95/1.5）、app-screens.md:902-903（行高 1.43）、apple-design:230/241（負字距、標題行高 1.05）、build-dashboard 大寫標籤加 0.5px 字距、ui-cheatsheet.md:7-8（-0.02em 與 65ch 是拉丁專用）、optimize.md:75（unicode-range 只含基本拉丁，CJK 會退回後備字體）、quieter.md:60（字重降到 500 對 CJK 細筆畫偏弱，為 reader 推論）。所有 Draw 規則要明寫「僅限拉丁文字」或乾脆不收這些數字。

## 使用者要求再讀後的補充

- build-dashboard SKILL.md:848-851 資料量表（<1,000 列直接嵌入、>100,000 列不適合前端）；:882-885 折線每序列 <500 點、長條 <50 類、散佈上限 1,000、圖多時 animation:false；:890 表格可見列 100–200 再分頁。行號已核實，可進 operate 模組的 Draw 與 Review。
- critique.md:521-642 是 Nielsen 十項啟發式的 0–4 評分表（錯誤預防、辨識優於回憶、彈性、極簡、錯誤復原、說明文件），屬評分框架不是可檢核規則；只有「破壞性動作前確認、自動存檔、圖示要有標籤、錯誤訊息就近且不清表單」幾條可借，且與已收的 critique.md:700-794 重疊，不新增模組。
- taste-skill library/app.json（version 1）有 7 組 styles（含 tokens 與色彩預算，如 achromatic-ledger 彩色像素 <1%）、5 種 shells（如 open-plane 側欄 230–256px、導覽列高 32）、25 種 screen patterns（如 KPI 條加主圖加側欄）。是 operate 可參考的具體數值，但與 app-screens.md 同源（同為 23 張畫面的研究），不另增規則；全是拉丁介面基準，字級與行高不匯入。

## 其他

- taste-skill library/*.json 是整包資料與頁面藍圖（sites 877KB、photos 為 Picsum ID），不是規則，不收；只有 app.json 有 token 組與 shell 幾何，reader 未讀內文。
- 純 tooling、無規則：impeccable 的 document/init/live/live-setup/hooks/doctor/visualize、improve-animations/PLAN-TEMPLATE.md。

planned, not built: 7 頁，皆與本任務無關。
not found: 無（本輪是讀固定檔案，不是找詞）。
unknown: apple-design 本文大部分、anthropics design/ 其他 reference 只 grep、animate-expo/RECIPES.md 未讀；build-dashboard 行號、app.json 內文與 critique.md 評分表已於補讀中讀完。
skipped: 未跑 survey.js 掃描，因為標的是第三方複本；taste-skill 的七個大型 json 只看結構；imagery.md 只讀標題與數字。
users: none — 這個任務改的是 skill、agent 與腳本，沒有前端畫面。
class: architectural — 新目錄、新 lib、改 design 站流程，與上一站相同。
route: unchanged

reads:
docs/90-agent/plans/2026-11-04-design-rule-modules-design.md — 要依本報告改的 spec
.fankeel/tmp/design-skills/repos/emilkowalski_skills/skills/review-animations/STANDARDS.md — motion 的時長表與例外
.fankeel/tmp/design-skills/repos/leonxlnx_taste-skill/skills/taste-skill/references/app-screens.md — operate 與 mobile-web 最多的具體數字
.fankeel/tmp/design-skills/repos/jakubkrehel_skills/skills/better-accessibility/SKILL.md — a11y 清單的主要來源
.fankeel/tmp/design-skills/repos/emilkowalski_skills/skills/break-ui/CATALOG.md — data-extremes 清單

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 提煉 71 個設計 skill 進 fankeel-design","options":[{"label":"Go to Design (Recommended)","description":"補讀已完成：build-dashboard 資料量表與圖表上限已核實，app.json 與 critique 評分表沒有新增規則。五模組不變，時長例外、24/44 目標、4 為底間距寫進 spec；ceorkm 與 taste-skill json 不收，拉丁字距與行高不匯入。"},{"label":"Stay in Survey","description":"還要補讀 apple-design 本文與 anthropics design/ 其他 reference；影響很小。"},{"label":"暫停","description":"先放著，不做任何改動，之後再回來。"}],"multiSelect":false}],"next":"design：依補讀結果修訂規則模組 spec，再進 plan"}
```
