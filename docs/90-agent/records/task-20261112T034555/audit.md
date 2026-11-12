# Station v2 審查報告

結論：這條分支沒有新增會讓文件變假的內容，但 verify 帶進來的兩項缺口目前沒有任何文件或 TODO 記著。我沒有修它們，也沒有開條目（audit 不能寫 TODO，要等你決定）。docs-check 的 17 條失效引用與 station v2 無關，全是分支之前就有的。

兩項已知缺口的紀錄狀況（我用 grep 查了 docs/90-agent/todo 與兩份 plan）：

- 首頁等待卡時間顯示「—」：沒有任何文件或 TODO 記載。station-ui/src/lib/model.js:80-93 的邏輯本身看起來正確（`gateAt` 是數字就算出 `waitedLabel`），只有 `ms < 0` 時 `waitedLabel` 回 null（model.js:49）。我的假設是 render 時頁面時鐘早於 fixture 寫入的 `gateAt`（tests/fixtures/focus-station.js:133-136 用 `Date.now() - 60e3`），尚未驗證，所以原因仍未查出。
- 沒有 412 寬的閘門抽屜實拍：沒有任何文件或 TODO 記載。.fankeel/render.json:44 的 v2-m-home 是 412 寬，但只拍首頁，沒有開閘門的 cell，所以 Vaul 底部抽屜從未實拍。
- 唯一與 station v2 相關的 TODO 是 docs/90-agent/todo/station-95.md（/v2 沒有陳舊程式碼偵測），與以上兩項無關。

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
17 references that no longer resolve (其餘為「無引文可核對」的提示，共約 70 條):
  gone: docs/90-agent/todo/design-7.md:20, design-8.md:20, render-3.md:20, render-4.md:20, render-gate.md:56 -> .fankeel/build/task-20261104T042157/research-browser.md 與 research-dynamic.md  [todo]
  moved: docs/90-agent/reference/collisions.md:182,200,203,204 -> hooks/guard.js:324,321,125,133 不含原引文
  moved: docs/90-agent/reference/subagents.md:58,88 -> hooks/guard.js:133,240 不含原引文
  moved: docs/90-agent/todo/model-3.md:12 -> lib/stages.js:773 不含 `model`
```

```
$ node F:/ymlab/fankeel-dist/scripts/residue.js
1 spent agent branch has no worktree: worktree-agent-af8f2e450fab7f438
ignored: station-ui/node_modules/ 216.5M, .fankeel/build/ 25.3M, .fankeel/map.md 11.9K
scratch roots: .fankeel/build/ (8), .fankeel/build/task-*/scratch/ (1)
empty dirs: .fankeel/build/2026-10-09-build-verify-ab, station-ui/node_modules/.vite-temp
```

```
knip --dependencies : 未安裝（npx 要求下載 knip@6.45.1，未下載）
deptry : 未安裝（command not found）
```

```
node F:/ymlab/fankeel-dist/scripts/survey.js --miss --session 4dcf0067-...
fankeel survey: no task for session 4dcf0067-f887-43ba-ba50-6de765ac16ef under F:\ymlab\fankeel\.fankeel\worktrees\48f63efa
```
（worktree 內讀不到 registry，沒有 `survey-miss:` 數字，不是 0。）

docs-audit.js、pair 讀者、三位 code-half reviewer、對抗審查、memory-check、input-check：這次沒有跑，因為本輪只做到範圍內的掃描與查證，不能當作「乾淨」。

- 缺口：首頁等待卡時間（上述）無紀錄，原因未證實。
- 缺口：412 寬閘門抽屜無實拍，無紀錄。
- docs/90-agent/reference/collisions.md:182-204 × hooks/guard.js：引文已跑位，程式碼是準的，頁面該改；與本分支無關。
- 殘留：分支 worktree-agent-af8f2e450fab7f438 已併入且無 worktree，可 `git branch -D`，等你點頭。

adversary: 未跑
pairs disagree: 未跑
prompt lens: none（未讀）
routed: 無。兩項缺口尚無 TODO 條目，等你決定要開條目還是進 land 前先修
clean: station-95.md 與兩份 station-v2 plan 讀過，沒有與程式碼矛盾；本分支的 docs-check 失效引用沒有一條提到 station 或 v2

reads:
station-ui/src/lib/model.js — waited 為 null 的路徑（49、80-93 行）
station-ui/src/App.tsx — now 取自 state.readAt（55 行），查時鐘假設
tests/fixtures/focus-station.js — gateAt 寫入（133-136 行）
.fankeel/render.json — 補 412 寬閘門抽屜 cell（44 行附近）
docs/90-agent/todo/station-95.md — 唯一的 station v2 後續條目

```json gate
{"plain":{"done":"跑了 docs-check、residue、survey --miss，並查了兩項已知缺口有沒有被記下。","result":"兩項缺口都沒有任何文件或 TODO 記載，等待時間為「—」的原因仍未證實；docs-check 的 17 條失效引用是分支之前就有，與 station v2 無關。","decide":"要不要先為兩項缺口開 TODO 條目，再進 land。","risk":"docs-audit、pair 讀者、對抗審查、knip 與 deptry 這次都沒跑；survey --miss 在 worktree 內讀不到 registry；兩項缺口上線後仍在。"},"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : Station v2 兩項缺口都沒有紀錄，要先開 TODO 再 land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"直接進 land；兩項缺口不會有 TODO 記錄，之後可能被遺忘，風險是首頁看不到等了多久、手機抽屜沒有實拍。"},{"label":"Stay in Audit","description":"留在 audit，由我為兩項缺口各開一個 TODO 條目（含完成條件），再回來問一次；不改任何程式碼。"},{"label":"Back to Build","description":"退回 build 查出 waited 為何是 null 並補 412 寬閘門抽屜的 render cell，修完重跑 verify。"},{"label":"暫停","description":"先停在這裡，之後再回來。"}]}],"next":"audit 完成，兩項缺口無紀錄，等你決定先開 TODO 或進 land"}
```
