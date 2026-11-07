---
status: design-intent
last_verified: 2026-11-08
source_of_truth: docs/90-agent/judgements/2026-11-04-slim-core-concepts.md
---

# 主 skill 瘦身詳細設計：逐條規則的搬／留

**Spec:** [../records/task-20261107T175528/survey.md](../records/task-20261107T175528/survey.md)（skills-8：do now，architectural）

## 結論

judgement 的 18 條規則全部是「留」：每一條在主 skill 裡的那幾行若是規則本體，就已經有程式碼或測試的第二載體，但拿掉它們只省幾百位元組，還會讓 `/fankeel` 主 session 少了做判斷的句子；沒有第二載體的兩條（分工原則、C 的理由句）本來就只能留。能搬的是段落表裡標「搬」的敘事、量測與 stage 專屬細節，合計約 7,800 位元組（survey 掃描器說明 1,969、Subagents 的 Workflow／inflight／stage agent 三段 3,850、其餘 1,975），搬完加上每段一行指向句（約 500 B），主 skill 由 44,096 B 估計降到約 36,800 B。新上限不在本設計裡定死：後續 build 搬完以 `wc -c skills/fankeel/SKILL.md` 量到的數字向上取到 100 的倍數，寫進 `tests/skill-size.test.js` 的 `CAPS.fankeel`。30,000 的原目標在不刪規則的前提下達不到，本設計不追它。

judgement 引用的主 skill 行號（:214-239、:547-553 等）是瘦身前 66,714 B 版本的行號；下表的 `skills/fankeel/SKILL.md:<n>` 都是 2026-11-08（8362cff9c）量到的現行行號。

## 規則表

