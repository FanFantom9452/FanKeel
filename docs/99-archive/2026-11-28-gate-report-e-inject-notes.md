# E inject — notes for the plan session

## 1. owns 欄缺 `tests/gate-links.test.js`（index 需補進 E 列）

`tests/gate-links.test.js:44-52` 的測試 `an in-session stage carries the lines; a controlled one, or a render with no serve, does not` 在 :48-49 斷言受控站 **不** 帶 `gate page:`。§1 第二條正是要受控站也帶，所以 Task 1 改完這條必紅。A、B、C、D 都不碰這個檔，加進 E 列不重疊。

補進 owns 後，Task 1 的 `**Files:**` 加 `- Test: \`tests/gate-links.test.js\``，Step 1 加這段（取代 :44-52 整個 test）：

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

並把 Step 4 第二行的「stop and report」改成照跑通過。

## 2. 與 A 組的字對齊

A 的 `LINK_RULE`：`Print the \`gate page:\`/\`phone:\` lines, await's else the injected, or \`station 沒開\``。E 的 brief 句：`The user sees only the \`gate page:\` and \`phone:\` links, or one \`station 沒開\` line; never the path or your report's text`。同一組三個名字、同樣「不印路徑與報告」。注入的 `GATE_LINKS_RULE` 字面不動（共用介面）。

## 3. 未量的數字

build brief 距 `BRIEF_MAX` 的餘量沒實測；新句約 +25 字，計畫 Risks 給了縮字退路。
