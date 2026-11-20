---
judged: 2026-11-20T08:27:30.621Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 00eb8f99-d2c1-4585-be11-3c674f154c2d
stage: ask
human: no
---

# 106 — 隔壁 station 重設計 task 為什麼跑這麼久

## Question

# 106 — 隔壁 station 重設計 task 為什麼跑這麼久

## Question

使用者問：「為什麼隔壁任務 fankeel 跑這麼久？什麼原因？」

隔壁指 session `4496f155-b21c-4312-8c6e-6a26ca75ebf4`，task `task-20261119T031644`
「TODO 全表盤點 + station 版面重新設計（從手機 /m 開始）」，目前在 build 階段。
task 從 2026-11-19 03:16 開始，到 2026-11-20 16:00 左右還沒 land（約 36 小時）。

要回答：時間主要花在哪裡、哪一兩個原因最大，以及（若有）fankeel 本身哪裡造成的、
可以改什麼讓下一個同規模 task 少花時間。

## Options

- A：工作量本身大（16 組 39 tasks、前端多頁、每組 review + render + mutation），時間合理。
- B：主因是重工／退件循環（review 2、3 輪，fix 再 fix、render 重拍、build-gNN-failed 重跑 commit）。
- C：主因是等待——gate 等使用者、等鄰居 session、await、額度／rate limit、跨日閒置。
- D：主因是 fankeel 流程本身的開銷（每 task 的 reviewer / verifier / mutator / render reviewer 派遣、hook、context 壓縮後重建）。
- E：其他（判官讀完後自己命名）。

可以是組合，但 `pick:` 要點名最大的那一個，並給出時間比例的估計。

## Background

- 主 transcript：`C:\Users\user\.claude\projects\F--ymlab-fankeel\4496f155-b21c-4312-8c6e-6a26ca75ebf4.jsonl`（13.8 MB，第一個 timestamp 2026-11-19T11:32:27Z，最後寫入 2026-11-20 15:59）。
- subagent transcripts：同名資料夾 `.../4496f155-b21c-4312-8c6e-6a26ca75ebf4/subagents/`，767 個檔。
- build 工作目錄：`F:\ymlab\fankeel\.fankeel\build\task-20261119T031644\`——`build.md`（ledger）、`build.md.await`、`build-failed.md`、`build-gNN-*-failed.md`（g24、g25、g26、g27 失敗的 commit）、`review-station-redesign-<group>-<n>.txt`（多組有 -2、-3）、`render-*.txt`、`relay-b*.md`、`fix-b4/b5-brief.md`、`scratch/` 下大量 `*-fix`、`*-fix2` 的 mut 檔、`queued.sh`、`context.md`。
- 計畫：`docs/90-agent/plans/2026-11-19-station-redesign-index.md`（16 組 39 tasks，K、L 各一個 user task）與同目錄的各組 plan。紀錄：`docs/90-agent/records/task-20261119T031644/`（survey、design、plan）。
- 2026-11-19 之後 git 有 149 個 commit（不全是這個 task）。
- 相關舊判決：`docs/90-agent/judgements/2026-11-19-design-diverge-first.md`（design 階段重工主因）、`1-land-slow-brief.md`、`1-plan-stage-duration-brief.md`、`101/102-suite-speed*`（在 `.fankeel/build/ask/`）。
- `node F:/ymlab/fankeel-dist/scripts/conversation.js` 可讀 transcript；跑 CLI 前要先 `unset CLAUDE_CODE_CHILD_SESSION`。
- profile：`dispatch.inflight unlimited`、`dispatch.workflow true`。

## Paths to read

1. 主 transcript：按時間切成段，算每段的實際工作 vs 空檔（相鄰 timestamp 間隔 > 10 分鐘者列出，並說那時在等什麼：AskUserQuestion、await、rate limit、使用者不在）。
2. `build.md` ledger 與 `build.md.await`：每組開始／結束時間、每組幾輪 review、哪些組退件。
3. `review-*-2/3.txt`、`render-h-fix1-findings.md`、`build-g*-failed.md`、`build-failed.md`：退件與失敗的原因，各花多久。
4. subagents/：依類型（implementer / reviewer / render-reviewer / mutator / verifier / reader）數量與總時長的粗估。
5. 舊判決 `2026-11-19-design-diverge-first.md`：design 階段已知的重工，是否延續到 build。

## What counts as an answer

- 時間分配要有數字（小時或比例），每個數字標出來源路徑或 transcript 的時間點。
- 原因要點到具體的組／事件（例如「h-review 三輪 review、g25–g27 commit 失敗重跑」），不是泛論。
- 若主因在 fankeel 流程，給 1–3 個具體可改的地方（檔案或規則），以及預估能省多少。
- 沒讀到的寫在 unread。

## Answer shape

照判官的七個欄位，`ask human:` 最後（沒有就 `nothing`），然後 `## 白話`（≤600 字，繁體中文，給使用者看的：幾點原因、各佔多少時間），再 `## Summary`（可附 chartroom 時間軸或長條圖）。

