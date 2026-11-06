# Build 第四輪（第六份報告）

free-delete 的放行規則已由「壞字元黑名單」改成白名單，並在一輪審查後補上審查找到的兩個洞。

- lib/guard.js — `scratchOnly`、`insideOnly` 改白名單：路徑須原樣符合 `^[A-Za-z0-9._/-]+$`、無 `..`、前綴區分大小寫且錨定（`.fankeel/build/`、`.fankeel/tmp/`、`/tmp/`、`$TMP/`）；未知選項、`-Name:value` 的值、`C:Windows`、`%`、`,`、單一前導 `\` 全部判 delete；前導 `cd`／`pushd` 目標須在 worktree 內；`--` 之後每個 token 都當路徑。
- tests/guard-split.test.js — 先紅後綠的新斷言涵蓋 verify-5 的每一項，並把三條在 3cfafac29 之前的舊碼也會通過的斷言換成舊碼會變紅的（`rm -rf /tmp/x/..)`、`rm -rf ./..)` 等）。
- docs/03-decisions/2026-11-06-away-queue.md、docs/90-agent/todo/guard-8.md — 改寫為白名單規則並移除「SCRATCH 未錨定」殘留。

審查（一輪）：審查者用 `preanswerHit` 實測，除兩項外全數判 delete；兩項（`cd W/../../..` 逃出 worktree、`--` 後的 `-rf`）已補成 hit 並各有紅測試；未刪 `/[,%]/` 檢查，因為無法證明多餘。已知代價（寫入 guard-8.md）：`rm -rf /tmp/x 2>/dev/null`、帶引號路徑、worktree 內含 `\` 或 `*` 的相對路徑現在都算 delete。

- commits：fb3eb78e4..2bf860440、2bf860440..17cbf97ea（皆已記入 ledger 的 fix）。
- 快速套件：6528 pass、1 fail。唯一失敗是 `source.test.js`（eval-3.md，早於本任務）。
- `serve.test.js` 單獨重跑：15 pass、0 fail，先前 3215 ms 的失敗確為負載抖動。
- fkscan（近 30 個 session）：delete 命中 356 次（push 45、merge 22、launch 43）。這個數字上升是預期的，不是目標。
- docs-check：只剩 judge-6.md:18、notify-2.md:18 兩條早於本任務的 bare-code；本次頁面無新增。
- 未驗證：沒有在真 bash／PowerShell／cmd 驗證各 shell 的展開行為，只驗了 `preanswerHit`。

done: 8 of 8 — ledger
docs-check: clean for this change (2 older findings left)

reads:
lib/guard.js — scratchOnly、insideOnly、leadOk 與 rmPaths 的白名單實作
tests/guard-split.test.js — 每個 verify-5 項目與審查項目的斷言
docs/90-agent/todo/guard-8.md — 現在算 delete 的已知代價

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Verify (Recommended)","description":"free-delete 改為白名單並補了審查找到的兩個洞，快速套件除一條早於本任務的 source 測試外全過，serve 計時測試單獨重跑通過"},{"label":"Stay in Build","description":"再追加一輪審查或調整白名單範圍（例如放寬 2>/dev/null 這類重導向）"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Build 完成白名單改寫與一輪審查，待驗證 free-delete 是否還有放行的洞"}
```
