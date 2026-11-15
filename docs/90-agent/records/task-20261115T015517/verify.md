# 卡頓取證 verify 報告

結論：功能本體成立，fast suite 綠燈、三個平台的 dry-run 與真的跑 `snap`／`report` 都對。但有一個真實的小缺陷（沒有基線時報告亂寫「基線 不在前幾名」），而且四個突變檢查一個都沒跑成，所以我建議回 build 修掉這個缺陷再往下走。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --root F:/ymlab/fankeel --session c4ec5cd5-2782-4ea0-aa15-30dc1843420d --fast
suite: 8534 pass, 1 fail @ 727313ad — retried tests/land.test.js alone, passed: clean removes the task's scratch directory and keeps its reports
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
10 references that no longer resolve: （全是 docs/90-agent/todo/*.md 指向已刪的 task-20261104T042157 報告，早於本次；卡頓頁面沒有新增）
```

```
$ CLAUDE_CONFIG_DIR=<scratch> node scripts/stall.js snap / report --since 90m / report --since 0h / watch status
snap ... cpu 18% ok — ...jsonl ; 報告路徑印出 ; stall: --since is <n>m, <n>h or <n>d (結束碼 2) ; watch: not installed (結束碼 1)
```

```
$ FANKEEL_STALL_PLATFORM=win32|darwin|linux stall.js watch install --dry-run
每個平台都印出指令與檔案內容，最後一行 (dry run — nothing changed)
```

這個專案宣告的指令是 `test`、`test:fast`、`clean`，沒有 build 與 lint（none declared）。suite 的唯一一條紅是 tests/land.test.js，單獨重跑通過，和 build 報告所說一致；這次 suite 是在背景跑，我讀的是工作的輸出行，不是檔案。

- fast suite 綠燈 — held（8534 通過，那條紅重跑通過；adversary 質疑它「沒有親眼看到跑」，但輸出行是這次親自讀到的）
- 五個群組的 CLI 行為（snap、report、watch status、`--since` 驗證、空報告） — held（真跑，用暫存的 config 目錄，沒碰真實紀錄）
- 三平台安裝內容與 crontab 退路 — held 僅限 dry-run；沒有真的安裝
- 突變檢查（lib/stall-watch.js:259、:129、scripts/land.js:51、lib/stall-report.js:69，共 4 個）— 沒有結果：突變程式被派到從舊 commit 開的隔離 worktree，裡面沒有 stall 檔案，一個都沒套用。applied 0 / killed 0 / survived 0，四條都算未驗證
- 報告在沒有基線時的寫法 — did not hold：lib/stall-report.js:210-211 在沒有基線時仍印「基線 不在前幾名」，:206 寫「比基線多」，讓人以為有基線；docs/01-guide/stall.md 寫的是「不附基線數字」，行為與文件說法不一致。屬程式問題，要回 build 改（並加測試）
- Security 透鏡 — held：land.js 只關指令列帶本任務 worktree／scratch／build 目錄的程序，且 build 目錄那一類還要是 `tune.js serve`；外掛根只列不關；crontab、schtasks、systemd 行已跳脫 `$ \` " %`。`--repo` 帶換行會弄壞 cron 行，但它是呼叫者自己給的值
- Silent failure、Comment 透鏡 — 沒有發現
- docs: docs/01-guide/stall.md 「基線只有……不附基線數字」一句與程式輸出不符（見上），但修法在程式，不是文件
- fixed here: none
- adversary: 質疑五列：suite 輸出我沒存檔、四個突變沒跑、dry-run 無法證明真安裝（`conhost.exe --headless`、launchctl／systemctl 錯誤文字）、沒基線缺陷未修、只跑了空報告路徑。其中缺陷與突變兩條 → build；其餘是已知的未驗證項，列在 risk

段落：沒有 ledger（ledger.js 回 none yet），所以沒有逐任務 verifier，所有 claim 在本 session 一張表處理。

reads:
lib/stall-report.js — 第 206-211 行，沒有基線時的程序列寫法
docs/01-guide/stall.md — 「報告怎麼讀」最後一段的基線說法
tests/stall-report.test.js — 補沒有基線的測試
lib/stall-watch.js — 突變 :259、:129 要在這份碼上跑
scripts/land.js — 突變 :51（TUNE_SERVE 的範圍）

```json gate
{
  "plain": {
    "done": "我跑了 fast suite、docs-check、真的 snap 與 report、三平台 dry-run，並派了一個 adversary；四個突變檢查派出去但一個都沒跑成。",
    "result": "suite 8534 通過、1 條重跑通過；功能本體成立，但沒有基線時報告印出「基線 不在前幾名」，和 stall.md 的說法不一致。",
    "decide": "要回 build 修報告的基線寫法並補測試，還是帶著這個小缺陷直接進 audit。",
    "risk": "突變檢查 0 個跑成，不知道 stall-watch 的 crontab 保護、land 的關閉範圍有沒有測試守住；conhost --headless 從未真跑；launchctl、systemctl、crontab 的錯誤文字沒驗；@slow 沒跑。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 卡頓取證，沒有基線的報告寫法要修，回 build 嗎？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "修 lib/stall-report.js 在沒有基線時的程序列，補一條測試，並在 worktree 內重跑那四個突變；代價是多一輪 build 與 verify。"},
        {"label": "Stay in Verify", "description": "留在 verify，等你決定要不要接受突變未跑的風險；不改任何程式。"},
        {"label": "Go to Audit", "description": "帶著這個小缺陷往下走：報告只是多寫一句誤導的「基線 不在前幾名」，不影響快照與看門狗；四個突變維持未驗證。"},
        {"label": "暫停", "description": "先停在這裡，這個任務分支的提交都保留，之後再接。"}
      ]
    }
  ],
  "next": "Verify 完成，有一個報告寫法缺陷，等你決定回 build 或進 audit。"
}
```
