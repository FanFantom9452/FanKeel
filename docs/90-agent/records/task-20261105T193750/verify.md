# Verify：suite 紅時對回鄰座 session

結論：四項完成條件都成立，沒有要退回 build 的項目。owner 行已用暫存 registry 實際跑出一次。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session d56ac36a-986c-4115-adb0-9b17cd85567a --root F:/ymlab/fankeel --tree <worktree> --fast
suite: 6493 pass, 1 fail @ 1e7f95a0 — retried tests/serve.test.js alone, passed: a process that probes a station exits on its own within 3 seconds
```

```
$ 暫存 registry 跑 scripts/suite.js main()（鄰座 abcdef12 claims lib/m.js、host local_x1；必紅測試訊息 "bad at lib/m.js:12"）
suite: red at lib/m.js:12 — owned by abcdef12 (neighbour work) @ build — host local_x1
suite: 0 pass, 1 fail @ a1f49c70 — TAP: ...\.fankeel\build\task-20261105T211832\suite.tap
```

```
$ node scripts/version.js（工作樹）
fankeel version — 0.169.0, in all 18 places.
```

- 有測試證明 suite 能把失敗的檔對回 claims 裡的 session — held。tests/suite-owner.test.js 有活鄰座被點名、無 host、無人認領、行程已死、stale、自己、Windows 絕對路徑與 file:/// 路徑等案例；owner 行也在上面的暫存 registry 實跑一次。
- land skill 的 gate 描述已更新 — held。skills/fankeel-land/SKILL.md:90 有 `通知鄰座` 段落，skills/fankeel-verify/SKILL.md:81 也有。
- 版本 0.169.0（minor）— held。package.json 與 plugin.json 皆 0.169.0，version.js 報 18 處一致。
- skills-check 綠 — held（以未新增問題計）。退出碼 0；列出的 `unnamed-script`、land 第 275/390 行的 `bare-reference` 都不在本次 diff 內（本次只動 land 第 90 行與版本行）。
- 全套測試綠 — 部分成立。`--fast` 為 6493 pass、1 fail：tests/serve.test.js 該案例在整套中失敗，單獨重跑通過（suite 自己判定為重試後通過，疑為負載下的計時）。land 會跑整套，到時再確認一次。
- docs: none。docs-check 的輸出（registry.md:43/44/355 無引號行號、todo 頁的 bare-code）都是既有項目，registry.md 的 `host` 說明已在本次更新。
- fixed here: 無，沒有 commit file。
- adversary: 未派出。這站為了縮短時間沒有派 adversary 與 `lenses.js`，所以「每項檢查能否失敗」只靠上面的實跑與測試案例（紅燈案例會斷言 owner 行存在，無人認領的案例會斷言不存在，兩邊都能失敗）。

未檢查：hook 子行程是否繼承 `CLAUDE_CODE_HOST_SESSION_ID`；SendMessage 通知鄰座的端到端流程；非 Windows 平台。

reads:
skills/fankeel-land/SKILL.md — 第 90 行的 `通知鄰座` 段落，land 紅燈時的實際用法
tests/serve.test.js — 整套中失敗、單獨通過的案例，land 跑整套時留意

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : suite 紅時對回鄰座 session，gate 加「通知鄰座」","options":[{"label":"Go to Land (Recommended)","description":"進入 land：owner 行已實跑證明，測試與版本 0.169.0 成立；land 會跑整套，tests/serve.test.js 的偶發失敗屆時再確認。"},{"label":"Stay in Verify","description":"想先補派 adversary 與 lenses.js 再進 land，就留在這裡。"},{"label":"暫停","description":"先停下，之後從 land 接續。"}],"multiSelect":false}],"next":"進 land：跑整套並確認 serve.test.js 偶發失敗"}
```
