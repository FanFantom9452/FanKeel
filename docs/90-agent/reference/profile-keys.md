---
status: current
last_verified: 2026-11-27
source_of_truth: lib/profile.js
---

# profile 鍵對規則對照表

`lib/profile.js` 的 `KEYS` 每一個鍵一列：哪個檔讀它、它改變哪條 stage 規則、哪個 hook 的行為或哪段注入文字，以及 hook 或規則沒照它走的地方怎麼判。順序是「人當下的話 > profile > 交棒預答 > hook 預設」，判決就是看這個順序有沒有被打破。

行號讀於 `20fa06391`。`tests/hook-reads-profile.test.js` 檢查每個鍵都有一列、每列引用的檔仍寫著那個鍵、每個「改」的判決連到一條還在的 TODO；行號隨程式位移不會讓它變紅，檔不再讀這個鍵才會。

判決三種：**一致**，讀它的程式照值行事，或這個鍵只該由 skill 文字讀（`task.js profile show`），沒有 hook 該讀它；**改 hook**，hook 沒讀或蓋掉了 profile；**改規則**，規則文字說的和程式做的不同。兩種「改」都在別組或別處的檔，所以這頁只記判決，修法在連結的 TODO。

| key | 讀它的檔:行 | 影響的規則、hook 或注入文字 | 判決 |
|---|---|---|---|
| `land.integration` | `lib/guard.js:1032`、`lib/stages.js:699` | 交棒後 land 放行 `land.js merge`、`git merge main` 與自己的 `land.js clean`（`landAllows`）；land 規則的整合句 | 一致（`tests/guard-preanswer.test.js:279` 證明） |
| `land.push` | `lib/guard.js:1031`、`scripts/task.js:2215` | 交棒後 land 放行自己不帶遠端、分支、旗標的 `git push`（`landAllows`）；push 的 deny 文字；land 的推送問題 | 一致：2026-11-18 使用者判 profile 優先，值為 true 時交棒後 land 的 `git push` 放行，false 或沒設仍擋（`tests/guard-push-profile.test.js` 證明） |
| `land.archivePlan` | `lib/stages.js:419`、`lib/stages.js:421` | land 規則三選一的封存句 | 一致 |
| `branch.limit` | `hooks/gate.js:540`、`lib/stages.js:162` | land gate 問要不要推所有遠端 | 一致 |
| `branch.theme` | `hooks/gate.js:541`、`scripts/task.js:752` | 主題線起跑不問切回，land 到期才問推送 | 一致 |
| `class.default` | `scripts/task.js:658-659` | `task.js start` 沒給類別時用的類別 | 一致 |
| `guard` | `scripts/task.js:718`、`lib/badge.js:76` | 別的 session 佔檔時 ask、deny 或 off；`task.js start` 把值抄進紀錄，hook 經 `guardMode` 讀紀錄 | 一致：任務中途改 profile 要下個任務才生效，這是起跑時抄值的設計 |
| `dispatch.floor` | `lib/stages.js:296`、`hooks/guard.js` `modelReason` | plan 規則的 Dispatch 下限 | 一致 |
| `dispatch.inflight` | `hooks/dispatch-gate.js:185`、`lib/render.js:747` | 同一回應派 Agent 超過上限先問；注入的上限句 | 一致 |
| `dispatch.workflow` | `lib/render.js:686`、`lib/render.js:1007` | 站 agent 與判官的 brief 改寫 Workflow 扇出 | 一致：只影響注入文字，沒有 hook 該讀它 |
| `judge.model` | `skills/fankeel-ask/SKILL.md:74` | 判官派工的模型 | 一致：skill 文字讀 `task.js profile show` |
| `judge.images` | `lib/profile.js:47` | /fankeel-ask 抽圖印的 `images:` 行，以及 record 複製哪幾張圖進 git | 一致：`scripts/judge.js` 的 images 與 record 讀 profile，主對話不自己判斷 |
| `design.mockup` | `lib/stages.js:271`、`lib/profile.js:901` | design 規則的 mockup 句；`auto` 照樣送關卡 A，只省掉之後的追問並在畫完開頁面（`mockupClause`） | 一致 |
| `design.skill` | `skills/fankeel-design/mockup.md:84`、`skills/fankeel-design/mockup.md:85` | mockup 要載入的 design skill | 一致：只該由 skill 文字讀，design 站照 `node <plugin>/scripts/task.js profile show` 讀它並載入每一項，沒有 hook 注入它（profile-7，B 組改寫 skill 那句；`tests/design-skill-inject.test.js` 證明） |
| `design.phone` | `skills/fankeel-design/mockup.md:101`、`skills/fankeel-design/mockup.md:85` | design 關卡 A 題 2（手機版）哪一項當建議項：true 時「加畫手機版」，false 或未設時「只畫桌面」；手機題每件前端工作照樣問 | 一致：只由 design 讀，skill 文字照 `task.js profile show` 讀它定建議項；mobile-web 由關卡 A 的答案經 `design-traits.js --phone` 載入，`lib/designtraits.js` 不再看這個鍵；沒有 hook 該讀它（`tests/design-traits-phone.test.js`、`tests/profile-design-phone.test.js` 證明） |
| `station.hide` | `lib/station.js:922`、`scripts/station.js:1848` | 監控站與手機不列這個專案 | 一致 |
| `gate.station` | `hooks/gate.js:148` | gate 發出後等監控站作答幾秒 | 一致 |
| `phone.hold` | `hooks/stop.js:46` | Stop hook 等手機下一句的秒數 | 一致 |
| `station.link` | `lib/stages.js:878` `LINK_RULE`、`lib/stages.js:879` `REPORT_RULE`、`lib/profile.js:63` `survey,design,plan,build,verify,audit,land` | 清單上的站（預設全部七個交接站）主控用 `LINK_RULE`：只印 await 的 `gate page:`／`phone:` 行，或一行 `station 沒開`，不印交接路徑與報告；不在清單上的站用 `REPORT_RULE`，另把報告全文印在 gate 上方 | 一致 |
| `station.remote` | `scripts/station.js:1033`、`scripts/phone.js:37` | `tailscale serve` 開不開 | 一致（只讀機器層） |
| `station.accounts` | `lib/mobile.js:236` | 每個帳號顯示的名稱 | 一致（只讀機器層） |
| `station.configDirs` | `lib/station.js:589` | 監控站另外掃的設定目錄 | 一致（只讀機器層） |
| `local.dir` | `lib/localdir.js:16` | 只屬於這台機器的資料夾 | 一致（只讀機器層） |
| `gate.away` | `hooks/gate.js:445` | context 超過 200k 時 gate 的提示或多問一題 | 一致 |
| `compact.at` | `hooks/compact.ts:79`、`lib/render.js:118` | 主對話自動壓縮的門檻 | 一致 |
| `stage.agents` | `hooks/guard.js:338`、`hooks/gate.js:72`、`lib/stages.js:883` | 哪幾站派 fankeel-brain；沒列的站 guard 擋 brain | 一致；2026-11-18 改值見下節 |
| `stage.model.survey` | `lib/stages.js:893` | survey 站 fankeel-brain 的模型（`brainModel`） | 一致 |
| `stage.model.design` | `lib/stages.js:849` | design 站 fankeel-brain 的模型 | 一致 |
| `stage.model.plan` | `lib/stages.js:849` | plan 站 fankeel-brain 的模型 | 一致 |
| `stage.model.build` | `lib/stages.js:849` | build 站 fankeel-brain 的模型 | 一致 |
| `stage.model.verify` | `lib/stages.js:849` | verify 站 fankeel-brain 的模型 | 一致 |
| `stage.model.audit` | `lib/stages.js:849` | audit 站 fankeel-brain 的模型 | 一致 |
| `stage.model.land` | `lib/stages.js:849` | land 站 fankeel-brain 的模型 | 一致 |
| `security.local` | `lib/stages.js:349` | verify 的 security lens 先交本地 ollama 篩 | 一致 |
| `foreign.mode` | `lib/profile.js:657` | 外部模型實驗總開關（`foreignFor`），off 時任何工作都不送 | 一致（只讀機器層） |
| `foreign.url` | `lib/profile.js:748` | 外部模型端點；本機直接收，區網或第三方要 --confirm（`write`） | 一致（只讀機器層） |
| `foreign.model` | `lib/profile.js:661` | 送到 foreign.url 的模型名；沒設就是 off | 一致（只讀機器層） |
| `foreign.tasks` | `lib/profile.js:642` | 哪幾件工作可走外部模型，只收 bench 全對的（`parseForeignTasks`） | 一致（只讀機器層） |
| `foreign.via` | `lib/profile.js:662` | 走哪條路，這一輪只有 http | 一致（只讀機器層） |
| `notify.push` | `lib/webpush.js:98`、`lib/profile.js:624` | gate 開出時推不推鎖屏通知（`pushOn`、`tick`）；`/station/push/subscribe` 收不收訂閱 | 一致（只讀機器層） |
| `prompt.all` | `lib/render.js:143` | 每站規則最後附的一句 | 一致 |
| `prompt.survey` | `lib/render.js:143` | survey 站規則最後附的一句 | 一致 |
| `prompt.design` | `lib/render.js:143` | design 站規則最後附的一句 | 一致 |
| `prompt.plan` | `lib/render.js:143` | plan 站規則最後附的一句 | 一致 |
| `prompt.build` | `lib/render.js:143` | build 站規則最後附的一句 | 一致 |
| `prompt.verify` | `lib/render.js:143` | verify 站規則最後附的一句 | 一致 |
| `prompt.audit` | `lib/render.js:143` | audit 站規則最後附的一句 | 一致 |
| `prompt.land` | `lib/render.js:143` | land 站規則最後附的一句 | 一致 |
| `model.lang` | `lib/render.js:737` | 站 agent 與 subagent brief 的語言句 | 一致（`hooks/brief.js` 把整份 profile 交給 `renderBrief`） |
| `ui.lang` | `hooks/pane-lang.ts:266` | 面板語言沒設時的後備 | 一致（只讀機器層） |
| `pane.lang` | `hooks/pane-lang.ts:264`、`hooks/pane.ts:628` | 桌面側欄面板的語言 | 一致（只讀機器層） |
| `worktree` | `lib/stages.js:905`、`lib/render.js:778` | 起任務時開不開自己的 worktree | 一致 |
| `worktree.limit` | `lib/profile.js:364` | `worktreeLimit` 讀值，`scripts/orient.js` 的 `worktreeState` 與 `scripts/task.js` 的 `cmdLand` 經它取上限；orient 的 `worktrees:` 行與 land 報告在閒置數超過時加 `— 超過 worktree.limit <n>`，land gate 要報告帶那一行 | 一致：只提醒、不擋建立，沒有 hook 在建立時該讀它 |
| `init.skip` | `lib/onboard.js:10` | `task.js start` 印不印 `onboard:` 行 | 一致 |
| `sensitive.mode` | `hooks/guard.js:101`、`scripts/commit.js:411` | commit 帶到敏感詞時 warn 或 block | 一致 |
| `sensitive.review` | `skills/fankeel-build/SKILL.md:431`、`agents/fankeel-reviewer.md:223` | reviewer 多跑 Sensitive lens | 一致：skill 文字讀 `task.js profile show` |
| `verify.blast` | `scripts/lenses.js:67` | verify 簡報的 Blast radius 段 | 一致 |
| `commit.format` | `scripts/commit.js:247` | commit 第一行要符合的正規式 | 一致 |
| `weekly.roots` | `scripts/weekly.js:72` | 週報掃描的根目錄 | 一致 |
| `weekly.facets` | `scripts/weekly.js:83` | 週報卡片的面向詞表 | 一致 |
| `prose.style` | `lib/prose.js:42` | writer 與站 agent 的文字風格 | 一致 |
| `preanswer.rules` | `hooks/guard.js:193`、`hooks/resume.js:104` | 預答硬停的 allow 與 stop | 一致 |
| `schema.snapshot` | `lib/gatereport.js:377`、`lib/schema-redline.js:99` | verify gate 列出改到的表與欄 | 一致 |
| `schema.migrations` | `lib/schema-redline.js:115` | 紅線標「落後」 | 一致 |
| `ui.panels` | `lib/profile.js:925`、`station-ui/src/lib/layout.ts:70` | 監控站各面板放在哪一邊 | 一致：`machineUi` 讀、`flush` 寫 |
| `ui.files.mode` | `lib/profile.js:926`、`station-ui/src/components/Files.tsx:109` | 檔案頁左側先列什麼 | 一致：檔案頁經 `machineUi` 讀，切換時寫回 |

## 2026-11-18：`stage.agents` 退回 survey、build、verify

現值：`survey,build,verify`，用 `node scripts/task.js profile set stage.agents survey,build,verify` 寫進 `.fankeel/profile.json`；改之前是 2026-11-11 為了額度設的 `survey,plan,build,verify,audit`。

依據是 TODO quota-4 在 2026-11-17 的量測（`.fankeel/sessions` 的 spend，plan 52 筆、audit 23 筆、survey 78 筆，美元用 `fankeel-dist/lib/prices.js` 的 `costOf`）：plan 站中位總花費 $6.26，門檻同比例調整後是 ≤ $2.70，沒過；plan 主對話花費 $0.73（≤ $0.69）、回合 15（≤ 11）也沒過；audit 總花費 $0.58（≤ $0.83）、回合 6（≤ 7）過。plan 站總花費超過門檻，依 quota-4 的驗收規則退回。使用者在 2026-11-17 的 survey gate 選了退回。

改完之後 plan、audit 兩站在主對話跑，`hooks/guard.js:369` 會擋這兩站的 fankeel-brain。

確認方式：`node scripts/task.js profile show` 的 `stage.agents` 那行印 `survey,build,verify`，來源是 `project`。
