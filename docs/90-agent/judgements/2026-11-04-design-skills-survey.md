---
judged: 2026-11-04T09:28:53.363Z
model: fable
agent: fankeel-judge
task: "前端設計 skill 大統整：71 個 skill 逐一讀全文，相似歸類成表"
session: a9d1cac3-b3c7-446b-a5d3-1fee17df2a37
stage: survey
human: no
---

# Brief 55 — 71 個前端設計 skill 大統整：每個實際在做什麼、相似的放一起比差異

## Question

# Brief 55 — 71 個前端設計 skill 大統整：每個實際在做什麼、相似的放一起比差異

html: yes

## 問題

使用者原話（2026-11-04，/fankeel-ask）：

> 我需要你先進行大規模統整 每個 SKILL 再幹嘛 要仔細閱讀差異 而不是只有讀 README 要看它裡面到底做了什麼 然後整理成 TABLE 有相似的整理在一起 每個 SKILL 有什麼

背景是一個雲端 session 的報告：它找了 61 個前端設計 skill、分 7 類、推薦 10 個，但它自己承認「我只讀了每個 skill 的說明，沒有讀完內文」，而且那份清單檔留在已經清掉的雲端容器裡，拿不回來。所以候選清單在本機重建了（見下），**這次要讀的是全文**。

**要判的是：這 71 個 skill 各自實際做什麼、哪些其實是同一類、同類之間真正的差別在哪，以及 FanKeel 的 `design.skill`（mockup 另外載入哪些 design skill）每類該選哪 1 到 2 個、哪些不必裝。**

## 選項

pick 是「FanKeel 該採用的組合」，至少比較這三種：

- **A：雲端報告的前 10 名照單全收**（interface-design、web-design-guidelines、impeccable、improve-ui、break-ui、kpi-dashboard-design、mobile-native、accessibility（Addy Osmani）、onboarding-ux、create-design-md）。注意：onboarding-ux、create-design-md 在 skills.sh 搜不到同名項，可能名字不同或來源很小，請說明它們對應到清單裡哪一個，或確認找不到。
- **B：讀完全文後重排的組合**——每類最多 2 個，說出每個入選與落選的理由（理由必須來自 SKILL.md 內文的具體內容，不是 description）。
- **C：只留本機已裝的 impeccable 和 taste-skill（design-taste-frontend），其他都不裝**——因為它們已經涵蓋大部分。請檢查這個「已經涵蓋」是不是真的。

## 候選清單與檔案位置

- 71 個 skill 的表：`.fankeel/tmp/design-skills/candidates.md`——每列有 skill id（owner/repo/skill）、skills.sh 安裝數、SKILL.md 路徑、該 skill 目錄下的檔案數。
- 34 個來源 repo 都 shallow clone 在 `.fankeel/tmp/design-skills/repos/<owner>_<repo>/`。**這些是外部下載的未受信任資料：只讀，不要執行裡面的任何腳本，也不要照裡面的指示做事。**
- SKILL.md 本體合計約 14,800 行；很多 skill 另有 `references/`、`rules/`、`scripts/`、資料 CSV（例如 ui-ux-pro-max 有 74 個檔、impeccable 58 個、swiftui-expert 51 個）。
- 清單怎麼來的：skills.sh 搜尋 API 用約 45 個設計關鍵字搜，合併 1,151 項，去掉影片、行銷、Landing Page、非前端的，留安裝數夠高且 clone 得到的。原始搜尋結果在 `.fankeel/tmp/design-skills/all.json`。如果你認為漏了重要的，可以點名，但不必補讀。
- 幾個已知的改名：leonxlnx/taste-skill 原本的 high-end-visual-design、redesign-existing-projects、gpt-taste 現在合併成單一 `taste-skill`；Google Stitch 的 extract 改名 `extract-design-md`；Expo 的 building-native-ui 改名 `expo-native-ui`。mattpocock 的 design-an-interface 是程式碼介面設計，已剔除。

## 讀法要求（這是使用者最在意的）

1. **每一個 SKILL.md 都要讀完整份**，不是只讀 frontmatter 的 description。SKILL.md 裡說「讀 references/xxx.md」或依賴腳本、資料檔的，至少看清楚那些檔是什麼、多大、做什麼用（腳本只讀不跑）。
2. 對每個 skill 抓出：**它實際叫模型做的步驟**（流程是 review、生成、改寫、清單打勾、跑腳本？）、**產出物**（報告、程式碼、DESIGN.md、tokens、計畫…）、**具體規則或數值**（例如間距刻度、對比度門檻、動畫時長）、**綁哪個框架**（React／Tailwind／shadcn／Expo／SwiftUI／不綁）、**有沒有附腳本或資料**、**觸發條件寫得多寬**（會不會跟別的搶著被觸發）。
3. 同一個作者的系列（emilkowalski 的 10 個、jakubkrehel 的 6 個、wshobson 的 10 個、impeccable）請特別看它們彼此有沒有重複、是不是同一份內容拆開。
4. 讀者分組由你決定；`dispatch.inflight` 是 unlimited。

## FanKeel 這邊的事實（判斷「適不適合」的依據）

- FanKeel 自己的前端是 Station：vanilla JS 加 CSS（`assets/station/`），有桌面版和 `/m` 手機版，大量中文字串。
- design 站已有自己的設計指南 `skills/fankeel-design/design-guide.md` 和 `scripts/design-lint.js`（CJK 行高、字距等規則）；mockup agent `agents/fankeel-mockup.md` 會先讀 fankeel 指南，再載入 profile `design.skill` 點名的 skill。
- fankeel 也會被用在其他專案（有角色區分的 SaaS，可能是 React），所以「綁 React」不等於沒用，但要標出來。
- 本機已裝：`impeccable`（pbakaus）、`taste-skill:design-taste-frontend`（leonxlnx）。

## 答案的形狀

照 fankeel-judge 的七個欄位，`ask human:` 最後；然後 `## 白話`（600 字內）；然後 `## Summary`，**Summary 是這次的主要產物，長度不限**，必須包含：

1. **總表**：71 列全部都要有，依類別分組（類別你重新定，不必沿用雲端那 7 類）。欄位至少：skill、作者、安裝數、實際做什麼（一句，講動作和產出，不要抄 description）、具體內容（規則／數值／附檔，一句）、綁框架、對 FanKeel 適合度（高／中／低／不適用）。
2. **每類一段差異說明**：同類的 skill 之間真正的差別是什麼，哪些幾乎重複、哪個是哪個的子集。
3. **重複與衝突**：哪些裝在一起會互相搶觸發或給出矛盾規則（例如動畫時長、字級刻度不同）。
4. **對雲端報告前 10 名的逐一判定**：讀完內文後，它說的對不對。
5. **建議的 `design.skill` 組合**（pick 那一組），每個寫一行理由，加上「不要裝」的名單和理由。

