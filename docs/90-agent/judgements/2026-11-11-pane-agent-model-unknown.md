---
judged: 2026-11-11T07:34:15.690Z
model: fable 5.2
agent: fankeel-judge
task: "查 Pane 為何進行中的 agent 的 model 與 effort 先顯示問號"
session: 28adc7a9-2433-4d93-a321-dd7d04818c0b
stage: survey
human: no
---

# 1 — Pane 為何對執行中的 survey stage agent 顯示 `? · ?`，結束後才顯示 model 與 effort

## Question

# 1 — Pane 為何對執行中的 survey stage agent 顯示 `? · ?`，結束後才顯示 model 與 effort

## Question

使用者原話：「現在有個任務是在 survey 階段的時候，在掃描中心，然後右邊的 pane 他不知道這個 survey agent 它的 model 跟它的思考強度是多少，都先寫問號，等任務完成之後他才顯示。這是為什麼？」

也就是：Claude Desktop 右側 fankeel Pane 的 agent 樹，在 survey 站的 stage agent（`fankeel:fankeel-brain`，主控派出時 prompt 為 `survey`、不帶 model）還在跑時，model 與 effort 兩欄都是 `?`；agent 結束後才補上正確值。根因是什麼，該怎麼修？

## Options

- A. 資料來源時序：`agent-<id>.prefix.json`（`state.model`、`state.effortValue`）在 agent 執行中不存在或內容不完整，Claude Code 到 agent 結束才寫完；Pane 在那之前只能退回 title／meta，而 stage agent 的 description 沒有 `hooks/title.js` 加的 `<model> · <effort>: ` 前綴、meta 也沒有 `model`，於是兩欄 `?`。修法是補一條執行中就拿得到的來源（例如 agent transcript 第一筆 assistant 訊息的 `message.model`、agent 檔 frontmatter 的 `model`／`effort`、或讓 title hook 對不帶 model 的 dispatch 也寫前綴）。
- B. title hook 沒有為這類 dispatch 加前綴：`hooks/title.js` 只在 dispatch 帶 `model` 時（或只對某些 subagent_type）改寫 description，不帶 model 的 stage agent 被略過；prefix.json 其實早就在，但 Pane 讀錯路徑／讀的時機不對。修法在 title hook 或 Pane 的讀法。
- C. Pane 自身：讀檔、快取或重繪時機的問題（例如只在 meta mtime 變動時重讀 prefix，而 meta 在 agent 結束時才被改寫），資料其實執行中就在。修法在 `hooks/pane.ts`／`hooks/pane-agents.ts` 的讀取迴圈。
- D. 其他（判官查到的真正原因）。

## Background

- `hooks/pane-agents.ts:1-7` 註解：`agent-<id>.meta.json`（agentType、description、parentAgentId）從 dispatch 起就有；`agent-<id>.prefix.json`（state.model、state.effortValue）「from the agent's first request」。
- `hooks/pane-agents.ts:160-172` `agentTree`：model 取 prefix 的 `state.model`，否則 title 前綴（`TITLED`，`hooks/pane-agents.ts:17`），否則 meta 的 `model`，否則 `?`；effort 取 prefix 的 `state.effortValue`，否則 title 前綴，否則 `?`。
- 現行 profile：`stage.agents survey,plan,build,verify,audit`，所以 survey 由 `fankeel:fankeel-brain` 跑；主控的派法是「prompt `survey`，no model」（task.js start 印出的 controller 規則）。`docs/90-agent/reference/subagents.md:622` 附近記 brain 為 sonnet at `effort: medium`、主控派時傳 `model: opus`（兩者可能已不一致，請核對 `agents/fankeel-brain.md` frontmatter）。
- `docs/90-agent/reference/subagents.md:118`、`docs/90-agent/reference/model-choice.md:46`：2026-10-15 探針量到 `agent-*.prefix.json` 帶 `effortValue`。
- 封存 `docs/99-archive/2026-10-16-todo-patrol-dots-agents-design.md:25`：當初在 2.1.295 量過資料檔的位置與欄位。現在的 Claude Code 版本可能已不同。
- 使用者說的是「結束後才顯示」——所以最後確實取得了值；問題是執行中取不到。

## Paths to read

