# Verify 報告：TODO 三段驗收（task-20261128T145612）

結論：77 個變異裡 71 個被測試殺掉、6 個活下來，另有 `--transcript` 能繞過 `--session` 這一條由確認者核實的缺口，所以這一輪退回 build 補測試與一處程式，不建議直接進 audit。快測試 8426 過、3 失敗，三個都不是這次造成。

```
$ npm run test:fast   （在 worktree 內跑；suite.js 因 cwd 找不到註冊表而無法用，--root 指向主 checkout 被權限分類器擋掉）
ℹ tests 8438 / ℹ pass 8426 / ℹ fail 3
```

三個失敗：`tests/fixture-start.test.js` 的 held port（單獨重跑 2 過 0 失敗，是同時開很多測試造成的負載抖動）；`tests/source.test.js:228` 與 `tests/sources-doc.test.js:63` 都引用 `docs/90-agent/judgements/2026-11-28-template-first-design.md`，該檔在基底 4614ce324 就已在（551d895b0），屬 task-20261128T124440。

```
$ 77 次單行變異，各在 git archive 的獨立副本上跑（fankeel-mutator，opus），用 diff 對原檔證明已還原
lint 組：tests/todolint.test.js todo-rewrite todo-from todo-new-reason todo-amend
close 組：tests/todo-done-verify.test.js todo-close-late record-todo-close
applied 77 / killed 71 / survived 6
```

- 每個 lib/todolint.js lint 檢查與 lib/todo.js close 檢查都被變異過嗎 — 沒有全部：已變異 77 處，分母是 todolint.js 與 todo.js 的 lint／close 路徑，對抗者列出約 40 處未變異（例如 :216 NODE_TEST_CONTEXT、:631 sha 去重、:671 `-z` 中文路徑、:759 forbid 分派、:805-809 node_modules 連結、:991 DISPOSITIONS、:1005 --commits、scripts/todo.js 的 amend 雜湊回滾與 --append 拒絕、lib/upstream.js 的 quotedLines）。did not hold（以「每一個」來說）。
- 殺死的 71 個 — held：每個都有失敗測試名，兩個只有計數（todolint.js:308、:320），測試在 todolint.test.js:188 與 :313，確認者認為屬實。
- 存活的 6 個（都經確認者核實，路徑行已打開）— did not hold：
  - `lib/todolint.js:183` `holds()` 的 `<=` 改成 `<` 沒有測試發現：measure 剛好等於門檻時會被判成不滿足，done 因此拒絕一條其實已達標的條目（tests/todolint.test.js:43、:166 只測 3<=2）。
  - `lib/todo.js:712` limit 降低判斷的 `<` 改 `<=` 沒有測試發現：數字不變只改註解會被當成降低而放行（只有 500→100 一個案例）。
  - `scripts/todo.js:359` rewrite 的 `--from` 路徑不存在沒有測試（new 的 :201 有）。
  - `lib/todo.js:845` 排除 sidechain、:848 只認 AskUserQuestion 的過濾沒有測試，子代理或別的工具的答案可能被當成使用者說的。
  - `lib/todolint.js:43` 標題比對改 startsWith，`## 驗收條件` 也會被當成驗收段，沒有測試。
