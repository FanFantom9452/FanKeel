---
status: generated
source_of_truth: generated-by docs/90-agent/reference/design-sources/build.js
---

# 設計來源去向表

程式生成，不要手改：改 `docs/90-agent/reference/design-sources/build.js` 的來源表或 `docs/90-agent/reference/design-sources/dmhq-fill.json`，再跑 `node docs/90-agent/reference/design-sources/build.js`。
逐條的索引是 `docs/90-agent/reference/design-sources/rows.jsonl`，一列一條規則或一個來源。
欄位是 id、source、kind、text、state、where、layer、trigger、note。
依來源、層、狀態篩選的頁：[design-sources/index.html](design-sources/index.html)。

狀態五種：已收進（寫 path:line）、當參考（有檔案但沒有 agent 載入）、排除（附原因）、待決、沒讀到。
條數照 census 判決第一節原表抄（`docs/90-agent/judgements/2026-11-26-design-extract-census.md:213`），不重新數。
來源欄方括號裡是標籤，rows.jsonl 的 source 欄用同一個字。

| 來源 | 本機路徑 | 條數 | 讀了沒 | 寫進哪裡 |
|---|---|---|---|---|
| TikTok @ux_snacks [ux-snacks] | `docs/90-agent/reference/ui-guide.md`、`.fankeel/tmp/ux_snacks/` | 368 | 184 則讀 183 | 當參考：部分已收進：[ux-snacks] 標籤 universal 16、app 10、landing 10 行，例 `skills/fankeel-design/rules/universal.md:15`；沒有任何載入點；抽 30 條有 10 條已在 rules |
| 2026-11-09 選的四個主題模組（forms、navigation、copy-density、buttons-feedback） [ux-snacks] | `docs/90-agent/judgements/2026-11-09-ux-snacks-design-capability.md` | 4 個模組 | 讀了 | 排除：被改案：`docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md:306`；四個檔都不存在 |
| @ux_snacks 沒讀的 1 則與線上沒抓的 7 則 [ux-snacks] | `.fankeel/tmp/ux_snacks/` | 8 則 | 沒讀 | 沒讀到：—；seen.js 涵蓋到 2026-10-26 |
| TikTok @uxerflow [uxerflow] | `.fankeel/build/ask/uxerflow-corpus.md` | 40 則有做法（抓到 327 則） | 只讀說明文字 | 已收進：`skills/fankeel-design/rules/screen-jobs.md:14-22`、`skills/fankeel-design/rules/landing.md:17`；AI 對話類待決；37 則「先痛點」是工作室賣點句，排除（`docs/90-agent/judgements/2026-11-08-uxerflow-ux.md:77`） |
| @uxerflow 清單沒露出的 26 則 [uxerflow] | — | 26 則 | 沒讀 | 沒讀到：—；帳號標示 353、抓到 327 |
| TikTok @ux_dose [ux-dose] | `.fankeel/build/ask/ux_dose-corpus.md` | 62 則可用（100 則） | 讀輪播圖 | 已收進：四段式錯誤訊息 `skills/fankeel-design/rules/universal.md:24`；[ux-dose] 標籤 universal 13 行、app 5 行；缺 4 則：行高 1.4–1.6、全寬按鈕、短訊息、60-30-10 |
| TikTok @janm_ux（1 支影片、3 個 skill） [janm-ux] | — | 0 | 讀了 | 排除：`docs/90-agent/judgements/2026-11-08-janm-ux-design-skills.md:86`；沒有 Figma；critique 弱於已裝的 impeccable |
| TikTok @designmotionhq＋designmotionhq.com/patterns [designmotionhq] | `.fankeel/tmp/designmotionhq/` | 513（新 214、更精確 167、重複 128、4 條沒交代） | 網站 76 篇、影片 31 支 | 當參考：`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:195`；全部未落地；census 整批記待決，逐條依定義記當參考，待決只留給相反的 9 條 |
| @designmotionhq 影片畫面 [designmotionhq] | `.fankeel/tmp/designmotionhq/frames/` | 482 張 | 開過 125 張 | 沒讀到：—；357 張沒開（designmotionhq 判決 :97） |
| 71 個設計 skill 普查 [skills-survey] | `.fankeel/tmp/design-skills/` | 71 份 | 讀了 | 已收進：`docs/03-decisions/2026-11-04-design-rule-modules.md:8`；5 個模組已收進，其餘 66 個不裝（`docs/90-agent/judgements/2026-11-04-design-skills-survey.md:73`） |
| 沒判過的三個候選：tw93/waza/design、create-design-md、onboarding-ux [skills-survey] | — | 3 | 沒讀 | 沒讀到：—；census 第六節第 12 條 |
| Open Design 檢查 [open-design] | `skills/fankeel-design/catalog/include.json` | 3 | 讀了 | 已收進：`skills/fankeel-design/catalog/include.json`、`skills/fankeel-design/catalog/exclude.json` 各 3 筆；`docs/90-agent/judgements/2026-11-04-od-design-checks.md:72` |
| 內部系統骨架截圖 [skeletons] | `docs/90-agent/reference/design-sources/skeletons.md`、`docs/90-agent/reference/design-sources/skeletons.jsonl` | 74 張保留（共 249 列） | 讀了 | 已收進：`docs/90-agent/reference/design-sources/skeletons.jsonl`；縮圖在 `skeletons/`；逐張審過，排除 175 列只留 jsonl 的原因；只有非 closed 授權且保留的 41 張縮圖進 git，其餘 33 張保留圖只留列與說明 |
| 風格 catalog（taste-skill、impeccable、designer-skills） [catalog] | `skills/fankeel-design/catalog/` | include 96、exclude 72 | 讀了 | 已收進：`skills/fankeel-design/catalog/include.json`；出自 2026-10-27-design-catalog 決策 |
| 2026-11-03 SaaS 兩份判決（41 個網頁設計 skill） [taste] | `docs/90-agent/judgements/2026-11-03-saas-design-workflow.md` | 4 條 | 讀了 | 已收進：`skills/fankeel-design/rules/operate.md:26`；排除：另起一份 SaaS 指南（`docs/90-agent/judgements/2026-11-03-saas-design-workflow.md:76`） |
| 2026-11-09 SaaS 網頁規則（OWASP、NIST、WCAG、GOV.UK、NN/g、Baymard 等） [saas-rules] | `docs/03-decisions/2026-11-09-saas-webapp-design-rules.md` | Draw 84、Review 84 | 讀了 | 已收進：`skills/fankeel-design/rules/saas.md:12-120`；排除：併進 operate、mockup 範本 |
| 2026-11-10 依專案性質 [by-nature] | `docs/03-decisions/2026-11-10-design-rules-by-nature.md` | 3 個檔 | 讀了 | 已收進：`lib/designtraits.js:12`；排除：read 類、結帳類、UX 定律、陰影配方、Bento |
| 2026-11-10 anthropics/skills 借用 [anthropics-skills] | `docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md` | 4 件做法 | 讀了 | 待決：cold read 已在 `skills/fankeel-ask/SKILL.md:215`；不是畫面規則；其餘 3 件落地沒查 |
| 2026-11-12、11-24、11-25 三份流程判決 [flow-judgements] | `docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md` | — | 讀了 | 已收進：部分：`skills/fankeel-design/SKILL.md:89-90`；11-25 定下不裝 astryx、modern-web-guidance（:215），不再加提問關卡（:216） |
| impeccable（本機 4.11.1） [impeccable] | `~/.claude/plugins/cache/impeccable/` | — | 只看結構 | 當參考：依 surface 選 mode：`skills/fankeel-design/design-guide.md:29`；排除：預設安裝、比稿、生圖、偵測器 |
| taste-skill 2.5.1 [taste] | `~/.claude/plugins/cache/taste-skill/` | catalog 51 筆 | 只看結構 | 當參考：[taste] 標籤 mobile-web 7、operate 6 行；不裝、不做風格配方（`docs/03-decisions/2026-11-09-screen-jobs.md:8`） |
| UX Engine（9 個 skill、4 個指令） [ux-engine] | — | — | 本機沒有原始檔 | 沒讀到：只有描述：`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:546`；不採它的九分法（:563）；可逆動作用復原，不用確認框（:556） |
| GoogleChrome/modern-web-guidance [modern-web-guidance] | `docs/90-agent/reference/seen.md` | — | 只看到一行說明 | 沒讀到：—；2026-11-25 已決定不裝：`docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:215` |
| meta/astryx [astryx] | `docs/90-agent/reference/seen.md` | — | 只看到一行說明 | 沒讀到：—；2026-11-25 已決定不裝：`docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:215` |
| cathrynlavery/diagram-design [diagram-design] | `docs/90-agent/reference/seen.md` | — | 只看到一行說明 | 沒讀到：—；多數是圖表或流程規矩，不是畫面規則（census :237） |
| designed-to-scale.vercel.app [designed-to-scale] | `docs/90-agent/reference/seen.md` | — | 只看到一行說明 | 沒讀到：—；多數是圖表或流程規矩，不是畫面規則（census :237） |
| shadcn/improve [shadcn-improve] | `docs/90-agent/reference/seen.md` | — | 只看到一行說明 | 沒讀到：—；要不要讀另外決定（design-34） |
| Goblinmine/homelab-diagram [homelab-diagram] | `docs/90-agent/reference/seen.md` | — | 只看到一行說明 | 沒讀到：—；多數是圖表或流程規矩，不是畫面規則（census :237） |
| 判決 2026-11-13-factory-v2-design-review [judgement] | `docs/90-agent/judgements/2026-11-13-factory-v2-design-review.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-19-design-diverge-first [judgement] | `docs/90-agent/judgements/2026-11-19-design-diverge-first.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-19-design-entry-gate [judgement] | `docs/90-agent/judgements/2026-11-19-design-entry-gate.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-03-mockup-framework-lockin [judgement] | `docs/90-agent/judgements/2026-11-03-mockup-framework-lockin.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-10-self-drawn-brand-icons [judgement] | `docs/90-agent/judgements/2026-11-10-self-drawn-brand-icons.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-25-diagram-design-reference [judgement] | `docs/90-agent/judgements/2026-11-25-diagram-design-reference.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-25-astryx-mwg-dts-architecture-diagrams [judgement] | `docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-13-video-five-repos [judgement] | `docs/90-agent/judgements/2026-11-13-video-five-repos.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-10-homelab-diagram-polish [judgement] | `docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-10-homelab-diagram-polish-rejudge [judgement] | `docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-11-design-stage-agent-redesign [judgement] | `docs/90-agent/judgements/2026-11-11-design-stage-agent-redesign.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-19-design-gate-wording [judgement] | `docs/90-agent/judgements/2026-11-19-design-gate-wording.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |
| 判決 2026-11-08-db-design-visual-diff [judgement] | `docs/90-agent/judgements/2026-11-08-db-design-visual-diff.md` | — | 只看到檔名 | 沒讀到：—；要不要讀另外決定（design-34） |