- `hooks/pane-agents.ts`（全檔，尤其 `agentTree`、`modelAlias`、`TITLED`）
- `hooks/pane.ts`（讀 subagents 目錄、prefix／meta 檔與重繪的那段；grep `prefix`、`subagents`、`meta.json`）
- `hooks/title.js`（哪些 dispatch 會被加 `<model> · <effort>: ` 前綴，不帶 model 時怎麼辦）
- `agents/fankeel-brain.md` frontmatter；`lib/stages.js` 的 `controlFor`（主控怎麼派 brain）
- `tests/pane-agents.test.js`
- 實際資料：`C:/Users/user/.claude/projects/F--ymlab-fankeel/*/subagents/agent-*.meta.json` 與 `agent-*.prefix.json`。找一個 `agentType` 為 `fankeel:fankeel-brain`（或 `fankeel-brain`）的 agent，比對 prefix.json 的 mtime／是否存在、meta.json 的 mtime、agent transcript（`agent-<id>.jsonl`）第一筆與最後一筆的 timestamp，判斷 prefix.json 是何時寫的。最好也找一個**正在跑**的（目前另有 session 在 survey），或用 Claude Code 版本的 changelog／二進位行為佐證。也比對一個帶 model 派出的 `fankeel-reader`，看它執行中是否有正確顯示（若有，差別就在 title 前綴）。
- `node F:/ymlab/fankeel-dist/scripts/why.js pane-agents prefix` 可找到相關紀錄。
- 注意：已安裝的 plugin 在 `F:/ymlab/fankeel-dist`，原始碼在 `F:/ymlab/fankeel`；Pane 實際跑的是哪一份，兩份是否一致，也請一併確認。

## What counts as an answer

- 指出 `?` 的確切成因，附 path:line 與至少一份實測的檔案時序（mtime 或 transcript timestamp）作證據，不是推論。
- 說明為何結束後就有值（哪個來源在結束時才出現）。
- 給出最小修法：改哪個檔、從哪個執行中就存在的來源拿 model 與 effort；如果 effort 在執行中根本沒有任何來源可得，直說，並給退而求其次的顯示（例如顯示 agent 檔 frontmatter 的預設值並標註）。
- 是否該補一條測試，測什麼。

## Answer shape

judge 的固定七欄，`pick:` 為 A／B／C／D 之一（D 時寫明原因），`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文），然後 `## Summary`，含證據表（檔案、mtime／timestamp、看到什麼）與建議修法的檔案清單。

## Answer