## Answer

pick: B — 重工最大：build 20.2 小時裡約 8.4 小時（42%）是修正輪，加上設計階段畫面重畫約 4 小時，合計約佔整個 task 28.8 小時的 44%；第二是「沒人能按的權限詢問」卡住 3.25 小時加善後 1.2 小時（15%）；第一遍真正在做的工作約 29%。
why: task 實際跑 28.8 小時（03:16Z 到 08:02Z，task id 是 UTC），不是 36 小時：設計 7.15h、計畫 1.27h、build 20.2h 且只完成 30/39。
  build 的 124 個 implementer 共 18.9 agent-hours，第一遍只有約 255 分鐘（一個 task 中位數 5 分鐘）；station 的 94 個 commit 有 43 個 fix、35 個 feat。
  render 退件 5 次、24 條發現裡 18 條是同一類版面規則（點擊目標 44px、間距 8px、412 與 1280 寬度溢出），每退一次要走 確認 → 修 → commit → 重建渲染站 → 重拍。
  三個 Bash 呼叫停在權限詢問 75、78、42 分鐘（使用者 Away），那三段沒有別的 implementer 起跑；await.js 把它報成 lost 或 timeout（build-failed.md 已 count 14）。
  不是主因的：build 裡等使用者回答共 5 分鐘、沒有 rate limit、3 次 context 壓縮各不到 1 分鐘、鄰居 session 16:00Z 之後沒有 commit。
would flip if: 77 個 reviewer 的退件多半是挑字眼或被確認 reviewer 駁回（reviewer 回傳內容沒讀）→ 主因從 B 變 D（流程自己製造重工）。
  「第一遍／修正輪」是依 agent description 分的，若大量誤判使第一遍超過修正輪 → pick 變 A。
unread: 77 個 reviewer subagent 的回傳內容（每輪為什麼退）；設計 session 271dac13 transcript 的逐段間隔（只用了 session clock）；各組 progress.md 的內文（只數了完成列）；context.md（交給 reader 但回報裡沒有它）；scratch 裡的突變重跑次數（多數 fix 目錄是空的，無法確定）；四次權限詢問是哪一層發的（Claude Code 權限規則或 fankeel guard 的 ask）；suite.js 的實際牆鐘時間；scripts/conversation.js 沒用到（reader 直接解析 jsonl）。
delegated: 主 transcript 4496f155….jsonl — gaps（opus）、toolwait（opus）、stages（sonnet）、sessions（sonnet）
  subagents/（261 個 agent）— census（opus）
  build.md、build.md.await、build-failed.md、build-g24…g27-*-failed.md、relay-*.md、fix-b4/b5-brief.md、queued.sh、scratch/ — ledger（sonnet）
  review-station-redesign-*.txt、render-*.txt、render-h-fix1-findings.md — reviews（sonnet）
  git log --since=2026-11-19 — git（sonnet）
  plans/2026-11-19-station-redesign-index.md 與各組 plan、-notes.md、records/task-20261119T031644/、.fankeel/sessions/271dac13….json — plan（sonnet）
  judgements/2026-11-19-design-diverge-first.md、2026-10-21-land-slow.md、2026-10-21-plan-stage-duration.md、2026-11-17-suite-speed.md、2026-11-17-suite-speed-runtime.md 與對應 brief — old（sonnet）
  skills/fankeel-build/SKILL.md、agents/fankeel-brain.md、agents/fankeel-mutator.md、scripts/await.js、lib/handoff.js、hooks/budget.js、skills/fankeel-land/SKILL.md、.fankeel/profile.json — rules（sonnet）
  同資料夾其他 transcript（271dac13、69d3790a、00eb8f99）— sessions（sonnet）
