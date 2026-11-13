---
judged: 2026-11-10T01:22:53.924Z
model: fable 5.2
agent: fankeel-judge
task: "統整三個 TikTok UX 帳號萃取並依專案性質（app／企業 SaaS／landing page）重整 fankeel 設計規則，參考 impeccable"
session: eba3464c-539a-4023-8922-8d31a855e37a
stage: design
human: yes
sources: tiktok.com/@ux_snacks, tiktok.com/@uxerflow, tiktok.com/@ux_dose, tiktok.com/@janm_ux/video/7702490324710542614
---

# 1 — 三個 TikTok UX 帳號的萃取怎麼統整、依專案性質分門別類，impeccable 有什麼可借

## Question

# 1 — 三個 TikTok UX 帳號的萃取怎麼統整、依專案性質分門別類，impeccable 有什麼可借

html: yes

## Question

之前有三條萃取線，各從一個 TikTok UX 帳號抽出設計守則：@ux_snacks、@uxerflow、@ux_dose。
使用者要的是：

1. 把三條線、以及它們抽出來的東西一次統整：跨帳號的共同規則（同一條規則在兩個以上帳號出現）抽出來合併，各帳號獨有的另列。
2. 依**專案性質**分門別類 — 至少：行動 App（native／mobile app）、企業 SaaS／後台 web app、landing page／行銷頁；你若判斷還需要別類（例如內容閱讀型、電商結帳），說明理由。一條規則可以屬於多類，也可以是「通用」。
3. fankeel 的 design 站（`skills/fankeel-design/`）應該**依專案性質**載入不同的規則，而不是一份規則對所有專案。
4. 深度拆解 impeccable（使用者覺得它設計得完整，但偏產品導向；它有很多功能 fankeel 還沒用到），看有什麼可以借來參考。

要你回答的單一決定是：**fankeel-design 依專案性質分流的結構該長什麼樣**（分幾類、怎麼判定專案屬哪類、每類載入哪些規則檔、三帳號萃取怎麼落到這些檔），以及 impeccable 哪幾項值得借、哪些不借。

## Options

- A. 在 `skills/fankeel-design/rules/` 下按專案性質開檔（如 `app.md`、`saas.md`（已有）、`landing.md`、`universal.md`），SKILL.md 先判類再載入；三帳號規則合併後分發到各檔。
- B. 學 impeccable 的 mode 結構（它有 `mode-operate.md`／`mode-persuade.md`／`mode-read.md` 與 `routing.md`）：以「畫面要讓人做什麼」（操作／說服／閱讀）分流，而不是以產品形態分流；專案形態只決定預設 mode。
- C. 兩軸：專案形態（app／SaaS／landing）× 畫面任務（operate／persuade／read），規則掛在交叉格上。
- D. 你提出的其他結構。

## Background

- 使用者原話（中文口述轉文字）：希望 FanKeel 的 skill 根據專案性質去做設計；impeccable 設計得蠻完整，但比較偏產品導向，雖然可以在視覺上做很多改進，或者它有很多功能我們都還沒用到，深度拆解看有什麼可參考。
- fankeel 已經做過的事（看判決書，不要重做萃取）：
  - @ux_snacks：`docs/90-agent/judgements/2026-11-08-ux-snacks-deep-extract.md`、`2026-11-09-ux-snacks-design-capability.md`；整理成品 `docs/90-agent/reference/ui-guide.md`（183 則貼文、368 條，132KB）、原始筆記 `.fankeel/tmp/ux_snacks/`（`guide.md`、`topics/`、`notes/`、`index.json`）。
  - @uxerflow：`docs/90-agent/judgements/2026-11-08-uxerflow-ux.md`、`2026-11-09-uxerflow-frontend.md`；語料 `.fankeel/build/ask/uxerflow-corpus.md`（100KB）、`uxerflow-raw*.json`。
  - @ux_dose：`docs/90-agent/judgements/2026-11-09-ux-dose-extract.md`；語料 `.fankeel/build/ask/ux_dose-corpus.md`、`.playwright-mcp/ux_dose-corpus.json`。
  - 相關判決：`2026-11-08-janm-ux-design-skills.md`、`2026-11-04-od-design-checks.md`、`2026-11-04-design-skills-survey.md`、`2026-11-03-saas-design-workflow.md`、`2026-11-03-saas-design-review.md`。
  - 已落地的決定：`docs/03-decisions/2026-11-09-saas-webapp-design-rules.md`、`docs/03-decisions/2026-11-09-screen-jobs.md`。
- fankeel-design 現況：`skills/fankeel-design/SKILL.md`、`design-guide.md`、`catalog/`（include.json／exclude.json）、`rules/`（a11y、data-extremes、mobile-web、motion、operate、saas、screen-jobs）。先確認現在的 SKILL.md 怎麼決定載入哪些 rules — 可能已經有部分分流。
- impeccable 4.8.2 位置：`C:/Users/user/.claude/plugins/cache/impeccable/impeccable/4.8.2/`
  - `skills/impeccable/SKILL.md`、`reference/` 下 47 個檔：routing、mode-operate/persuade/read、shape、craft、craft-floor、new-work、init、onboard、critique、audit(.native)、polish、distill、quieter、bolder、colorize、typeset、layout、animate、delight、overdrive、harden、clarify、adapt(.native)、ios、android、visualize、region-map、component-review、extract、document、live、live-setup、generate、optimize、doctor、hooks、degraded/。
  - `agents/`：asset-producer、documenter、finish-reviewer、manual-edit-applier；`hooks/hooks.json`；`scripts/`（live-browser*、font-index、command-metadata.json）。
- 專案慣例：fankeel 長期方向是長成一整套（不要輕易判「交給外部工具」）；使用者讀繁體中文。

## Read

1. 三帳號的判決書與成品／語料（上列），抽出每條規則與它屬於哪類專案。
2. `skills/fankeel-design/` 全部，看現在的分流與規則覆蓋。
3. impeccable 的 SKILL.md、routing.md、三個 mode 檔、shape/craft/craft-floor/new-work/init/critique/audit/polish、ios/android/adapt、agents/、hooks.json、command-metadata.json — 列出它的功能清單與 fankeel 對應物（有／沒有／部分）。
4. 兩個 decisions 檔，避免推翻已定的事。

