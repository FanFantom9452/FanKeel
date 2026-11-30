# Design — 交棒時 stop 與 gate 判斷一致，worktree 裡 suite.js 找得到 session

## Situation

- 誰會用：使用者本人。他交棒後離開，或回來看一眼、問一句話，任務照交棒跑完；他也會在 worktree 裡讓 stage agent 跑 suite.js。
- user story 1：交棒後我說過話，任務被 gate 以暫停作答（例如第二次 Back to），這一輪就安靜結束，不會再被 Stop hook 催「做下一步」。
  - 驗收：tests/stop-handover-spoke.test.js — 交棒後 spokeAt 晚於 handoverAt、registry 有一筆未看過的 stuck 的 session，Stop hook 放行，不印 `nothing in the background will wake this session`。
- user story 2：交棒後我說過話但任務還沒走完，Stop hook 照交棒的規則催（`交棒中，路線還沒走完`），跟 gate 照交棒規則擋問題一致。
- user story 3：stage agent 在 `.fankeel/worktrees/<id8>` 裡跑 `suite.js --session <id>`，不用加 `--root` 就找得到 session。
  - 驗收：tests/suite-worktree-root.test.js — 在有 `.fankeel/sessions` 的根底下的子目錄跑 `suite.js --session <id> --check`，不印 `no active entry`。
- 規模：一個使用者、一台機器；交棒的 session 每天數個。
- 不做：「說過話就解除交棒」。現行規則（hooks/gate.js:292-295 註解、tests/gate-handover.test.js）是只有新任務或 `task.js down` 解除；這次讓 stop 跟上，不改 gate。也不做：build 中途提問讓 build.md 被判已問過（hooks/gate.js:419 `gateOpen` 對每題都蓋 `gateAsked`），另開 TODO。

## Approach

Stop hook 的交棒判斷改用 gate 用的同一個 `awayInForce`，拿掉「說過話就不算交棒」那一層；suite.js 與 rejected.js 沒給 `--root` 時改用 `registry.rootFor` 往上找。

| file | change | dispatch |
|---|---|---|
| lib/stop.js | `inHandover` 不再看 `spokeAt`：handoff 以外，`awayInForce` 成立就是交棒中；刪掉 `awaySince`（只有 :132 用）；改 :123-125 註解 | implementer, sonnet |
| tests/stop.test.js | :97-100、:105-109 改成說過話仍是 true；:130-133 改成期待交棒文字；:204-207 改成 fireStop 會擋、nudge 有值 | implementer, sonnet |
| hooks/inject.js | :415 註解改寫：stop 不再讀 spokeAt | implementer, sonnet |
| docs/02-architecture/pipeline.md | :288「In a handover (the user has not spoken since)」改成只看交棒，說過話不解除 | implementer, sonnet |
| tests/stop-handover-spoke.test.js（新檔） | 交棒後說過話＋**在 spokeAt 之後才寫**的未看過 stuck（hooks/inject.js 說話時會把舊 stuck 標成已看）→ 放行；交棒後說過話、沒有 stuck、沒有背景工作 → 印交棒文字，不印 `nothing in the background` | implementer, sonnet |
| scripts/suite.js | :746 `registry.resolveRoot(values.root \|\| undefined)` 改成沒給 `--root` 時用 `registry.rootFor({ cwd: process.cwd(), session: values.session })`，同 :587，讓 roots.json 的退路也能用 | implementer, sonnet |
| scripts/rejected.js | :186 同樣的改法 | implementer, sonnet |
| tests/suite-worktree-root.test.js（新檔） | 在根的子目錄跑 `suite.js --session <id> --check`，找得到 entry；測試不設 CLAUDE_PROJECT_DIR（launchRoot 會先用它） | implementer, sonnet |
| docs/90-agent/todo/（新檔，todo.js new） | 中途提問讓 build.md 被判已問過：hooks/gate.js:419、lib/registry.js:780-789、scripts/await.js:464-472 | todo-writer |