checklist: 1 主 transcript 的 10 分鐘以上空檔與等什麼 — answered
  2 主 session 等工具的分配（agent／Bash／提問／模型）— answered
  3 stage 時間線、gate 等待、使用者插話 — answered
  4 壓縮、API 與額度錯誤、hook 擋下 — answered（hook 擋下損失的分鐘數未定）
  5 subagent 數量與 agent-hours、第一遍對修正輪 — answered（分類為推定；我另列出 124 個 implementer 逐一核對）
  6 subagent 內的 Bash 成本 — 部分（suite.js 牆鐘未定；常紅測試名稱在合併 reader 時拿掉了）
  7 ledger 與 await — answered（build.md 已過期，改看各組 progress.md）
  8 review／render 退件原因 — render answered；reviewer 的退件原因 not answered
  9 失敗的 commit — answered：五個 -failed.md 都是 stage agent lost／timeout 紀錄，不是 commit 失敗
  10 scratch、relay、fix brief、queued.sh、context.md — 部分（context.md 未回報、突變重跑數無法確定）
  11 git log — answered
  12 計畫規模與先後關係 — answered
  13 舊判決 — answered（設計重工是否延續到 build：未定）
  14 build 規則的位置 — answered
  15 時區、session 對應、鄰居 — answered
  派遣：15 行併成 11 個 reader，一支 workflow 送出；這台機器的 Bash 指令超過約 8,000 字元會被截斷，前三次寫入因此失敗。
  cold read: 不需要（ask human: nothing）
ask human: nothing

## 白話

隔壁那個任務慢，最大的原因是「做完又退回去改」，不是工作量本身。
它其實跑了 28.8 小時，不是 36 小時，其中動手寫程式的那一站（build）佔 20 小時，而且還沒做完。
像油漆師傅五分鐘刷完一面牆，驗收的人每次都說開關離牆角太近，師傅只好重刷；這種修改吃掉約 8.4 小時，第一遍施工只用了約 6.8 小時。
第二個原因是卡住：使用者設成離開後，有三個指令停下來等人按「允許」，沒有人能按，白等 3.25 小時，善後又花 1.2 小時。
設計那一站另外用了 7 小時，其中 2.9 小時在等使用者回答，其餘多半是畫面重畫。
最該改的兩件事：離開模式下把要人按的指令直接擋掉、讓 agent 改走別條路；把「按鈕至少 44 像素、間距 8 像素」這類驗收規則在動工前就交給寫程式的 agent。

```chartroom
{"chartroom":1,"title":"station 重設計 task 的 28.8 小時","root":"main"}
{"view":"main","title":"station 重設計 task 的 28.8 小時","dir":"LR"}
{"node":"design","in":"main","label":"設計 7.15h：等使用者 2.9h、畫面重畫約 4h"}
{"node":"plan","in":"main","label":"計畫 1.27h：含週額度中斷約 0.4h"}
{"node":"first","in":"main","label":"build 第一遍 約 6.8h"}
{"node":"rework","in":"main","label":"build 修正輪 約 8.4h"}
{"node":"stall","in":"main","label":"卡在權限詢問 3.25h＋善後 1.2h"}
{"node":"left","in":"main","label":"還沒做完：9 個 task"}
{"edge":"e1","in":"main","from":"design","to":"plan","label":"10:33Z","arrow":"end"}
{"edge":"e2","in":"main","from":"plan","to":"first","label":"11:50Z 進 build","arrow":"end"}
{"edge":"e3","in":"main","from":"first","to":"rework","label":"review／render 退回","arrow":"end"}
{"edge":"e4","in":"main","from":"rework","to":"stall","label":"17:59Z、20:01Z、03:34Z","arrow":"end"}
{"edge":"e5","in":"main","from":"rework","to":"left","label":"08:02Z 仍在跑","arrow":"end"}
```

