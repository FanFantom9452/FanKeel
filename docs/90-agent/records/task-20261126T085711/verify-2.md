結論：上一輪被擊倒的那一列（VAPID 私鑰檔先寫出、事後才改權限）現在成立，可以進 Land。限制是新測試只在 POSIX 跑，這台 Windows 上被跳過，所以「權限真的是 0600」我沒有親眼看到，只驗到程式有把 0600 傳給寫檔那一步。

```
$ node -e "…fs.writeFileSync 包一層記下第三個參數…; require('./lib/webpush').vapid(tmpdir)"
opts {"mode":384}
```
384 就是八進位 0600：私鑰檔建立時就帶這個權限，不再靠事後的 `chmodSync`。

```
$ node --test tests/webpush.test.js
ℹ pass 7 / ℹ fail 0 / ℹ skipped 2
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 3d70308b-ebda-4f6c-91b8-aa67dfe2def8 --fast
suite: 7954 pass, 216 fail @ a6d171fe — workers: 31 — halved for 1 other active session
```

- 私鑰檔從建立起就是 0600 — held（`lib/webpush.js:47` 傳 `0o600`，`lib/registry.js:359-363` 把它交給 `writeFileSync`；舊的 `chmodSync` 已移除，`git show 95b638e32` 確認）。
- 其他呼叫 `writeAtomic` 的檔案行為不變 — held（`mode` 沒傳時 `writeFileSync` 的第三個參數是 `undefined`，與改前相同；`lib/` 裡另外 9 處呼叫都沒傳第三個參數）。
- 新測試能抓到退步 — 沒驗到：測試把 `chmodSync` 換成空函式再檢查權限，邏輯上若有人改回「先寫後改權限」會紅，但它在 Windows 上 skip，我沒有在 POSIX 上看過紅或綠，也沒派 mutator（Windows 上它也會被 skip）。
- fast suite 的 216 條紅不是這次改動造成 — held：數字與上一輪完全相同（216），上一輪已查明是鄰座 session 未提交的 `assets/station/` 等檔案；本輪相關的 webpush 測試 7 過 0 掛。我沒有再逐條查這 216 條，只比對了數量與上一輪一致。
- docs: none — docs-check 對 `webpush`、`registry`、`push.json` 沒有任何命中；唯一提到 `chmod` 的是舊的紀錄檔 `docs/90-agent/records/task-20261126T085711/verify.md`，那是上一輪的歷史紀錄，不改。
- fixed here: none
- adversary: 這輪沒有派。因為改動只有 3 個檔、15 行，我自己讀完整個 diff；沒查的還有「權限在 POSIX 上實際為 0600」和 umask 的影響（umask 只會讓權限更嚴，不會放寬）。

上游對照（這一輪補做：八份判決的 pick 逐條對照本輪程式；八段使用者原話沒有逐句對照）：

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:69 | 成立：pick 要 profile 鍵 `judge.images`、預設 `ask`；`scripts/judge.js:223-227` 的 `imagesMode` 讀這個鍵、預設 `'ask'`，並有 `git-images` 參數（`judge.js:47`）。離開時照 Recommended、judgepage 顯示圖，我沒有逐項驗。 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention.md:61 | 已被上一份 rejudge 取代（檔頭 `superseded_by`），不再單獨對照。 |
| docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md:81 | 部分成立：一次收多題的批次頁已做（`judge.js` 的 `batchOf`、`writeBatch`，註解標 `orca-parallel-agents.md:210`）；pick 的另兩件（同時派判官、由一個寫手收斂）不在本輪範圍，我沒查。 |
| docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md:61 | 成立：最先做的「壓縮時保留使用者糾正」已在 `hooks/compact.ts` 加三行（糾正、失敗做法、空間不足的保留順序）；其餘 4 件採用各自的 TODO 本輪未動。 |
| docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:92 | 成立：pick 是「不必動、不開新 TODO」；本輪沒有因它新開 TODO，只在 compact-9 補了第二個來源（commit `docs: judgement threads-adr-restart, compact-9 second source`）。 |
| docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:75 | 部分成立：pick 是把字面相似度做成段落級；`scripts/memory-check.js:98-104` 已有段落級比對，本輪加了 `MODULE` 規則排除 require/import 行。「slimmer 逐條拿記憶去對 plugin 文字」那一步我沒查。 |
| docs/90-agent/judgements/2026-11-25-other-model-experiment.md:70 | 成立：預設 off 的 `foreign.mode`（`lib/profile.js:659` 預設 `'off'`），bench 全對才放行（`profile.js:649`）。 |
| docs/90-agent/judgements/2026-11-25-other-cli-subscription.md:77 | 沒對照：pick 的第一個接 Codex CLI 的傳輸層，我只見本輪有 bench runner 的 commit，沒讀它是否符合。這是缺口。 |
| docs/90-agent/todo/ask-4.md:12-15、ask-5.md:13、ask-6.md:16、dedup-1.md:40-44、foreign-model-3.md:20、pane-34.md:8-10、survey-8.md:9-10、verify-11.md:94-98（使用者原話） | 沒逐句對照：八筆 TODO 狀態都還是 `ready`，我只確認本輪 commit 標題與它們的主題對得上，沒有一句一句核。這是缺口，不是通過。 |

沒查的：POSIX 上的實測；全套 suite（只跑 `--fast`）；上一輪其餘 24 列沒有重驗，它們不碰這三個檔。

reads:
lib/webpush.js — save 傳 0o600 的那一行（47）
lib/registry.js — writeAtomic 的 mode 參數（359-363）
tests/webpush.test.js — 只在 POSIX 跑的權限測試（158）

```json gate
{
  "plain": {
    "done": "我重驗了 webpush 私鑰檔權限這一列，並重跑 webpush 測試、fast suite 與 docs-check。",
    "result": "私鑰檔現在建立時就是 0600，webpush 測試 7 過 0 掛；fast suite 的 216 條紅與上一輪相同，不是這次造成。",
    "decide": "要進 Land，還是先在 POSIX 機器上驗權限。",
    "risk": "新測試在這台 Windows 上被跳過，我只驗到程式傳了 0600，沒看到實際檔案權限；沒派 adversary；216 條紅只比對了數量。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點 11-26，私鑰權限那一列已成立，進 Land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land 收尾；私鑰檔建立即 0600 已驗到程式層，其餘 24 列沿用上一輪結論。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，例如先請人在 Linux 或 Mac 上跑 tests/webpush.test.js 看權限測試真的跑過。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定；修正已提交，不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "私鑰權限那一列已驗過成立，等你決定進 Land、在 POSIX 補驗或先暫停"
}
```
