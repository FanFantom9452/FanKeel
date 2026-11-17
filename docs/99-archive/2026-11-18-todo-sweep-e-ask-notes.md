# E ask — 寫 plan 時發現、索引沒寫到的兩件事

給握 plan 站的 session。兩件都碰到 E 不擁有的檔，所以寫在這裡，不寫進 plan 的 `Modify:`。

## 1. `CLASSES` 多一類 `ask` 這半條介面照字面做不到

索引 `## 共用介面` 的 ask entry 列寫「`lib/stages.js` 的 `CLASSES` 多一類 `ask: ['ask']`」。照字面做會壞三處，E 都不擁有：

- 形狀不對：`CLASSES` 的值是 `{ route, means }`（`lib/stages.js:507-520`），不是陣列。
- `tests/route.test.js:222` 斷言 `Object.keys(CLASSES)` 恰好是 `['spike', 'bounded', 'architectural']`；`:227-229` 要每一類的 route 過 `normaliseRoute`，而 `ask` 不是 `STAGES` 裡的站名，`normaliseRoute(['ask'])` 回 `null`；`:266` 比對三張手抄的類別表。
- `scripts/task.js:639` 的 `routeForClass(cls)` 會讓 `task.js start --class ask` 收下一條只有 `ask` 的 route；`lib/station.js:1250`、`lib/flows.js:68`、`lib/profile.js:511` 也逐一列舉 `CLASSES`。

E 的 plan 因此改成：`lib/stages.js` 匯出 `ASK = { stage: 'ask', class: 'ask', means: '…' }`，`CLASSES` 不動；entry 照索引寫 `class: 'ask'`（`lib/render.js:108` 對不在 `CLASSES` 的 class 什麼都不印）。P2 只讀 `stage === 'ask'`，不讀 `CLASSES`，所以它用到的形狀沒變。若要保留索引原文，需要另一組擁有 `tests/route.test.js` 與那三張表。

## 2.「之後開正式任務就由任務接手這個 entry」要改 `scripts/task.js`，那個檔屬於 D

`cmdStart`（`scripts/task.js:594-598`）只放行 `stage === 'init' && !task` 的 entry，其他 active entry 一律拒絕「This session already owns an active task」。ask entry 是 `active: true, stage: 'ask', task: ''`，所以照現在的碼，開過 /fankeel-ask 的 session 之後跑 `task.js start` 會被擋。`cmdAdopt`（`:1582-1583`）同樣只放行 init。

要做的改動（建議併進 D 的 plan，或 D 之後追加一個任務）：

`scripts/task.js:594`：

```js
const initOnly = Boolean(existing) && (existing.stage === 'init' || existing.stage === 'ask') && !existing.task;
```

`scripts/task.js:1582`：

```js
const mineInit = Boolean(mine) && (mine.stage === 'init' || mine.stage === 'ask') && !mine.task;
```

它的測試（要放在擁有 `scripts/task.js` 的那組自己的測試檔）：seed 一個 `{ active: true, stage: 'ask', class: 'ask', task: '' }`，跑 `task.js start --session <id> --task "x" --root <root>`，exit 0，entry 的 `task` 變成 `x`、`stage` 是 route 的第一站。

沒有這條，entry-9 的完成條件裡「之後開正式任務由任務接手」不成立；E 的 SKILL.md 那一列寫的是「a later task takes it over」，也要等它落地才是真的。
