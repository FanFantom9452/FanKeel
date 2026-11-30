# survey — 補齊五個工作流缺口

結論：五條裡兩條要寫程式（gate-30、stage-agents-20），一條要補實跑與文件（away-16），兩條其實已經做完、只差你確認（await-30、dispatch-2）。gate-30 雖標成 decision，其實寫得出一條現在會紅的測試，不需要你驗收。

> fankeel map — 4323 markdown files, 94 planned, not built, 1063 retired, 1605 undeclared（HEAD 6c1d376fb）

> fankeel survey — 4956 files, matching: gateopen, gateasked, parseblock, unsentnow, away-deny ／ source: git ／ skipped: 3 over the size cap, 1744 with no pattern for their extension

- hooks/gate.js:419 — gate-30 沒修：每個沒被擋下的 AskUserQuestion 都會呼叫 `gateOpen` 蓋上 `gateAsked`（「這個階段的 gate 已問過」的記號），中途提問也一樣。hooks/resume.js:36 的 `stageGateAsked` 已能從 option 一的 label 分辨兩者，修法是在 :419 前用它。受影響的讀者：scripts/await.js:467 `already()` 會因此不叫醒主對話，lib/registry.js:825 `gateLeftOpen` 會誤判 gate 還開著。用跑的就能驗：中途問一題後 `gateAsked` 應仍是空的，現在會紅。
- scripts/commit.js:383-384 — stage-agents-20 沒修：切掉 `into` 行後做了 `trimStart`，所以 `into` 後直接空行再寫訊息時，訊息第一行被 `parseBlock`（:33-36）當成路徑。agents/fankeel-brain.md:33 只說第一行是 `into`。用跑的就能驗（新測試 `tests/commit-into-nopath.test.js`）。
- .claude-plugin/plugin.json:245、hooks/away-deny.js — away-16：拒絕權限詢問的 hook 已經落地。`evals/away-deny` 還不存在，away-stops.md 沒有「實測：」或 eval.js 的字樣，:48 那行「未解」還在。`eval.js -p` 實跑可以由 build 自己跑。
- .fankeel/build/intercepts/2026-11-28.jsonl:355 — 這支 hook 在真實工作中觸發過一次：11-28 一個交棒中的 verify brain 子 agent 呼叫 Agent，被它拒絕並排進收工清單。那次的宿主是不是 Desktop、這一輪有沒有繼續，我沒查到。Desktop 主 session 這一半只能靠你離開一次再看。
- scripts/await.js:177 `unsentNow`、hooks/pane-agents.ts — await-30 已在 067569e55 落地，只差你確認結案。
- .fankeel/build/task-20261129T142248/workflow-verify-1.js、verify.md:29 — dispatch-2 其實已經實跑過：11-30 03:05 的 verify 扇出（render 審查與 adversary 兩個 agent）跑完，03:09 的報告帶著兩者的結果。同一任務還有 survey、ask 與 verify 第 2 到 4 輪的扇出腳本。剩下的是把這次記進 docs/90-agent/reference/subagents.md，再由你確認。

- modules: agents/fankeel-brain.md — touched — commit 檔格式說明要補在 :33
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: scripts/land.js — not touched — 共用 commit.js 的 commit.format 檢查，不經 parseBlock
- modules: agents/fankeel-mover.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: docs/01-guide/development.md — not checked

planned, not built: 沒讀（本題改的是既有的 hook 與腳本）
doc differs: agents/fankeel-brain.md:33 只寫 `into` 行，而 scripts/commit.js:33-36 要求後面接路徑行
not found: evals/away-deny
unknown: 11-28 那次觸發的宿主與後續；Desktop 主 session 會不會觸發這支 hook
skipped: 1744 個沒有宣告樣式的檔多是設定與資料，和這五條無關；plugin.json 已手讀
users: none — 不是畫面任務
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: fk/ba97e2ca
class: bounded — 五條都改既有的流程（gate.js、commit.js、eval case、兩份參考頁），沒有新子系統
route: unchanged

reads:
hooks/gate.js — :419 的 gateOpen 呼叫要改
hooks/resume.js — :36 stageGateAsked 可直接重用
scripts/commit.js — :33-42 parseBlock 與 :381-405 into 處理
agents/fankeel-brain.md — :33 commit 檔格式說明
hooks/away-deny.js — 已落地的 hook，eval case 照它寫
evals/replay-guard-always-true — 新 eval case 的形狀
docs/90-agent/reference/away-stops.md — :38 cc 列與 :48 未解行
docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md — 判決選 D：不開 denyInsteadOfPrompting，改用 PermissionRequest hook 只在離開且人沒開口時回 deny（不 interrupt）並排進收工清單；Desktop 不觸發或 deny 結束這一輪就退回 A

```json gate
{
  "plain": {
    "done": "我對過五條 TODO 的程式現況，也查了攔截日誌與上一個任務留下的扇出腳本。",
    "result": "中途提問與 commit 檔格式兩條還沒修，要寫程式；brain 卡住偵測與 Workflow 扇出其實已經做完並跑過；交棒拒絕 hook 的程式已經合進主線，還缺一次實跑紀錄。",
    "decide": "你要決定進不進 design。另外，brain 卡住偵測與扇出兩條，你要決定是否憑現有證據結案。",
    "risk": "拒絕 hook 在 Desktop 主 session 會不會觸發還沒人看過，因為只有一次子 agent 的觸發紀錄，所以這一半要等你離開一次再看。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 補齊工作流缺口，照 bounded 進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 進 design。design 排三件事：中途提問不蓋已問記號、commit 檔沒列路徑就拒絕、拒絕 hook 補 eval.js 實跑與文件。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先查 11-28 那次 hook 觸發是不是在 Desktop、拒絕後這一輪有沒有繼續，再進 design。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，盤點結果留在報告，回來再進 design。"
        }
      ]
    },
    {
      "header": "兩條結案",
      "question": "brain 卡住偵測（已落地）與 Workflow 扇出（11-30 已實跑）要用現有證據結案嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "兩條都結 (Recommended)",
          "description": "brain 卡住偵測的測試全綠；扇出在 11-30 的 verify 跑完，報告帶著 render 與 adversary 結果。build 只把這次實跑記進 subagents.md。"
        },
        {
          "label": "只結 brain 卡住偵測",
          "description": "扇出這條要在這個任務再實跑一次、親眼看結果進報告後才結。"
        },
        {
          "label": "兩條都先不結",
          "description": "兩條都留著，等你自己看過程式或報告後再決定。"
        }
      ]
    }
  ],
  "next": "回來時決定：是否進 design，以及 brain 卡住偵測與 Workflow 扇出要不要直接結案。"
}
```