逐條索引涵蓋 ux-snacks、uxerflow、ux-dose、designmotionhq；各狀態的條數看 rows.jsonl 或篩選頁，這頁不重抄，補讀內文時這頁不必跟著變。

## 推定與落差

- ui-guide 的層依小節推定，沒有逐條判；census 的逐條分類只有總數（`docs/90-agent/judgements/2026-11-26-design-extract-census.md:245`）。
- uxerflow 逐則的狀態用說明文字比對：第一句講痛點、第二句才介紹作品的記排除，講 AI 的記待決，其餘當參考。
- census reader 數的是 40 則可用、37 則先痛點（`docs/90-agent/judgements/2026-11-26-design-extract-census.md:221`），和上表不同時以 census 為準。
- ux_dose 逐則依語料的標籤：RULE、PRIN 當參考，STYLE、TOOL 排除。
- designmotionhq 的列數不會等於 513：判決自己寫 p-31～45 編號對不起來、V-21～31 壓縮版無法重數（`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:127`、`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:132`）。
- 同一條合併多個編號時，每個編號一列；重複表裡沒有編號的用 #d1 起的佔位。
- 和現有規則相反的 9 條標待決，畫面先照現有規則（`docs/90-agent/judgements/2026-11-26-design-extract-census.md:420`）。
