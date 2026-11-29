'use strict';
// todo-acceptance §5 (docs/99-archive/2026-11-28-todo-acceptance-design.md):
// negations stops reading 別人／別家／別處／別的 as a prohibition and skips the
// lines a whole judgement quotes — its 使用者原話 sections and `>` lines —
// while table rows stay scanned. An upstream given as a span is the words
// themselves and is read whole, as tests/upstream.test.js:88 and :240 hold.
// The regression pair is inject-8's two judgements against inject-8's body.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const upstream = require('../lib/upstream.js');

const ROOT = path.join(__dirname, '..');
const USERS_FIRST = 'docs/90-agent/judgements/2026-11-24-workflow-users-first.md';
const INJECTION = 'docs/90-agent/judgements/2026-11-26-todo-skill-injection.md';
const judgement = (rel) => {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  return { file: rel, text, number: upstream.judgementNumber(text) };
};
const lines = (up, product) => upstream.negations(up, product || '').map((f) => f.line);

// F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md as it stood on 2026-11-28,
// untracked in the main checkout and rewritten by §6 afterwards.
const INJECT_8 = `---
label: inject
title: design 拆分｜沒量 eval
description: 現在：11-27 已把 design SKILL.md 的畫圖步驟搬到步驟檔，21.4K 縮到 12.5K。 缺什麼：判決要求的 eval 前後對照沒跑，紀錄裡沒有數字。 不補會怎樣：不知道拆了有沒有變好，後面各站要不要照拆沒有依據。
state: ready
---

來源：2026-11-28 使用者問注入分段何時討論；判決 docs/90-agent/judgements/2026-11-24-workflow-users-first.md 任務二（:171 起）要求「量完才決定 plan、verify 要不要跟，eval 沒進步就停」。task-20261127T011637 的 plan-2 排了這次 eval（約 3–5 美元），但 verify/build 紀錄裡找不到結果。
要做的：用 11-05 瘦身那次的量法（7 過 7 敗 → 8 過 6 敗），在拆前的 commit 與現在的 main 各跑一次。
完成條件：拆前、拆後兩組通過與失敗的數字並列寫進這條 TODO；寫明拆後通過數不少於拆前（是＝可以往下拆，否＝停在 design 並寫原因）；另外找一個沒有畫面的 design 任務，確認它的對話紀錄裡沒讀那個步驟檔。
`;

test('negations: 別人、別家、別處、別的 name someone else; 別 before a verb still forbids', () => {
  const up = [{ file: 'a.md', text: '別人會用\n別家廠商\n存到別處\n別的 session\n別再用舊做法\n', number: null }];
  assert.deepEqual(lines(up), [5]);
});

test('negations: `>` quote lines of a whole judgement are skipped, indented ones too', () => {
  const up = [{ file: 'j.md', text: '# 1 — t\n\n> 不要推上去\n  > 不准改\n不要甲\n', number: 1 }];
  assert.deepEqual(lines(up), [5]);
});

test('negations: a 使用者原話 section of a whole judgement is skipped to its blank line', () => {
  const up = [{ file: 'j.md', text: '使用者原話（2026-11-26）：\n不要推上去\n\n不要甲\n', number: null }];
  assert.deepEqual(lines(up), [4]);
});

test('negations: a table row is still scanned — judgements write 不採用 in tables', () => {
  const up = [{ file: 't.md', text: '| 選項 | 判定 |\n|---|---|\n| 甲 | 不採用「乙案」 |\n', number: null }];
  assert.deepEqual(upstream.negations(up, ''), [{ file: 't.md', line: 3, keyword: '乙案' }]);
});

test('negations: an upstream given as a span is read whole, 使用者原話 and `>` lines included', () => {
  const up = [{ file: 'x.md', text: '使用者原話：不要乙\n> 不要丙\n', number: null, from: 1, to: 2 }];
  assert.deepEqual(lines(up), [1, 2]);
});

test('negations: inject-8 against 2026-11-24-workflow-users-first keeps only its rule lines, 8 → 4', () => {
  // Before §5: 19, 23, 33, 34, 35, 121, 150, 209, 214. §5 dropped 214「別的領域」;
  // upstream-1 drops 19, 33, 34 and 35, whose negations are all inside 「…」.
  assert.deepEqual(lines([judgement(USERS_FIRST)], INJECT_8), [23, 121, 150, 209]);
});

test('negations: inject-8 against 2026-11-26-todo-skill-injection keeps only its rule lines, 10 → 6', () => {
  // Before §5: 54, 63, 73, 90, 91, 103, 109, 122, 125, 127, 133, 135, 138,
  // 139, 153, 162, 228, 229, 238, 271, 272. upstream-1 drops the TODO rows 54
  // and 63 and the option lines 122 and 135; 271 is a table row and stays.
  assert.deepEqual(lines([judgement(INJECTION)], INJECT_8), [90, 91, 162, 228, 238, 271]);
});