costliest: lib/stop.js 那一行。少了它，交棒後只要說過一句話，暫停之後還是會被催一輪空轉。
proves it done: tests/stop-handover-spoke.test.js 與 tests/suite-worktree-root.test.js，現在都會紅。
against the map: .fankeel/map.md 沒有提到 stop 與 gate 的交棒判斷，也沒有 suite.js 的根，沒有衝突。
unverified: rejected.js 在 worktree 裡是否真的失敗沒實跑；拿掉 spokeAt 後，交棒中使用者問一句、回答完那一輪會被催一次（NUDGE_LIMIT 次後放行），這是刻意的。
spec: in chat (bounded) — this file is the handoff
mockup: none — 這次不改任何畫面

## Design review

1. tests/stop.test.js 四處釘住「說過話就不算交棒」→ fixed（逐處改寫，列進表）
2. docs/02-architecture/pipeline.md:288、lib/stop.js:123-125、hooks/inject.js:415 會過時 → fixed（列進表）
3. `awaySince` 會變成沒人用 → fixed（直接刪）
4. 說話時 inject.js 會把 stuck 標成已看，測試若先寫 stuck 就證明不了 → fixed（stuck 寫在 spokeAt 之後）
5. rootFor 在 worktree 裡找不找得到 → 確認沒問題（sessions/ 不進 git，往上找到 main checkout）；測試不設 CLAUDE_PROJECT_DIR，傳 session → fixed
6. 另有 15 支腳本用 resolveRoot(undefined) → 不改：map.js、docs-check.js 這類在 worktree 裡本來就該對 worktree 動作，改共用的 resolveRoot 會讓它們跑去讀 main；這次只修讀 session 的 suite.js 與 rejected.js → declined

- design-review: 6 items, 5 fixed, 1 declined

## Rules the build follows

- 交棒只由新任務或 `task.js down` 解除；stop 與 gate 都讀 `awayInForce`。
- `spokeAt` 仍由 hooks/inject.js 寫，gate 仍用它換掉拒絕訊息的開頭（spokeSinceHandover），只是不再改變 stop 的判斷。
- handoff（`task.js next --handoff`）照舊優先，回 handedOffText。
- tests/gate-handover.test.js 與既有 stop 的測試照樣全過；若有測試釘住「說過話就不算交棒」，改測試並在 commit 說明。
- suite.js 給了 `--root` 時行為不變。

```json gate
{
  "plain": {
    "done": "我寫好了設計，派一個審查者看過，它找出 6 個漏洞，5 個補進設計，1 個我決定不改。",
    "result": "交棒後你說過話仍算交棒中，Stop hook 改用跟 gate 同一個判斷；suite.js 和 rejected.js 在 worktree 裡會往上找到 session。",
    "decide": "你要決定是否照這個設計做，以及要交棒讓它自己跑完，還是每站都問你。",
    "risk": "因為拿掉了說過話的例外，所以交棒中你問一句話、我回答完那一輪會被催做下一步一次；另外 15 支腳本有同樣寫法但這次不改。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 交棒時 stop 與 gate 判斷一致＋worktree 裡 suite.js 找 session，照這個設計做嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照這個設計做：stop 改用 gate 的交棒判斷，suite.js、rejected.js 往上找 session。之後每站自動走推薦。不刪任何檔。"},
        {"label": "Go to Build — 每站照問", "description": "照同一個設計做，但 verify 和 land 的 gate 都停下來問你。"},
        {"label": "Stay in Design", "description": "留在設計：要改成說過話就解除交棒，或把另外 15 支腳本也一起修，就選這個並說明。"},
        {"label": "暫停 Design", "description": "任務停在設計，下次從這份設計接著做 build。"}
      ]
    }
  ],
  "next": "build：lib/stop.js、tests/stop.test.js、suite.js、rejected.js、兩個新測試、pipeline.md、另開中途提問 TODO"
}
```
