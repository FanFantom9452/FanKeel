# Build 第三輪結論

free-delete 的四個洞加上兩輪 review 找到的拼湊 `..` 與續行都已修，每個洞先有失敗斷言；已提交（範圍 a9a95d0..3cfafac）。快速套件 6524 通過、1 失敗（`tests/source.test.js` 對 eval-3.md，早於本任務）。

- lib/guard.js — `scratchOnly`/`insideOnly` 拒絕 `$`（僅開頭 `$TMP/` 例外）、反引號、任何 `..`、引號/大括號/萬用字元/反斜線拼出的 `..`、`-Name:value` 的值照路徑檢查、開頭 `\`、UNC；反斜線換行先接成空白。
- tests/guard-split.test.js — 每個洞都有斷言；測試 85 真的含反斜線，拿掉 DOTDOT 會變紅。
- docs/90-agent/todo/guard-8.md — 列出殘留：`SCRATCH` 未錨定（`/etc/.fankeel/tmp/x` 等仍放行）、worktree 內 `rm -rf x &` 不切段。

done: 8 of 8
docs-check: 1 條（notify-2.md:18，早於本任務）
deferred: guard-8 殘留 — docs/90-agent/todo/guard-8.md

未檢查：續行修補沒有第三輪 review（依兩輪上限）；沒有重跑 fkscan delete 數字；沒在真 bash 驗證。

reads:
lib/guard.js — 431-480 行，確認拒絕規則
tests/guard-split.test.js — 新斷言
docs/90-agent/todo/guard-8.md — 殘留清單

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Verify (Recommended)","description":"free-delete 在驗證退回時的四個洞與兩輪 review 找到的繞法已修並有測試；快速套件 6524 通過、1 失敗為早於本任務的 source 測試；殘留已列在「mktemp 變數 rm 放行」那份 TODO"},{"label":"Stay in Build","description":"再補一輪 review，特別是續行修補尚未經 reviewer"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Build 完成：free-delete 拒絕可展開、可上溯與拼湊路徑，交 Verify 重驗"}
```
