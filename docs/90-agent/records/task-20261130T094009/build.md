# Build — 交棒時 stop 與 gate 判斷一致，suite.js 在 worktree 找得到 session

- lib/stop.js +3/-15 — `inHandover` 改用 `awayInForce`，不再看 `spokeAt`；刪掉 `awaySince`
- tests/stop.test.js +9/-9 — 四處「說過話就不算交棒」改成說過話仍算交棒
- hooks/inject.js — 註解改成 stop 不再讀 `spokeAt`
- docs/02-architecture/pipeline.md — 交棒中說過話不解除
- tests/stop-handover-spoke.test.js (new) — 說過話後，spokeAt 之後才寫的 stuck 放行；沒有 stuck 時印交棒文字
- scripts/suite.js、scripts/rejected.js — 沒給 `--root` 時用 `registry.rootFor`
- tests/suite-worktree-root.test.js (new) — 在根的子目錄跑 `suite.js --session <id> --check`，找得到 entry
- docs/90-agent/todo/gate-30.md (new) — 中途提問讓 build.md 被判已問過

done: 8 of 8 — 設計檔案表（bounded，無 ledger），兩個範圍各一位審查者，皆 `clean`；TODO 已開為 gate-30
docs-check: 實作者跑過，pipeline.md 改動處無 finding；全表的 docs-check 我這邊還沒跑完
task-check: none
listed: none

誠實說明：fast suite 一直排在別的 session（d4f709ef）持有的鎖後面，等了四輪仍是 `still running`，所以沒有整套結果。已實跑的是 stop、gate-handover、suite*、rejected* 相關測試，全過（51 pass、205 pass，0 fail）。兩位審查者因唯讀沒能實際套用變異，「測試會紅」是讀程式判斷，沒親眼看到紅。rejected.js 的修法沒有自己的測試。交棒判斷交棒任務 `交棒判斷｜stop 與 gate 不同` 留到 land 才關。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261130T094009/design.md — 設計與驗收
lib/stop.js — 改動核心
tests/stop-handover-spoke.test.js — 新驗收測試
tests/suite-worktree-root.test.js — 新驗收測試

```json gate
{
  "plain": {
    "done": "我派了兩位實作者和一位 TODO 撰寫者做完設計的全部檔案，兩個程式範圍各由一位審查者看過，都回 clean。",
    "result": "Stop hook 現在跟 gate 用同一個交棒判斷，說過話不會解除；suite.js 與 rejected.js 在子目錄也找得到 session。相關測試全過。",
    "decide": "你要決定是否在整套 fast suite 還沒跑出結果的情況下進 verify，讓 verify 再跑一次。",
    "risk": "因為別的 session 一直占著 suite 的鎖，所以整套 fast suite 和全表 docs-check 都沒有結果；審查者也沒親眼看到變異讓測試變紅。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 交棒判斷與 suite 找 session 已做完，整套 suite 因鎖未跑出，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify：它會再跑整套 suite 與 docs-check，並實際做變異。相關測試已全過，兩位審查者都回 clean。"},
        {"label": "Stay in Build", "description": "留在 build 再等別的 session 放掉 suite 的鎖，先拿到整套 fast suite 結果再進 verify。"},
        {"label": "暫停 Build", "description": "任務停在 build，已提交的三段變更留在這個 worktree 的分支，下次從 verify 接著做。"}
      ]
    }
  ],
  "next": "verify：重跑整套 suite、docs-check，並對兩個新測試做變異"
}
```