**inflight 不設上限**，讀的分組你決定；三帳號各一組、impeccable 拆兩到三組、fankeel-design 一組是合理起點。

## Open-ended: widen before converging

把名詞換成動詞再想一次：不是「app／SaaS／landing 三種專案」，而是「讓人完成任務／說服人行動／讓人讀懂」這類**畫面要做的事**。然後從別的領域借一兩個做法當候選，並寫明借的是哪個做法（例如：建築的 building code 依「使用類別 occupancy class」分章、同一棟可混用多類；或醫療臨床指引依適應症分流再給通用底線）。借做法，不是角色扮演。最後仍收斂成一個 `pick:`。

## What counts as an answer

- 一個 `pick:`（A／B／C／D 之一，D 要寫清楚結構）。
- 一張統整表：跨帳號共同規則（標出現在哪幾個帳號、合併後的一句話、歸哪幾類）— 主題層級即可（例如「間距尺度」「主要行動唯一」「空狀態」），不必逐條 368 條；每類專案列出它特有的規則主題。
- 三帳號各自的強項與偏向（哪個偏 app、哪個偏 SaaS、哪個偏 landing），附可查證的檔案:行。
- impeccable 功能對照表：功能 | impeccable 怎麼做 | fankeel 有沒有 | 借／不借 | 理由。特別標出「偏產品導向」的部分 fankeel 是否該借。
- fankeel-design 的檔案變更清單（新增／改名／合併哪些 rules 檔、SKILL.md 判類邏輯改什麼），足夠讓 design 站直接寫成設計。
- 一個會失敗的成功判準（例如：給一個 landing 專案時 design 站不載入 saas.md）。

## Answer shape

