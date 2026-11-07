---
status: design-intent
last_verified: 2026-11-07
---

# away 第二次離開保留原 leavingAt Implementation Plan

**Goal:** `leave()` 發現 `leavingAt` 已存在時保留原時間、只更新預答，讓 band 與手機的「離開中 N 分」連續累計。
**Architecture:** 只改 `lib/registry.js` 的 `leave()` 一處：`away` 指令（`scripts/task.js` 的 `cmdAway`）與離開題第三個答案（`hooks/resume.js`）都呼叫它，所以一處改動涵蓋兩條路徑。`clearAway` 照舊在使用者回來打字時清掉 `leavingAt`，之後再說離開就是新的一次。決定頁補一句，`tests/away-leave.test.js` 鎖住。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，沒有 dependencies。
**Spec:** `../records/task-20261107T032623/survey.md`

使用者 2026-11-07 在 survey gate 裁定：保留原時間。

## Global Constraints

來源：`node F:/ymlab/fankeel-dist/scripts/map.js`（產出 `.fankeel/map.md`，1787 份 markdown）、`CONTRIBUTING.md`、`package.json`。本 repo 沒有 `CLAUDE.md` 與 `AGENTS.md`（`CONTRIBUTING.md` 開頭明說）。

- `package.json`：`"version": "0.177.0"`，`"engines": {"node": ">=22.13"}`，沒有 `dependencies` 欄位，不得新增。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`npm test`）；`npm run test:fast` 在其上加 `--test-skip-pattern=@slow`。implementer 只跑自己的測試檔。
- `CONTRIBUTING.md` Scope：`lib/*.js` 是純函式、直接測試，`lib/` 不得 require `scripts/` 或 `hooks/`；每個 hook 任何路徑都 exit `0`。
- `CONTRIBUTING.md` Tests：`node --test`；每個 exported name 要有 importer；新檔案要先 `git add` 才被 `tests/source.test.js` 看到（本計畫不新增檔案）。
- `CONTRIBUTING.md` Documentation：新增或改名頁面要同次改動補 `docs/README.md` 索引列（本計畫只改既有決定頁，不新增）。
- `CONTRIBUTING.md` TODO entries：一條一檔，`state` 說還缺什麼；用 `scripts/todo.js` 結案。
- `CONTRIBUTING.md` Version numbers：只用 `scripts/version.js` 動版號，不手改。
- `.fankeel/map.md` filing：`docs/03-decisions` 是 decision，`docs/90-agent/plans` 是 plan，`docs/90-agent/todo` 是 todo。
- `lib/registry.js` 共 1258 行，低於 `READ_CAP` 1500；`Modify:` 仍寫 `path:a-b` 範圍。

## Risks

- 保留原時間後 `preanswer.at` 與 `leavingAt` 不再相等 — Task 1 — 先 `grep -rn "preanswer.at"` 確認：目前 `lib/`、`hooks/`、`scripts/`、`assets/` 沒有任何讀者；只有 `tests/away-leave.test.js` 第一個 leave 測試斷言相等，且那是第一次離開（leavingAt 尚未存在），保留規則不改它。
- `setLeaving()`（離開題第二個答案「要離開，繼續做」，`lib/registry.js:726-731`）同樣無條件重寫 `leavingAt` — Task 1 — 裁定與 TODO 只點名 `leave()` 的兩條路徑；本計畫不動 `setLeaving`，在最終回報註明，不順手擴大。
- `leavingAt` 殘留在已不在離開狀態的紀錄上，保留規則會把舊時間當成這次的開始 — Task 1 — 殘留只會在 `clearAway` 沒跑到時出現；`clearAway` 由使用者下一句真話觸發（`hooks/inject.js`），測試鎖住 clearAway 之後再 leave 得到新時間。
- 紀錄裡 `leavingAt` 不是有限數字（損壞） — Task 1 — 用 `Number.isFinite` 判斷，否則視為沒有，寫新時間。

## Task 1: leave() 保留既有 leavingAt

**Files:**
- Modify: `lib/registry.js:802-813` — `leave()` 看到有限的 `leavingAt` 就不覆寫，只換 `preanswer`
- Modify: `docs/03-decisions/2026-11-05-away-entrance.md` — `## 決定` 補一句第二次離開怎麼算，並把頁首 `last_verified` 改成 2026-11-07
- Modify: `docs/90-agent/todo/away-3.md` — `todo.js done` 結案（Step 7）
- Test: `tests/away-leave.test.js`

**Interfaces:**
- Consumes: `update(projectRoot, sessionId, fn)`、`PREANSWER_STOPS`（同檔，`lib/registry.js`）
- Produces: `leave(projectRoot, sessionId, answers) → boolean` 簽名不變；行為：`data.leavingAt` 為有限數字時保留，`data.preanswer = { answers, stops, at: Date.now() }` 照寫；`cmdAway` 與 `hooks/resume.js` 不改

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 寫失敗的測試。** 在 `tests/away-leave.test.js` 的 `'leave writes leavingAt and the pre-answers in one update, stamped alike'` 測試之後，加入下面三個測試。

