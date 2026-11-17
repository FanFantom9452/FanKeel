# Survey：plan 站三個漏洞

> fankeel map — 2757 markdown files, 38 planned, not built, 634 retired, 858 undeclared（HEAD 907ce9728）

> fankeel survey — 4287 files, matching: planner, await, inflight, subagents
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: lib/handoff.js:1040 awaitState, :1077 awaitHandoff；lib/profile.js:329 INFLIGHT_MAX = 20；scripts/await.js:39 parseArgs

三個漏洞的位置都找到了，而且都是這個 repository 裡已有流程的小改動，所以 class 維持 `bounded`。第三個漏洞的原因比任務描述更具體：await 其實已經看得到 planner 的 transcript，擋下來的只是 `lost`（失聯）與 `stalled`（卡住）；問題出在 30 分鐘的硬計時器根本不看 activity。

## 第三輪：實測結果

**實測證實站 agent 自己佔一格：它一次最多只能再派 19 個。** 我（這個 survey 站 agent）在同一個回應裡派出 20 個 `fankeel-reader`，每個都等 150 秒，讓 20 個同時在跑。結果 19 個在 2026-11-16T20:39:13Z 到 :16Z 之間正常回來，第 20 個被平台擋下，原文是：

> Concurrent subagent limit reached. You can run 20 subagents at once. Do not retry. If the user wants more concurrent subagents, ask them to increase CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS.

這次測量也帶出一個新事實：上限不是寫死的。環境變數 `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` 可以調高它，而這個 repository 裡沒有任何地方讀這個變數。所以集中修法（你上一輪選的「集中壓到 19」）應該寫成「這個變數的值減一，沒設就是 20 減一」，而不是寫死 19。

**主對話的其他 subagent 會不會也佔用 brain 的格數，我測不到。** 這要讓主對話先在背景開一個會等的 subagent，再派一個 brain 去派 20 個；站 agent 只能派 reader 這一類，開不出和自己同層的 agent。依照錯誤訊息的寫法（「You can run 20 subagents at once」，以整個使用者為單位），我推測是整個 session 共用，但這只是推測（Inferred）。

## 第二輪：build 與其他站

build 站有同一個漏洞，而且不只 build。skills/fankeel-build/SKILL.md:279-280 規定先派 `dispatch.inflight` 個，之後每回來一個再補一個；這個專案的設定是 `unlimited`，所以 ready 的 task 超過 19 個時，build 一樣會被擋。survey、verify、audit、ask、init、retro-all 這些 skill 和 judge 的 agent 檔，也都用「`dispatch.inflight` in one response」決定派工數。你已經選了集中修法，所以候選位置是 lib/profile.js 的 `inflightOf`，或者 hooks/dispatch-gate.js；design 從這兩處選一處。

## 各處位置

- agents/fankeel-planner.md:35-39：叫 planner 把「缺介面」與「塞不下」寫在回傳裡；:43 卻規定回傳只有一行。兩句互相矛盾。
- skills/fankeel-plan/SKILL.md:91-104：先派每組一個 `fankeel-planner`，再派每份 plan 一個 reviewer，兩處都只寫「in one response」，沒有寫上限，也沒有寫分批。
- skills/fankeel-build/SKILL.md:279-280：先派 `dispatch.inflight` 個 implementer，每回來一個補一個；設成 `unlimited` 時一樣會超過 19 個。
- skills/fankeel/SKILL.md:598：說派工數量的規則寫在 subagents.md；那份文件是目前最接近「單一來源」的地方。
- lib/profile.js:329-341：`dispatch.inflight` 接受 1 到 20 或 `unlimited`，`inflightOf` 把 `unlimited` 換成 `Infinity`；這個專案的 profile 是 `unlimited`。
- hooks/dispatch-gate.js:168-193：單一回應的 Agent 數超過 `dispatch.inflight` 時，這支 hook 會先問使用者；它不知道平台的上限。
- scripts/await.js:59：預設 `idle: 180, timeout: 1800, park: 300`。1800 秒就是那 30 分鐘。
- lib/handoff.js:1123：`setTimeout(() => finish('timeout'), o.timeoutMs)` 無條件觸發。activity（lib/usage.js:187 `agentFiles`，即 `<session>/subagents/` 下每個 `agent-*.jsonl` 加上 `workflows/`）只延後 `lost` 與 `stalled`（lib/handoff.js:1062-1066）。
- scripts/await.js:144-163 與 :195：`timeout` 也算一次失敗，會寫 `-failed.md`；count 到 2 時，`next:` 會叫主對話停下來問人。印出來的字是「nothing moved in 30 minutes」，即使 transcript 一直在長也照印。
- docs/90-agent/reference/subagents.md:647 與 :684：這兩處說明 await 的各個狀態，也寫了「timeout after thirty」。改動後要一起改。
- 可以延伸的測試：tests/await-timeout.test.js（它的 fixture 就是「transcript 剛動過、仍然 timeout」）、tests/await-stalled.test.js、tests/await.test.js、tests/plan-planner.test.js、tests/agents.test.js、tests/plan-skill-caps.test.js。