七個欄位（`ask human:` 最後，沒有就寫 `nothing`），然後 `## 白話`（600 字以內），然後 `## Summary`（長度不限，放上面的統整表、對照表與檔案清單）。對照與結構請放成表格，結構可用一個 ```chartroom 圖畫出來。

## Answer

pick: D（混用制）— 專案性質在使用者地圖 `users.md` 宣告一次（`nature:` 取 tool／saas／app／landing，可多個），由 `lib/designtraits.js` 讀；載入＝通用底線（新 `universal.md`，一律載）＋ surface 檔（operate→`operate.md`、persuade→新 `landing.md`）＋性質檔（saas→`saas.md`、app→新 `app.md`）的聯集，不做交叉格；impeccable 借「依 surface 選 mode」「平台是宣告值」「依介面類型選審查 persona」「調整指令的 mode 分支句」，不借 comp／生圖／方向比稿／二進位偵測器。
why: 分流現在是程式不是 SKILL.md（`lib/designtraits.js:9-48`）；四個 surface mode 已在 `design-guide.md:29`，但只有 operate 有規則檔，landing 與 app 零檔；`fankeel-design/SKILL.md` 17137／17200 bytes，判類邏輯塞不進去（`tests/skill-size.test.js:25`）。
三帳號約六成規則不分專案（reader 估 ux_snacks 通用 61%、ux_dose 60%），所以最大一份必須是通用檔；專屬的只有 app（ux_snacks、ux_dose）與 SaaS／landing（uxerflow）。
純 A 會讓 SaaS 專案的定價頁吃到 `saas.md` 卻沒有行銷頁規則；impeccable 自己寫「mode 從 surface 選，不是從產品」（impeccable `SKILL.md:41`）。純 B 丟掉 saas／app 這種頁型清單與平台軸。C 的交叉格會重演先前否決過的「兩份會漂移」（`2026-11-03-saas-design-workflow.md:184`，reader 引述、未抽查）。
不推翻已定：saas 仍在 operate 之後、內部工具不載 saas（`docs/03-decisions/2026-11-09-saas-webapp-design-rules.md:23,29`）；六個 job、七個 kind 原封（`rules/screen-jobs.md:14-22`）。
14 位 reader 各抽查一處以上，內容全相符；一處行號差一行（impeccable `init.md` 的「repository evidence as a hypothesis」在 :21，reader 寫 :20），另兩位 reader 對 impeccable 指令數說法不同（22 與 24），未解。
would flip if: survey 對純 landing／純 app 專案不產生 `users.md` → `nature:` 改存 `.fankeel/render.json`；使用者的專案永遠單一性質、不會同時有後台與行銷頁 → 簡化成 A。
unread: `uxerflow-raw*.json`、`.playwright-mcp/ux_dose-corpus.json` 只量大小與鍵；`.fankeel/tmp/ux_snacks/` 的 notes／topics 內文只抽樣、posts.json 未讀；`catalog/*.json` 只看形狀與筆數；impeccable 引擎二進位不在快取（偵測器規則數、`context` 輸出、hook 邏輯讀不到）；impeccable `reference/operate.md` 未讀，`harden`／`optimize`／`adapt`／`clarify` 內文部分只讀標題。
delegated: ux_snacks 兩份判決＋`docs/90-agent/reference/ui-guide.md`（sonnet）；`.fankeel/tmp/ux_snacks/`（sonnet）；uxerflow 兩份判決＋`uxerflow-corpus.md`（sonnet）；ux_dose 判決＋`ux_dose-corpus.md`（sonnet）；兩份 `docs/03-decisions/`（opus）；五份相關判決（sonnet）；`skills/fankeel-design/` 全部（opus）；repo 耦合：`lib/designtraits.js`、`tests/design-*.test.js`、`tests/skill-size.test.js`、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`lib/profile.js`、`lib/shots.js`（sonnet）；impeccable `SKILL.md`、`routing.md`、`mode-*.md`、`command-metadata.json`（sonnet）；impeccable shape／craft／craft-floor／new-work／init／onboard／critique／audit／audit.native／polish（sonnet）；impeccable ios／android／adapt／adapt.native／harden／optimize／visualize／region-map／component-review／clarify／degraded（sonnet）；impeccable 九個調整指令＋extract／document／live／live-setup／generate／doctor／hooks（sonnet）；impeccable `agents/`、`hooks/hooks.json`、`scripts/`、`plugin.json`（sonnet）；`lib/chartroom/`、`lib/judgepage.js`、`scripts/judge.js`、`plain-language.md`（sonnet）
checklist: 1 ux_snacks 判決與成品 — answered；2 ux_snacks 原始筆記 — answered（主題與數量有，逐條分類沒有）；3 uxerflow — answered；4 ux_dose — answered；5 兩份 decisions — answered；6 五份相關判決 — answered；7 fankeel-design 現況分流 — answered；8 repo 耦合與性質可宣告處 — answered；9 impeccable 路由與 mode — answered（預設 mode 無明文）；10 impeccable 流程與審查 — answered；11 impeccable 平台與結構 — answered（部分檔只讀標題）；12 impeccable 調整與工具 — answered；13 impeccable agents／hooks／scripts — answered（二進位讀不到）；14 chartroom 與白話格式 — answered
ask human:
  - q: app 這一類要不要收原生 iOS／Android 各自的平台慣例（Apple HIG、Material）？
    option: 要收，只當畫圖規則 → pick 的 `app.md` 多一節「原生慣例」（iOS↔Android 對照表、44pt／48dp、tab bar 2–5 項、系統返回手勢），並在新決定頁改寫 2026-11-09「原生不做」那一行；審查仍只拍網頁 mockup
      pro: 之後真的做原生 App 時，mockup 一開始就照平台慣例畫。
      con: fankeel 的截圖審查拍不到原生畫面，這一節只有人眼能查。
    option: 不收，app 指手機優先的產品（手機網頁與可安裝的網頁版 App），只收跨平台都成立的慣例 (assumed)
      pro: 與 2026-11-09 已定的「原生 iOS/Android 不做」一致，每條規則都能被截圖審查。
      con: 專案若是 Swift、Kotlin 或 React Native，平台專屬慣例要另開任務補。
    option: 要收，而且要能在模擬器截圖驗證 → pick 另加一個獨立任務讓 render 走 xcrun simctl／adb，本任務只在 `nature:` 旁留 `platform:` 接口
      pro: 原生畫面也能由機器驗證。
      con: 要另外準備 Xcode 或 Android 模擬器，範圍大很多。
    reason: 2026-11-09 的決定寫「使用者把範圍限定在桌面 SaaS 與網頁版 App」，這次口述又把 app 列為一類；範圍有沒有改，只有使用者知道。

## 白話

建議不要「一個專案只套一份規則」，改成「全專案共用一份基本規則，再依每個畫面的用途加規則」。
這像建築法規：一樓店面、樓上住家的大樓，各樓層照自己的用途查條文，全棟再共用防火這類基本規定。
一個 SaaS 產品同時有後台、定價頁和登入頁；只貼「SaaS」一張標籤，定價頁就會拿到表格規則，卻拿不到行銷頁規則。
三個帳號抽出的規則約六成不分專案，所以先合成一份通用檔；手機 App 專屬的另開一份，行銷頁專屬的再開一份，SaaS 沿用現有那份。
專案屬於哪一類，只在調查階段問使用者一次並寫進專案文件，之後不再每次重猜。
impeccable 值得借的是「看畫面用途選規則」和「依介面類型換審查角色」這兩個想法；它的生圖比稿和要另外下載的檢查程式不借。

## Summary

路徑縮寫（以下表格用）：
- UG = `F:\ymlab\fankeel\docs\90-agent\reference\ui-guide.md`
- DC = `F:\ymlab\fankeel\.fankeel\build\ask\ux_dose-corpus.md`
- FC = `F:\ymlab\fankeel\.fankeel\build\ask\uxerflow-corpus.md`（行號＝貼文編號＋147，reader 給的換算）
- J2 = `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-09-ux-snacks-design-capability.md`
- FE = `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-09-uxerflow-frontend.md`
- UX = `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-08-uxerflow-ux.md`
- DJ = `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-09-ux-dose-extract.md`
- IMP = `C:\Users\user\.claude\plugins\cache\impeccable\impeccable\4.8.2\skills\impeccable\`

### 1. 現況：分流已經做了一半

- 決定載入哪些規則檔的是 `F:\ymlab\fankeel\lib\designtraits.js:9-48`，不是 SKILL.md。一律載 `a11y`、`data-extremes`；有 `--surface operate` 或 docs 下找得到 `users.md` 就載 `operate`；`users.md` 有 `kind:` 行就載 `screen-jobs`；`render.json` 有手機寬度就載 `mobile-web`；`saas` 只看 `--saas` 旗標；`motion` 只看 `--motion`。
- `F:\ymlab\fankeel\skills\fankeel-design\design-guide.md:29` 已經寫「mode 從 surface 選，不是從產品：operate、persuade、read、experience」，`--surface` 旗標也有這四個值（`F:\ymlab\fankeel\skills\fankeel-design\SKILL.md:111-113`）。但 persuade、read、experience 沒有任何規則檔。
- 所以今天的缺口很明確：行銷頁（persuade）零檔、手機優先產品只有網頁機制（`mobile-web.md` 自稱「a page a phone opens」）、`--saas` 與 `--surface` 每次由 session 現場判斷，沒有存下來。
- 三帳號真正進到規則檔的只有 @uxerflow（`screen-jobs.md`）。@ux_snacks 判決選的 D（forms、navigation、copy-density、buttons-feedback 四個模組＋三條 lint，J2:72）沒有落地：`rules/` 只有七檔，`scripts/design-lint.js` 找不到 `spacing-scale`、`primary-cta-count`、`colour-count`。@ux_dose 只落地到監控站的錯誤文案（DJ:75）。

### 2. pick 的結構

```chartroom
{"chartroom":1,"title":"fankeel-design 依專案性質載入規則（混用制）","root":"main"}
{"view":"main","title":"fankeel-design 依專案性質載入規則（混用制）","dir":"LR"}
{"node":"n_tool","in":"main","label":"tool 內部工具","lane":"專案性質（users.md 的 nature:，可多個）","to":["s_op"]}
{"node":"n_saas","in":"main","label":"saas 企業 SaaS／後台","lane":"專案性質（users.md 的 nature:，可多個）","to":["s_op","m_saas"]}
{"node":"n_app","in":"main","label":"app 手機優先產品","lane":"專案性質（users.md 的 nature:，可多個）","to":["s_op","m_app"]}
{"node":"n_land","in":"main","label":"landing 行銷頁","lane":"專案性質（users.md 的 nature:，可多個）","to":["s_pe"]}
{"node":"s_op","in":"main","label":"operate：讓人完成任務","lane":"這次畫的畫面（surface，逐方案判）","to":["m_op"]}
{"node":"s_pe","in":"main","label":"persuade：說服人行動","lane":"這次畫的畫面（surface，逐方案判）","to":["m_land"]}
{"node":"s_rd","in":"main","label":"read／experience：讓人讀懂","lane":"這次畫的畫面（surface，逐方案判）","to":["m_base"]}
{"node":"m_base","in":"main","label":"一律載：design-guide、universal（新）、a11y、data-extremes","lane":"載入的規則檔"}
{"node":"m_op","in":"main","label":"operate.md","lane":"載入的規則檔"}
{"node":"m_saas","in":"main","label":"saas.md（surface 是 operate 才載）","lane":"載入的規則檔"}
{"node":"m_app","in":"main","label":"app.md（新）","lane":"載入的規則檔"}
{"node":"m_land","in":"main","label":"landing.md（新）","lane":"載入的規則檔"}
{"node":"m_sig","in":"main","label":"訊號檔照舊：mobile-web（手機寬度）、screen-jobs（kind:）、motion（--motion）","lane":"載入的規則檔"}
{"edge":"e_saas_pe","in":"main","from":"n_saas","to":"s_pe","label":"定價頁、官網首頁","dash":true}
{"edge":"e_app_pe","in":"main","from":"n_app","to":"s_pe","label":"商店頁、官網","dash":true}
```

分幾類、怎麼判：

| 性質 | survey 先這樣猜（只是假設，使用者在地圖確認時定案） | 沒給 `--surface` 時的預設 | 多載的檔 |
|---|---|---|---|
| tool 內部工具 | 沒有註冊與帳務，使用者是內部角色 | operate | `operate.md` |
| saas 企業 SaaS／後台 | 有登入、多角色、設定或帳務路由 | operate | `operate.md`＋`saas.md` |
| app 手機優先產品 | `render.json` 只有手機寬度且有 manifest；或 package.json 有 react-native／expo／capacitor | operate | `operate.md`＋`app.md`（`mobile-web.md` 照既有訊號） |
| landing 行銷頁 | 少數靜態頁、沒有登入、角色只有訪客 | persuade | `landing.md` |

- 上表的偵測訊號是我的提案，不是從檔案讀來的。「repo 證據只是假設、使用者確認」這個做法借自 impeccable（IMP`reference\init.md:21,23`）。
- 一個專案可以多類（`nature: saas, landing`）。每個設計方案再用既有的 `--surface` 說這次畫的是哪種畫面。SaaS 專案畫定價頁時 surface 是 persuade，載 `landing.md`，不載 `operate.md` 與 `saas.md`。
- 沒有 `nature:` 行的舊專案：除了多一個 `universal`，輸出與今天相同，`--saas` 旗標保留。
- 不另開 read 類：三帳號的閱讀型內容是 0–2%，湊不到測試要求的 12 條；行長規則已在指南的 Type 節。不另開電商結帳類：ux_snacks 約 12 條、ux_dose 2 則、uxerflow 2 則，定價相關的併進 `landing.md` 的定價節，SaaS 帳務已在 `saas.md`。真的接到電商或文件站專案時再開。

為什麼不是 A、B、C：

| 選項 | 問題 | 依據 |
|---|---|---|
| A 純依專案形態 | SaaS 專案的定價頁、官網首頁會被歸成 saas，拿到表格與帳務規則、拿不到行銷頁規則；而且「SKILL.md 先判類」沒有空間寫 | IMP`SKILL.md:41`；`F:\ymlab\fankeel\tests\skill-size.test.js:25` |
| B 純依畫面任務 | 登入、帳務、導覽外殼這種「頁型必備清單」與手機平台都不是 mode，會沒地方放；也會把 saas 併回 operate，那是已放棄的做法 | `F:\ymlab\fankeel\docs\03-decisions\2026-11-09-saas-webapp-design-rules.md:29` |
| C 兩軸交叉格 | 3×3 個格子各一份規則，中性規則會複製多份 | 2026-11-03 判決否決另起一份 SaaS 指南的理由「兩份會漂移」（reader 引述 :184） |
| D 混用制 | 檔案與 A 相同，判法用已有的 surface 軸，取聯集 | 見上 |

借自別的領域的兩個做法（出自一般知識，這一輪沒有查來源）：
- 建築法規的使用類別：通則適用全棟；每個空間依用途查專章；一棟可以混用多類，各區各自適用。對應到 `nature:` 可多值、surface 逐方案判、規則取聯集。
- 臨床指引的適應症分流：洗手、核對身分這類底線不分科別，依適應症再加專屬流程，而且證據分等級。對應到 `universal.md` 一律載；TikTok 帳號算低等級證據，與既有來源（GOV.UK、NN/g、Baymard、WCAG）衝突時既有規則優先。

### 3. 三帳號統整：跨帳號共同規則

S＝@ux_snacks、D＝@ux_dose、F＝@uxerflow。數量與分類是 reader 單次判讀，不是逐條計數。

| 主題 | 出現帳號 | 合併後一句話 | 歸類 | 落到哪個檔 | 出處 |
|---|---|---|---|---|---|
| 間距尺度 | S＋D | 間距只取 4／8 的倍數（8、12、16、24、32、48），同組靠緊、組間拉開 | 通用 | universal | UG:46,48；DC:40,41 |
| 巢狀圓角 | S＋D | 內圓角＝外圓角減內距 | 通用 | universal（可機器查） | UG:59；DC:20,26 |
| 字級與字體數 | S＋D | 固定少數字級、1–2 種字體 | 通用 | universal 只收級數與字體數；行高數字留在指南（測試禁止模組寫行高） | UG:356,357；DC:26,57 |
| 色彩節制 | S＋D | 主色 1–2 個加灰階、60-30-10；一個顏色只做一件事，錯誤色只給錯誤；不用純黑純白 | 通用 | universal；對比已在 a11y | UG:106-119；DC:21,26,49 |
| 主要行動唯一 | S＋D＋F | 一個畫面只有一顆實心主按鈕，次要用外框、再次用文字 | 通用 | universal | UG:13,51,158；DC:15,18；F#98（FC:245） |
| 按鈕文字與狀態 | S＋D | 按鈕寫「動詞＋受詞」並說出結果；五種狀態齊全 | 通用 | universal | UG:160,165,172；DC:22,25 |
| 表單基本 | S＋D | 標籤在欄位上方、placeholder 只放範例、單欄、錯誤寫在欄位下並說原因與修法 | 通用 | universal 收 4 條；細則留 saas 的表單節 | UG:208-251；DC:14,16 |
| 空狀態 | S＋D | 說這裡會出現什麼、為什麼值得、一顆指向第一步的按鈕 | 通用 | 先對讀 data-extremes，缺的才補 | UG:404,407；DC:45,103 |
| 等待回饋 | S＋D | 1 秒內不顯示、1–10 秒用骨架、超過 10 秒給進度與剩餘時間 | 通用 | universal | UG:301,303,306；DC:24 |
| 錯誤訊息 | S＋D | 出了什麼事、為什麼、下一步、一顆動作按鈕；可復原的給 Undo | 通用 | universal | UG:304,314；DC:37 |
| 彈窗節制 | S＋D | 必須當下決定、不能復原或二選一才用 modal；刪除確認寫出物件名稱 | 通用（sheet 歸 app） | universal、app | UG:195,310,336；DC:17,103 |
| 文案 | S＋D | 短句、關鍵字在前、主動語態、用使用者的話 | 通用 | universal | UG:259,261,269；DC:77,92 |
| 圖示 | S＋D | 一套圖示、同粗細同風格；非通用圖示配文字 | 通用 | universal | UG:414,415,176；DC:57,63 |
| 深色模式 | S＋D | 底色在 #121212 一帶不用純黑、強調色降飽和、用較亮的面表示層次 | 通用 | universal；與 operate、saas 的主題節對讀 | UG:106,111,112；DC:46,50 |
| 導覽依平台 | S＋D | 手機用底部分頁 3–5 項、桌面用可收合側欄、網站用頂列；全站只用一種 | app／saas／landing | app、landing；saas 的導覽外殼已有 | UG:333,334,350；DC:48,93 |
| 觸控與拇指區 | S＋D | 觸控目標至少 44×44（Android 48dp），主要動作放拇指可及處 | app | 機制已在 mobile-web；app 收「放哪裡」 | UG:159,161；DC:23,84 |
| 登入與註冊 | S＋F | 社群登入在上、一張乾淨表單、不加多餘步驟 | saas、app | saas 登入節已有；screen-jobs 的 `act` | UG:173,211；F#64、#76（FC:211,223） |
| 儀表板數字 | S＋F | 少數最常用的指標放最上面、一眼可見 | saas、tool | 已在 operate 與 screen-jobs 的 `first`，不重寫 | UG:387；F#119、#104（FC:266,251） |
| 行銷頁首屏 | S＋F | 一句標題、一句副標、一顆主按鈕、一個數據；首屏放產品實際畫面 | landing | landing | UG:55,62；F#98、#46（FC:245,193） |
| 定價頁 | S＋F（D 一則） | 2–3 個方案、月／年切換放在方案之前、只標一個推薦方案、比較表放卡片下面 | landing | landing 的定價節；比較順序仍歸 screen-jobs | UG:98,99；F#100、#122、#93（FC:247,269,240）；DC:19 |
| 設定與通知 | S＋F（D 一則） | 設定分組加小標、常用在前、項目多時加搜尋 | saas、app | saas 設定節已有；通知權限歸 app | UG:332,438；F#143、#163（FC:290,310）；DC:43 |
| 無障礙 | S＋D | 對比 4.5:1、顏色不是唯一線索 | 通用 | a11y 已有，不新增 | UG:113,127；DC:26 |
| UX 定律 | S＋D | 只有定律名稱，沒有可查的數字 | 不收 | 留在索引 | UG:71,84；DC:12,13 |

各帳號獨有：

| 帳號 | 獨有主題 | 歸類與去處 | 出處 |
|---|---|---|---|
| @ux_snacks | 遊戲化與留存（連續天數、徽章、排行榜） | app | UG:319,400,436 |
| @ux_snacks | 權限提示寫好處並給「稍後」；一頁一題加進度與略過 | app | UG:192,204,237 |
| @ux_snacks | 搜尋框 placeholder 寫出搜尋範圍 | 通用，universal 一條 | UG:234 |
| @ux_snacks | 按鈕陰影配方、Bento 排版、手機字級數值 | 不收（風格或字級數值），留索引 | UG:171,439,362 |
| @ux_dose | 上線前五分鐘檢查（對齊、巢狀圓角、瞇眼、殘留範本字、切深色） | 交 design-lint 線，判決已定 | DC:56,57；DJ:79,170（reader 引述） |
| @ux_dose | 下拉選單：二選一用開關、少於 5 個全列、很長加搜尋 | 通用，universal | DC:99 |
| @ux_dose | 深色文字透明度 87／60／38%；輸入框邊框色值 | 前者併入深色那條，後者不收 | DC:46,16 |
| @uxerflow | 整合頁一進來就全列 | 已在 screen-jobs 的 `find` | F#33、#99（FC:180,246） |
| @uxerflow | 多模型並排比較、代理任務面板常駐 | AI 產品樣式，暫不收 | F#69、#105（FC:216,252） |
| @uxerflow | 痛點開頭的文案公式 | 判決已否決（工作室自己的賣點句） | UX:76（reader 引述） |

每類專案特有的規則主題：

| 性質 | 特有主題 | 主要來源 |
|---|---|---|
| app | 底部分頁 3–5 項、sheet 與 modal 分工、拇指區放主動作、onboarding 一頁一題可略過、權限提示、通知、設定、遊戲化 | S、D；impeccable `onboard.md` |
| saas | 表格與篩選、表單細則、登入、設定與帳務、導覽外殼、通知、主題與密度、斷點（已有 84 條 Draw） | 既有來源 GOV.UK、NN/g、Baymard 等，比三帳號硬；三帳號只對讀不新增 |
| tool | 只有 operate 的密度與掃讀規則 | 既有 |
| landing | 首屏一標一鈕、產品實際畫面、註冊前放證言、三步驟、定價節、整合與功能區、頂列導覽、動效只留一段主秀 | F、S；impeccable `mode-persuade.md` |

### 4. 三帳號各自的強項與偏向

| 帳號 | 語料 | 偏向（reader 估） | 強項 | 弱點 | 可查處 |
|---|---|---|---|---|---|
| @ux_snacks | 183 則、368 條 | 通用 61%、app 20%、landing 7%、SaaS 6%、結帳 4%、閱讀 2% | 表單 44 條、按鈕 47 條、色彩 49 條、層級版面 57 條，多帶數值 | 沒有表格、儀表板、定價的章節；來源畫面以手機為主 | UG:9、UG:44,104,156,206；J2:74（抽查過 J2:72–78） |
| @ux_dose | 100 則圖片輪播 | 通用 60%、app 25%、其餘各約 5% | 帶數字的視覺規則：等待門檻、深色色值、錯誤訊息四段、modal 與 sheet 分工 | 轉貼他人內容、沒有數據；行銷頁只有作品展示 | DC:4,5；DC:24（抽查相符）；DC:41,23,17 |
| @uxerflow | 327 則，只有貼文說明文字 | SaaS／儀表板／AI 平台約 40%、landing（首頁、定價、整合）約 30%、品牌 15%、app 9%；有具體做法的約 55 則裡 SaaS 55%、landing 40% | 頁型配方：定價、儀表板、登入、整合 | 狀態與手機觸控零命中；是設計工作室的作品宣傳 | FC:3,8-18；FE:82-86（抽查相符）；FE:135-136（reader 引述） |

- 偏 app 的是 @ux_snacks 與 @ux_dose，偏 SaaS 與 landing 的是 @uxerflow。沒有一個帳號在企業 SaaS 的細節上夠深，SaaS 規則繼續靠 `saas.md` 既有來源。
- 使用者在 2026-11-08 回答過「之後會拿這個 SKILL 做 SAAS 或是手機 APP」（UX:290，抽查相符）。

### 5. impeccable 功能對照

標〔產品導向〕的是為「替一個產品找出自己的品牌方向」而設的機械，不是「這類專案該守什麼規則」。

| 功能 | impeccable 怎麼做 | fankeel 有沒有 | 借／不借 | 理由 |
|---|---|---|---|---|
| 依 surface 選 mode | 四個 mode：Persuade、Operate、Read、Experience；「從 surface 選，不是從產品」，只存在該 surface 的 brief（IMP`SKILL.md:34-41`） | 部分：指南有同一句、旗標有四值，只有 operate 有規則檔 | 借（補齊） | persuade 對到新的 landing.md；read、experience 語料不足先不開檔 |
| 平台是宣告值 | PRODUCT.md 記 web／ios／android／adaptive；repo 證據是假設，使用者確認（IMP`reference\init.md:21,23`） | 部分：只從 render.json 的手機寬度推；性質沒有任何欄位 | 借 | 變成 users.md 的 `nature:`，survey 提案、使用者確認一次 |
| 〔產品導向〕init 與 PRODUCT.md | 訪談後寫產品真相，禁止談風格 | 部分：survey 的使用者地圖 | 只借「寫進檔、不每次重判」 | 再開一份 PRODUCT.md 會和 users.md 重複 |
| 〔產品導向〕new-work 方向比稿 | 擲骰發候選、三張 comp、決策頁鎖一張、方向合約六段 | 部分：兩張 mockup（測試釘死兩次派發）、catalog 有 20 個 direction | 不借 | 它自己規定 Operate 與 Read 一律不走 comp；fankeel 已定 mockup 用專案自己的樣式 |
| 〔產品導向〕comp 生圖、region-map、asset-producer、comp-diff | 生圖當規格、切圖、比對相似度過 72% | 無 | 不借 | 要生圖能力與下載的二進位，只服務 Persuade 與 Experience |
| 〔產品導向〕document／extract | 產 DESIGN.md（frontmatter token＋固定八節）與 design.json；用過三次才抽元件 | 無 | 另開任務 | 照「長成一整套」的方向值得做，但與規則分流無關 |
| shape 訪談 | 每輪 2–3 題、先斷言再請更正、產出確認過的 brief、不寫碼 | 有：design 站的方案與 gate、survey、判官 | 不借 | 已有 |
| craft-floor | 成品檢查清單＋拒絕清單（AI 預設樣式） | 有：指南的 Never 節、exclude.json 72 條＋design-lint | 已借 | 多數條文已帶 `[impeccable]` 標記 |
| critique | 兩位隔離評審、Nielsen 十項共 40 分、P0–P3、五個 persona 依介面類型選（IMP`reference\critique.md:790-797`）、快照與趨勢線 | 部分：每模組一位 reviewer、render reviewer 截圖；沒有分數、趨勢、persona | 借兩項 | 「依介面類型選 persona」寫進三個新模組的 Review 開頭；分數與趨勢另開任務。先前判決把它留給手動 /impeccable，照「長成一整套」的方向應收回自己做 |
| audit／audit.native | 五面向共 20 分；原生版問「像原生還是移植的網頁」 | 部分：a11y 與 stress 探針、design-lint、css-dead | 借一題 | 「像原生還是網頁移植」在 ask human 選收原生時進 app.md 的 Review |
| polish | 漂移分四類、讀 critique 快照當待辦 | 有：tune 迴圈、verify、audit 站 | 不借 | 職責已在後段站 |
| 九個調整指令 | distill、quieter、bolder、colorize、typeset、layout、animate、delight、overdrive；各有 mode 分支：Persuade 可以放、Operate 要收（如 IMP`reference\animate.md:9-10`） | 部分：motion.md 已收 animate 的時長 | 借分支句 | Persuade 半句進 landing.md，Operate 半句對 operate.md 補缺；這是「產品畫面對行銷畫面」最貼題的分界 |
| harden | 文字溢出、翻譯變長、錯誤、極端資料 | 有：data-extremes（一律載）、stress 探針 | 不借 | 已有 |
| clarify | 介面文字重寫 | 部分 | 不另借 | 三帳號的文案共同規則進 universal 已涵蓋 |
| onboard | 首次體驗、空狀態五要素、導覽 3–7 步 | 部分：kind `onboarding` 對 `act` | 借進 app.md | 與 @ux_snacks 的 onboarding 規則合併 |
| adapt／adapt.native | 斷點、表格轉卡片；iOS↔Android 慣例對照七列 | 部分：mobile-web；斷點已由決定釘死 | 對照表待問；斷點不借 | 見 ask human |
| ios.md／android.md | HIG 與 Material 的平台慣例 | 無（決定寫原生不做） | 待問，預設不借 | 見 ask human |
| optimize | LCP、INP、CLS 門檻 | 無 | 這次不借 | 是量測不是畫圖規則；landing 類之後值得放進 verify 站 |
| live／generate | 瀏覽器裡點元素、三個變體即時換上、旋鈕、接受後寫回原始碼 | 部分：tune 一次調一個區塊，在 mockup 頁上 | 另開任務，借兩個想法 | 變體要在主軸上不同；旋鈕做成 CSS 變數，調整不必重生 |
| hooks | 編輯 UI 檔後即時查機械性問題，結束時深查（`C:\Users\user\.claude\plugins\cache\impeccable\impeccable\4.8.2\hooks\hooks.json:19-36`，抽查相符） | 部分：design-lint 在站內跑 | 另開任務 | build 站改 UI 檔後自動跑 design-lint 是合理下一步 |
| 偵測器 | 下載的引擎二進位，規則數讀不到 | 有：design-lint 對 exclude.json | 不借 | 零相依原則；先前判決已因二進位否決載入 |
| finish-reviewer | 全新 agent、不帶對話歷史、結論只有四個詞 | 有：render reviewer 的 recapture／fix／ship | 已借 | — |
| doctor、routing 選單、degraded、font-index、documenter、manual-edit-applier | 維護與降級 | 無或不適用 | 不借 | 綁 impeccable 自己的產物 |

### 6. 檔案變更清單

新增：

| 檔案 | 內容 |
|---|---|
| `F:\ymlab\fankeel\skills\fankeel-design\rules\universal.md` | 一律載入。第 3 節標「通用」的列，寫成 `## Draw`／`## Review`，每條帶 `[ux-snacks]`、`[ux-dose]`、`[uxerflow]` 來源；數值寫雙值（手機 44px／桌面 36px，沿用 J2:72 的寫法）；每條先對讀 a11y、data-extremes、operate，重複的不寫；不寫行高與字距數字 |
| `F:\ymlab\fankeel\skills\fankeel-design\rules\landing.md` | surface 是 persuade 時載入。首屏、行動、證明、定價節、功能與整合區、頂列導覽、動效；標頭寫明比較順序歸 screen-jobs |
| `F:\ymlab\fankeel\skills\fankeel-design\rules\app.md` | `nature:` 含 app 時載入。分頁導覽、sheet、拇指區、onboarding 與權限、設定與通知、留存；標頭寫明觸控機制歸 mobile-web |
| `F:\ymlab\fankeel\tests\design-rules-universal.test.js`、`design-rules-landing.test.js`、`design-rules-app.test.js`、`design-traits-nature.test.js` | 照既有每模組測試的形狀；nature 的載入清單逐案釘死 |
| `F:\ymlab\fankeel\docs\03-decisions\2026-11-10-design-rules-by-nature.md` | 新決定頁 |

修改：

| 檔案 | 改什麼 |
|---|---|
| `F:\ymlab\fankeel\lib\designtraits.js` | ALWAYS 加 `universal`；讀 users.md 的 `nature:`；沒給 surface 時由 nature 給預設（只有 landing 才是 persuade）；surface 是 persuade 載 `landing`；nature 含 saas 或帶 `--saas`，且 surface 是 operate，才載 `saas`；nature 含 app 載 `app` |
| `F:\ymlab\fankeel\scripts\design-traits.js` | 加 `--nature` 覆寫；`--saas` 留作相容 |
| `F:\ymlab\fankeel\skills\fankeel-survey\SKILL.md`（:269-290 使用者地圖） | 地圖多一行 `nature:`。現在 26219／26300 bytes，只剩 81 bytes：要縮寫別句，或在測試調高上限 |
| `F:\ymlab\fankeel\skills\fankeel-design\SKILL.md:111-113` | 把「`--saas` when the screens belong to a SaaS product」換成「性質讀自使用者地圖」。只剩 63 bytes，新句要等長或更短 |
| `F:\ymlab\fankeel\skills\fankeel-design\design-guide.md:29` | 補一句 persuade 載 `rules/landing.md`（134 行，上限 150） |
| `F:\ymlab\fankeel\skills\fankeel-design\rules\screen-jobs.md:14-22` | 可選：加 kind `landing`（`first`、`act`），讓首屏檢查用得上 |
| `F:\ymlab\fankeel\skills\fankeel-design\rules\saas.md:9`、`mobile-web.md:9` | 標頭的載入條件與分工句 |
| `F:\ymlab\fankeel\tests\design-rules.test.js:11-12` | MODULES 加三個、TAGS 加 `ux-snacks`、`ux-dose` |
| `F:\ymlab\fankeel\tests\design-traits.test.js`、`design-traits-saas.test.js` | 釘死的清單加 `universal` |
| `F:\ymlab\fankeel\docs\03-decisions\2026-11-09-saas-webapp-design-rules.md:15` | 加一行指到新決定（「是否帶旗標由 approach 決定」改由地圖的 nature 決定），原文不刪 |

- 不改名、不合併任何既有檔：七個檔名被測試釘死，內容也沒有重疊到需要合併。
- `F:\ymlab\fankeel\docs\90-agent\reference\ui-guide.md` 不動，仍是不載入的索引。
- 與 @ux_snacks 判決 D 的差別要明講：它要的是四個主題模組（forms、navigation、copy-density、buttons-feedback）按畫面特徵挑；這裡改成一個通用檔加兩個性質檔。理由是按主題挑需要新的畫面特徵訊號（它自己把這點列為翻盤條件，J2:78），而且每多載一個模組就多派一位 reviewer。它的三條 lint（間距刻度、主按鈕數、色數）仍值得做，是通用檔的機器尺，列為第二步。

### 7. 會失敗的成功判準

1. 夾具專案的 users.md 寫 `nature: landing`：`node scripts/design-traits.js --project <dir>` 的輸出含 `universal`、`landing`、`a11y`、`data-extremes`，不含 `saas`、`operate`、`app`。今天跑一定失敗：沒有 landing 模組，而且有 users.md 就載 operate（`F:\ymlab\fankeel\lib\designtraits.js:35`）。
2. 夾具寫 `nature: saas`：不帶旗標時含 `operate`、`saas`，不含 `landing`；加 `--surface persuade` 後含 `landing`，不含 `operate`、`saas`。
3. 夾具寫 `nature: app` 且 render.json 有 390 寬：含 `app`、`mobile-web`。
4. 夾具沒有 `nature:` 行：輸出與今天的清單只差多一個 `universal`。
5. `tests/design-rules.test.js` 的檔名清單等於十個模組，三個新檔每條都帶來源標記。

### 8. 各 reader 的發現與抽查

| reader | 主要發現 | 我抽查的行 | 結果 |
|---|---|---|---|
| ux_snacks 判決與成品 | 主題表、偏向、判決 D 的內容 | J2:72-78 | 相符 |
| ux_snacks 原始筆記 | 11 個主題、index.json 沒有平台標記、主題無遺漏 | `F:\ymlab\fankeel\.fankeel\tmp\ux_snacks\guide.md` 的 `## ` 標題行號 | 相符 |
| uxerflow | 工作室作品集、SaaS 與 landing 為主、screen-jobs 的來歷 | FE:82-89、UX:290 | 相符 |
| ux_dose | 100 則、通用與 app 為主、判決只落到站內錯誤文案 | DC:23-24 | 相符 |
| 兩份 decisions | saas 在 operate 之後、原生不做、六個 job | saas 決定頁全文 | 相符 |
| 五份相關判決 | impeccable 留作手動、taste 只給 landing、不另起 SaaS 指南 | `2026-11-04-design-skills-survey.md:297` | 相符 |
| fankeel-design | 分流在 designtraits.js、只有 operate 有 mode 檔、缺口清單 | `lib\designtraits.js:1-52`、`SKILL.md:108-125`、`design-guide.md:26-31`、`rules\screen-jobs.md:9-24` | 相符 |
| repo 耦合 | 測試釘死檔名與標記、SKILL.md 上限 | `tests\design-rules.test.js:9-18`、`tests\skill-size.test.js:11-36` | 相符 |
| impeccable 路由 | 四個 mode、依 surface 判 | IMP`SKILL.md:32-41` | 相符 |
| impeccable 流程與審查 | critique 的分數、persona 表 | IMP`reference\critique.md:786-799` | 相符 |
| impeccable 平台 | 平台是 PRODUCT.md 的值 | IMP`reference\init.md:19-23` | 內容相符，行號 :21 不是 reader 寫的 :20 |
| impeccable 調整與工具 | 每個調整指令有 mode 分支 | IMP`reference\animate.md:7-12` | 相符 |
| impeccable agents／hooks | 三個 hook 跑同一支啟動器 | `hooks.json:1-50` | 相符 |
| chartroom 與白話 | 四種紀錄、沒有表格種類、600 字上限 | `lib\judgepage.js:13,14,268` | 相符 |

另外自己查的三件事：`scripts/design-lint.js` 沒有 `spacing-scale`、`primary-cta-count`、`colour-count`、`nested-radius`；`skills`、`scripts`、`lib`、`agents` 下沒有任何檔提到 ux_snacks 或 ux_dose（只有 `tests\ui-guide-page.test.js` 一處）；`fankeel-survey/SKILL.md` 是 26219 bytes。

### 9. 沒查到或沒把握的事

- 三帳號的佔比全是 reader 單次判讀的估計，不是逐條計數。第 3 節 UG、DC、FC 的行號除了上表抽查的，都是 reader 引述。
- impeccable 的指令數兩位 reader 說法不同（SKILL.md 表格 22 個；command-metadata.json 與 plugin.json 寫 24 個），沒有再查。
- impeccable 的引擎二進位不在快取裡，偵測器有幾條規則、hook 實際做什麼都讀不到。
- survey 會不會替純 landing 專案產生 users.md，沒有找到明文；這是 would flip if 的第一條。
- `operate.md` 的密度條文對手機 app 是否合用，要在寫 app.md 時對讀。
- 一位 reader 說 ui-guide.md 是「監控站手機頁的 UI 規則」，另一位讀到它第 9 行寫「檢查自己 App 的畫面」；兩種說法我沒有再對，這不影響 pick，因為該檔不動。
- 已寫進 `F:\ymlab\fankeel\.fankeel\build\task-20261110T010322\context.md` 七條事實（分流程式位置、測試釘死的清單、兩個 SKILL.md 的上限、已定的決定、未落地的判決 D、四個 surface mode、使用者地圖的 kind 格式）。

## 人類的回答

answered: 2026-11-10T01:28:04.174Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| app 這一類要不要收原生 iOS／Android 各自的平台慣例（Apple HIG、Material）？ | 不收，app 指手機優先的產品（手機網頁與可安裝的網頁版 App），只收跨平台都成立的慣例 | 要收，只當畫圖規則 | pick 的 `app.md` 多一節「原生慣例」（iOS↔Android 對照表、44pt／48dp、tab bar 2–5 項、系統返回手勢），並在新決定頁改寫 2026-11-09「原生不做」那一行；審查仍只拍網頁 mockup |
decision: 照 要收，只當畫圖規則 → pick 的 `app.md` 多一節「原生慣例」（iOS↔Android 對照表、44pt／48dp、tab bar 2–5 項、系統返回手勢），並在新決定頁改寫 2026-11-09「原生不做」那一行；審查仍只拍網頁 mockup