## Summary

時間一律 UTC；本機是 UTC+8。T = `C:/Users/user/.claude/projects/F--ymlab-fankeel/4496f155-b21c-4312-8c6e-6a26ca75ebf4.jsonl`，S = 同名資料夾下的 `subagents/`，B = `F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/`。

### 一、先更正 brief 的三個前提

1. **不是 36 小時，是 28.8 小時。** task id 的 03:16 是 UTC（`date +%z` = +0800；最舊的檔 survey.md 是本地 11:21 = 03:21Z），最後一筆是 2026-11-20T08:02Z。brief 把 UTC 的起點和本地時間的終點相減了。
2. **`review-station-redesign-<組>-<n>.txt` 不是 review 判決。** 38 個檔全部以 `done` 或 `partial` 開頭，是 implementer 的回傳；`-2`、`-3` 是組內的 task 編號，不是第二、三輪 review。
3. **`build-g24…g27-*-failed.md` 不是失敗的 commit。** 五個檔的內容都是 `mode: lost` 或 `mode: timeout`，是 `scripts/await.js` 在 stage agent 沒交回時寫的紀錄（`scripts/await.js:196-201`）。

### 二、時間分配

| 段落 | 小時 | 佔 28.8h | 來源 |
|---|---|---|---|
| survey | 0.12 | 0.4% | session 271dac13 的 clock，03:16:44–03:24:00 |
| 設計 | 7.15 | 25% | 03:24:05–10:33:33；其中等使用者 gate 2.92h（`waited.design`），26 個 gate |
| 計畫 | 1.27 | 4% | 10:33:33–11:49:48（T:671）；11:08Z 撞到週額度，11:32Z 換到 session 4496f155 重派 12 個 planner（T:236） |
| build | 20.2 | 70% | T:671 起，到 08:02Z 仍在跑；30/39 個 task 完成 |

build 的 20.2 小時再拆（除了卡住那一列是逐筆時間戳算出，其餘是估計，誤差約 ±1.5h）：

| build 內 | 小時 | 佔 build | 怎麼算的 |
|---|---|---|---|
| 修正輪（fix round、render 修正、複查） | 約 8.4 | 42% | implementer 1,134 分鐘扣掉第一遍 255、卡住 270、善後約 85、重建站約 45，加複查 reviewer 1.72 agent-hours，再依併行度 1.25 換成牆鐘 |
| 第一遍實作加第一次檢查 | 約 6.8 | 34% | 第一遍 implementer 約 4.3 agent-hours、第一次 review／render 3.17 agent-hours |
| 卡在權限詢問 | 3.25 | 16% | 17:59:35–19:14:05、20:01:20–21:19:47、03:34:23–04:16:29（S 的三個 agent 檔） |
| 卡住之後的善後 | 約 1.2 | 6% | 19:16–20:01、21:20–21:46 的「Finish…」「Discard dirty review.ts」「Apply block 4 files」 |
| 重建渲染站等雜項 | 約 0.6 | 3% | 約 15 次「重建渲染站台」派遣 |

對照 brief 的選項，以整個 task 計：重工（B）約 44%（build 8.4h 加設計重畫約 4h）；工作量本身（A）約 29%（build 第一遍 6.8h 加計畫與 survey 1.4h）；等待（C）約 26%（卡住與善後 4.4h、設計階段等使用者 2.9h、週額度 0.4h）；流程開銷（D）沒有獨立的一大塊，檢查派遣的時間已含在前兩列裡。

### 三、各 reader 找到什麼

