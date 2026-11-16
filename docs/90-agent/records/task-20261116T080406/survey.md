> fankeel map: 2687 markdown files, 5 planned, not built, 632 retired, 826 undeclared (HEAD 5f8b4397f)

> fankeel survey: 4274 files, source: git. matched: lib/guard.js:380 NOTE_VERBS, :560 PROFILE_KEY, :914 preanswerHit, :950 stopReason, :971 awayInForce; lib/landlog.js:99 dropLock; lib/registry.js:839 clearAway. landAllows not found (new). skipped: 1 over the size cap, 1576 with no pattern for their extension.

結論：三份判決點名的程式位置大致還在原處，所以 design 可以照判決動工。行號有漂移的只有 lib/registry.js（比 dist 多 10 行）和 scripts/task.js，下面每一行都是我自己開檔確認過的。判決 Summary 列的會失敗測試，目前一條都還沒寫。三個選擇彼此不衝突，但有四處要在 design 定成一種寫法。

- lib/guard.js:546/:547 — delete 與 merge 樣式和判決相符；:932 是 allow 接點，`landAllows` 還不存在
- lib/guard.js:560 — `PROFILE_KEY` 只認 `preanswer.rules`，所以 `land.integration` 沒有被保護
- lib/guard.js:380 — `NOTE_VERBS.task` 只有 `note`，所以 `stuck --run "…git merge…"` 會擋到自己
- lib/guard.js:950-959 — `stopReason(data, hit)` 的交棒 deny 文字沒說什麼能解除；`awayInForce` :971 已經匯出
- hooks/guard.js:186-190 — 只讀 `preanswer.rules`，沒有傳 profile values 也沒有傳 session id
- lib/registry.js:839/:857/:931/:942 — `clearAway`、`PREANSWER_STOPS`、`handover`、`handedOver`（dist 行號 +10）
- scripts/task.js:1195/:1527 — 只有開新 task 和 `down` 會刪 `handoverAt`；:2156-2158 寫 "hard stops still ask"；lib/stages.js 已經沒有 "land's merge still ask" 這句
- scripts/version.js:229 — 只有這裡呼叫 `dropLock`
- scripts/land.js:128/:185 — 拒絕文字是 "— not waiting"，tests/land.test.js:192 逐字釘住，改了要重釘
- scripts/land.js:263-276 — clean 沒有祖先檢查也沒有測試檢查；:327 的動詞白名單要加 `release`
- hooks/inject.js:414 — `spokeAt` 已經存在（lib/stop.js:120 拿它和 `handoverAt` 比），所以 wrap-up 改字不必新增欄位；hooks/wrap-up.js:55、hooks/gate.js:296 是 "The user is away"
- skills/fankeel-land/SKILL.md:436/:441 — 順序是 merge→升版→`task.js land`→`npm test`→clean，:441 寫 "leaves no suite record"，全檔沒有交棒段落
- docs/99-archive/2026-11-14-land-log-design.md:23 — 鎖要蓋住 merge 到升版，因為之前發生過版號被鄰座蓋回；新的 `release` 放在升版之後，正好符合這個理由
- 測試：判決列的 8 + 6 條會失敗測試，`grep` 都找不到（`landAllows`、`proved:`、`not cleaning while away` 全部沒中）；對照組 tests/guard-split.test.js:277、tests/guard-preanswer.test.js:160/:205/:217、tests/land.test.js:185、tests/queued.test.js:102 都在

要在 design 定成一種寫法的地方：
- 判決一 C 的 deny 文字，以及 `stuck` 的放行怎麼做，都改走判決二的寫法（`NOTE_VERBS` 加 `stuck`；`stopReason` 多收 values），不採判決一說的「比照 :563 的豁免」。
- 判決二說「clean 在交棒中仍 deny」，判決三在它的第 6 節改寫了這個對照，以判決三為準。
- `preanswerHit`、`preanswerStop`、`stopReason` 要共用同一個新參數，例如 `extra = {values, sessionId}`，因為判決二和判決三各自都要加一個。
- 判決三的 (c) 要靠 `suite.js --tree <main>`，在 worktree session 上會不會寫出主線的 `tree` 和 `sha` 還沒驗證，所以要先寫一條定性測試。