- modules: skills/fankeel-build/SKILL.md — touched — 它有同一個超過 19 個的漏洞；集中修法之後，它只需要改說明
- modules: hooks/agent-end.js — not touched — 只記錄 agent 停下的時間
- modules: hooks/brief.js — not touched — 負責重新標記 mark，跟 timeout 無關
- modules: hooks/budget.js — not touched — 只管 context 上限
- modules: hooks/gate-write.js — not touched — 只檢查 gate 格式
- modules: hooks/gate.js — not touched — 只檢查 gate 格式
- modules: hooks/guard.js — not touched — 只擋重複的 await，與計時無關
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not touched — 只寫 answer 檔
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/plain.js — not checked
- modules: lib/render.js — not touched — plan 站的 brief 沒有寫 planner 的回傳格式，也沒有寫派工數
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/stages.js — not touched — AWAIT_RULE 只說怎麼跑 await，不提 timeout 的長度
- modules: lib/station.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/onboard.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/getting-started.md — not touched — 這一頁沒有提到 inflight 或 20 個上限
- modules: docs/01-guide/profile.md — not checked — 集中修法改了 `dispatch.inflight` 的意思，這一頁可能要跟著改
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: lib/suite.js — not checked
- modules: lib/taskcard.js — not checked
- modules: lib/todo.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/fanout.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked

planned, not built: none（跟這三項有關的頁面）
not found: `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`、「20 subagents」與「Concurrent subagent」在 lib、hooks、scripts 和 reference 裡都沒有出現
unknown: 主對話同時在跑的其他 subagent 會不會佔用 brain 的格數？站 agent 開不出同層的 agent，所以沒測
skipped: 1576 個檔案沒有對應副檔名的 pattern，大多是 evidence JSON 與 markdown；一個檔案超過大小上限。因為這次的答案都在 js 和 md 的宣告與文件裡，所以沒有派 reader 去讀它們
users: none — 這是 plugin，沒有前端
considerations: stops=none; away=n; neighbours=另一個 session（TODO 全表盤點 @ build）也碰了 lib/handoff.js 和 lib/registry.js
branch: claude/gracious-cohen-e90419（worktree nice-mendeleev-75b07b）；另一個 session 也在改 lib/handoff.js，cherry-pick 回 main 時可能衝突
class: bounded — 結果是「站 agent 派 40 個以上的 subagent 時，它不爆 context、沒有一個被平台擋下、也不會被誤判逾時」；每一處都是改現有流程
route: unchanged

reads:
agents/fankeel-planner.md — 回傳規則的矛盾在 :35-43
skills/fankeel-plan/SKILL.md — :91-104 是 planner 和 reviewer 的派工段落
lib/profile.js — :329-341 是 INFLIGHT_MAX 與 inflightOf，集中修法的候選位置
hooks/dispatch-gate.js — :168-193 是另一個候選位置
lib/handoff.js — :1040-1130 是 awaitState 與 awaitHandoff 的硬計時器
scripts/await.js — :59 是預設值，:144-195 是 writeFailure 與 timeout 那一行的文字
tests/await-timeout.test.js — 要延伸的 timeout fixture
skills/fankeel-build/SKILL.md — :279-280 是同一個派工數漏洞

```json gate
{
  "plain": {
    "done": "我派出 20 個 reader 同時跑，實測平台上限；19 個跑完，第 20 個被擋。",
    "result": "實測證實站 agent 自己佔一格，而且上限可以用 CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS 調高，所以修法要讀這個變數。",
    "decide": "請你決定：帶著「變數值減一」這個上限進 design 可不可以。",
    "risk": "主對話其他 subagent 會不會佔格，我測不到；另一個 session 也在改 lib/handoff.js，合併時可能衝突。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 實測確認站 agent 佔一格，帶著這個上限進 design？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "class 維持 bounded；design 會把上限定成變數值減一，並決定筆記檔與計時器看 activity。"
        },
        {
          "label": "Stay in Survey",
          "description": "主對話要先開一個背景 subagent 再派我，才能測同層會不會佔格；這要多一輪。"
        },
        {
          "label": "暫停",
          "description": "我先不往下走；報告留在 survey.md，之後從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "回來時從 design 開始：planner 筆記檔、上限為變數值減一、await 的硬計時器看 activity。"
}
```
