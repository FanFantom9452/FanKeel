# Survey — 修 fankeel 分支管理缺陷

結論先講：七項要修的東西，現在的程式碼裡都還沒有，所以都得新做或改寫。程式碼也和判決 96 寫的一致。唯一的例外是快照 tag：2026-10-02 有一頁決策寫了「不打 tag」，要做這項得先新增一頁決策把它推翻。我派了四個 `fankeel-reader`（opus，因為 architectural 任務會把 `dispatch.floor` 從 sonnet 抬上去），分看收尾、起跑與 profile、agent 分支清理、git 歷史四塊。下面每個 path:line 我都在 HEAD 4a7e9c76a 親手打開確認過；四個 reader 回來之後，工作樹沒有多出任何變更。

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
>   2567 markdown files, 15 planned, not built, 600 retired, 757 undeclared

> fankeel survey — 4224 files, matching: onbase, integration, symbolicref, profileshow, landpush, rev-list
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations:
>   scripts/task.js:1771  function onBase(dir) {

這六個詞只有 `onBase` 對到宣告。其餘的詞落在 JSON 或 skill 文字裡，掃描器不解析那些檔，所以改由 reader 用 grep 去讀。

- scripts/task.js:1809 — 只有在打 `merge`、沒有 worktree、HEAD 又站在基底分支上時，才改記成 `direct`。其他情況照記 `merge`，可是實際上什麼都沒合（`:1815` 寫進 `d.land = { integration, at, push? }`）。
- scripts/task.js:73 — `LAND_VERBS` 目前只有 merge、pr、keep、direct 四種。新的「留在分支」結果要加進這裡；lib/profile.js:651 的 suggest 計數也得像處理 `direct` 一樣把它排除。
- scripts/land.js:100 — 沒有 worktree 的任務在這行就 exit 0 離開了，所以 `:107`「主 checkout 不在 main」的拒絕根本輪不到它。`:132` 只會把 `fk/<id8>` 合進 main。整份程式沒有一條路徑能把目前所在的非 fk 分支併回 main，而且 land.js 自己不跑 suite。
- skills/fankeel-land/SKILL.md:353 — profile 只要設了 `land.integration`，就照做並跳過選單。決定 1 要改的正是這一段。
- lib/profile.js:614 — 未推送筆數已經有算法（`git log --branches --not --remotes`，lib/settingsuggest.js:81 也有一份）。但全庫找不到任何計算 ahead、behind、merge-base 的程式，也沒有一處提到 gitea。
- lib/profile.js:21 — 鍵的定義表 `KEYS` 只收扁平的列舉值或自由字串，沒有任何鍵能存物件。主題線宣告要嘛照 lib/agentfile.js:20 的動態點號鍵寫法，要嘛另寫一段解析。
- scripts/task.js:648 — 起跑建立的任務條目沒有 branch、base、ahead 欄位，`start` 也只印行、不發問。起跑時問使用者的那一題寫在 lib/stages.js:162 的 INIT 規則裡。
- scripts/task.js:1263 — 這是 `profile show` 讀錯根的成因：沒給 `--project` 時，它退回 registry 根，也就是 ProjectWorkspace，從不看目前所在目錄屬於哪個 repo。session 本身讀的是 `data.project`，所以 session 拿到的設定是對的，只有使用者自己查時看錯。
- scripts/commit.js:217 — 只有 `symbolic-ref`（查 HEAD 目前在哪條分支的 git 指令）回得出分支名時，才會執行 `branch -D`。git 歷史顯示，這個判斷（a385e6c0e）比叫 implementer 先 detach 的指令（7bd175a9b）早，之後沒有人回頭改。repo 裡也沒有任何地方寫明 `.claude/worktrees/agent-<x>` 對應到 `worktree-agent-<x>`。
- scripts/residue.js:475 — 這裡已經有一個比較安全的掃法：每條 `worktree-agent-*` 先跑 `git cherry HEAD`，還有沒落地的 commit 就留下。scripts/land.js:233 用它掃的卻是 state 根，不是專案 repo，這就是 land-18 的成因。
- docs/03-decisions/2026-10-02-worktree-habit.md:28 — 就是那行「不 push、不打 tag。」，沒寫理由。git 歷史裡也找不到任何決策禁止收尾時 checkout 到 main。

- modules: scripts/task.js — touched
- modules: scripts/land.js — touched
- modules: scripts/commit.js — touched
- modules: scripts/residue.js — touched
- modules: lib/profile.js — touched
- modules: lib/stages.js — touched
- modules: skills/fankeel-land/SKILL.md — touched
- modules: skills/fankeel-init/SKILL.md — touched
- modules: lib/registry.js — not touched — 條目沒有 schema，新欄位寫在 cmdStart 的物件字面值裡
- modules: agents/fankeel-brain.md — not touched — 只講 commit.js 怎麼移除 worktree，沒講分支名
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — touched — :34-35 的鍵表要加門檻與主題線兩個鍵
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — touched — 站頁要顯示未推送筆數
- modules: docs/01-guide/tailscale-setup.md — not touched — 和分支無關
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not touched — detach 的指令照舊，改的是 commit.js
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — touched — survey 的 gate 要帶分支距離那一行
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — touched — `/fankeel` 起跑要問切回 main 或疊在這條分支上
- modules: +97 more — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/onboard.js — not checked
- modules: lib/render.js — not checked
- modules: lib/settingsuggest.js — touched — :81 的 unpushed() 可直接拿來印距離行
- modules: lib/station.js — not checked — 站頁要顯示未推送筆數時可能得改這裡
- modules: scripts/await.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked
- modules: scripts/layout.js — not checked
- modules: agents/fankeel-init-scout.md — not checked — init 的 worktrees 那一列可能要多報分支距離
- modules: skills/fankeel-audit/SKILL.md — not checked

planned, not built: 只有 away-stuck 的九份計畫，以及 2026-11-03 patrol 的兩份。這幾份都和本題無關。
not found: 計算 ahead、behind、離開天數的 helper；提到 gitea 遠端的程式；收尾時跑 suite 的程式碼；打 tag 的步驟；物件值的 profile 鍵。
unknown: agent 的目錄名能不能推出它的分支名，目前沒有實測過。design 也可以改用 residue.js 那種以 cherry 判斷的掃法，就不必靠名字推。站頁上 `d.land` 畫在哪裡也還沒找到：station-ui/ 沒打開，目前唯一讀到的地方是 lib/taskcard.js:245。
skipped: 有 1576 個檔掃描器沒有解析模式（多半是 JSON 和 skill 文字），1 個檔超過大小上限。和本題相關的那些，已由三個 reader 用 grep 讀過。
users: none — 這是外掛的腳本與 skill；站頁那一行數字放到 design 再定。
considerations: stops=architectural; away=n; neighbours=docs/90-agent/plans/2026-11-16-away-stuck-index.md
class: architectural — 要改收尾的 `land.integration` 介面與 `d.land` 的結果值，profile 要加新鍵，起跑條目要加欄位，收尾還要推翻一頁決策。這些都是別的模組依賴的介面。
route: survey → design → plan → build → verify → land（`task.js route` 重寫過一次，路線沒變；條目原本沒有 class 欄位，不是 spike）

和 away-stuck 任務的重疊：那個 session（task-20261115T080608，現在在 build）的 B 組（task.js 加 `stuck` 動詞、registry.js）與 E 組（commit.js 加 `--unlock`）已經進 main，所以上面的行號都以這些改動之後的 HEAD 為準。它剩下的 H 組只改文件，但 H 組的 tests/away-sim.test.js 會跑 task.js 與 commit.js。所以 design 應該把本任務的 build 排在 away-stuck 收尾之後，不要兩邊同時改這兩個檔。

reads:
docs/90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md — 五條缺陷與 Trovara 的證據
.fankeel/build/task-20261115T170642/context.md — 本 survey 記下的十六條事實與行號
scripts/task.js — 收尾動詞（:1771-1844）、起跑（:584-712）、profile show（:1263-1300）
scripts/land.js — merge（:97-142）與 clean（:233）
scripts/commit.js — worktree 移除與條件式 branch -D（:157-217）
scripts/residue.js — 以 cherry 判斷的 agent 分支掃法（:468-502）
skills/fankeel-land/SKILL.md — 第五到第七步（:334-463），新加的那一行與發問要放在這段
docs/03-decisions/2026-10-02-worktree-habit.md — 要推翻的「不打 tag」

```json gate
{
  "plain": {
    "done": "我派了四個 reader 讀收尾、起跑、清理與 git 歷史，並親手打開每個引用的行號確認過。",
    "result": "七項要修的東西在程式碼裡都還沒有；快照 tag 這一項，因為舊決策寫了不打 tag，所以要先新增一頁決策。",
    "decide": "你要決定是否接受 architectural 這個分類，並照六站路線進 design。",
    "risk": "agent 目錄名能不能推出它的分支名，目前沒有實測過；另外 away-stuck 還在改 task.js 與 commit.js，所以 build 得排在它收尾之後。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 修 fankeel 分支管理缺陷：land 說實話與離 main 距離、起跑看分支、未推送提醒、agent 分支清理、主題線宣告與快照 tag、profile show 讀錯根，進 design？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "選這個就是接受 architectural 與六站路線。design 會定新的收尾結果值、兩個 profile 新鍵、起跑條目的欄位，再寫一頁新決策推翻「不打 tag」。"
        },
        {
          "label": "Stay in Survey",
          "description": "要改分類或範圍時選這個。例如把快照 tag 拆成另一個任務，這個任務就不必推翻舊決策。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，報告和十六條事實都已存好。下次接手時，從這份報告直接進 design。"
        }
      ]
    }
  ],
  "next": "下次接手時，照這份 survey 報告以 architectural 進 design，build 排在 away-stuck 收尾之後"
}
```