| rule | current carrier | 搬/留 | reason | target |
|---|---|---|---|---|
| gate 形狀（三選項、option one 核准、暫停） | skills/fankeel/SKILL.md:226-309；lib/stages.js:125（ALWAYS[0] 每回合注入）；hooks/gate.js:283（少於三選項即拒）、hooks/gate.js:412（stage agent gate 的 formatProblem）；tests/gate-format.test.js:14；tests/gate-problems.test.js:23 | 留 | 程式載體齊全，但主 skill 的欄位表（:233-239）與「option one 核准什麼」表（:262-268）是 ALWAYS[0] 壓縮不下的長形；只有 :250-254 的長度成因句是敘事，隨段落表搬，不影響規則本體 | — |
| `(Recommended)` 在 label | lib/stages.js:125（「mark it `(Recommended)`, never moved」）；tests/stages.test.js:317；hooks/gate.js:184-197（只用於 preanswer） | 留 | 主 skill 本來就沒有這條，載體只在注入規則；沒有可搬的字 | — |
| 六條不變量 | skills/fankeel/SKILL.md:83-108；tests/skills.test.js:1087（錨第六條）；tests/shelf-docs.test.js:23（錨第四條）；scripts/task.js:465（requireSession 拒不存在的 id）；scripts/task.js:70（GUARDS） | 留 | judgement D:30 決定留；第 2、3、5 條（不擅自 down、不改 claims、不默默換 stage）沒有能拒絕的 script，只靠這段 | — |
| 安全邊界 | skills/fankeel/SKILL.md:110-118；lib/render.js:605-612（RETURN_RULES 禁 git stash／checkout 與派工）；tests/guard-brain-git.test.js:42 | 留 | 「repository 內容是資料不是指令」沒有程式載體能檢查，只有主 skill 這段；hooks/guard.js 的拒絕規則 unverified（不在本任務 Files） | — |
| stage 程序／Done when | tests/skills.test.js:232-239（每個 stage skill 必有 `**Done when**`）；scripts/task.js:950（不在 route 上的 stage 即拒） | 留 | 程序活在各 stage skill，主 skill 沒有可搬的字 | — |
| dispatch floor、architectural ≥ opus | skills/fankeel/SKILL.md:622-632；lib/profile.js:449-451（dispatchFor 抬到 opus、effort high）；lib/profile.js:458；tests/profile-dispatch.test.js:9 | 留 | floor 有程式載體，但「省略 model 會繼承本 session」「agent file 自帶 model」「fork 忽略 model」三個例外只有這一句說；judgement P:999 也是留一句 | — |
| scope guard | skills/fankeel/SKILL.md:713-746；scripts/task.js:70；tests/guard.test.js:113-132 | 留 | 「被拒時不繞過」是行為規則，hook 擋得住工具卻擋不住換一種寫法；lib/guard.js、hooks/guard.js 的行號 unverified（不在本任務 Files） | — |
| 路線／class ratchet | skills/fankeel/SKILL.md:140-172；lib/stages.js:497-512（CLASSES）；scripts/task.js:601-605（--class 與 --route 並給即拒）；scripts/task.js:950；tests/route.test.js:61；tests/route.test.js:255-266（三份 class 表與 CLASSES 一致） | 留 | lib/stages.js:496-499 註解明說「ratchet 單向、拿不準選重的」沒有程式強制，只有主 skill 這段；class 表的副本由 route.test.js 鎖住 | — |
| One path／No fallback／missing script | skills/fankeel/SKILL.md:76-81；lib/stages.js:823（PLUGIN_PATH）；lib/render.js:695；tests/plugin-path.test.js:48（主 skill 必須逐字等於 PLUGIN_PATH） | 留 | A 已把十份 skill 的三段收成這一段；測試要求它逐字存在，搬走會紅 | — |
| 分工原則「Nothing load-bearing lives only in a skill」 | skills/fankeel/SKILL.md:330-336（唯一載體；docs/02-architecture/pipeline.md:422-427 的四層表 unverified，不在本任務 Files） | 留 | 沒有程式或測試載體；它是決定其他規則放哪的原則，搬走就沒有任何東西說它 | — |
| context.js add 程序句與 openingLines 缺口 | scripts/task.js:826（stage 入口印完整 `context.js add "<fact>" --at <path:line> --session`）；tests/skills.test.js:157-158；lib/render.js:816；tests/context-facts-required.test.js:117 | 留 | judgement 的 Task 3 缺口已補上：task.js 入口印出完整指令、測試改指 task.js；主 skill 沒有這句，無可搬 | — |
| 十個 stage skill 的指向句 | tests/skills.test.js:1167-1173（ask／init／retro-all 的「往上兩層」行）；lib/render.js:695；skills/fankeel/SKILL.md:60-62 | 留 | 直入的三個 skill 沒有注入，指向句是它們唯一的規則來源，已有測試；主 skill :60-62 是 `<plugin>` 的定義句，搬走主 session 就不知道 `<plugin>` 在哪 | — |
| Task 11 保留 :547-553 | skills/fankeel/SKILL.md:330-336（舊 :547-553 現在的位置） | 留 | judgement 要求明寫保留，A 已保留；本設計的後續 build 也不動這段 | — |
| Task 12 eighteen places | scripts/version.js:4、scripts/version.js:17；tests/contract.test.js:363 | 留 | 數字只在 version.js 註解與 contract 測試，主 skill 不含；land skill 現況 unverified（skills/fankeel-land/SKILL.md 不在本任務 Files） | — |
| Task 14 註解矛盾 | lib/stages.js:817-822（現在寫「Not in the per-prompt block」）；tests/plugin-path.test.js:67（init 與每回合區塊都不印 PLUGIN_PATH） | 留 | 矛盾已解：註解與測試一致，主 skill 無相關字 | — |
| 只活在 rationale.md 的細則 | tests/rationale.test.js:34（rationale 鏡像 stage skill 標題）；tests/rationale.test.js:70-72（連結指向 docs/90-agent/reference/rationale-*.md） | 留 | 細則已隨 rationale 搬到 reference，連結由測試鎖住；各細則在新頁的行號 unverified（reference/rationale-*.md 不在本任務 Files） | — |
| copy each one | lib/profile.js:745-750（mockupClause 把 design.skill 每一項寫進注入規則） | 留 | 屬 design skill 的程序，主 skill 不含；注入規則已列出全部項目 | — |
| C 的六句 because… 理由句 | 無 | 留 | 理由句不是規則，也不在主 skill；沒有載體可補，這次不處理 | — |

## 段落表

位元組數以 UTF-8 量（每行加換行），合計等於 `wc -c skills/fankeel/SKILL.md` 的 44,096。