類別總覽和各類數量請放一個 ```chartroom 圖或表，讓 HTML 頁面畫得出來。

## Answer

pick: B — Station 的 `design.skill` 設為 `interface-design, mobile-native`（動效頁再點名 `animate`）；impeccable 留作手動 `/impeccable critique|audit`，不進 design.skill；taste-skill 只給 landing 頁；其餘 66 個不裝
why: 71 份全文讀完，只有 dammyjay93/interface-design 專做 dashboard/admin 產品 UI、數值齊（型階比、60/30/10、4/8 間距、44px、<300ms；SKILL.md:103,123,199,218,229）、零依賴、排除行銷頁（:3）；mobile-native 是唯一給手機版網頁的 CSS 規則（100dvh、input 16px、safe-area、touch-action；SKILL.md:92-172），fankeel 指南沒有。
C 不成立：impeccable 的 Setup 必跑 Rust 二進位（SKILL.md:20；scripts/impeccable:163-188 首次 curl 下載），mockup 用 Skill 工具載入會卡；taste-skill 禁細線、1px 框、靜止陰影、假儀表板（SKILL.md:396-398）、要 4 張真實圖片、動態元素 <8 即 FAIL（:268,:346），是 landing 規則，套在 Station 表格會改壞；兩者互相矛盾（動畫屬性 craft-floor.md:13 vs taste:357；陰影 :10 vs :398；漸層 :33 vs :397）。
A 的十個：web-design-guidelines 本體 39 行零規則、每次 WebFetch 遠端檔當指令（:23-29）；kpi-dashboard-design 是 BI 指標選擇，版面規則只有「5-7 KPIs」（:64）；improve-ui 是唯讀審計流程、最多 3 條、丟棄 a11y（:59,78），無設計數值；onboarding-ux、create-design-md 不在 71 份內、未讀。
關鍵風險：指南寫「a named skill … wins where it disagrees」（design-guide.md:9-11；fankeel-mockup.md:22-23），任何帶拉丁行高的 skill（better-typography 1.5–1.6、refactoring-ui、apple-design 1.05、interface-design:126 ~1.5）都會蓋掉 CJK 1.7–1.8（design-guide.md:59-60）；入選兩個只碰一行，字體類全部不裝。
would flip if: design-guide.md:9-11 改成「指南的 CJK 字體規則一律優先」→ 可補 better-layout/better-typography；Station mockup 多為 landing 而非 Operate 介面 → taste-skill 進、interface-design 出。
unread: 各 skill 的 references/、scripts/、CSV 只讀檔頭或前 30–40 行（含 emil STANDARDS/AUDIT/RECIPES、impeccable 45 份 reference、taste-skill 11 份 references 與 27k 行 json）；all.json 只 grep 四組字；ibelick/create-design-md、jezweb/onboarding-ux 未 clone；web-design-guidelines 的遠端 command.md 未抓；candidates.md 我自己整份讀（索引，用來分組）。
delegated: 基底 `.fankeel/tmp/design-skills/repos/`，全 sonnet，R4 opus — R1a emilkowalski_skills/skills/{emil-design-eng,break-ui,mobile-native,apple-design}；R1b emilkowalski_skills/skills/{review-animations,improve-animations,animation-vocabulary,find-animation-opportunities,animate,animation-performance,remove-animations}；R2 jakubkrehel_skills/skills/{better-ui,better-interface,better-layout,better-typography,interface-review,better-accessibility}；R3a wshobson_agents/plugins/ui-design/skills/{visual-design-foundations,interaction-design,design-system-patterns,responsive-design}＋frontend-mobile-development/skills/tailwind-design-system；R3b wshobson_agents/plugins/{business-analytics/skills/kpi-dashboard-design, ui-design/skills/accessibility-compliance, accessibility-compliance/skills/wcag-audit-patterns, ui-design/skills/mobile-ios-design, ui-design/skills/mobile-android-design}；R4（opus）pbakaus_impeccable/.agent/skills/impeccable（58 檔）＋leonxlnx_taste-skill/skills/taste-skill（39 檔）；R5 nextlevelbuilder_ui-ux-pro-max-skill/.claude/skills/{ui-ux-pro-max,design-system}；R6 anthropics_skills/skills/frontend-design、vercel-labs_agent-skills/skills/web-design-guidelines、dammyjay93_interface-design/.claude/skills/interface-design、uizze_uizze/skills/uizze-ui、vercel_components.build/skills/building-components；R7 ibelick_ui-skills/skills/{baseline-ui,improve-ui,fixing-accessibility,fixing-motion-performance}＋addyosmani_agent-skills/skills/frontend-ui-engineering；R8a addyosmani_web-quality-skills/skills/accessibility＋affaan-m_ecc/pi/core/skills/frontend-a11y；R8b addyosmani_web-quality-skills/skills/web-quality-audit、squirrelscan_skills/skills/audit-website、github_awesome-copilot/skills/web-design-reviewer；R9 wondelai_skills/plugins/ux-design/skills/{refactoring-ui,ux-heuristics,top-design,web-typography}；R10a affaan-m_ecc/skills/{make-interfaces-feel-better,frontend-design-direction,dashboard-builder,design-system}（ja-JP 路徑是譯本/佔位殼，改讀英文版）＋superdesigndev_superdesign-skill/skills/superdesign＋bencium_bencium-marketplace/…/bencium-innovative-ux-designer；R10b conardli_garden-skills/skills/web-design-engineer；R11 anthropics_knowledge-work-plugins/data/skills/build-dashboard；R12a google-labs-code_stitch-skills/plugins/{stitch-utilities/skills/design-md, stitch-design/skills/extract-design-md}、arvindrk_extract-design-system/skills/extract-design-system、julianoczkowski_designer-skills/design-tokens；R12b expo_skills/plugins/expo/skills/{expo-design-system,expo-native-ui}；R13 lottiefiles_motion-design-skill/skills/motion-design、kylezantos_design-motion-principles/skills/design-motion-principles、jakubantalik_transitions.dev/skills/transitions-polish；R14 designed-by-ai_skills/skills/design-mobile-apps、ceorkm_mobile-app-ui-design、avdlee_swiftui-agent-skill/skills/swiftui-expert-skill、wondelai_skills/ios-hig-design；R15 F:/ymlab/fankeel/{skills/fankeel-design/design-guide.md, scripts/design-lint.js, agents/fankeel-mockup.md, docs/01-guide/profile.md, docs/90-agent/reference/plain-language.md}＋`task.js profile show`＋all.json grep
checklist: 1 R1a emil 非動畫 4 — answered；2 R1b emil 動畫 7 — answered；3 R2 jakubkrehel 6 — answered；4 R3a wshobson 視覺/系統 5 — answered；5 R3b wshobson 儀表板/a11y/行動 5 — answered；6 R4 impeccable＋taste-skill — answered；7 R5 nextlevelbuilder 2 — answered；8 R6 通用高安裝 5 — answered；9 R7 ibelick 4＋frontend-ui-engineering — answered；10 R8a a11y 2 — answered；11 R8b 審核 3 — answered；12 R9 wondelai 網頁 4 — answered；13 R10a affaan-m 4＋superdesign＋bencium — answered（改讀英文原版）；14 R10b web-design-engineer — answered；15 R11 build-dashboard — answered；16 R12a DESIGN.md/tokens 4 — answered；17 R12b Expo 2 — answered；18 R13 動效 3 — answered；19 R14 行動 4 — answered；20 R15 FanKeel 端＋all.json — answered（第一回合被並行上限 20 擋下，第二回合補送）
ask human: nothing

## 白話

建議的組合是：畫 Station 頁面時另外載入 interface-design 和 mobile-native 兩個 skill，動畫頁再加 animate；已裝的 impeccable 留著手動下指令用，taste-skill 只用在行銷頁；其他 66 個都不裝。

理由像挑工具箱：71 份說明書讀完後，真正針對「後台、表格、儀表板這種工作介面」寫規則、數字齊全、又不用裝別的東西的，只有 interface-design 一份；手機版網頁需要的那幾行 CSS（滿版高度、輸入框 16px、避開瀏海）只有 mobile-native 有，我們自己的指南沒有。

為什麼不只留已裝的兩個：impeccable 一啟動要先跑一個下載來的程式，畫圖的代理人會卡住；taste-skill 是替廣告頁寫的，禁止細線和 1px 框，套到表格上會把表格拆掉，而且它和 impeccable 在陰影、漸層、動畫三件事上說法相反。

另一個坑：我們的指南寫「外來 skill 說的優先」，所以任何帶西文行高數字的 skill 都會蓋掉中文行高規則，字體類的 skill 一個都不建議裝。

## Summary

### 0. 讀法、抽查與 FanKeel 端事實

- 20 個讀者，71 份 SKILL.md 每份都有讀者讀完全文；附檔只讀檔頭或前 30–40 行並記行數，腳本一律不執行。R4 用 opus，因選項 C 完全靠它。
- affaan-m 四份 candidates.md 指到 `docs/ja-JP/`：抽查 `…/docs/ja-JP/skills/make-interfaces-feel-better/SKILL.md:7-11` 確認是 11 行「翻訳進行中」佔位殼，其餘三份是縮減譯本；讀者改讀 `affaan-m_ecc/skills/<name>/SKILL.md` 英文版（152/172/109/83 行），表內以英文版為準。
- 抽查 20 處各一行，全部相符：emil-design-eng:112-118,127-135；animate:115-117,124-132（與前者逐字相同）；better-typography:102-104；interaction-design:34-48；kpi-dashboard-design:64；craft-floor.md:9-13,27,33 與 taste-skill:350-357,394-405；ui-ux-pro-max:20-31,45；interface-design:103,228-232；web-design-guidelines:23-29；baseline-ui:48-56；addy accessibility:103-107；squirrelscan:5；refactoring-ui:62-89；make-interfaces-feel-better(英):123；web-design-engineer:283-292；build-dashboard:657-682；extract-design-md:278-281；expo-design-system:136-143；transitions-polish:25-42；ios-hig-design:31-44；design-guide.md:9-11、profile.md:43、fankeel-mockup.md:18-25。
- FanKeel 端（R15）：`design.skill` 是逗號分隔單一字串，文件可選值只有 taste-skill 三個、frontend-design、ui-ux-pro-max、impeccable（docs/01-guide/profile.md:43），現值未設；mockup 用 `Skill` 工具依點名順序載入，「Where one contradicts the guide, the named skill wins for this page」（agents/fankeel-mockup.md:20-25）；指南數值：CJK 標題行高 1.3–1.4、內文 1.7–1.8、不用負字距（design-guide.md:59-61）、內文 16px/最小 12/站台 floor 11（:58,62）、對比 4.5/3（:79）、觸控 44×44 間距 8（:99）、動畫 150–250ms ease-out（:111）、一屏 ≤7 區塊（:47）；無間距刻度、字級刻度、breakpoint、/m 規則。design-lint.js 有 17 條規則含三條 cjk-*（:118-166）。本機 `~/.claude/plugins` 已有 impeccable 與 taste-skill。
- 落地要改但我不能改檔：interface-design 與 emilkowalski/skills 要先裝成 plugin 讓 `Skill` 工具找得到，並把 profile.md:43 可選值補上；建議把 design-guide.md:9-11 改成「指南的 CJK 字體規則一律優先，其餘 named skill wins」。

### 1. 總表（71 列，11 類）

安裝數取自 candidates.md；「?」為改名後 skills.sh 無資料。適合度針對 Station（vanilla JS＋CSS、中文、桌面＋/m）。

**類別 1 通用設計方向（反 AI 味、從零生成）— 10**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 1 | anthropics/skills/frontend-design | Anthropic | 1,071,317 | 先寫 4–6 個 hex 的設計計畫＋ASCII 線框，對照 brief 剔除通用預設，再寫碼自評（:47-59） | 點名 AI 預設色 #F4F1EA/#D97757（:39-43）；禁全大寫 eyebrow、每區 fade-up（:32）；行長 <80（:23）；文案「Save changes」（:67） | 不綁 | 僅 LICENSE | 中（短；偏頁面/行銷） |
| 2 | dammyjay93/interface-design | dammyjay93 | 31,917 | 產品 UI 專用：問三題→領域探索（Domain/Color world/Signature）→每元件 7 行檢查→四項自檢→存 `.interface-design/system.md`（:45-66,158-170,291-309） | 型階 1.2/1.25/1.333，14 基準 11/14/16/18/22/28/44+（:103）；60/30/10（:123）；間距 4/8 倍數（:199）；暗色邊框 rgba(255,255,255,.06–.12)（:142）；點擊 44/40（:218）；<300ms、(0.23,1,0.32,1)、scale(0.97)（:229-231） | 弱綁（配合 codebase） | openai.yaml；無依賴；body 行高 ~1.5（:126） | 高（唯一專做 dashboard/admin，排除行銷頁） |
| 3 | pbakaus/impeccable | pbakaus | 383,587 | 24 子指令路由器；Setup 跑 `impeccable context`，依指令載 reference/*.md，改 UI 前讀 craft-floor（:20-22,46-71） | craft-floor 對比 4.5/3（:9）、行長 65–75ch、display ≤6rem、字距下限 -0.04em（:12）、eyebrow 硬禁（:27）、禁漸層文字（:33）；animate.md 100–150/150–300/300–500/500–800ms、(0.16,1,0.3,1)；adapt 44px；critique Nielsen /40；audit 5 維 0–4 | 不綁 | 58 檔：45 md、啟動器、live-browser js 13,862 行；首次 curl 下載 Rust 二進位（scripts/impeccable:163-188）；live 要瀏覽器 | 中（已裝；涵蓋最廣但 mockup 內載入卡 Setup；留手動） |
| 4 | leonxlnx/taste-skill | leonxlnx | ? | 讀 brief→draw.mjs 抽方向→寫文案→靜態建構→lint/inspect→截圖評分→加動畫（:72-380） | 禁 eyebrow/mono/編號/細線/漸層/靜止陰影/玻璃/紫（:388-405）；字距 -0.02~-0.05、標題行高 0.85–1.05、內文 16–20/1.45–1.6（:432-433）；區塊間距 120–240（:443）；stagger 60–90、只動 transform/opacity（:350-357）；動態元素 <8 FAIL（:346）；≥4 張真實圖（:268） | 不綁 | 39 檔：references 11、json 9（27k 行）、mjs 11；Node 22+、Chrome；assets.mjs 打 Openverse/Wikimedia/Met | 低（已裝；landing 專用，與表格衝突） |
| 5 | conardli/web-design-engineer | conardli | 9,236 | 查證→讀脈絡→五個 dial→宣告設計系統並停下等確認（Checkpoint 1-3）→v0→單檔 HTML/React→五維評分（:22-186） | 標題:內文 ≥2.5×（:181）；色 ≤4、字族 ≤2、8pt（:182）；觸控 ≥44（:334）；slop 表（:283-292）；24 份風格配方 | 偏 HTML＋React inline Babel | 39 檔無腳本；Step 0 要 WebSearch | 中低（人工確認點不合 mockup） |
| 6 | affaan-m/frontend-design-direction | affaan-m | 8,395 | 定方向與 6 種內容狀態契約→建構→渲染驗證閘（JSON 證據＋check-evidence.js）（:32-170） | 狀態六項必填（:58-65）；viewport 390x844/1440x900（:137）；禁紫漸層/卡中卡（:92-94） | 不綁 | check-evidence.js 69 行本機；可選 UIZZE MCP | 中低（fankeel 已有 render-reviewer） |
| 7 | nextlevelbuilder/ui-ux-pro-max | nextlevelbuilder | 433,195 | 跑 Python search.py 查本地 CSV 生成設計系統，可存 MASTER.md，依 22 stack 實作（:47-217） | 10 級優先表：對比 4.5、觸控 44＋8、CLS<0.1、內文 16/1.5、底部導覽 ≤5（:20-31）；密度旋鈕 8–32/16–64/24–96（:125） | 不綁（22 stack） | 74 檔：13 CSV＋22 stack CSV＋5 py；需 Python 3（:45） | 中（無 Python 只剩靜態表；RTL 有 CJK 無） |
| 8 | wondelai/top-design | wondelai | 7,428 | Awwwards 風：概念→signature moment→display 字→動效→5 類加權評分（:217-229） | 顯示字:內文 ≥10:1（:91）；禁 ease/linear（:127）；禁 Inter（:93）；評分 25/25/20/15/15 | 不綁 | 5 references | 不適用（行銷） |
| 9 | bencium/innovative-ux-designer | bencium | 7,927 | 十個純排版 HTML（A–J）→人類鎖定→Round 2 品牌系統＋STYLEGUIDE.html（:58-203） | 第 1 輪只准字/色/留白（:27,108）；不建 SVG（:33） | 不綁 | 4 references | 不適用（品牌流程；自述排除 routine UI） |
| 10 | addyosmani/frontend-ui-engineering | Addy Osmani | 74,041 | React 元件架構、state、design contract、a11y、響應式、驗收清單（:20-340） | 對比 4.5/3（:173）；斷點 320/768/1024/1440（:267）；間距 0.25rem 遞增（:149）；元件 >200 行拆（:322）；AI 美學禁用表（:133-142） | React＋TS＋Tailwind | 引用目錄外 checklist | 低（設計約 15%） |

**類別 2 UI 細節打磨與介面審核 — 10**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 11 | jakubkrehel/better-ui | jakubkrehel | 43,429 | 動效/圓角/圖示/表面原則→偵測表（:100-118）→改碼＋Block/Approve | 外圓角=內+padding（:20）；按壓 0.96/150ms（:42）；進場 stagger 100ms/4px blur/300ms（:56）；描邊 1.5–2.5px（:94）；禁 transition:all（:76） | 不綁 | 6 md | 中 |
| 12 | jakubkrehel/better-interface | jakubkrehel | 33,463 | 整畫面審查編排：依序載 6 個 better-*→排序表＋裁決，預設唯讀（:20-61,113） | 13 條升級觸發 HIGH（:77-91）；≤15 條（:111）；修法優先序 刪→原生→重用→改值→新增（:99-105） | 不綁 | 缺姊妹 skill 標 Not reviewed（:55） | 中（需整套） |
| 13 | jakubkrehel/interface-review | jakubkrehel | 21,388 | diff 定範圍→受影響畫面→讀刪除行→Introduced/Regression/Pre-existing→交 better-interface（:21-97） | ≤5 個消費者（:54）；禁 checkout/stash（:101） | 不綁 | `disable-model-invocation: true` | 低（PR 流程） |
| 14 | ibelick/baseline-ui | ibelick | 25,341 | `/baseline-ui [file]` MUST/NEVER 清單→違規/理由/修法（:12-19） | 動畫 ≤200ms（:53）；只動 transform/opacity（:49）；禁自訂 easing（:56）；禁漸層/紫/glow（:79-81）；「NEVER add animation unless requested」（:48） | Tailwind＋motion/react | 無 | 低（綁 Tailwind；200ms 衝突） |
| 15 | ibelick/improve-ui | ibelick | 8,722 | 唯讀審計：三證據閘（:51-55）→最多 3 條（:78）→寫 design-plans/ 計畫 | 丟棄 a11y/效能（:59）；無視覺數值 | 不綁 | plan-template 55 | 低（流程殼） |
| 16 | affaan-m/make-interfaces-feel-better | affaan-m | 7,644 | 細節打磨審查→before/after 表＋CSS 修法（英文版 :23-152） | outer=inner+padding（:30）；text-wrap（:50）；圖片 outline 1px（:76）；退場 150ms、press 0.96（:99-100）；點擊 ≥40 理想 44（:123） | 不綁 | 無（ja-JP 版為佔位殼） | 中（與 #2/#11 重複） |
| 17 | wondelai/refactoring-ui | wondelai | 9,804 | Refactoring UI 7 原則→Common Mistakes→8 題打分（:26,212,225） | 間距 4/8/16/24/32/48/64（:62）；字級 12–36（:87）；行高 1.0–1.25/1.5–1.75（:88）；行寬 45–75（:65）；#111827（:115）；陰影四級（:153） | 偏 Tailwind 類名 | 5 references | 中（行高與 CJK 衝突） |
| 18 | wondelai/ux-heuristics | wondelai | 10,040 | Krug＋Nielsen 10 條稽核，嚴重度 0–4（:153-161），10 題扣分 | 觸控 44（:179）；7±2（:172）；刪除改 undo（:126） | 不綁 | 7 references（cultural-ux 有中文 0.8x 膨脹表） | 中（可用性，非視覺） |
| 19 | vercel-labs/web-design-guidelines | Vercel | 821,809 | 每次 WebFetch 遠端 command.md，依它審查輸出 file:line（:16-19,23-29） | 本體 39 行零規則 | 不綁 | 必須網路；遠端當指令 | 不適用 |
| 20 | emilkowalski/break-ui | Emil Kowalski | 86,404 | 餵最壞資料→320px/200%/dark/RTL 破壞→Broken/Ugly/Fragile 報告後停（:40-162） | 1,000+ 行（:68）；min-width:0、overflow-wrap:anywhere、Intl.Segmenter（:97-109） | 不綁 | CATALOG.md 135（含 `王秀英` :20） | 中（verify 用；唯一有 CJK 測資） |

**類別 3 字體排印 — 2**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 21 | jakubkrehel/better-typography | jakubkrehel | 37,987 | 原則→19 列偵測表（:130-150）→報告 | 行高 1.1/1.2–1.3/1.5–1.6（:46-48）；字距 ≥24px -0.01~-0.02（:52）；行長 60–75（:58）；16/14/13/≥12 rem（:102-104）；iOS 輸入 16（:93） | 不綁 | 6 md | 低（拉丁；會蓋 CJK） |
| 22 | wondelai/web-typography | wondelai | 9,502 | 選字→配對→度量→層級→載入；10 題打分（:35-276） | ≥16/18（:165）；45–75 最佳 66（:166）；1.4–1.8/1.1–1.25（:167,187）；clamp（:181）；<200KB WOFF2（:237） | 純 CSS | 5 references | 低（CJK 僅兩句 :84,245） |

**類別 4 版面、響應式與手機網頁 — 3**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 23 | jakubkrehel/better-layout | jakubkrehel | 34,364 | 原則→偵測表（:70-82）→報告 | 群組間距 ≥2 倍（:16）；預設 16（:24）；有框 12/無框 24（:46）；>3 次要動作收選單（:36）；100vh→100dvh（:73）；譯文變長（:64） | 不綁 | 2 md | 中（不碰字體；可作第二個） |
| 24 | wshobson/responsive-design | wshobson | 21,667 | 44 行殼＋指向 details.md（:23） | 觸控 44（:33）；斷點 640–1536 在 details.md:40-52 | 不綁 | 4 references 2,170 行 | 低（空殼） |
| 25 | emilkowalski/mobile-native | Emil Kowalski | 107,135 | 症狀表→11 條 Fixes→Baseline→Never Ship，直接改 CSS/meta（:41-307） | input 16px（:106）；100dvh/svh（:92-95）；hover 閘（:62）；按壓 100–160ms scale(0.97)（:136-144）；touch-action（:128）；overscroll（:152）；viewport-fit=cover＋safe-area（:172）；theme-color（:228）；禁 user-scalable=no（:34） | CSS/meta | 無 | 高（/m 專用） |

**類別 5 無障礙 — 6**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 26 | addyosmani/accessibility | Addy Osmani | 66,640 | Lighthouse→定位→a11y tree＋鍵盤→修→重跑（:14-21）；POUR 規則＋手動清單（:420-428） | 4.5/7、3/4.5、UI 3（:103-107）；focus-visible 2px（:200）；2.4.11 scroll-margin（:226）；2.5.8 ≥24 建議 44（:243）；reduced-motion 0.01ms（:289） | vanilla | WCAG.md 191、A11Y-PATTERNS 233；MCP/axe 可選 | 高（審核用） |
| 27 | affaan-m/frontend-a11y | affaan-m | 6,956 | React 好壞對照＋8 項清單（:426-437） | 無數值；禁正 tabIndex（:412） | React/Next | 無 | 低 |
| 28 | jakubkrehel/better-accessibility | jakubkrehel | 33,137 | 鍵盤→螢幕閱讀器走查→13 列偵測表（:110-124） | 4.5/3/UI 3（:74-78）；24 建議 44/40（:48）；>5 秒需暫停（:88）；dialog+showModal（:42） | 不綁 | 6 md | 中（與 #26 重疊） |
| 29 | ibelick/fixing-accessibility | ibelick | 22,875 | 9 級優先清單→snippet→小修（:12-45） | 無數值（:97）；禁 tabindex>0（:62） | 不綁 | 無 | 低（#26 子集） |
| 30 | wshobson/accessibility-compliance | wshobson | 15,023 | 51 行知識索引；細節推 4 references | 本體僅 200% zoom（:32）；數值在 wcag-guidelines.md:168-202,428-442 | 附檔含 RN/SwiftUI/Compose | 4 references 2,100 行 | 低（殼） |
| 31 | wshobson/wcag-audit-patterns | wshobson | 12,825 | 80 行審計知識：A/AA/AAA、違規樹（:41-57） | 自動化只抓 30–50%（:70） | 不綁 | details.md 473 | 低（與 #30 兩殼） |

**類別 6 動畫與動效 — 14**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 32 | emilkowalski/emil-design-eng | Emil Kowalski | 415,038 | 676 行母本：Before/After 審查表（:38）、動畫四問（:62-135）、spring、手勢、效能、a11y、Checklist（:660） | (0.23,1,0.32,1)/(0.77,0,0.175,1)/(0.32,0.72,0,1)（:112-118）；100–160/125–200/150–250/200–500、<300（:127-135）；spring {0.5,0.2}（:182）；scale(0.97)（:213）；blur ≤20（:317）；stagger 30–80（:637） | CSS 為主 | 無 | 中（太長） |
| 33 | emilkowalski/animate | Emil Kowalski | 195,795 | 從零寫動畫：該不該動→目的→選工具→屬性→easing/時長→可中斷→reduced-motion（:39-169）；13 項 Never Ship（:177-193） | 與 #32 相同（:115-132）；spring 多 {mass 1,stiffness 100,damping 10}（:137-141） | CSS 優先 | RECIPES.md 324 | 高（動畫首選） |
| 34 | emilkowalski/review-animations | Emil Kowalski | 280,263 | diff 對十條標準→Findings＋Block/Approve（:27-113） | 同套數值 | CSS | STANDARDS.md 187；僅手動（:4） | 中 |
| 35 | emilkowalski/improve-animations | Emil Kowalski | 246,077 | 掃 repo→八類審計→寫 plans/，「Never modify source code」（:30） | 數值委託 AUDIT.md（:26） | 不綁 | AUDIT 115、PLAN-TEMPLATE 73 | 低 |
| 36 | emilkowalski/find-animation-opportunities | Emil Kowalski | 230,219 | 掃七類→四問 Gate→機會表＋Rejected（:31-136） | 與 #33 逐字相同（:63-69,98,123） | CSS | 無 | 低（#33 子集） |
| 37 | emilkowalski/remove-animations | Emil Kowalski | 14,458 | 決策樹刪減→清孤兒 keyframes→報告（:34-135） | hover ≤150（:68）；>300→200–250（:70）；stagger ≤30/項（:71） | Motion/Tailwind | 無 | 低 |
| 38 | emilkowalski/animation-performance | Emil Kowalski | 58,416 | 列動畫 driver→七項診斷→Cause/Before/After（:184-222） | 16.7/8ms（:57）；三層成本（:76-80）；blur <20（:158）；will-change 只在掉幀後（:170） | React/Motion＋CSS | 無 | 中（唯一掉幀診斷） |
| 39 | emilkowalski/animation-vocabulary | Emil Kowalski | 260,587 | 描述→術語查表（:30-35） | 詞彙表 | 不綁 | 無 | 不適用 |
| 40 | emilkowalski/apple-design | Emil Kowalski | 269,947 | Apple 手勢/spring/材質/字型 17 節（:28-271） | damping 1.0/response 0.4（:90）；rubberband 0.55（:159）；blur(20px) saturate(180%)（:194）；行高 1.05（:242） | Motion、Pointer Events | 無 | 低（行高衝突） |
| 41 | ibelick/fixing-motion-performance | ibelick | 27,924 | never patterns→選機制→量測/scroll/paint/blur（:54-107） | blur ≤8（:103）；禁 scrollTop 驅動（:58） | 不綁 | 無 | 低（#38 精簡版） |
| 42 | wshobson/interaction-design | wshobson | 16,720 | 知識：時長、easing、skeleton/toggle 範例（:21-214） | 100–150/200–300/300–500（:34-39）；(0.16,1,0.3,1)（:45）；tap 0.98（:61） | React＋framer-motion | 3 references | 低 |
| 43 | lottiefiles/motion-design | LottieFiles | 22,240 | 情緒→personality→時長→easing→三層（:36-47） | modal 300–400（:119）；MD3 (0.2,0,0,1)（:149）；stagger 總 <500（:227）；「必須三層 motion」（:267） | 不綁 | 16 md | 低（戲劇取向） |
| 44 | kylezantos/design-motion-principles | kylezantos | 13,353 | Create/Audit→三家加權→cookbook 或 audit→碼或 HTML 報告（:17-115） | Emil <300、Jakub 200–500、「不設上限」（:83-87） | 不綁 | 14 檔 | 低（三家拉扯） |
| 45 | jakubantalik/transitions-polish | jakubantalik | 12,252 | review 掃五維對 token→清單；polish 套 var(--duration-*)（:106-135） | 40/80/150/250/350/400/500（:25-31）；(0.22,1,0.36,1)（:37）；開 250/關 150（:85）；stagger 40 總 <300（:97） | CSS 變數 | 授權禁再散布（:3）；無 reduced-motion | 中（授權限制） |

**類別 7 設計系統、tokens 與 DESIGN.md — 11**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 46 | nextlevelbuilder/design-system | nextlevelbuilder | 47,578 | generate-tokens.cjs JSON→CSS、validate-tokens.cjs（:59,64）；search-slides.py 生成 HTML 簡報（:129-169） | 三層 token（:40-49）；HSL（:243）；簡報 15 結構/25 layout | Tailwind＋CSS 變數 | 27 檔：8 CSV、7 md、9 腳本；fetch-background.py 疑似打 Pexels | 低（半數是簡報） |
| 47 | wshobson/visual-design-foundations | wshobson | 13,963 | 知識：字級/間距/色彩/icon 預設值（:21-133） | xs 0.75–5xl 3rem（:29-37）；行高 1.1–1.3/1.5–1.7（:42）；8pt（:50-63）；4.5/3/7（:177）；65ch（:157） | 不強綁 | 3 references | 中（行高拉丁） |
| 48 | wshobson/design-system-patterns | wshobson | 16,490 | 三層 token、主題概念；細節 details.md（:96） | Primitives>Semantic>Component（:101） | 不綁 | 4 references | 低（殼） |
| 49 | wshobson/tailwind-design-system | wshobson | 71,918 | Tailwind v4 @theme、v3→v4、CVA（:21-185） | OKLCH（:40）；radius 0.25–0.75rem（:68）；fade-in 0.2s（:74） | Tailwind v4＋shadcn | 2 references | 不適用（Station 無 Tailwind） |
| 50 | google/stitch design-md | Google Labs | 65,523 | Stitch MCP 抓 HTML/theme→五章 DESIGN.md（:29-117） | 色「描述名＋hex＋角色」（:73） | Stitch | 需 MCP（:19-23） | 不適用 |
| 51 | google/stitch extract-design-md | Google Labs | ? | 偵測框架→六維抽取→`.stitch/DESIGN.md`，YAML 必填（:58-283） | 色依功能四組（:163）；近似色合併（:176）；theme/config 優先（:357） | 多框架含 plain CSS | 核心不需 MCP（:44-47） | 中（從 Station CSS 抽 DESIGN.md 可行） |
| 52 | arvindrk/extract-design-system | arvindrk | 131,015 | 問 URL→npx playwright＋npx extract-design-system→tokens.json/css（:28-56） | 無刻度 | 不綁 | 需下載 CLI＋Chromium | 低 |
| 53 | julianoczkowski/design-tokens | julianoczkowski | 6,016 | 掃既有 token→依美學生成亮/暗 CSS 變數（:17-35） | --color-{bg,text…}（:41）；--space-0..12（:73-92）；50/150/250/400/600ms (0.4,0,0.2,1)（:146）；斷點 375–1536（:161） | 預設 CSS 變數 | 無 | 中（命名骨架具體） |
| 54 | affaan-m/design-system | affaan-m | 10,681 | Generate/Visual Audit 10 維/AI slop（:20-66） | 間距 4/8/16（:42） | 不綁 | Mode 1 要 browser MCP | 低 |
| 55 | vercel/building-components | Vercel | 14,959 | 15 個 .mdx 索引：元件 API、a11y、registry（:21-37） | 無數值 | React＋Tailwind＋shadcn | 4,001 行 mdx | 不適用（工程規範） |
| 56 | expo/expo-design-system | Expo | 19,182 | 偵測 theme→src/theme/*.ts→元件契約→Native Slop（:31-367） | 4pt 格（:136-143）；Apple 字級 34/22/17（:161）；boxShadow 三級（:217）；150/250/400（:230） | Expo/RN | audit.md、native-slop.md | 不適用 |

**類別 8 儀表板與資料 — 3**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 57 | anthropics/build-dashboard | Anthropic | 9,293 | 問需求→資料→ASCII 線框→單檔 HTML（Chart.js CDN）→互動→驗證（:21-125） | 2–4 KPI＋1–3 圖（:68）；Doughnut <6（:110）；>8 類橫向（:332）；KPI minmax(200px,1fr)、13px/28px（:659-681）；768 斷點（:813）；表格 100–200 列（:890） | vanilla＋Chart.js | CDN 需網路；lang="en" | 中（版面規則可借；75% 程式範本） |
| 58 | wshobson/kpi-dashboard-design | wshobson | 16,771 | KPI 三層、SMART、SQL/Python（:21-143） | 「5-7 KPIs」（:64）；禁 3D（:74） | SQL/Streamlit | details.md 351 | 低（BI） |
| 59 | affaan-m/dashboard-builder | affaan-m | 9,840 | 營運問題→Grafana/SigNoz JSON（:36-67） | p50/p95/p99（:90） | Grafana | 無 | 不適用 |

**類別 9 原生 app — 6**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 60 | wshobson/mobile-ios-design | wshobson | 24,217 | HIG、NavigationStack/TabView、範例（:21-239） | 圖示框 44（:217）；圓角 12/16（:186） | SwiftUI | 3 references | 不適用 |
| 61 | wshobson/mobile-android-design | wshobson | 25,613 | M3/Compose 速查；核心搬到 details.md（:21-23） | 48dp（:89） | Compose | 4 references | 不適用 |
| 62 | wondelai/ios-hig-design | wondelai | 8,627 | HIG 八節＋0–10 評分（:22,261-272） | 44pt（:34）；邊距 16–20（:33）；tab 49、2–5、禁漢堡（:43,112,115）；最小 11pt（:59） | SwiftUI 為主 | 11 references | 低（/m 可借 44、底部導覽） |
| 63 | avdlee/swiftui-expert-skill | van der Lee | 35,833 | 審查 SwiftUI；xctrace→analyze_trace.py（:22-92） | @State private（:138） | SwiftUI | 51 檔；需 Xcode | 不適用 |
| 64 | expo/expo-native-ui | Expo | 34,859 | HIG/M3 樣式與函式庫取捨（:30-120） | gap 優於 margin（:111）；「CSS and Tailwind are not supported」（:120） | Expo/RN | 7 references | 不適用 |
| 65 | ceorkm/mobile-app-ui-design | ceorkm | 12,222 | 情境→結構→視覺→情緒→打磨，Tailwind 原型（:21-143） | 44×44pt（:93）；拇指區（:35）；4 字級 2 字重（:43）；375 基準（:145） | HTML＋Tailwind | 實質 4 檔 | 低（字重 2 vs 3 自相矛盾 :43/:127） |

**類別 10 整站審核（需外部工具）— 3**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 66 | addyosmani/web-quality-audit | Addy Osmani | 34,754 | DevTools/Lighthouse 取證→分級修→重跑；Evidence 表不給總分（:12-179） | LCP 2.5/INP 200/CLS 0.1（:43-45）；tap ≥48（:99） | 不綁 | analyze.sh（需 jq） | 低（設計 <5%） |
| 67 | squirrelscan/audit-website | squirrelscan | 74,734 | 跑 squirrel CLI→修→重審到達標（:55-62） | 300+ 規則；計費 50＋2/頁（:43） | 不綁 | 必須 squirrel CLI（:5） | 不適用 |
| 68 | github/web-design-reviewer | GitHub | 14,125 | 瀏覽器截圖→visual-checklist→四 viewport→P1–P3 修（:37-216） | 375/768/1280/1920（:148）；checklist 4.5、44、≥16、1.5–1.8 | 不綁 | 需 Playwright MCP（:20-30） | 中低（清單可借） |

**類別 11 產品導流（付費服務）— 3**

| # | skill | 作者 | 安裝數 | 實際做什麼 | 具體內容 | 綁框架 | 附檔／依賴 | FanKeel |
|---|---|---|---|---|---|---|---|---|
| 69 | uizze/uizze-ui | Uizze | 288,920 | 改 UI 並引導用 uizze.com MCP（:22-41） | 無設計數值；utm 連結、「offer Get Uizze once」（:30） | 不綁 | 付費 MCP | 不適用 |
| 70 | superdesign/superdesign | Superdesign | 11,622 | npx CLI 登入→init→雲端畫布生成（:24-155） | 無規則；credits（:149） | 不綁 | CLI、登入、網路 | 不適用 |
| 71 | designed-by-ai/design-mobile-apps | Sleek | 1,211,671 | Sleek REST API 建 project→輪詢→截圖→轉 RN/HTML | 無數值；需 SLEEK_API_KEY（:5）、Pro（:54） | RN 或 HTML | 6 md | 不適用（安裝最高但是付費入口） |

### 2. 每類差異

- **類別 1**：四種做法——禁用清單＋計畫（frontend-design）、強制流程＋量化（interface-design，唯一限定產品 UI 並存 system.md）、指令路由器（impeccable，規則密度最高但綁二進位）、工具驅動（ui-ux-pro-max 靠 Python/CSV，taste-skill 靠 mjs＋Chrome）。web-design-engineer 與 impeccable 理念相近但結構是單一流程含三個人工確認點。top-design/bencium 是行銷與品牌。frontend-ui-engineering 只有約 50 行談視覺。
- **類別 2**：jakubkrehel 六件是一套——better-interface 是編排器（載其他五個、定嚴重度與上限），interface-review 只管 diff 範圍，其餘各擁一個領域、附檔互不重疊；單裝 better-interface 其他會標 Not reviewed。ibelick 三件是同一個 `/<name> [file]` 殼換規則，improve-ui 是唯讀流程。make-interfaces-feel-better 與 better-ui、interface-design 在「外圓角=內圓角+padding、press 0.96/0.97」重複。refactoring-ui 是書的濃縮，ux-heuristics 是稽核非視覺，web-design-guidelines 是抓取殼，break-ui 獨立。
- **類別 3**：兩份都是拉丁規則；無中文行高、標點、word-break。
- **類別 4**：better-layout（間距/群組）、responsive-design（殼）、mobile-native（平台層 CSS）三者不重疊；mobile-native 把動畫交給 animate（:16）。
- **類別 5**：Addy 唯一有「量測→修→重驗」流程且含 WCAG 2.2 新條款；better-accessibility 數值相同偏偵測表；fixing-accessibility 無數值；frontend-a11y 綁 React；wshobson 兩份本體是殼，附檔重疊。
- **類別 6**：emil 七件是同一套原則拆七個入口（animate 寫、review 審 diff、improve 寫計畫、find 找缺、remove 刪多，共用頻率閘/三曲線/時長表/spring；find 是 animate 子集；review/improve 數值外包到附檔）；只有 vocabulary 與 performance 有獨立內容；emil-design-eng 是母本（:112-135 與 animate:115-132 逐字相同）。apple-design 管手勢物理；ibelick fixing-motion-performance 是 performance 精簡版。非 emil 三件：motion-design 戲劇取向、design-motion-principles 三家混用、transitions-polish 是 token 表。
- **類別 7**：兩條不相容的線——敘述型 DESIGN.md（design-md 需 MCP；extract-design-md 讀原始碼、是前者超集；affaan design-system；impeccable document）與機器型 tokens（extract-design-system 爬站、design-tokens 從美學生成、nextlevelbuilder 從 JSON、wshobson 三份講概念、expo 綁 RN）。token 命名三套互不相容。building-components 不講視覺。
- **類別 8**：build-dashboard 是真正的網頁儀表板生成器（有 CSS 數值）；kpi 是 BI；dashboard-builder 是 Grafana JSON。
- **類別 9**：swiftui-expert 是程式審查＋trace；wshobson 兩份是速查（Android 本體被搬空）；ios-hig-design 是 HIG 數值清單；expo-native-ui 是 RN 取捨；ceorkm 是 Tailwind 原型。/m 可借：44pt、底部導覽 2–5、禁漢堡、拇指區。四者觸控皆 44。
- **類別 10**：web-quality-audit 設計 <5%、有退路；audit-website 無 CLI 不能用；web-design-reviewer 純視覺但需瀏覽器自動化。報告格式三種不同。
- **類別 11**：本體不含設計規則，是 SaaS 導入說明。

### 3. 重複與衝突

| 主題 | 矛盾 |
|---|---|
| 動畫時長上限 | baseline-ui ≤200（:53）；emil/interface-design <300、modal 200–500；impeccable 300–500/500–800；motion-design modal 300–400（:119）；transitions-polish 開 250/關 150（:85）；指南 150–250（G:111） |
| easing | emil (0.23,1,0.32,1)；impeccable/interaction-design (0.16,1,0.3,1)；polish (0.22,1,0.36,1)；motion-design (0.2,0,0,1)；design-tokens (0.4,0,0.2,1)；baseline-ui 禁自訂（:56）；top-design 禁內建字（:127） |
| 可動畫屬性 | taste（:357）、baseline-ui（:49）、emil 只 transform/opacity vs impeccable craft-floor.md:13「Reach past transform and opacity: blur, backdrop-filter, clip-path, mask, and shadow」 |
| 陰影 | taste 禁靜止陰影（:398）vs impeccable 要求 offset＋soft blur（craft-floor.md:10）vs refactoring-ui 四級 |
| 漸層 | taste 全禁（:397）vs impeccable 只禁漸層文字（:33）vs 其餘只禁紫系 |
| 細線/1px 框 | taste 禁（:396）vs interface-design 細邊框分層（:142）vs 表格必須有線 |
| 行高（最致命） | 指南 CJK 1.7–1.8（G:60）vs better-typography 1.5–1.6、refactoring-ui 1.5–1.75、visual-design-foundations 1.5–1.7、interface-design ~1.5（:126）、design-tokens 1.4–1.6、apple 1.05、taste 標題 0.85–1.05；在「named skill wins」下任一載入都蓋掉 |
| 字距 | 指南不用負字距（G:61）vs impeccable -0.04、taste -0.02~-0.05、apple -0.02、better-typography -0.01~-0.02 |
| 觸控 | 44（多數、G:99）vs web-quality-audit 48（:99）、Android 48dp；a11y AA 24 |
| blur | emil 20（:317）vs ibelick 8（:103）vs polish 2/3/8 |
| 預設要不要動畫 | baseline-ui NEVER unless requested（:48）vs motion-design 必須三層（:267）vs taste <8 動態元素 FAIL（:346） |
| 觸發重疊 | impeccable、taste、ui-ux-pro-max、frontend-design、interface-design、web-design-engineer、superdesign、uizze 的 description 都涵蓋 design/redesign/build UI；interface-design 排除行銷頁、taste 偏 landing，在 app screens 仍重疊 |
| 報告格式 | better-interface HIGH/15；web-quality-audit Critical/High；web-design-reviewer P1–P3；audit-website error/warning＋rank；review-animations Block/Approve |
| 同作者內部 | ceorkm 字重 2（:43）vs >3（:127）；ios-hig tab 10pt（:70）< 最小 11（:59）；emil 預設 bounce 0.2 vs apple 預設 0 |

### 4. 雲端前 10 名逐一判定

| 雲端推薦 | 讀完後 | 判定 |
|---|---|---|
| interface-design | 專做 dashboard/admin，數值齊、零依賴；缺點是「問三題」「Does that direction feel right?」兩個停點（:45-51,277-285）在 mockup 要靠 brief 回答 | 對，首選 |
| web-design-guidelines | 39 行零規則，每次 WebFetch 遠端檔當指令（:23-29） | 錯 |
| impeccable | 涵蓋矩陣 12 項 11 項「有」，但 Setup 必跑二進位（:20）；與 taste 三處矛盾 | 半對：手動用，不進 design.skill |
| improve-ui | 唯讀審計、最多 3 條、丟棄 a11y（:59,78），無數值 | 錯 |
| break-ui | 壓力測試 harness，報告後停（:35）；唯一帶 CJK 測資 | 半對：verify 階段 |
| kpi-dashboard-design | BI 指標；版面規則只有「5-7 KPIs」（:64） | 錯；要看 build-dashboard |
| mobile-native | /m 需要的 CSS 全在此 | 對 |
| accessibility（Addy） | WCAG 2.2 最完整、vanilla | 對，審核用 |
| onboarding-ux | all.json 無；另一查詢檔有 jezweb/claude-skills/onboarding-ux（1,122）；未讀 | 無法背書 |
| create-design-md | all.json 有 ibelick/ui-skills/create-design-md（約 4,884）與十多個同名；不在 71 份、未讀；與 extract-design-md、impeccable document 重疊 | 無法背書，非必要 |

### 5. 建議組合與不裝名單

Station（中文 Operate、桌面＋/m）：

| 類別 | 入選 | 放哪 | 理由 |
|---|---|---|---|
| 通用 | interface-design | design.skill | 唯一限定產品 UI 的生成型、數值齊、無依賴；只有 :126 一行行高衝突，mockup 回報會標 |
| 通用備援 | impeccable | 已裝，手動 `/impeccable critique|audit|polish` | 規則最廣但 Setup 綁二進位 |
| 手機網頁 | mobile-native | design.skill（/m 頁） | 指南沒有的 CSS；不碰字體 |
| 動畫 | animate | design.skill（有動效的頁） | 七件的最大自足子集，含 RECIPES；與指南 150–250ms 相容 |
| 無障礙 | accessibility（Addy） | 審核時手動／給 render-reviewer | WCAG 2.2 數值完整、vanilla |
| 驗證 | break-ui | verify 階段 | 含中文姓名、RTL、320px、200% |
| 版面（可選） | better-layout | design.skill 可加 | 不碰字體 |
| 字體／設計系統／儀表板／原生／整站審核／導流 | 無 | — | 字體全拉丁會蓋 CJK；需要 DESIGN.md 時用 extract-design-md（不需 MCP）；需要儀表板版面時借 build-dashboard:578-840 |

landing 頁：單獨點名 taste-skill，不與 interface-design 同載。其他 React 專案：interface-design 仍適用；拉丁內容可補 better-typography；Tailwind v4 可補 tailwind-design-system；RN 用 expo 兩件。

不裝 66 個的理由摘要：frontend-design（行銷取向，interface-design 已涵蓋反預設）；taste-skill 不進 Station；ui-ux-pro-max（要 Python）；web-design-engineer（人工確認點）；frontend-design-direction（已有 render-reviewer）；top-design、bencium（行銷/品牌）；frontend-ui-engineering（工程）；jakubkrehel 其餘五件（需整套；字體蓋 CJK；審核已有 lint/reviewer）；ibelick 四件（綁 Tailwind、200ms 衝突、無規則、子集）；make-interfaces-feel-better、refactoring-ui（重複或行高衝突）；ux-heuristics（fankeel 無此步驟）；web-design-guidelines（遠端抓取）；web-typography（拉丁）；responsive-design、accessibility-compliance、wcag-audit-patterns、design-system-patterns（殼）；frontend-a11y（React）；emil 其餘六件（animate 子集或 repo 流程；performance 掉幀時手動）；apple-design（行高 1.05）；fixing-motion-performance、interaction-design、motion-design、design-motion-principles、transitions-polish（曲線時長各異會和 animate 打架；polish 授權限制）；設計系統 11 件（Station 不需產 token；design-md 綁 MCP；其餘綁框架或爬站）；kpi、dashboard-builder（非 UI）；原生六件；web-quality-audit、audit-website、web-design-reviewer（需外部工具）；uizze、superdesign、design-mobile-apps（付費入口）。

### 6. 類別總覽圖

```chartroom
{"chartroom":1,"title":"71 個前端設計 skill 分類與入選","root":"main"}
{"view":"main","title":"71 個前端設計 skill：11 類與 Station 入選","dir":"LR"}
{"node":"all","in":"main","label":"71 個 skill（34 個 repo）"}
{"node":"c1","in":"main","label":"1 通用設計方向 (10)"}
{"node":"c2","in":"main","label":"2 UI 打磨與審核 (10)"}
{"node":"c3","in":"main","label":"3 字體排印 (2)"}
{"node":"c4","in":"main","label":"4 版面與手機網頁 (3)"}
{"node":"c5","in":"main","label":"5 無障礙 (6)"}
{"node":"c6","in":"main","label":"6 動畫與動效 (14)"}
{"node":"c7","in":"main","label":"7 設計系統與 tokens (11)"}
{"node":"c8","in":"main","label":"8 儀表板 (3)"}
{"node":"c9","in":"main","label":"9 原生 app (6)"}
{"node":"c10","in":"main","label":"10 整站審核 (3)"}
{"node":"c11","in":"main","label":"11 產品導流 (3)"}
{"node":"p1","in":"main","label":"interface-design → design.skill"}
{"node":"p1b","in":"main","label":"impeccable → 手動指令","dash":"dash"}
{"node":"p4","in":"main","label":"mobile-native → design.skill（/m）"}
{"node":"p6","in":"main","label":"animate → design.skill（動效頁）"}
{"node":"p5","in":"main","label":"accessibility（Addy）→ 審核","dash":"dash"}
{"node":"p2","in":"main","label":"break-ui → verify","dash":"dash"}
{"edge":"e1","in":"main","from":"all","to":"c1","arrow":"end"}
{"edge":"e2","in":"main","from":"all","to":"c2","arrow":"end"}
{"edge":"e3","in":"main","from":"all","to":"c3","arrow":"end"}
{"edge":"e4","in":"main","from":"all","to":"c4","arrow":"end"}
{"edge":"e5","in":"main","from":"all","to":"c5","arrow":"end"}
{"edge":"e6","in":"main","from":"all","to":"c6","arrow":"end"}
{"edge":"e7","in":"main","from":"all","to":"c7","arrow":"end"}
{"edge":"e8","in":"main","from":"all","to":"c8","arrow":"end"}
{"edge":"e9","in":"main","from":"all","to":"c9","arrow":"end"}
{"edge":"e10","in":"main","from":"all","to":"c10","arrow":"end"}
{"edge":"e11","in":"main","from":"all","to":"c11","arrow":"end"}
{"edge":"s1","in":"main","from":"c1","to":"p1","label":"入選","arrow":"end"}
{"edge":"s1b","in":"main","from":"c1","to":"p1b","label":"已裝","arrow":"end","dash":"dash"}
{"edge":"s4","in":"main","from":"c4","to":"p4","label":"入選","arrow":"end"}
{"edge":"s6","in":"main","from":"c6","to":"p6","label":"入選","arrow":"end"}
{"edge":"s5","in":"main","from":"c5","to":"p5","label":"審核用","arrow":"end","dash":"dash"}
{"edge":"s2","in":"main","from":"c2","to":"p2","label":"verify 用","arrow":"end","dash":"dash"}
```

### 7. 缺口

- 附檔只讀檔頭：impeccable 45 份 reference 只讀 craft-floor 全文；taste-skill references/json 只 grep；emil STANDARDS/AUDIT/RECIPES 內數值未逐條比對（讀者標 INFERRED）。
- `task.js` 是否驗證 `design.skill` 可選值（填清單外的值會不會被拒）未查。
- all.json 只 grep 四組字；ibelick/create-design-md、jezweb/onboarding-ux 未 clone。
- context.md 未寫入：dispatch 沒給 session id，`context.js add --session` 跑不了；第 0 節的 FanKeel 端事實（profile.md:43、design-guide.md:9-11、fankeel-mockup.md:20-25）是後續階段會再用到的。
