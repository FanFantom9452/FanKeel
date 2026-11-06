# Verify：主控注入瘦身（機器輪走精簡版）

結論：快速測試套件全綠，機器輪分流的實作與計畫相符；兩處「每個 prompt 都注入完整區塊」的敘述已不成立並在此修正。計畫最大的風險——真實 hand-back 的 `UserPromptSubmit` `payload.prompt` 是否帶 `<agent-message` 或 `[Subagent hand-back]`——無法在此即時驗證，記為 unverified-live。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 07ee6544-29d7-436c-8d57-ba157f81a937 --fast
suite: 6634 pass, 0 fail @ daf3bfc9
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
long-sentence: docs/03-decisions/2026-11-06-await-handback.md:10 ... ; bare-code: docs/90-agent/todo/judge-6.md:18, notify-2.md:18 ; moved: todo/brain-2.md:19 lib/render.js:796 does not hold `BRIEF_MAX`
```

- 快速套件通過 — held（但跑在本階段修正文字之前；之後改了 skills/fankeel/SKILL.md 與 registry.md 各一句，未重跑，land 會跑完整套件）。
- 機器輪分流：hooks/inject.js:314-325 經 `context.machineState` 判斷，讀取失敗或 `renderMachine` 回 null 都退回完整區塊 — held（對照計畫）。
- `renderMachine` 回 null 的 hook 層退回測試 — did not hold：tests/inject-machine.test.js 五個測試都沒有強制 null（tests/render-machine.test.js:47-49 只測 render 層）。hooks/inject.js:324 的退回路徑在 hook 層無測試。為次要缺口，建議之後補，不擋 land。
- 真實 payload 是否帶 peer 標記 — unverified-live。已安裝的外掛是舊版（F:/ymlab/fankeel-dist），無法觀察新 hook 收到的 payload。間接證據：38b2fdf8… 的 transcript 有 58 行含 `<agent-message`，其中 `attachment.type = queued_command` 的 `prompt` 欄位與 message `content` 都以 `<agent-message from=... [Subagent hand-back]` 開頭，且 lib/context.js:225 的 `peer` 正規式即以此為準。這支持但不證明 hook payload 相同。
- docs：skills/fankeel/SKILL.md:504 與 docs/90-agent/reference/registry.md:778 原寫「task、notes、他座、規則 before every prompt」，機器輪只剩規則與 shape，已不成立。skills/fankeel/SKILL.md:132 與 lib/render.js:3、:9 仍成立（規則與 shape 機器輪照樣注入；只有 task／notes／他座省略），未改。.fankeel/map.md:52 留給 land。
- fixed here：registry.md:777-780、skills/fankeel/SKILL.md:503-506，由 fankeel-fixer（sonnet）改；docs-check 重跑後無新增與此相關的項目（其餘為既有的 decision／todo 頁面問題）。注意 verify 規則本將 skills/ 歸 build，這裡依控制器的指示一併修了，只改一句、無程式碼。
- adversary（fankeel-reviewer 一個）：推翻「套件跑在最終樹上」（修正文字在套件之後，已如上註明）；證實 hook 層 null 退回無測試（如上）。→ 兩者皆非阻擋，不退 build。

reads:
hooks/inject.js — 308-325 行機器輪分流與退回
tests/inject-machine.test.js — 補 renderMachine 回 null 的 hook 層測試時開
lib/context.js — 225 行 peer 正規式

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 主控注入瘦身（機器輪精簡版）","options":[{"label":"Go to Land (Recommended)","description":"快速套件 6634 通過；兩處過時敘述已修；payload 是否帶 peer 標記仍是 unverified-live，land 後以新版外掛實測。"},{"label":"Stay in Verify","description":"先重跑快速套件確認修正文字後仍全綠，再決定。"},{"label":"Back to Build","description":"先補 renderMachine 回 null 的 hook 層測試（hooks/inject.js:324 退回路徑）再回來。"},{"label":"暫停","description":"停在 verify，不進 land。"}]}],"next":"Go to Land：commit verify-commit.md 後 land；land 跑完整套件並更新 map.md:52"}
```