pick: A（資料來源時序），但 A 的後半要改寫：前綴不是因為「dispatch 不帶 model」而缺，是 title hook 在 auto 權限模式整個跳過（`hooks/title.js:24`，0.207.0 起）；修法是讓 Pane 從 agent 自己的 transcript 讀 model 與 effort，兩者執行中都拿得到。
why: prefix.json 只在 agent 收尾時寫：reader a2d4f413 最後一行 07:24:04.211、prefix 生於 07:24:04.433；我自己（judge）跑了 11 分鐘仍無此檔；二進位裡唯一的寫入點在 runAgent 的 teardown 清單 `promptCacheTracking`。
執行中 Pane 一直是靠 title 前綴撐著（11/07 以前每個 session 的 description 100% 有前綴）；commit f90ba86f7 讓 hook 在 auto 模式直接 return，本 session 前綴 0/7，而 prefix 內 `autoModeActive=true`。
brain 派出時不帶 model（`lib/stages.js:773`），meta 就沒有 `model`；三個來源全空，`hooks/pane-agents.ts:170-171` 落到 `?`、`?`。
B 不成立：hook 對不帶 model 的 dispatch 會查 frontmatter 補前綴（`lib/title.js:182-184`，default 模式實跑得 `sonnet · medium: survey stage`）。C 不成立：Pane 每 250ms 重列目錄，prefix 以自身 mtime:size 快取（`hooks/pane.ts:322-337`）。
effort 執行中有來源：agent transcript 在 +0.5~1.1 秒就有 `api-request` 行的 `params.model` 與 `params.output_config.effort`（2.1.317／319／321／322 都量到）。
would flip if: 使用者那個 session 其實不是 auto 模式卻仍無前綴（那就還有另一條跳過路徑，偏向 B）。
Claude Code 之後不再把 `api-request`／`effort` 寫進 agent transcript（修法得退回 agent 檔 frontmatter 的預設值並標註）。
unread: Claude Code changelog（改以二進位與實測取代）；二進位裡決定收尾時寫不寫的 `pt` 與 `Na()` 兩個條件沒追；`docs/90-agent/reference/plain-language.md` 沒開；`hooks/pane.ts`、`hooks/title.js`、`lib/title.js` 我只開了被引用的段落，全檔由 reader 讀。
delegated: `hooks/pane-agents.ts`、`tests/pane-agents.test.js`（sonnet）；`hooks/pane.ts`、`C:/Users/user/.claude/plugins/installed_plugins.json`、`known_marketplaces.json`、source／dist／cache 三份 diff（sonnet）；`hooks/title.js`、`lib/title.js`、`agents/fankeel-brain.md`、`agents/fankeel-reader.md`、`agents/fankeel-judge.md`、`lib/stages.js`、`docs/90-agent/reference/subagents.md`、`docs/90-agent/reference/model-choice.md`、`docs/99-archive/2026-10-16-todo-patrol-dots-agents-design.md`、`why.js pane-agents prefix`、`.fankeel/fix-title-tmp.js`（sonnet）；`C:/Users/user/.claude/projects/F--ymlab-fankeel/28adc7a9-…/subagents/` 即時量測（opus）；同專案 4141 份 meta 的歷史時序（sonnet）；`C:/Users/user/.local/share/claude/versions/2.1.322` 與 `2.1.319` 二進位（sonnet）。
checklist: 1 pane-agents.ts 的取值順序 — answered；2 測試涵蓋 — answered（`tests/pane-agents.test.js:34-40` 已斷言三空時為 `?`、`?`，沒有 transcript 來源的案例）；3 pane.ts 讀取與快取 — answered；4 source／dist／實際執行的那份 — answered（執行的是 `C:\Users\user\.claude\plugins\cache\fankeel\fankeel\0.208.0`，三份的 pane.ts、pane-agents.ts、title.js 相同）；5 title.js — answered；6 brain frontmatter 與 controlFor — answered（sonnet／medium；survey 不帶 model，design、plan 帶 opus，與 subagents.md:623 一致）；7 文件裡的舊說法 — answered（封存設計稿 :25 與 `hooks/pane-agents.ts:4-5` 註解寫「第一次呼叫後出現」，與實測不符）；8 why.js 與 fix-title-tmp.js — answered（無相關紀錄；該暫存檔與此無關）；9 即時量測 — answered；10 歷史時序 — answered；11 二進位寫入點 — answered（條件 `pt`／`Na()` 未追）；context.js add — not done（guard 拒絕 judge 這個唯讀型別執行 context.js，連 `--help` 也擋）；cold read: 未派（ask human 為 nothing，無題可重述）。
ask human: nothing

## 白話

選 A：不是 Pane 讀錯，是它等的那份資料要 agent 收工才出現。
打個比方：計分板平常靠賽前貼在球衣上的名牌認人，正式紀錄賽後才送來。Pane 也一樣，執行中是靠任務標題開頭那段「sonnet · medium」認 model 與思考強度，Claude Code 自己的紀錄檔要等 agent 結束才寫。
今天早上 0.207.0 的修正讓「自動核准模式」（Claude 自己判斷哪些動作能直接做）下不再改標題，名牌沒了；survey agent 派出時又沒指定 model，於是兩欄都是問號。
修法：改讀 agent 自己的對話紀錄，開跑一秒內就記著實際的 model 與思考強度，執行中、結束後都拿得到。
要留意：最新版 Claude Code（2.1.322）連結束後那份紀錄檔也不寫了，不修的話，這個 survey agent 結束後多半仍是問號。

## Summary

### 結論

`? · ?` 是三個來源同時落空的結果，不是 Pane 的讀取或快取問題：

1. **prefix.json 執行中從來不存在。** 它是 Claude Code 的 prompt cache 追蹤狀態（內容是 `systemHash`、`toolsHash`、`callCount`、`buildVersion`，`model` 與 `effortValue` 只是其中兩欄），在 agent 收尾時才落檔，不是顯示用的紀錄。
2. **title 前綴今天起在 auto 模式不寫了。** `hooks/title.js:22-24` 的註解寫明原因：auto 模式會拒絕被 hook 改寫過輸入的呼叫。這行是 commit `f90ba86f7`（2026-11-11 11:01 +0800）加的，11:04 隨 0.207.0 發布。
3. **brain 不帶 model 派出，meta 就沒有 `model`。** `lib/stages.js:773` 對 survey 印的是 `no model.`；近 36 小時 41 個 brain 裡，只有帶 `model: opus` 的 plan brain 有 `meta.model`。

所以 `hooks/pane-agents.ts:170-171` 一路退到 `?`。帶 model 派出的 reader 則是 model 欄有值（meta 的別名，如 `sonnet`，不帶版本）、effort 欄 `?`。兩者的差別在 meta.model，不在 title。