- `--transcript` 繞過 `--session` — did not hold：`lib/todo.js:895` 讓 `o.transcript` 蓋過 `--session`，只要檔案在 `<config>/projects/` 底下就收，agent 可自己寫一份含引文的 jsonl 讓 `user:`／abandoned 通過。設計 55 行寫的是由 `--session` 找 transcript、agent 不能自己給。
- `lib/todolint.js:26-27` ABSOLUTE／UP 只看 token 開頭 — did not hold（確認者：違反程式自己的規則，不違反設計）：`npx vitest run --config=C:/x.mjs …` 會通過。新增風險有限，因為 `node scripts/<任何>.js` 本來就能跑 agent 自寫的程式。
- 對抗者另兩列被確認者駁回：白名單放行任何 `node scripts/*.js`（設計 36 行就是這樣）、`accept:` 只是 sha256（設計 39 行選的）。
- 帳本：A 到 D 組 complete；E、F、G 組因 task-check.json 沒有基準記不進去（刪除排在收工清單）。`ledger.js ranges` 在索引計畫上回 `none yet`，範圍在各組計畫裡，所以這一輪沒有送逐任務 verifier；證據以上面的變異、快測試和對抗者為主。
- Pane 詳情顯示 `## 驗收` — 未驗證：build 的 render 審查回 `fix`（標籤仍是「完成條件：」，由 TODO pane-39 追蹤，fixture 沒畫驗收項）；`mockup-match.js --pair pane-todo` 無法跑，沒有 mockup render.html 也沒有 survey.md（ENOENT，不能算通過）。沒有派 render reviewer：沒有 mockup 與 render.json 的對照頁可給它。
- 沒做：`suite.js --fast` 的紀錄（見上，改用 npm run test:fast 直接跑）；逐任務 verifier；變異未涵蓋 hooks/pane-survey.ts、scripts/station.js、scripts/todo-check.js、skills/。
- docs: `docs/90-agent/` 的 `registry.md:873`、`lib/todo.js:36`、`scripts/todo-check.js:283` 仍有「完成條件」字樣（build 已列為舊說法的後備，hooks/pane-survey.ts:183 也留著）；`docs-check` 回 148 條縮排問題，build 說其中 126 條是舊的、這次修了 2 條，我沒有和基底逐條比對。
- fixed here: none（沒有只在 docs/ 的錯頁，沒寫 commit 檔）。
- adversary: 六個存活變異與 `--transcript` 繞過 → build（加邊界測試、rewrite `--from` 測試、sidechain／工具名測試、標題精確比對；`--transcript` 要改成只在沒有 `--session` 時才收，或驗證它屬於該 session）。

reads:
.fankeel/build/task-20261128T145612/scratch/verify-evidence.md — 證據表與六個存活變異
.fankeel/build/task-20261128T145612/scratch/mut/results/b4.txt — 最後一批變異的結果行
lib/todolint.js — :183、:43、:26-27 要補的地方
lib/todo.js — :712、:845、:848、:895 要補的地方
scripts/todo.js — :359 rewrite 的 --from
docs/90-agent/plans/2026-11-28-todo-acceptance-design.md — §7 證明清單、55 行 transcript 規則

```json gate
{
  "plain": {
    "done": "我對 lib/todolint.js 與 lib/todo.js 的檢查做了 77 次單行變異，跑了快測試、對抗者和確認者。",
    "result": "71 次變異被測試殺掉、6 次活下來；快測試 8426 過 3 失敗，三個都不是這次造成。",
    "decide": "是回 build 補六個沒有測試的邊界和 --transcript 繞過，還是接受缺口直接進 audit。",
    "risk": "Pane 詳情有沒有顯示驗收沒驗到（沒有 mockup）；E、F、G 組的 complete 沒記；變異只涵蓋 lint 與 close，沒涵蓋 pane、station、skills。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : TODO 三段驗收，驗證有六個存活變異和一個 --transcript 繞過，要往哪走？",
      "options": [
        {"label": "Go to Audit", "description": "照現況進 audit：六個沒有測試的邊界與 --transcript 繞過帶著走，audit 會看到它們，但之後不容易再回頭補。"},
        {"label": "Back to Build (Recommended)", "description": "退回 build 補六個邊界測試並收緊 --transcript，因為 done 的擋人規則靠這些測試才算真的擋住。"},
        {"label": "暫停", "description": "先停在 verify，你看完報告再決定；不會動任何檔案。"}
      ]
    }
  ],
  "next": "Verify 發現六個存活變異與 --transcript 繞過，建議退回 build 補測試"
}
```