**gaps（opus）** T 的跨度是 1,230.4 分鐘。超過 10 分鐘的空檔有 48 段、共 825.8 分鐘，每一段都接在 `stop_hook_summary` 後面，也就是主 session 的回合已結束、在等背景通知。按「誰把它叫醒」分：subagent 392 分鐘、await.js 313 分鐘、其他背景 Bash 100 分鐘、使用者 20 分鐘、rate limit 0。

**toolwait（opus）** 主 session 有 1,217/1,230 分鐘是在等 build 的 stage agent，模型自己的時間只有 32 分鐘。stage agent 被啟動 13 次、被續接 59 次，其中 39 次是「轉交 commit.js 的輸出或拒絕」。主 session 沒有跑過 suite.js、render.js 或 `node --test`。它在 19:14Z（T:2334）與 21:19Z（T:2556）結束了兩個跑了 91 與 79 分鐘的 stage agent。

**stages（sonnet）** build 期間 AskUserQuestion 共等 5 分鐘，最長一次 3.9 分鐘。使用者 11:50Z 設成 Away（T:708），之後只有「現在呢」「還有多少個 怎麼這麼久」這類詢問，沒有改方向。3 次 context 壓縮，重讀成本各不到 1 分鐘。API 錯誤 0、rate limit 0。主 session 被 hook 擋 6 次。

**census（opus）** 261 個 agent。implementer 124 個、18.9 agent-hours；stage agent 13 個接力、20.6 agent-hours，Bash 只佔 2%；render reviewer 27 個、2.5h；reviewer 77 個、2.4h。非 stage agent 的牆鐘聯集 18.42h、平均併行 1.34，最高 12 是開頭那 12 個 planner。非 stage agent 的 Bash 共 957 分鐘，其中 270 分鐘是四個呼叫停在權限詢問後被拒絕，47 分鐘是 232 次 hook 拒絕，其餘 640 分鐘裡 render.js 佔 93、git 87、`node --test` 62、vitest 61。subagent 沒有跑 suite.js。

**ledger（sonnet）** `B/build.md` 停在 11-19 15:26Z（「done: 10 of 39」），真正的 ledger 是各組的 progress.md：30/39 完成，J1 與 J2 進行中，L 的 3 個 task 與兩個要使用者動手的 task 未做。五個 `-failed.md` 都是 lost／timeout。relay 檔是前一個 stage agent 留給下一個的交接筆記，共十份上下。

**reviews（sonnet）** render 判決 5 次 `fix`（b4-1、b6-1、b6-2、b6-3、h-fix1）、8 次 `ship`。24 條發現：程式缺陷 18、計畫缺口 2、環境 1、與 mockup 不符 1、缺測試 1、挑字眼 1。b6 從第一次退到通過花 1h31m，h 花 1h42m，b4 若以 b6 為重拍則約 2h03m。

**git（sonnet）** 11-19 以來 147 個 commit，station 這個 task 佔 94：feat 35、fix 43、test 11、docs 4。前端每一組的 fix 都比 feat 多（D 3/7、E 3/4、F1 1/4、F2 3/4、H 與 I 5/9、J 5/10）。11-19 的 18 時與 19 時沒有任何 commit，20 時 3 個、21 時 1 個。鄰居的 38 個 commit 都在 15:50Z 以前。

**plan（sonnet）** 16 組 39 個 task，計畫共 12,281 行。`build order:` 那一行允許 A、D2、F0、K 同時起跑，也允許 E、F1、I 在各自的前置組完成後並行；最長相依鏈是 8 組 21 個 task。設計階段有 26 個 gate、6 份核准的 mockup。

**old（sonnet）** design-diverge-first 判決記下 11 份單一版面的 mockup 在 06:16Z 被整批退回，修法（先定方向）已落在 `skills/fankeel-design/SKILL.md:56`。suite-speed 兩份判決的修法大半已做。這些舊因在這次 build 裡沒有重演：subagent 沒跑整套測試。

