# survey — 交棒時 stop 與 gate 對人在不在的判斷一致（away-18），並修 worktree 裡 suite.js 找不到 session

> fankeel map — 4188 markdown files, 74 planned, not built, 1063 retired, 1505 undeclared（snapshot of HEAD 3069b505e）

> fankeel survey — 4922 files, matching: ispaused, awayfor, resolveroot, findroot, registryroot
> source: git
> skipped: 3 over the size cap, 1744 with no pattern for their extension
> declarations: lib/registry.js:135 resolveRoot；scripts/commit.js:317 awayFor；scripts/spend.js:42 resolveRoots；三個測試檔的 registryRoot()

兩個問題的原因都找到了，都是改既有流程裡的一兩行判斷。

- lib/stop.js:126-134 — `inHandover` 在使用者交棒後說過話（`spokeAt` 晚於 `handoverAt`）就回 false，`refusal()` 於是改印一般的「Do the next step now」催促（lib/stop.js:174-176）。
- hooks/gate.js:301-316 — `awayMiss` 只看 `awayInForce`，說過話照樣擋問題，只有開頭那句換掉（`spokeSinceHandover`，:297）。
- hooks/gate.js:231 — `handoverFor` 也不看 `spokeAt`，說過話後仍替使用者代答。
- lib/guard.js:1150-1153 — `awayInForce` 只看有沒有預答與 `handoverAt`/`leavingAt`，三處共用它，但 stop 自己多加了「說過話」這一層。
- scripts/suite.js:746 — 主流程用 `registry.resolveRoot(values.root || undefined)`；沒給 `--root` 時 lib/registry.js:135-138 直接回目前目錄，不往上找 `.fankeel/sessions`，所以在 worktree 裡找不到 session。同檔 :587 用 `rootFor` 就沒問題。
- scripts/rejected.js:186 — 同樣的寫法，同樣的毛病（未實測）。
- hooks/gate.js:419 與 lib/registry.js:780-789 — `gateOpen` 對每一個 AskUserQuestion 都蓋 `gateAsked`，不分是不是關卡；scripts/await.js:464-472 的 `already()` 只比 `gateAsked.at` 與 build.md 的修改時間。所以階段中途問過一題，之前寫好的 build.md 就被判成「已問過」。這是另一條路徑上的錯，建議另開 TODO，不併進本任務。

- modules: hooks/stop.js — touched — exports: none（hook 入口，:116 讀 `inHandover`）
- modules: agents/fankeel-brain.md — not touched — 不談人在不在
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-land/SKILL.md — not touched — 只把這些檔案當指令提到
- modules: skills/fankeel-survey/SKILL.md — not touched — 只把這些檔案當指令提到
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: hooks/away-deny.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not touched — 只負責寫 `spokeAt`
- modules: hooks/touch.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/drift.js — not checked
- modules: lib/render.js — not checked
- modules: lib/station-v3-card.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/taskcard.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/tune.js — not checked
- modules: scripts/wait.js — not checked
- modules: agents/fankeel-retro.md — not checked
- modules: agents/fankeel-slimmer.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked

planned, not built: none（這一區沒有 design-intent 頁）
not found: ispaused、awayfor（只在 commit.js）、findroot、registryroot（只在測試）
unknown: 說過話之後到底算「人在」還是「仍交棒中」要在 design 決定；hooks/resume.js 是否對每個問題都寫 `<stage>-answer.md` 是從 :196/:217 推的，沒實測；rejected.js 沒實跑。
skipped: 1744 個無宣告樣式的檔案（設定檔、json、html）與 3 個超大檔沒打開，因為答案都在 .js 的宣告行裡，已用 grep 直接讀到。
users: none — 沒有畫面要改
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: fk/dcde5e34（worktree F:/ymlab/fankeel/.fankeel/worktrees/dcde5e34）
class: bounded — 結果要的是「交棒後說過話，gate 與 Stop hook 給同一個答案，不再多催一輪；在 worktree 裡跑 suite.js 不必加 --root」，兩處都是既有流程的判斷式。
route: unchanged

reads:
lib/stop.js:105-180 — `inHandover` 與 `refusal`，Stop hook 的判斷
hooks/gate.js:225-320 — `handoverFor` 與 `awayMiss`，gate 的判斷
lib/guard.js:1140-1155 — 三處共用的 `awayInForce`
hooks/stop.js:100-130 — 交棒時 Stop hook 怎麼用 `inHandover`
scripts/suite.js:740-750 — 根目錄解析錯的那一行
lib/registry.js:100-200 — `findStateRoot`、`resolveRoot`、`rootFor` 的差別
tests/gate-handover.test.js — 交棒關卡現有的行為釘子
tests/stop-handoff.test.js — `inHandover` 現有的測試

```json gate
{
  "plain": {
    "done": "我讀了 Stop hook、gate hook 和 suite.js，找出兩個問題各自的原因。",
    "result": "Stop hook 把說過話的使用者當人在，gate 仍當交棒中，所以暫停後又被催一次；suite.js 沒給 --root 時只看目前目錄，所以在 worktree 找不到 session。",
    "decide": "要不要照 bounded 進 design，並決定說過話之後算人在還是仍交棒中；中途提問讓 build.md 被判已問過的錯，建議另開 TODO。",
    "risk": "rejected.js 有同樣寫法但我沒實跑；resume.js 是否對每題都寫答案檔是從程式推的，沒實測。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 交棒時 stop 與 gate 判斷一致＋worktree 裡 suite.js 找 session，照 bounded 進 design？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded，兩處都是改既有判斷。design 決定說過話後算人在還是仍交棒中；中途提問讓 build.md 被判已問過的錯另開 TODO。"
        },
        {
          "label": "Stay in Survey",
          "description": "要我把中途提問那個錯也併進本任務，或改分類，就選這個並說明。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，報告留著，之後回來接著問這個關卡。"
        }
      ]
    }
  ],
  "next": "回來後回答 Survey 關卡：照 bounded 進 design，或把中途提問的錯併進來。"
}
```