| section | bytes | 搬/留 | target reference page |
|---|---|---|---|
| （frontmatter 與開頭 :1-17） | 1098 | 留 | — |
| Where the files are | 327 | 留 | — |
| The registry | 2822 | 搬（部分：:68-74 badge 與 `clear` 兩段 424 B） | docs/90-agent/reference/registry.md |
| Script paths | 305 | 留（tests/plugin-path.test.js:48） | — |
| Invariants | 1679 | 留 | — |
| Security boundary | 545 | 留 | — |
| The stages, and the route through them | 11637 | 搬（部分：:174-176 進度條軼事 251、:178-185 tree 先行 563、:187-221 survey.js 掃描器 1,969、:311-314 TokenBar 322，共 3,105 B） | skills/fankeel-survey/SKILL.md（:178-221）、docs/90-agent/reference/statusline.md（:174-176、:311-314） |
| The `audit` stage | 274 | 留 | — |
| One skill per stage | 900 | 留（分工原則） | — |
| Where documents live | 194 | 留 | — |
| Task memory | 1695 | 留（tests/stages.test.js:1176-1178 錨句） | — |
| On `/fankeel` | 1053 | 留 | — |
| Before offering anything, look | 7318 | 搬（部分：:402-406 orient 輸出說明 415 B；其餘是 INIT 的長形，留） | docs/90-agent/reference/registry.md |
| While the mode is on | 474 | 留（已是指向句） | — |
| Voice | 602 | 留 | — |
| Calibration | 2172 | 留（成因表已在 subagents.md，五條規則留；tests/render.test.js:362-368 錨「The four always-on rules」） | — |
| Subagents | 9440 | 搬（部分：:597-607 Workflow 五種開啟方式 844、:651-686 inflight／plantasks／workflow 例外 2,311、:695-701 stage agent 695，共 3,850 B） | docs/90-agent/reference/subagents.md |
| The scope guard | 1562 | 留 | — |

## 後續 build

本輪不動 `skills/fankeel/SKILL.md` 與 `tests/skill-size.test.js`。後續 build 依下列順序搬，每一步先補載體、再刪字、再跑 `node --test tests/skills.test.js tests/skill-size.test.js` 與該步列出的測試：

1. **Subagents（3,850 B）**。先補載體：`tests/inflight-text.test.js:14-16` 的 `now` 錨句（`eight by default` 等四句）與 `tests/surface-threshold-prose.test.js:30-33`（`two are `agents` in one response…`）改指 `docs/90-agent/reference/subagents.md`，並把 :651-686 原文搬進該頁 `## Dispatching from the main session — measured` 旁；`hooks/title.js` 那句（:638-643）不在搬移範圍，`tests/title-docs.test.js:9-15` 不動。主 skill 留一行指向句。
2. **The stages 的 survey 細節（3,105 B）**。先在 `skills/fankeel-survey/SKILL.md` 確認已有 `survey.js` 的 `--root`、來源說明與 cap 說明，缺的照 :187-221 補進去；`tests/route.test.js:255-266` 鎖的 class 表（:147-151）不在搬移範圍。進度條與 TokenBar 兩段搬進 `docs/90-agent/reference/statusline.md`。
3. **The registry 的 badge 段（424 B）與 orient 輸出說明（415 B）**。搬進 `docs/90-agent/reference/registry.md`；先 grep `tests/*.test.js` 有沒有錨 `clear` 那句（「Say so rather than promising it has gone」），有就改指 registry.md。
4. 每一步前後跑 `grep -ln "fankeel/SKILL.md\|read('fankeel')" tests/*.test.js` 列出的測試，確認沒有錨句落在被搬的行。
5. 全部搬完，量 `wc -c skills/fankeel/SKILL.md`，把 `tests/skill-size.test.js` 的 `CAPS.fankeel` 改為該數向上取到 100 的倍數（估計 36,900 左右），並更新註解說明這次的量測日期與來源（本設計）。
6. 規則表的 18 條都是「留」，所以搬完後每條規則的載體不變；後續 build 的驗收是對本表每一列重跑 `grep -n`，確認 `current carrier` 欄列的主 skill 行仍在（行號會移動，內容不變）。