**rules（sonnet）** 每個 task 一個 reviewer（`skills/fankeel-build/SKILL.md:340`）；第一輪有發現就再派一個確認 reviewer（:507）；fix round 上限五輪（:516）；改到頁面的 task 多一個 render reviewer，沒有 `ship` 不能完成（:457、:470）；每個 task 由上層 commit（:292）；計畫的列「依序、一次一個」（:100）。

**sessions（sonnet）** 設計與 survey 在 session 271dac13，build 在 4496f155。11-19 之後沒有別的主 session 在同一個資料夾活動。主 session 裡沒有 index.lock、連接埠衝突或額度造成的停頓。

### 四、抽查

每個 reader 各開一處，另加四項自己跑的核對。

- gaps：T:2274（18:11:17）到 T:2275（18:41:11）確實相隔 29.9 分鐘，後者是背景通知。相符。
- toolwait：T:2334 是 19:14:05 的通知，對象是 stage agent a777470f5e1dbad7c。相符；「被結束」這個說法由 S 那邊同一秒的拒絕訊息佐證。
- stages：T:671 是 11:49:48 的 `task.js stage build`；T:708 是使用者的「設置成Away」。相符。
- sessions：T:236 寫「上一個 session 把 12 份修正派出去後就撞到週額度」。相符。
- census：`S/agent-adfc0c8c1e834d69f.jsonl:25` 是 20:01:20 的 `git -C F:/ymlab/fankeel checkout -- station-ui/src/lib/review.ts`，:26 在 21:19:47 回「The tool use was rejected」。相符，78.5 分鐘。另外三個也核對了：17:59:35→19:14:05、17:59:30→19:14:05、03:34:23→04:16:29。
- reviews：`B/render-h-fix1-findings.md:1` 是「disposition fix, quality rework」，:5 寫明 44px 規則與探針的量法。相符。
- git：自己數是 147 個 commit；`fix` 開頭的主旨 49 個（含別的 session 的 6 個）。相符。
- plan：`docs/90-agent/plans/2026-11-19-station-redesign-index.md:102` 的 build order 與 reader 所述一致。
- old：`docs/90-agent/judgements/2026-11-17-suite-speed.md:78` 的 pick 相符。
- rules：`skills/fankeel-build/SKILL.md:507`、`:516`、`:100` 三句都在。
- ledger：`B/build-failed.md` 我讀到的是 `mode: lost`、`at: 2026-11-20T08:22:03Z`、`count: 14`；reader 讀到的是 `timeout`、`count: 13`、07:52Z。檔案在兩次讀取之間被改寫，形狀相符，數字往前走了一格。

與 reader 說法不合的一處：rules reader 說 profile 把 implementer 的模型設成 haiku。我掃過 S 的全部 transcript，implementer 實際是 opus 104 個、sonnet 20 個，沒有 haiku。所以「便宜模型導致重工」這個解釋不成立；profile 那個鍵為什麼沒生效，沒查。

我另外把 124 個 implementer 依起跑時間列出來核對 census 的分類。第一遍的 task（描述裡沒有 fix、修正、render 字樣）合計約 255 分鐘，與 reader 的 4.73 agent-hours 接近。清單也顯示三段卡住的時間裡沒有任何別的 implementer 起跑。

### 五、原因，點到具體事件

**1. 修正輪（最大）。** 幾乎每個 task 都跟著一個「fix round 1」，D2 的 task 1、f1 的 task 1、g3、Explore 還有第二輪。頁面類的組在 review 之外再被 render 退：b4-1（22:20Z）、b6-1 到 b6-3（22:52Z–23:24Z）、h-fix1（02:58Z），J 的手機頁在 06:49Z 與 07:08Z 又各修一輪。render 的發現高度重複：點擊目標不到 44px、相鄰目標間距不到 8px、412 與 1280 寬度下表格被裁或橫向捲動。`B/render-h-fix1-findings.md:5` 講得最清楚：implementer 用了只對觸控裝置生效的寫法，探針卻是在非行動模式下、在 412 與 1280 兩個寬度都量 44px。也就是說，驗收用的量尺沒有在動工前交到 implementer 手上。

