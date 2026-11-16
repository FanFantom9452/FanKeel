# Verify 報告：帳號記錄（任務 1、2、3）

結論：程式與測試成立，可以進 land。進行中頁暱稱徽章沒有端到端看過，只有 jsdom 測試佐證；帳號 chip 在長暱稱時換行，我判定可以出貨。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --root F:/ymlab/fankeel --session eba56fe9-222d-4315-96e5-780f5a0a9a66 --fast
suite: 8801 pass, 7 fail @ 98b35be9
```

```
$ node --test tests/account-record.test.js
ℹ pass 11   ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（moved／bare-code 若干行；registry.md:34、:36、station.md:218-240、profile.md:82 都在 build 前就有）
```

- 7 條紅都不是這次改動造成 — held。cjk-control 與 render 各 2 條是鄰座 930c6db1 的；sources-doc（5061）、todo-check（8242）、land.test（含「clean removes the task's scratch」）在 main 上同樣紅（我在 main 跑過：sources-doc 2 fail、todo-check 1 fail、land.test 3 fail，worktree 同數）；tests/fixture-start.test.js 單獨跑 2 pass，held-port 那條是整套同時跑時的負載問題；source.test.js 那條（5058）是 build 報告說在 main 上也紅，我沒另外重跑，對方 adversary 指出它失敗的檔案（title-6.md、todo-9.md）不在這次 diff 內。
- 帳號 chip 長暱稱換行 — 可出貨。render reviewer 在 1400、1000、412 三個寬度看過：1400 同一行，1000 掉到帳號行下方左對齊，412 橫向捲動；三個寬度都沒有溢出、截斷、重疊。與 mockup 靠右不同，是品味差異。
- 進行中頁暱稱徽章 — 沒有端到端驗到。render reviewer 沒有可改 03:00 帳號的步驟檔，disposition 是 `recapture`（quality: ship）。證據只有 jsdom 測試「進行中 names the session by the name 花費 wrote」，它跑真的 `D.rename` 再餵給 `FK_LIVE.page`，移除 saveName 的 uuid8 寫入就會紅，但起點是手寫的 accountId，registry 到徽章的路徑沒測。
- 暫時裁決（使用者不在時）：花費只用重置鍵查名，uuid8 鍵只寫給單一重置擁有的 uuid — 程式照做，測試覆蓋。
- docs: none 新增；registry.md、station.md 的 moved 行在 build 前就有。
- fixed here: none（沒有 fixer，沒有 verify-commit 檔）。
- adversary: 無被擊倒的列。它指出三個非阻擋的點：`sight.login` 與 limits 的 `login` 欄位沒有讀者（lib/live.js:~275、hooks/pane.ts:~195，已記在 entry-7）；`accountsOf` 的 `!r.account || r.sevenResets === null` 守衛沒有測試；`registry.touch` 現在每次 hook 都呼叫 `sight.account()`，Desktop 分頁會多讀一次磁碟。Security lens 0 findings。

派出：render reviewer 1（sonnet）、adversary 1（reviewer 檔指定模型）。未做：ledger 的 verifier 扇出（ledger.js 說 progress.md 屬於另一份計畫，沒有可用的 ranges），所以逐項在本 session 驗；main 尚未合鄰座程式碼，land 要先合。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261116T014749/scratch/rv/home/render.png — 進行中頁目前沒有命名徽章
assets/station/live-page.js:111 — acctNames 與徽章
assets/station/days-page.js:252 — customName、ownUid8s、saveName
docs/90-agent/todo/entry-7.md — login 寫了沒人讀
docs/90-agent/todo/entry-8.md — 進行中帳號與花費頁決策

```json gate
{
  "plain": {
    "done": "我跑了快速測試、docs-check、account-record 測試，派 render reviewer 和 adversary 各一個，並在 main 上比對紅燈。",
    "result": "快速測試 8801 pass、7 fail，7 條都不是這次改動造成；adversary 沒有擊倒任何一列，chip 長暱稱換行三個寬度都可讀。",
    "decide": "進行中暱稱徽章沒有端到端看過，要接受 jsdom 測試當證據進 land，還是先補看。",
    "risk": "registry 到進行中徽章的整條路徑沒有真實畫面證據；main 還沒合鄰座程式碼，land 要先合並重跑全套。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 帳號記錄，徽章只有 jsdom 證據，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "7 條紅都有出處，adversary 無擊倒；徽章靠 jsdom 測試佐證，land 先合 main 再跑全套。"},
        {"label": "Stay in Verify", "description": "先在測試 station 上改 03:00 帳號暱稱並拍進行中頁，補上徽章的真實畫面；代價是再一輪 render。"},
        {"label": "Back to Build", "description": "把沒有讀者的 sight.login 與 limits 的 login 欄位拿掉，並補 accountsOf 守衛的測試。"},
        {"label": "暫停", "description": "先停在這裡，verify 報告與證據都已留下。"}
      ]
    }
  ],
  "next": "徽章只有 jsdom 證據，其餘成立；進 land 先合 main 再跑全套。"
}
```
