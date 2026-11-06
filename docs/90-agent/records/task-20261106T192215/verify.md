# Verify — git workflow 判決落實

結論：fk/ 分支略過 `unbumped` 的程式改動成立，但 land skill 與 development.md 對「worktree 合併後的順序」有三處不實，屬 skills/ 與流程文件，依規則送回 build，不在這裡修。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9d500d91-b78e-4ee0-922b-8addfc200be6 --fast
suite: 6829 pass, 4 fail @ f57f8f8c
$ node --test tests/suite-release.test.js
ℹ pass 6 / ℹ fail 0
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
7 references that no longer resolve（皆為本次未碰的舊頁）
```

四個失敗：`sources-doc`（未追蹤的判決頁引用 WORKFLOW-REVIEW-261009，卻不在 sources.md 的 Cited by，是判決文件本身的缺漏）；另三個是 station 的 200 ms 計時與 docs-health 測試（4221、4207、5423），與本次改動無關，且我沒有單獨重跑確認是否為負載造成的計時抖動。FANKEEL_BROWSER 未設定，render 類測試可能受影響。

- `unbumped` 在 `fk/<id8>` 回 null、有測試 — held（我重跑 6 pass；adversary 讀測試確認拿掉早退就會紅，我自己沒做 red-green 變異）
- worktree 設為 bounded、清理 — held（git status 乾淨，僅有判決頁等未追蹤檔）
- skill/文件的順序正確 — did not hold，見下
- docs: `skills/fankeel-land/SKILL.md` 約第 39-43 行寫「`task.js land` 也會因未 bump 而拒絕」，不實：`unbumped` 只被 `scripts/suite.js:198` 的 preflight 呼叫，`lib/suite.js` 的 `blocker()` 從不呼叫（已用 grep 核對）。
- docs: SKILL.md worktree 段要求「從主 checkout 跑 `suite.js`」，但 `scripts/suite.js:216,229` 要 `--session`，且 entry 有 worktree 時 `--tree` 被拒，所以實際仍在 worktree 跑、不會產生主樹紀錄；development.md 寫 `npm test`，不留紀錄，`land.js clean`（`scripts/land.js:78`）也不檢查。合併後在 main 上的那次 suite 因此沒有任何機制強制。
- docs: 兩份文件順序不同：SKILL.md 是 bump → task.js land → suite 重跑 → clean；development.md 是 bump → npm test → clean，`task.js land` 只順帶提及。且 `task.js land` 仍檢查 worktree 那份舊紀錄，看不到 main 上的 bump 與合併。
- fixed here: none（涉及 skills/ 與順序語意，須回 build）
- adversary: 三條（上述）→ build；測試本身與 `/^fk\/./` 正則無安全問題。我用一個 reviewer（agent 檔指定的模型）；沒有跑 mutator、render reviewer（無畫面）、verifier（無 ledger）。
- 未驗證：clean 之後 `task.js land` 被擋（`lib/suite.js:352` 的訊息存在，但沒實跑）。

reads:
- skills/fankeel-land/SKILL.md — 第 39-43 行與 worktree 段（約 378-392 行）要依上面三點改寫
- docs/01-guide/development.md — 第 270-282 行改成與 skill 同一順序
- scripts/suite.js — 第 216-232 行，決定主樹 suite 能否留紀錄
- lib/suite.js — 第 340-360 行 `blocker()`，確認 task.js land 檢查哪棵樹

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 評估更好的 git workflow 設計","options":[{"label":"Back to Build (Recommended)","description":"adversary 指出 land skill 與 development.md 有三處不實（task.js land 不檢查 unbumped、主樹 suite 留不了紀錄、兩份順序不一致），屬 skills/ 須回 build 修；另需補判決頁的 sources.md Cited by。"},{"label":"Stay in Verify","description":"留在這裡再補查，例如單獨重跑三個 station 計時測試，或實跑 clean 之後的 task.js land。"},{"label":"Go to Land","description":"不修直接進 land：程式改動成立，但文件順序有誤，且 suite 有 4 個失敗，不建議。"},{"label":"暫停","description":"先停在這裡，任務保留，之後再回來。"}],"multiSelect":false}],"next":"build：改寫 land skill 與 development.md 的 worktree 順序，補 sources.md Cited by"}
```
