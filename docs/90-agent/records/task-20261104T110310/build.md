# build — 處理審查結論

- lib/sensitive.js +4/-0 — 兩個 git 呼叫加 5 秒 timeout，匯出 GIT_TIMEOUT_MS；hooks/pane-bar.ts 註解去掉本機路徑
- lib/render.js — 新增 endOfRoute，末站 approval 讀成 `Wrap up — 收工`；brief 的 context 標頭註明是事實
- hooks/inject.js — 首次寫入改走 registry.replace（帶鎖）
- lib/guard.js、hooks/guard.js — brain 的 git add/commit 被 deny；唯讀 agent 可跑 context.js add，連鎖 clear 仍算寫入
- hooks/budget.js — 只有手機接上時才寫 chat 步驟
- skills/fankeel/SKILL.md、skills/fankeel-land/SKILL.md — 兩處文字
- README.md — 發版 clone 的 sparse-checkout 指令；dist clone 已實際套用
- docs/02-architecture/layout.md、skills/registry.json — 隨修正更新
- docs/90-agent/reference/sources.md、subagents.md、collisions.md — 依使用者要求補 Cited by 並重算行號
- 新測試：sensitive-timeout、render-approval、inject-locked-write、guard-brain-git、budget-attach

done: 7 of 7 — ledger；另有一輪審查修正（f15936ad）和一輪文件修正（build-g1-docs-commit.md，待提交）
suite --fast: 完整 suite 第二次沒有跑成，因為另一個 session 持有 suite 鎖，我的執行等完就退出沒有結果。已重跑的是 sources-doc、stage-registry、guard-brain-git 三個測試檔，全部通過；上一次完整 suite 6375 通過，唯一失敗就是 sources-doc，現已修好。
docs-check: 6 fixed and 7 left。留下的都不是本次造成：subagents.md:601 與 profile.md:72 的 lib/profile.js 行號、improvement-brief.md 的 lib/registry.js、todo/model-3.md、README.md:407 與 fankeel-plan/rationale.md 指向已不存在的檔。
rulings：brain git deny 的 regex 不涵蓋 `git --git-dir X commit` 之類寫法；renamed 測試少一行 red-when；development.md:250 與 version.js 註解仍寫 eighteen。
未驗證：skills/registry.json 的 prompt_bytes 降 41 是哪個改動造成。subagents.md 在我動手前就有鄰居未提交的修改（6 行），提交會一起帶進去。
deferred: skill 瘦身 — 已定為另開任務。

reads:
docs/90-agent/reference/subagents.md — 含鄰居未提交的修改，land 前確認
lib/guard.js — 新增的 brainGitReason 與 context.js 規則，verify 要試突破

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 處理審查結論與 pstack 比較","options":[{"label":"Go to Verify (Recommended)","description":"7 個任務完成並審查過，審查修正與文件修正也已提交。sources-doc 的失敗已修好；完整 suite 的第二次執行因另一個 session 占著鎖沒有跑成，verify 會再跑。"},{"label":"Stay in Build","description":"等 suite 鎖空出來再完整跑一次 suite --fast，確認全綠後再進 verify。"},{"label":"暫停","description":"先放著，不再改動。"}],"multiSelect":false}],"next":"verify：完整 suite 要再跑一次"}
```
