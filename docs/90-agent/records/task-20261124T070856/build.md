# Build 結案報告：worktree gc

- lib/worktree.js (new) — `removeWorktree`：git 先移除，目錄還在才刪；路徑用 realpath 比對，git 拒絕髒樹時絕不 rmSync
- scripts/residue.js — sweep 認得 fk、暫存樹、孤兒目錄與已不存在目錄的登記；`idle`／`confirm`／`worktreeLine`／`--dry-run`；新增 `confirm` 選項
- scripts/land.js、scripts/commit.js — 都改呼叫 `removeWorktree`（不帶 force）；commit.js 的重複重試已拿掉
- lib/profile.js、scripts/task.js、scripts/orient.js、hooks/gate.js — `worktree.limit`（預設 10）、`start` 先 sweep、`adopt` 不抄已不在的目錄、orient 與 land 印 `worktrees:` 行、超過上限 land gate 缺行就退回
- docs、skills/fankeel-land/SKILL.md、tests (new ×5) — 文件與測試

done: 10 of 10 — 四組計畫（A 核心 3、B 呼叫端 2、C surface 3、D 文件 2）都已完成並審過
docs-check: 引用行號已由 docs-moved.js 與兩輪 fixer 修正；剩 profile-keys.md 約 9 條 `moved`（第 17、18、23、27、34、35、42、62、65 行，多數是 fixer 以另一個詞比對、或早於本次的舊引用，其中第 62 行 `worktrees:` 是本次 C 組加的列），其餘為舊頁的 `gone`、`long-sentence`、`bare-code`，非本次改動
task-check: none
listed: none

整枝審查（opus/high）找出 4 點，已由一位 implementer 修完並審過：
1. `removeWorktree` 用未 realpath 的路徑比對，git 拒絕刪髒樹後仍可能 rmSync，會刪掉未提交修改。已改 realpath，並要求 git 說「不是 working tree」或 `.git` 已不在才刪；複現過（junction 父目錄）。
2. orient 與 land 的 dryRun 不讀 `confirm`，卻付 git 呼叫成本。加了 `confirm: false`，orient 從約 4.0 秒降到約 2.4 秒（計畫門檻 2 秒，仍略超）。
3. 登記還在但目錄已不見的 worktree 永遠算 idle 又清不掉。現在非 dry-run 會清，dry-run 只計數。
4. commit.js 的 win32 重試與 `removeWorktree` 內部重試重複，已刪。

Fast suite：7554 通過、0 失敗（@ 6b496b74）。曾紅一次：`tests/cli-contract.test.js` 要求 `residue.js` 離開 UNSPAWNED，已修。docs-check 後的三個 `.md` 引用修正之後，只跑了 docs 相關測試（233 通過），未再跑完整 suite。

未檢查：macOS `/private` 與 Windows 8.3 短檔名路徑；真正的 Windows junction 刪除只由測試與一次手動複現覆蓋；新加的 `confirm: false` 在 orient／task.js 的傳遞沒有測試釘住；`SKILL.md` 的 claude/* 確認步驟仍寫 `git worktree remove`，junction 會留空殼（scripts 沒有對應 CLI，低風險）。

收工清單（我不能刪）：主 worktree 根目錄的 `===true`（未追蹤雜檔）、`F:/ymlab/fankeel/.claude/worktrees/` 下各 agent worktree 與 `t2-residue.bak`、`.fankeel/build/task-20261124T070856/scratch/` 的暫存檔。

hands: none

reads:
scripts/residue.js — sweep 的判斷條件與 `confirm`／`idle` 計算，verify 對抗審查的主戰場
lib/worktree.js — 刪除與 realpath 保護
docs/90-agent/plans/2026-11-24-worktree-gc-design.md — 規格（§1 刪除、§2 暫存樹、§4 上限）
scripts/orient.js — worktreeState 與 2.4 秒成本
.fankeel/build/task-20261124T070856/context.md — 已驗證事實

```json gate
{
  "plain": {
    "done": "四組計畫共 10 個任務（加一輪整枝審查修正）都建完並審過，fast suite 7554 通過、0 失敗。",
    "result": "worktree 現在由 lib/worktree.js 的 removeWorktree 統一刪除，junction 不會被跟進去，git 拒絕髒樹時一定保留；residue.js 能判斷可清的樹，land 自動跑，orient 與 land 顯示可清數與上限。",
    "decide": "要不要進 verify；另外 orient 約 2.4 秒略超計畫的 2 秒門檻，是否接受，或留給 verify 裁定。",
    "risk": "未在 macOS 與 8.3 短檔名路徑跑過；暫存樹只看 HEAD 年齡（規格如此）；profile-keys.md 還有約 9 條引用行號未對上；docs 修正後沒有再跑完整 suite。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : worktree gc，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 做對抗審查與變異測試：重點看 realpath 保護、junction 刪除、idle 計算，並裁定 orient 約 2.4 秒是否接受。fast suite 7554 通過。"
        },
        {
          "label": "Stay in Build",
          "description": "多一輪 fixer 與 suite，補 profile-keys.md 剩的引用行號與 orient 的 confirm:false 測試。"
        },
        {
          "label": "暫停",
          "description": "停在這裡；程式與文件都已提交，之後可從 verify 接續，沒有未提交的修改（只剩未追蹤的雜檔 ===true）。"
        }
      ]
    }
  ],
  "next": "Build 完成，suite 全綠；等你決定進 verify 或暫停。"
}
```