### 證據表

| 檔案 | 時間（UTC，2026-11-11，另註者除外） | 看到什麼 |
|---|---|---|
| `C:/Users/user/.claude/projects/F--ymlab-fankeel/28adc7a9-2433-4d93-a321-dd7d04818c0b/subagents/agent-a2d4f4130b1d66de8.jsonl` 與 `.prefix.json` | 第一行 07:23:28.440，最後一行 07:24:04.211；prefix birth = mtime 07:24:04.433 | 07:23:49 時不存在；結束後 0.2 秒才出生，`state.model=claude-sonnet-5-5`、`effortValue=medium` |
| 同目錄 `agent-a3643ea5fc4ec846d` | 最後一行 07:25:13.375；prefix birth 07:25:13.569 | 同樣是結束後 0.2 秒 |
| 同目錄 `agent-a36077b278e513653`（judge，我自己） | 第一行 07:20:53.012；07:32:13 仍在跑 | 11 分鐘沒有 prefix.json；第 16 行（+0.5 秒）`type: api-request`，`params.model=claude-fable-5-2`、`params.output_config.effort=xhigh` |
| `…/5d0f1b0f-5821-4ba3-847f-99bff972d32b/subagents/agent-a9e183ed1a1174c0f`（brain，2.1.317） | 11-07 00:52:08.926 至 01:06:16.383；prefix birth 01:06:16.583 | 跑了 847 秒，prefix 仍是結束後 0.2 秒才出生 |
| 另一個專案的 session `31922a3a`，`agent-a812a07baacfb2764`（survey brain，2.1.322） | 07:16:20.469 至 07:28:53.026，`finished: true` | description 是 `survey stage agent`（無前綴）；meta 無 `model`；07:31:20 目錄裡仍只有 .jsonl 與 .meta.json；transcript 的 api-request 是 `claude-sonnet-5-5`／`medium` |
| 同 session `agent-a99b73ab6…`（第二個 survey brain） | meta 生於 07:31:09，執行中 | 同樣三個來源全空 |
| `C:/Users/user/.local/share/claude/versions/2.1.321` | — | `{name:"promptCacheTracking",run:()=>{if(pt){Uis(fe);return}qi(fe,!Na(),r.storageV5)}}`，與 SubagentStop、mcp、sessionHooks 同在 runAgent 的收尾清單 |

倒數第二、三列就是使用者描述的那個情境：survey 站、stage agent、執行中。

### 為何結束後才有值，以及這句話現在不完全成立

結束後的值來自收尾時寫的 prefix.json。但這件事在新版 Claude Code 已經靠不住。近 6 天所有專案中已結束的 agent：

| Claude Code | 已結束 agent | 有 prefix.json |
|---|---|---|
| 2.1.317 | 140 | 140 |
| 2.1.319 | 164 | 21 |
| 2.1.321 | 58 | 6（全是本 session 我派的 reader） |
| 2.1.322 | 285 | 0 |

依程式碼，使用者那個 survey brain 結束後應該仍是 `? · ?`：它結束 2 分半後還沒有 prefix.json。我看不到使用者的畫面，這點沒有在螢幕上驗證。使用者看到「結束後補上」的，應是有寫 prefix.json 的那些 agent。

### 時間線對得上

- 11/07 以前的每個 session，description 100% 帶前綴（例：`5d0f1b0f` 50/50、`38b2fdf8` 80/80、`20dc4607` 104/104），brain 也是 `sonnet 5.5 · medium: build stage agent`。Pane 執行中一直靠這個。
- 另一專案的 session `f2165ed0`（01:38 至 03:13）brain 還有前綴 `sonnet · medium: survey stage agent`；plugin 於 04:00:26 更新到 0.208.0 後，新開的 session `31922a3a`（07:16）就沒有了。
- 本 session：description 帶前綴的 0/7，六份 prefix.json 的 `state.autoModeActive` 都是 `true`。
- 直接跑 hook：同一份 brain dispatch，`permission_mode: default` 輸出 `sonnet · medium: survey stage`，`auto` 無輸出。

另一專案那個 session 的權限模式是推論的（無前綴，而 hook 裡只有 auto 這條路會跳過 fankeel 自己的 agent）；本 session 的是量到的。

### 抽查

