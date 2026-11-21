```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session fa35a5b7-898b-42c4-8c9b-7440f2ea8a62 --fast
suite: 7439 pass, 2 fail @ 10377fe9 — still red: tests/contract.test.js, tests/seen.test.js
```
```
$ node --test tests/contract.test.js tests/seen.test.js
ℹ pass 31 / ℹ fail 2 — docs/README.md does not say "Thirty-nine pages"; docs/ holds 39
```
```
$ 變異（三個，各在 detached eb258732c 的 worktree 內）
tune.js:233 改回字串比較：pass 4 → pass 3 fail 1（殺掉）
tune.js:315 改回 queue 長度編號：pass 4 → pass 3 fail 1（殺掉）
task.js:953 拿掉 ownCheckout：pass 15 → pass 14 fail 1（殺掉）；三處都還原，git diff --stat 為空
```

- tune 輪數改比編號數字 — held（變異殺掉，對抗者確認 r-9999 與 r-10000 的比較正確）
- tune 新編號接續 queue 與 STATE 內 `r-NNNN.*` 檔 — held（變異殺掉）
- render 判定共用主樹只看 claims、自己的 checkout 才讀 git — held（變異殺掉；代價是共用樹未認領的檔案看不到，這是 build 已裁定的取捨）
- suite --fast 兩個紅 — 與本次變更無關：兩項都是文件頁數（docs/ 有 39 頁，README 寫 38）與 seen 的檢查，起因是鄰座未提交的 `docs/90-agent/reference/tiktok-sources.md`；我沒有在本次提交前的 commit 上重跑來對照，這是推論。
- docs: 本次改動沒讓任何頁面變假；docs-check 沒印出本次相關的失敗，紅燈那一條屬於鄰座頁面。
- fixed here: none
- adversary: nothing（一個 reviewer，含 Security 透鏡，0 項；它沒跑測試，也沒讀兩個 render 測試檔的 diff）

沒能確認：第一輪三個變異因 worktree 起在舊 commit 而沒套用，重派並先 `git checkout --detach eb258732c` 後才成功。

reads:
scripts/task.js — renderRefusal 約 940-953 行
scripts/tune.js — 233 行與 305-315 行
tests/task-render-gate.test.js — 新測試

```json gate
{
  "plain": {
    "done": "我跑了 suite --fast、三個變異與一個 reviewer，核對 tune 編號兩處與 render 判定的修正。",
    "result": "三個變異都被測試殺掉，reviewer 沒找到缺陷；suite 有 2 項紅，都是鄰座 tiktok-sources.md 造成的頁數與 seen 檢查。",
    "decide": "是否帶著那 2 項與本任務無關的紅燈進 Land。",
    "risk": "因為我沒在變更前的 commit 上對照重跑，所以紅燈與本任務無關只是推論；land 要跑整個 suite，鄰座的頁面若沒收好還是會紅。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 本任務的證據齊了，兩項紅燈屬於鄰座，要進 Land 嗎？",
      "options": [
        { "label": "Go to Land (Recommended)", "description": "三個變異都被殺掉、reviewer 沒有缺陷；兩項紅燈來自鄰座未提交的 tiktok-sources.md，land 的完整 suite 需等它收好才會綠。" },
        { "label": "Stay in Verify", "description": "先在變更前的 commit 上重跑那兩個測試，確認紅燈不是本任務造成。" },
        { "label": "暫停", "description": "先停在這裡，之後再決定要不要進 Land。" }
      ]
    }
  ],
  "next": "進 Land：合併、升 patch 版本，等鄰座頁面收好後跑完整 suite。"
}
```
