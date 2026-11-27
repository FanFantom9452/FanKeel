---
status: design-intent
last_verified: 2026-11-28
---

# gate 連結注入每一站 Implementation Plan

**Goal:** 每一站（含受控站）的注入區塊都帶 `gate page:`／`phone:` 行，給 stage agent 的 brief 改說使用者只看連結，不看路徑與報告本文。
**Architecture:** `lib/render.js` 的 `render` 拿掉 `gateLinks` 前的 `!controlling(...)` 條件，所以 await 的 `pageLine` 不印時（group brain、workflow、fanout 交回），主控仍有注入的連結可印；`renderBrief` 的 `linked` 分支句改字，與 group A 的 `LINK_RULE`（`Print the \`gate page:\`/\`phone:\` lines, await's else the injected, or \`station 沒開\``）同一套說法。`gateLinks` 簽名與回傳不變。
**Tech Stack:** Node.js CommonJS，`node:test`，無新相依。
**Spec:** [2026-11-28-gate-report-design.md](2026-11-28-gate-report-design.md)
**Planned at:** 27f1c673b

## Global Constraints

- `lib/` 用 4 格縮排、單引號、`'use strict'`；`tests/render.test.js`、`tests/brief.test.js` 2 格縮排。
- 不加相依；測試用 `node:test` 與 `node:assert/strict`。
- 每個受控站的區塊在 `sizeAtReference` 下 `< 2400`（`tests/render.test.js:826`）；這個量法不傳 `serve`（`tests/gate-links.test.js:51`：「blockSizes renders this way, so the capped block does not move」），所以注入的連結不計入，本組不得改到沒有 `serve` 時的輸出。
- stage agent brief 不超過 `BRIEF_MAX`（10,000，`tests/brief.test.js:390`、`:583`）；新句比舊句長約 25 字。
- `gateLinks(serve, sessionId)`（`lib/render.js:299`）簽名、回傳與 `GATE_LINKS_RULE` 字面不動（index `## 共用介面`；`tests/gate-links.test.js:22-42` 釘它）。
- `controlling` 仍被 `lib/render.js:148`、`:1003` 使用，require 行不動。
- 實作者只跑本任務列出的測試指令，不跑全套。

## Risks

- `tests/gate-links.test.js:48-49` 斷言受控站「does not」帶 `gate page:` — Task 1 — Step 1 換掉 :44-52 那條測試，Step 4 照跑通過。
- 實際有 station 時受控站區塊多約 250 字（兩行網址加 `GATE_LINKS_RULE`），超過 2400 的量法上限——非受控站本來就這樣，cap 量的是無 `serve` 的區塊 — Task 1 — Step 4 的 `tests/render.test.js` 照過即可，不改 cap。
- 新的 brief 句讓 build brief 長約 25 字，build 是最靠近 `BRIEF_MAX` 的 — Task 1 — Step 4 跑 `tests/brief.test.js`；`:583` 紅時把新句的 `your report's text` 縮成 `the report`，不改 `BRIEF_MAX`。
- 主控同時收到 await 印的連結與注入的連結，可能印兩次 — Task 1 — 兩者網址相同；A 組規則「Print the `gate page:`/`phone:` lines, await's else the injected, or `station 沒開`」說 await 有印就印 await 的，沒印才印注入的。

## Task 1: 每一站注入 gate 連結；brief 句改成使用者只看連結

**Files:**
- Modify: `lib/render.js` — `render` 內 :393-398 的注入條件；`renderBrief` 內 :759 的 `linked` 分支句
- Read: `docs/90-agent/plans/2026-11-28-gate-report-a-links.md` — A 組 `LINK_RULE` 的字（`controlling`、`linked` 已在 `lib/render.js:19` require，不用另開 `lib/stages.js`）
- Test: `tests/render.test.js`
- Test: `tests/brief.test.js`
- Test: `tests/gate-links.test.js`

**Interfaces:**
- Consumes: `gateLinks(serve: object, sessionId: string) → string[]`（同檔 :299，不變）
- Produces: `render({ …, serve })` 在每一站、`gateLinks` 不為空時於 `rulesLines` 前推 `''` 與 `gateLinks` 的各行；`renderBrief` 對 `linked(stage)` 的站印 `The user sees only the \`gate page:\` and \`phone:\` links, or one \`station 沒開\` line; never the path or your report's text, so the question and every description must read alone.`

**Components:** none
**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code.

1. Write the failing tests.

In `tests/render.test.js`, after the test `every controlled stage's block stays under the 2,400-character cap …` (ends at :829), add:

```js
// gate-report §1 (docs/90-agent/plans/2026-11-28-gate-report-design.md): a
// controlled stage's block carries the gate page links too, so its controller
// has them when await.js prints none (a group brain's report, a workflow or a
// fan-out hand-back). With no serve record nothing is added, which is how the
// 2,400 cap above measures the block.
test('every controlled stage carries the gate page: and phone: lines from serve.json; with no record, none', () => {
  const on = { values: { 'stage.agents': NAMES.slice() }, sources: {}, unreadable: [] };
  const serve = { pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', remote: { url: 'https://box.tail1.ts.net/' } };
  for (const stage of NAMES) {
    const mine = entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
    const out = render({ mine, others: [], now: NOW, root: '/r', profile: on, serve });
    assert.ok(out.includes('fankeel:fankeel-brain'), stage + ' is not a controlled block');
    assert.match(out, new RegExp('^gate page: http://127\\.0\\.0\\.1:28888/f/' + MINE + '/gate$', 'm'), stage);
    assert.match(out, new RegExp('^phone: https://box\\.tail1\\.ts\\.net/m#/s/' + MINE + '/gate$', 'm'), stage);
    assert.doesNotMatch(render({ mine, others: [], now: NOW, root: '/r', profile: on }), /^gate page:/m, stage);
  }
});
```

In `tests/brief.test.js`, replace lines 378-382 (the `station focus §4` comment and its two asserts) with:

```js
  // gate-report §1: survey is in `station.link`'s builtin, so the user sees
  // only the gate page links (or the one station-down line), never the path
  // or the report; the question goes out on its own card, so it stands alone.
  assert.ok(text.includes('The user sees only the `gate page:` and `phone:` links, or one `station 沒開` line; never the path or your report\'s text, so the question'), 'the gate must stand on its own');
  assert.ok(!text.includes('The controller prints your report above its gate block'), 'a linked survey report is not printed');
```

In `tests/brief.test.js`, line 574, replace the assert with:

```js
    assert.ok(!text.includes('The user sees only the `gate page:`'), stage);
```

   In `tests/gate-links.test.js`, replace the whole test at :44-52 (`an in-session stage carries the lines; a controlled one, or a render with no serve, does not`) with:

```js
test('every stage carries the lines, a controlled one too; a render with no serve does not', () => {
    const own = render({ mine: entry('design'), others: [], now: Date.now(), profile: profileWith(['survey']), serve: SERVE });
    assert.match(own, /^gate page: http:\/\/127\.0\.0\.1:28888\/f\/aaaaaaaa-0000-4000-8000-000000000001\/gate$/m);
    assert.match(own, /^phone: https:\/\/box\.tail1\.ts\.net\/m#\/s\/aaaaaaaa-0000-4000-8000-000000000001\/gate$/m);
    // gate-report §1: a controlled stage's controller prints these when await.js prints none.
    const controlled = render({ mine: entry('survey'), others: [], now: Date.now(), profile: profileWith(['survey']), serve: SERVE });
    assert.match(controlled, /^gate page: http:\/\/127\.0\.0\.1:28888\/f\/aaaaaaaa-0000-4000-8000-000000000001\/gate$/m);
    assert.match(controlled, /^phone: https:\/\/box\.tail1\.ts\.net\/m#\/s\/aaaaaaaa-0000-4000-8000-000000000001\/gate$/m);
    const none = render({ mine: entry('design'), others: [], now: Date.now(), profile: profileWith(['survey']) });
    assert.doesNotMatch(none, /^gate page:/m, 'blockSizes renders this way, so the capped block does not move');
});
```

2. Run them and watch them fail:

```sh
node --test tests/render.test.js tests/brief.test.js
```

Expected: the new render test fails on `^gate page:` for the first stage; the brief survey test fails on the new sentence.

3. Write the implementation.

In `lib/render.js`, in `render`, replace lines 393-398 (the two-line comment and the `if (data && !controlling(…))` block) with:

```js
    // gate-report §1 (docs/90-agent/plans/2026-11-28-gate-report-design.md):
    // every stage's block carries its gate page links, a controlled one too —
    // await.js prints none for a group brain's report, a workflow or a fan-out
    // hand-back, and the controller prints these then. No serve record, no
    // lines, so the capped block (tests/render.test.js) does not move.
    if (data) {
        const links = gateLinks(serve, mine && mine.sessionId);
        if (links.length) lines.push('', ...links);
    }
```

In `lib/render.js`, in `renderBrief`, line 759, replace the string `'The user sees the path and the station page, your report\'s text only when the station is down'` with:

```js
'The user sees only the `gate page:` and `phone:` links, or one `station 沒開` line; never the path or your report\'s text'
```

The rest of line 759 — the `linked(...) ? … : 'The controller prints your report above its gate block, but the question is asked on its own card'` shape and the `', so the question and every description must read alone.'` tail — stays.

4. Run them and watch them pass, then the neighbours that render the same block:

```sh
node --test tests/render.test.js tests/brief.test.js
node --test tests/gate-links.test.js tests/survey-gate-url.test.js tests/inject-machine.test.js tests/render-machine.test.js
```

Expected: the first line all pass, the 2,400 diagnostics unchanged from before the edit. On the second line `tests/gate-links.test.js` passes with the replaced test. Any other failure: report it.

5. Commit: `feat: every stage's block carries the gate page links; brief says the user sees only them`.

## Coverage

| promise | task |
|---|---|
| `pageLine` 現在回空字串的情況（group brain、workflow、fanout 交回，或 probe 不通）維持不印；那時主控照注入的 `gate page:`／`phone:` 行印。`lib/render.js:395` 現在只對非 controlled 的站注入，改成每一站都注入；`:759` 給 stage agent 的「The user sees the path」句改成使用者只看連結。 | Task 1 — `pageLine` 那半在 group A |