**2. 卡在沒人能按的權限詢問（第二）。** 17:59Z，「工作頁 render 修正」與「g task 1 fix FileViewer 存檔」兩個 implementer 各有一個 Bash 呼叫停下來等核准，內容是 `cp … .bak` 與 `rm -r …/scratch/g-t1-fix1`。使用者在 Away，stage agent 是背景 agent，沒有人能按。await.js 在 18:10Z 報 lost（主 session 判斷是誤報，T:2266），18:43Z 報「30 分鐘沒動靜」（T:2306）。直到 19:14:05 stage agent 被結束，兩個呼叫才同時被拒絕。20:01Z 同樣的事再發生一次，這次是清掉主工作樹裡被弄髒的 review.ts，等了 78 分鐘。03:34Z 第三次，42 分鐘。11-19 的 17:43Z 到 21:41Z 這四小時只有 4 個 commit。`B/build-failed.md` 的 `count` 已到 14。是哪一層發出詢問沒有查出來。使用者自己在 22:35Z 問過「當初在 PLAN 的時候沒有把這些可能被攔截下來的指令先整理成腳本最後執行嗎」（T:2927），當時已記成一條 TODO。

**3. 前端各組實際上是一個接一個做。** 前 15 個 task（資料、伺服器、外框）在 11:50Z–16:49Z 的 5 小時內完成，開頭四組確實並行。之後 15 個前端 task 用了約 12 小時，worker 的平均併行度只有 1.34。

**4. 設計階段。** 7.15 小時裡 2.92 小時在等使用者回答 gate，其餘多半是 mockup 重畫，原因與修法已在 design-diverge-first 判決裡。

### 六、fankeel 可以改的三處

1. **離開模式與背景 subagent 的權限詢問改成直接拒絕並附理由。** 位置：`lib/guard.js:566-569` 的離開模式規則與 `lib/guard.js:1159` 的 `awayVerdict`，以及 `hooks/guard.js:163-170` 的 subagent 分支；`scripts/await.js:253` 與 `:267` 的 lost／timeout 訊息改成能說出「某個子 agent 的工具呼叫已懸著 N 分鐘」，預設的 30 分鐘 timeout 在 `:102`。這次可省約 4.4 小時，是 build 的 22%。要先查清楚詢問是哪一層發的，才知道改 guard 夠不夠。
2. **把 render 的量尺提前。** 頁面 task 的 brief 寫進探針的數字（44px、間距 8px、412 與 1280 兩個寬度），並要 implementer 交回前自己跑一次探針。規則位置：`skills/fankeel-build/SKILL.md:457-470`。render 修正鏈合計約 5 到 6.5 小時（b4 到 b6 約 2h03m、h 1h42m、D 外框約 1.1h、J 約 1.5h）；發現少一半約省 2.5 到 3 小時。
3. **讓互不相依的前端組並行。** `skills/fankeel-build/SKILL.md:100` 規定一次一列，而 index 的 build order 允許 E、F1→F2→G、I→H 三條鏈在 16:49Z 之後同時走。估計省 2 到 3 小時，把握較低：三條鏈共用一個渲染站與同一個主工作樹，20:01Z 那次弄髒 review.ts 就是跨組碰到同一個檔。

沒有查到的：reviewer 每一輪退件的理由（只有 render 的有檔可讀），所以「review 的修正輪裡有多少是真缺陷」這一格是空的；這也是 `would flip if` 第一條的來源。

相關檔案：
- F:/ymlab/fankeel/.fankeel/build/ask/106-neighbour-build-slow-brief.md
- F:/ymlab/fankeel/.fankeel/build/ask/106-workflow-result.txt
- F:/ymlab/fankeel/.fankeel/build/task-20261120T080033/workflow-ask-1.js
- F:/ymlab/fankeel/.fankeel/build/task-20261120T080033/context.md
- F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/render-h-fix1-findings.md
- F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/build-failed.md
- F:/ymlab/fankeel/skills/fankeel-build/SKILL.md
- F:/ymlab/fankeel/scripts/await.js
- F:/ymlab/fankeel/lib/guard.js
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-19-station-redesign-index.md