- modules: hooks/gate.js — touched (:296 改字)
- modules: hooks/inject.js — not touched — `spokeAt` 已經在 :414 蓋時戳，只拿來讀
- modules: lib/stop.js — not touched — 已經讀 `spokeAt`
- modules: scripts/task.js — touched (:2156-2158 說明文字)
- modules: scripts/suite.js — not touched — 只呼叫它的 `--tree`
- modules: lib/suite.js — not touched — 只讀 `readRecord`
- modules: scripts/wait.js — not touched — 只被 land.js 的拒絕文字引用
- modules: hooks/budget.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/drift.js — not checked
- modules: lib/render.js — not checked
- modules: lib/taskcard.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/tune.js — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: hooks/wrap-up.js — touched (:55 改字)
- modules: agents/fankeel-reader.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/leave.js — not checked
- modules: hooks/relay-cap.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/stop-failure.js — not checked
- modules: lib/agentends.js — not checked
- modules: lib/bench.js — not checked
- modules: lib/clear.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/hook.js — not checked
- modules: lib/landlog.js — not touched — 沿用 dropLock
- modules: lib/live.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/peers.js — not checked
- modules: lib/phone.js — not checked
- modules: lib/profile.js — not touched — 只讀 landClause 和 values
- modules: lib/queued.js — not checked
- modules: lib/rcseen.js — not checked
- modules: lib/remote.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/spend.js — not checked
- modules: lib/stall.js — not checked
- modules: lib/station.js — not checked
- modules: lib/suitelock.js — not checked
- modules: lib/weekly-collect.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/gate-check.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/limits-series.js — not checked
- modules: scripts/map.js — not checked
- modules: scripts/memory-check.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/rejected.js — not checked
- modules: scripts/residue.js — not checked
- modules: scripts/sessions.js — not checked
- modules: scripts/shelf.js — not checked
- modules: scripts/skills-check.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: scripts/todo.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: scripts/weekly.js — not checked
- modules: scripts/why.js — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: lib/release.js — not checked
- modules: skills/fankeel-upgrade/SKILL.md — not checked

planned, not built: 沒有和本任務相關的（地圖列了 5 頁，但都不在這次要改的範圍）
not found: landAllows, `land.js release`, `proved:`, `not cleaning while away`（這些都是要新做的東西）
unknown: `suite.js --tree <main>` 寫進 suite 紀錄的內容；`land.js clean` 在 Windows 上、cwd 在 worktree 裡時會不會失敗
skipped: 1576 個沒有宣告樣式的檔（json、html、license）跟這次無關，所以沒有派人去讀；1 個超過大小上限的檔沒有打開
users: docs/02-architecture/users.md — 已存在，這次不改任何畫面，所以沒有重新核對
considerations: stops=architectural; away=n; neighbours=38dcb7d2（dispatch.workflow，survey 中，不碰 guard 和 land）
branch: claude/wonderful-kepler-04d806
class: architectural — 這次改的是 guard 的判定介面（`preanswerHit` 和 `stopReason` 的參數）和 land 鎖的協定，兩樣都是多個 session 共用的介面，而且三份判決加起來約 14 條新測試，所以需要一份 plan
route: now: survey → design → plan → build → verify → audit → land

reads:
docs/90-agent/judgements/2026-11-16-handover-profile-priority.md — 第 2 到 6 節是主要設計
docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md — 第 3、4、6 節，其中第 6 節修正了判決二
docs/90-agent/judgements/2026-11-16-handover-land-stall.md — 只看第 4 節的 C 部分
lib/guard.js — 看 :380、:544-560、:872-975
scripts/land.js — 看 :113-160、:263-330
skills/fankeel-land/SKILL.md — 看 :432-449
docs/03-decisions/2026-11-11-plan-handover.md — 新 decision 頁要補的例外
.fankeel/build/task-20261116T080406/context.md — 這站記下的八條事實

```json gate
{
  "plain": {
    "done": "我核對了三份判決點名的程式位置，也查了它們列的測試現在有沒有寫。",
    "result": "程式位置都還在，只有 registry.js 和 task.js 的行號漂移了。判決列的會失敗測試一條都還沒寫，三個選擇彼此不衝突。",
    "decide": "你要決定是否接受 architectural 分類。因為這次會改 guard 介面和 land 鎖協定，所以路線多了 plan 和 audit 兩站。",
    "risk": "suite.js --tree 在 worktree session 上會寫出什麼，我還沒有驗證，所以判決三的自證條件要先寫一條定性測試。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 交棒任務在 profile 下自己走完 land，接受 architectural 七站路線嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Design (Recommended)", "description": "接受七站路線：design 合併三份判決並寫決策頁，定下「人當下的話 > profile > 交棒預答 > hook 預設」；plan 再把約 14 條新測試拆成任務。"},
        {"label": "Stay in Survey", "description": "留在 survey 改分類，例如退回 bounded 五站，不寫 plan 檔。風險是十幾條測試和七個檔案的改動都只能靠對話記住。"},
        {"label": "暫停 survey", "description": "先停在這裡，報告會留著，之後回來可以直接從 design 接著做。"}
      ]
    }
  ],
  "next": "回來後從 design 接手：照判決二的 extra 參數合併三份判決，並寫決策頁"
}
```
