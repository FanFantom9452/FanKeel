# Build：TODO 全表盤點

- 九組計畫（A–H、J）共 28 項任務已建並 commit，另有兩輪修正；範圍 9e4da530d..05e6a9ea1
- 未做：H 的任務 3（development.md 加 `--strict`），因為 pane-status.ts、pane-svg.ts、pane.ts 仍有 64 個 strict 警告，所以 mod-2 照使用者決定留開
- 未做：I 的任務 1（連跑三次完整套件），它是 in-session 任務，要由 controller 跑
- 未做：render-reviewer 對 E 組的判決。28890、28891 上的舊 fixture 行程（pid 46456、53908）回「station v2 is not built」，驗收截圖沒有效；我不能殺行程或重啟，這些被 handover 擋下，已列入收工清單

done: 28 of 31 — 缺 H3、I1、與 E 組的 render 判決
hands: 1（I 的任務 1，in-session）
docs-check: 未跑完整輪；只看到 bare-code 類舊提示，沒有本次範圍的 gone/moved
task-check: none（未逐任務跑 suite.js --task；我改為每組一位 reviewer）
suite: --fast 7998 pass、219 fail @ 9395f7a4。失敗集中在 station-*、mobile-* 與 `bandRow2Svg`、`pane-status` 等測試；`hooks/pane-band.ts` 是鄰居未追蹤的檔案，FANKEEL_BROWSER 沒設，兩個舊 fixture 還佔著 port。我沒有證據說這些失敗是本次造成的，也沒有證據說不是
listed: 無

Rulings：
- 為省 token，implementer 的 prompt 以檔案路徑帶 group prefix，沒有逐字貼上
- review 以「每組一位」代替「每任務一位」；reviewer 唯讀所以沒有跑 mutation，各 red-when 只有 implementer 自述
- why-4 驗收（graphify 前五、guard-17 在前 200 列）：reviewer 判定是計畫的驗收文字錯，不是程式錯；`--limit 400` 才含 guard-17
- ask-4 survey 寫「移到 Blocked」，建成 Watch（reviewer 認為 Watch 較合適，因為等的是 /fankeel-ask 實跑這個事件）
- 因為 verify-11.md 在主樹有 stat-only 的髒標記，J 任務 2 改在主樹重做再 commit

遺留：
- `docs/03-decisions/2026-11-10-why-and-followup.md:14` 沒提逗號別名與 `--files`（過時，非錯誤）
- `cutNoTitle b`（scope chip，需動 Mobile.tsx）與 `focus-visible div.wk-split` 未處理
- 手動清掉：`station-ui/node_modules` 的 junction 在 worktree agent-a89977f02349a04b8、agent-a52fd2fc0ea4e5cc8、agent-ac8348d677166779b，用 `cmd //c rmdir`，不要 `rm -r`；`.fankeel/build/task-20261126T144538/scratch/` 的暫存檔
- `ban-check.js` 在 11 處 `renameSync(` 上為紅（hooks/inject.js、lib/gatereport.js 等），不是本次改的
- 帳目：我沒有逐任務寫 `ledger.js complete`

reads:
- F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/suite.json — 219 個失敗名單，要先分「本次造成」與「環境／鄰居」
- F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/build-g1-round1-commit.md — 各任務 commit 對照
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-26-todo-patrol-index.md — 計畫索引與 Coverage
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-26-todo-patrol-i-suite.md — 未做的 I 任務
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-26-todo-patrol-h-strict.md — 未做的 H3 與其 guard

```json gate
{
  "plain": {
    "done": "建好九組計畫共 28 項任務並 commit，又修了兩個 reviewer 找到的問題",
    "result": "程式與 TODO 改動都已進 main；H3、I1 沒做，E 組的 render 判決沒有拿到",
    "decide": "要不要先清掉舊 fixture 與 219 個失敗再進 Verify，還是帶著這些進 Verify",
    "risk": "完整套件 219 個失敗還沒分出是誰造成的；E 組畫面沒有 reviewer 看過；I 的三次連跑套件還沒做"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，28 項已建，I 與 E 組 render 判決未完，是否進 Verify？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 前由 controller 先清舊 fixture、跑 I 的三次套件，Verify 再分那 219 個失敗；H 組的 strict 清理項照決定留開，到收工清單記一行"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 Build 不收：等 controller 殺掉 pid 46456、53908 並重啟兩個 fixture 後，派 render-reviewer 重拍 E 組，再處理失敗"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已 commit 的內容不受影響"
        }
      ]
    }
  ],
  "next": "Build 完成；待 controller 跑 I 任務並清 fixture，再進 Verify 分 219 個套件失敗"
}
```