- `hooks/pane-agents.ts:170-171`、`hooks/pane.ts:322-337` 與 `:363-366`、`hooks/title.js:24`、`lib/title.js:182-190`、`lib/stages.js:773` 都與 reader 所述相符。
- a2d4f413 與 a9e183ed 的時間我重量一次，與 reader 相同。
- 二進位我另在 2.1.321 上 grep 到同一段收尾清單（reader 讀的是 2.1.322 與 2.1.319）。
- 歷史 reader 自己承認前綴比例算錯（regex 漏了 `sonnet 5.5` 的空格與點）；我用 Pane 自己的 `TITLED` 重算，結果如上。
- 即時 reader 說「沒有其他 session 的 brain 在跑」，那是因為它只看 fankeel 專案的目錄；執行中的 survey brain 在另一個專案底下，是我自己掃到的。
- title reader 推論 brain 的前綴是 `sonnet <版本> · medium`；實跑沒有版本號，原因見下方「順帶發現」。

### 建議修法

1. `F:/ymlab/fankeel/hooks/pane-agents.ts`
   - 加一個純函式（例如 `agentRan(text)`），從 transcript 取 `{ model, effort }`：`type: "api-request"` 行的 `params.model` 與 `params.output_config.effort`，以及 `type: "assistant"` 行的 `message.model`（略過 `<synthetic>`）與 `effort`；取最後一筆。
   - `AgentFile` 加 `ran?: { model: string; effort: string } | null`。
   - `agentTree` 的 170-171 行改為：transcript，否則 prefix，否則 title，否則 meta.model，否則 `?`。transcript 與 prefix 都是實測值，量到的六份互相一致，誰先誰後不影響結果；transcript 放前面是因為只有它在四種情況（執行中或結束、新舊 Claude Code）都存在。
   - 改掉 `:3-5` 註解的「from the agent's first request」與 `:159-162` 的順序說明。
2. `F:/ymlab/fankeel/hooks/pane.ts:342-366`：`Spent` 多帶 `ran`，從 `spent()` 已經讀進來的 `text`（352、357 行）算，沿用同一個 stamp 快取，不增加讀檔；`files.push` 傳下去。
3. effort 執行中有來源，不需要退到 frontmatter 預設值。開跑後頭 0.5 至 1 秒還沒有 api-request 行，那一瞬間仍是 `?`（或 meta.model）。
4. 文件：`docs/90-agent/reference` 底下沒有現行頁面寫這個順序（只有 `subagents.md:118`、`:318` 與 `model-choice.md:46` 提到 prefix.json），封存稿不動。

### 該補的測試

- `F:/ymlab/fankeel/tests/pane-agents.test.js`
  - 新函式：餵量到的形狀（一行 `user`、一行 `api-request` 帶 `params.model` 與 `params.output_config.effort`、一行 `assistant` 帶 `message.model` 與 `effort`），得 `claude-sonnet-5-5`／`medium`；只有 user 行時為 null；`<synthetic>` 不算。
  - 回歸案例，即 a812a07ba 的實際形狀：`meta: { agentType: 'fankeel:fankeel-brain', description: 'survey stage agent', spawnDepth: 1 }`、`prefix: null`、transcript 來源為 sonnet／medium，斷言 `['survey stage agent', 'sonnet 5.5', 'medium']`。
  - 現有 `:34-40`（全空時 `?`、`?`）保留。
- `F:/ymlab/fankeel/tests/pane.test.js:1245` 附近：加一個只有 meta 與 .jsonl、沒有 prefix.json 的假檔案系統案例，斷言該列帶 `sonnet 5.5 · medium`。

### 順帶發現（不在這題範圍）

`lib/title.js:9`、`:65` 的 `versionFor` 也靠 prefix.json 得知版本號。2.1.319 之後檔案不寫了，所以前綴從 `sonnet 5.5 · medium` 變成 `sonnet · medium`。同一個 transcript 來源可以一併解決。

### 沒做到的

- `context.js add` 被 guard 擋下，沒有寫進 context.md。值得由主控補上的三條：
  - prefix.json 只在 agent 收尾時寫，2.1.322 已結束的 285 個 agent 一份都沒有。
  - `hooks/title.js:24` 自 f90ba86f7（0.207.0）起在 auto 模式不寫前綴。
  - agent transcript 從 +0.5 至 1.1 秒起有 `api-request` 行的 `params.model` 與 `params.output_config.effort`，assistant 行有 `message.model` 與 `effort`。
- 為什麼本 session 的六個 reader 有 prefix.json、而 2.1.322 一份都沒有，沒查出來。
- workflow 子目錄（`subagents/workflows/wf_*`）裡的 agent 沒量；Pane 也只讀平面目錄。