In `tests/away-leave.test.js`, after the `'leave writes leavingAt and the pre-answers in one update, stamped alike'` test, add:

```js
test('a second leave keeps the first leavingAt and only replaces the pre-answers', () => {
  const first = Date.now() - 20 * 60e3;
  const root = project({ leavingAt: first, preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: first } });
  const some = { land: '暫停' };
  assert.equal(registry.leave(root, SID, some), true);
  const data = read(root);
  assert.equal(data.leavingAt, first, 'the band and the phone keep counting from the first leaving');
  assert.deepEqual(data.preanswer.answers, some);
  assert.deepEqual(data.preanswer.stops, ['push', 'delete', 'merge', 'launch']);
  assert.ok(data.preanswer.at > first, 'the pre-answers are stamped now');
});

test('a leavingAt that is not a finite number is replaced', () => {
  const root = project({ leavingAt: 'soon' });
  assert.equal(registry.leave(root, SID, ALL), true);
  assert.ok(Number.isFinite(read(root).leavingAt));
});

test('after clearAway the next leave is a new leaving with a new leavingAt', () => {
  const old = Date.now() - 60 * 60e3;
  const root = project({ leavingAt: old });
  assert.equal(registry.clearAway(root, SID), true);
  assert.equal(registry.leave(root, SID, ALL), true);
  assert.ok(read(root).leavingAt > old);
});
```

- [ ] **Step 2: 跑測試，確認第一個失敗。**

```sh
node --test --test-force-exit tests/away-leave.test.js
```

預期：`a second leave keeps the first leavingAt…` 失敗（`leavingAt` 被改成現在），另外兩個通過。

- [ ] **Step 3: 改 `leave()`。** In `lib/registry.js`, replace the body of `leave()` at lines 802-813 with:

```js
// The one entrance for a user who is leaving. leavingAt and this task's
// pre-answers land in one write, so no reader sees a session marked leaving
// with no answers yet. Only on an active entry; `update` writes nothing else.
// A leavingAt already there is kept (docs/03-decisions/2026-11-05-away-entrance.md):
// saying "leaving" again before coming back is the same absence, so the band
// and the phone keep counting minutes from the first one; only the
// pre-answers are replaced. clearAway is what makes the next leave a new one.
function leave(projectRoot, sessionId, answers) {
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const at = Date.now();
        if (!Number.isFinite(data.leavingAt)) data.leavingAt = at;
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at };
        return true;
    });
}
```

- [ ] **Step 4: 跑測試，確認全過。**

```sh
node --test --test-force-exit tests/away-leave.test.js
```

預期：全部通過，包含既有的 `stamped alike`（第一次離開 `preanswer.at === leavingAt`）。

- [ ] **Step 5: 決定頁補一句。** In `docs/03-decisions/2026-11-05-away-entrance.md`, in the `## 決定` list, directly after the bullet that begins `` - `node scripts/task.js away`` , add this bullet:

```md
- 第二次說要離開：`leave` 看到 `leavingAt` 已存在就保留原時間，只換預答，所以使用者沒回來、在 station 或手機上又按一次離開時，band 與手機的「離開中 N 分」從第一次起連續累計；使用者回來打一句話（`clearAway` 清掉 `leavingAt`）之後再說離開，才是新的一次、從頭算（11-07 裁定，`tests/away-leave.test.js` 鎖住）。
```

並把頁首 `last_verified: 2026-11-05` 改成 `last_verified: 2026-11-07`。

- [ ] **Step 6: 跑相關測試，提交。**

```sh
node --test --test-force-exit tests/away-leave.test.js tests/mobile.test.js
git add lib/registry.js tests/away-leave.test.js docs/03-decisions/2026-11-05-away-entrance.md
git commit -m "fix: a second leave keeps the first leavingAt"
```

- [ ] **Step 7: 結案 TODO。** 先看用法，再結案（`<sha>` 是 Step 6 的 commit）：

```sh
node F:/ymlab/fankeel-dist/scripts/todo.js
node F:/ymlab/fankeel-dist/scripts/todo.js done away-3 --sha <sha> --disposition done
```

## Coverage

| promise | task |
|---|---|
| Needs a decision away-3：`leave()` 看到 `leavingAt` 已存在時保留原時間只更新預答 | Task 1 |
| `away` 指令與離開題第三個答案兩條路徑都照裁定走 | Task 1（兩者都呼叫 `leave()`，一處改動涵蓋；`cmdAway` 與 `hooks/resume.js` 不改） |
| 決定頁 `docs/03-decisions/2026-11-05-away-entrance.md` 補一句第二次離開怎麼算 | Task 1 |
| `tests/away-leave.test.js` 鎖住那一句 | Task 1 |
| band 與手機的分鐘數跟著那一句走（`lib/mobile.js`、`lib/station.js` 讀 `leavingAt`，不需改） | Task 1 |
