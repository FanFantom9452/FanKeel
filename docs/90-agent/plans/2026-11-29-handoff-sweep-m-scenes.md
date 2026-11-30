---
status: design-intent
last_verified: 2026-11-29
---

# 場景卡試跑 Implementation Plan

**Goal:** 量 2026-11-24 以後最近 5 份有畫面的 design.md 的 `scenes` 填對數與設計重來次數，照 design-32 的翻盤條件選一條路，寫進 docs/90-agent/reports/design-scene-trial.md。
**Architecture:** 一支不入庫的量測腳本（`.fankeel/build/task-20261129T142248/scratch/scene-trial.js`）用 `lib/plantasks.js` 的 `flowRows`、`lib/designtraits.js` 的 `SCENES`／`SCENE_WORDS` 判 scenes，用 F3 的 `lib/redocount.js` `redoCount` 數重來，直接寫出報告的量測與機械結論；第二個任務逐列人讀複核、把結論列進給使用者的清單，並用 `todo.js amend --append` 把結果記到 design-32。不改任何程式與場景卡。
**Tech Stack:** Node >=22.13（package.json `engines`），沒有 dependencies；只用 `fs`、`path`。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- 只動本組 owns 的兩個檔：`docs/90-agent/reports/design-scene-trial.md`（新檔）、`docs/90-agent/todo/design-32.md`（只經 `todo.js amend` 改）。其餘一律只讀（docs/90-agent/plans/2026-11-29-handoff-sweep-index.md 的 M 列）。
- 試跑期間不改場景卡內容：design-32 的 `## 不算完成` 列了 `touch: skills/fankeel-design/scenes/search-filter.md`、`edit-save.md`、`wait-feedback.md`、`destructive.md`、`lib/designtraits.js`（docs/90-agent/todo/design-32.md:38-43）——這五檔碰了就不算完成。
- `todo.js done design-32` 不在本組跑：index 寫明條目一律留到 land 一起關（index :12）。design-32 的驗收是 `user:`（docs/90-agent/todo/design-32.md:36），要使用者確認原話。
- 凡是需要使用者拍板的寫進給使用者的清單，agent 不自己決定（design §Approach、`## 給使用者的清單`：「R3／R22 的結論 … land 時給使用者」）。
- 報告是 `docs/90-agent/reports/` 下的 report（.fankeel/map.md filing：`docs/90-agent/reports — report`），frontmatter 照同目錄 docs/90-agent/reports/inject-segment-measure.md:1-4：`status: current`、`last_verified: <YYYY-MM-DD>`。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/`，不放系統暫存；量測腳本不入庫（同 inject-segment-measure.md:8 的做法）。
- 資料在主 checkout：`.fankeel/build/` 與 `.fankeel/sessions/` 讀 `F:/ymlab/fankeel/.fankeel/`，程式碼讀 worktree `F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/`。
- `todo.js` 用 worktree 的 `scripts/todo.js`，不加 `--root` 指向主 checkout（會寫進主 checkout）。
- 任務 id ＝ `'task-' + started` 去掉 `-`、`:` 取前 15 字（UTC），例：`2026-11-27T17:25:51.028Z` → `task-20261127T172551`。
- 時間點（UTC）：scenes 欄落地 8e1957021 ＝ 2026-11-26T18:57:48Z；四張卡落地 b3ef33254 ＝ 2026-11-27T20:20:32Z（`git log` 的 +0800 換算）。
- CJK 字直接寫；commit 帶 `Fankeel-Task: task-20261129T142248`、`Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048`、`Fankeel-Req: R22` trailers，commit 檔第一行是 `into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5`。

## Risks

- `lib/redocount.js`（F3）還沒落地或形狀不同 — Task 1 — 第一步先 `require` 它並對一個 session 呼叫一次，回值不是 `{ n, by }` 或 `null` 就停，回報 F3 未完成，不自己寫替代數法。
- 最近 5 份裡有在 scenes 欄落地（2026-11-26T18:57:48Z）之前開工的 design.md，它們必然「沒有 scenes 欄」，會機械地觸發「2 份以上空著」 — Task 1 與 Task 2 — 腳本另印「只算欄位上線後開工的」計數；Task 2 把兩個數字都放進給使用者的清單，不由 agent 選哪個算數。
- 卡上線（2026-11-27T20:20:32Z）之後有畫面的 design.md 可能只有本任務自己（task-20261129T142248，仍在進行），重畫次數前後比較的「後」只有一份且是快照 — Task 1 — 報告寫明份數與量的時間；後組 0 份時結論寫「量不出」，Task 2 列給使用者。
- `redoCount` 的 `by` 在不同 session 可能一份是 `stays` 一份是 `moves`，兩種數法混著比 — Task 1 — 每列印出 `by`，結論行註明前後組各用哪種。
- `todo.js amend --append` 會拒絕帶進 tree 裡沒有的路徑 — Task 2 — 報告在 Task 1 已 commit，Task 2 才 amend。

## Task 1: 量測腳本寫出報告的量測與機械結論

**Files:**
- Modify: `docs/90-agent/reports/design-scene-trial.md` — 新檔；腳本寫出量法、scenes 填對表、重畫次數表、卡片行數、待決數與機械結論
- Read: `lib/redocount.js` — `redoCount(root, data)`（F3 產出）
- Read: `lib/plantasks.js` — `flowRows(designText)`（:869）回 `{ id, task, entry, steps?, scenes? }`，沒有 scenes 欄的表不帶 `scenes` 鍵（:894-896）
- Read: `lib/designtraits.js` — `SCENES`、`SCENE_WORDS`（:17-25，exports :103）
- Read: `skills/fankeel-design/scenes/README.md` — 詞表與觸發條件
- Read: `skills/fankeel-design/scenes/search-filter.md` — 數 `## Draw`／`## Review` 行
- Read: `skills/fankeel-design/scenes/edit-save.md` — 同上
- Read: `skills/fankeel-design/scenes/wait-feedback.md` — 同上
- Read: `skills/fankeel-design/scenes/destructive.md` — 同上
- Read: `docs/90-agent/reference/design-sources.md` — 數「待決」列
- Read: `docs/90-agent/todo/design-32.md` — 翻盤條件與要記的兩個數字
- Read: `docs/90-agent/judgements/2026-11-26-design-extract-census.md` — :128-137 翻盤條件原文

**Interfaces:**
- Consumes: `redoCount(root, data) → { n: number, by: 'stays' | 'moves' } | null`（F3，`lib/redocount.js`，共用介面）；`flowRows(designText)`；`SCENES: string[]`；`SCENE_WORDS: [RegExp, string][]`
- Produces: 報告的 `## 結論` 節，其中一行 `- 走哪條：<退回只擴充現有模組｜停在 4 張｜繼續寫其餘 10 張｜待使用者定（重畫次數量不出）>`；`## scenes 填對` 表，每列 `| task-<stamp> | <開工 UTC> | <是｜否> | <是｜否> | <mockup 行> | <填對｜填錯｜空著> | <原因> |`

**Flows:** none
**Components:** none
**Covers:** R22

**Dispatch:** implementer, sonnet — 腳本全文在計畫裡；轉錄、跑、核對輸出。

1. 先確認 F3 已落地，回值形狀對：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node -e "const {redoCount}=require('./lib/redocount.js');const d=require('F:/ymlab/fankeel/.fankeel/sessions/35d7b50a-c1fe-43a6-89aa-d06dd6699b12.json');const r=redoCount('F:/ymlab/fankeel',d);console.log(JSON.stringify(r));if(r!==null&&!(typeof r.n==='number'&&['stays','moves'].includes(r.by)))process.exit(1)"
```

   印出 `{"n":…,"by":…}` 或 `null` 才往下；`Cannot find module` 或 exit 1 就停，回報「F3 lib/redocount.js 未完成」。

2. Write 量測腳本到 scratch（不入庫）：

```sh
mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch
cat > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/scene-trial.js <<'EOF'
// R22 scene-card trial: writes docs/90-agent/reports/design-scene-trial.md in the worktree.
'use strict';
const fs = require('fs');
const path = require('path');
const W = 'F:/ymlab/fankeel/.fankeel/worktrees/75b346b5';
const MAIN = 'F:/ymlab/fankeel';
const { flowRows } = require(W + '/lib/plantasks.js');
const { SCENES, SCENE_WORDS } = require(W + '/lib/designtraits.js');
const { redoCount } = require(W + '/lib/redocount.js');

const COLUMN_AT = Date.parse('2026-11-26T18:57:48Z'); // 8e1957021, flow table scenes column
const CARDS_AT = Date.parse('2026-11-27T20:20:32Z');  // b3ef33254, four scene cards
const build = path.join(MAIN, '.fankeel', 'build');
const sessionsDir = path.join(MAIN, '.fankeel', 'sessions');

function stampMs(id) {
  const m = /^task-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(id);
  return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : NaN;
}
function iso(ms) { return new Date(ms).toISOString().replace('.000Z', 'Z'); }
function screenOf(text) {
  const all = [...text.matchAll(/^mockup:\s*(.*)$/gm)];
  const last = all.length ? all[all.length - 1][1].trim() : '';
  return last && !/^none\b/.test(last) ? last : null;
}
function cell(s) { return String(s).replace(/\|/g, '／').replace(/\r?\n/g, ' '); }

const sessions = {};
for (const f of fs.readdirSync(sessionsDir).filter((n) => n.endsWith('.json'))) {
  let d;
  try { d = JSON.parse(fs.readFileSync(path.join(sessionsDir, f), 'utf8')); } catch (e) { continue; }
  if (!d || typeof d.started !== 'string') continue;
  const id = 'task-' + d.started.replace(/[-:]/g, '').slice(0, 15);
  (sessions[id] = sessions[id] || []).push({ file: f, data: d });
}

const picked = fs.readdirSync(build)
  .filter((n) => /^task-\d{8}T\d{6}$/.test(n) && n >= 'task-20261124T000000')
  .filter((n) => fs.existsSync(path.join(build, n, 'design.md')))
  .map((n) => ({ id: n, text: fs.readFileSync(path.join(build, n, 'design.md'), 'utf8') }))
  .filter((d) => screenOf(d.text))
  .sort((a, b) => (a.id < b.id ? 1 : -1))
  .slice(0, 5);

function fillOf(text) {
  const rows = flowRows(text);
  if (!rows.length) return { verdict: '空著', why: '沒有流程表' };
  if (rows.some((r) => r.scenes === undefined)) return { verdict: '空著', why: '流程表沒有 scenes 欄' };
  const notes = [];
  for (const r of rows) {
    const given = r.scenes.split(/[,\s]+/).filter(Boolean).map((w) => w.replace(/`/g, ''));
    if (!given.length) notes.push(['空著', r.id + ' scenes 空白']);
    for (const w of given) if (!SCENES.includes(w)) notes.push(['填錯', r.id + ' 有詞表外的 `' + w + '`']);
    for (const [re, word] of SCENE_WORDS) {
      if (re.test(r.task + ' ' + r.steps) && !given.includes(word)) notes.push(['填錯', r.id + ' 步驟提到 ' + word + '，scenes 沒填']);
    }
  }
  const verdict = notes.some((n) => n[0] === '空著') ? '空著' : notes.some((n) => n[0] === '填錯') ? '填錯' : '填對';
  return { verdict, why: notes.map((n) => n[1]).join('；') || rows.length + ' 列都是詞表詞，步驟字眼沒有漏填' };
}

function redoOf(id) {
  const list = sessions[id] || [];
  if (!list.length) return { text: '沒有 session 檔', n: null, by: '', session: '—' };
  const s = list.find((x) => Array.isArray(x.data.route) && x.data.route.includes('design')) || list[0];
  const r = redoCount(MAIN, s.data);
  if (r === null) return { text: '路線沒有 design', n: null, by: '', session: s.file };
  return { text: r.n + ' 次（' + (r.by === 'stays' ? '停留' : '退回') + '）', n: r.n, by: r.by, session: s.file + (list.length > 1 ? '（同任務 ' + list.length + ' 個 session）' : '') };
}

function bullets(text, head) {
  const m = new RegExp('^## ' + head + '\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))', 'm').exec(text);
  return m ? m[1].split(/\r?\n/).filter((l) => /^\s*[-*]\s+/.test(l)).length : 0;
}

const files = picked.map((d) => {
  const ms = stampMs(d.id);
  return { id: d.id, ms, column: ms >= COLUMN_AT, cards: ms >= CARDS_AT, screen: screenOf(d.text), fill: fillOf(d.text), redo: redoOf(d.id) };
});

const bad = files.filter((f) => f.fill.verdict !== '填對');
const colFiles = files.filter((f) => f.column);
const colBad = colFiles.filter((f) => f.fill.verdict !== '填對');
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const beforeSet = files.filter((f) => !f.cards && f.redo.n !== null);
const afterSet = files.filter((f) => f.cards && f.redo.n !== null);
const mb = mean(beforeSet.map((f) => f.redo.n));
const ma = mean(afterSet.map((f) => f.redo.n));
const bys = (set) => [...new Set(set.map((f) => f.redo.by))].join('、') || '—';
let redoLine;
let redoFlip;
if (mb === null || ma === null) {
  redoFlip = null;
  redoLine = '量不出：卡上線前 ' + beforeSet.length + ' 份、上線後 ' + afterSet.length + ' 份有重來次數';
} else {
  redoFlip = ma >= mb;
  redoLine = '卡上線前平均 ' + mb.toFixed(2) + ' 次（' + beforeSet.length + ' 份，數法 ' + bys(beforeSet) + '），上線後平均 ' + ma.toFixed(2) + ' 次（' + afterSet.length + ' 份，數法 ' + bys(afterSet) + '）' + (redoFlip ? '，沒降' : '，降了');
}
let route;
if (bad.length >= 2) route = '退回只擴充現有模組';
else if (redoFlip === true) route = '停在 4 張';
else if (redoFlip === null) route = '待使用者定（重畫次數量不出）';
else route = '繼續寫其餘 10 張';

const cardDir = path.join(W, 'skills', 'fankeel-design', 'scenes');
const cards = ['search-filter', 'edit-save', 'wait-feedback', 'destructive'].map((w) => {
  const t = fs.readFileSync(path.join(cardDir, w + '.md'), 'utf8');
  return { w, draw: bullets(t, 'Draw'), review: bullets(t, 'Review') };
});
const sources = fs.readFileSync(path.join(W, 'docs', '90-agent', 'reference', 'design-sources.md'), 'utf8');
const pending = sources.split(/\r?\n/).filter((l) => /^\|/.test(l) && /待決/.test(l)).length;

const now = Date.now();
const today = new Date(now).toLocaleDateString('sv-SE');
const out = [];
out.push('---', 'status: current', 'last_verified: ' + today, '---', '');
out.push('# 場景卡試跑（design-32）', '');
out.push('量法：`.fankeel/build/task-20261129T142248/scratch/scene-trial.js`（不入庫）在 ' + iso(now) + ' 跑。取 `.fankeel/build/task-2026112[4-9]*` 裡最後一個 `mockup:` 行不是 `none` 的 design.md，依任務 id 由新到舊取 ' + files.length + ' 份（要 5 份）。');
out.push('「空著」＝沒有流程表、流程表沒有 `scenes` 欄，或某列 `scenes` 空白；「填錯」＝某列有 `lib/designtraits.js` `SCENES` 以外的詞，或步驟字眼命中 `SCENE_WORDS` 卻沒填那個詞（`lib/plantasks.js` `sceneFindings` 的同一套檢查，不含要 users.md 的 `kind:` 推導）。重畫次數＝`lib/redocount.js` `redoCount`（任務卡「設計重來」同一個數）。');
out.push('scenes 欄落地 8e1957021（' + iso(COLUMN_AT) + '），四張卡落地 b3ef33254（' + iso(CARDS_AT) + '）。翻盤條件照 docs/90-agent/todo/design-32.md:16 與 docs/90-agent/judgements/2026-11-26-design-extract-census.md:136-137。', '');
out.push('## scenes 填對', '');
out.push('| design.md | 開工（UTC） | scenes 欄已上線 | 四張卡已上線 | mockup 行 | 判定 | 原因 |', '|---|---|---|---|---|---|---|');
for (const f of files) out.push('| ' + f.id + ' | ' + iso(f.ms) + ' | ' + (f.column ? '是' : '否') + ' | ' + (f.cards ? '是' : '否') + ' | ' + cell(f.screen) + ' | ' + f.fill.verdict + ' | ' + cell(f.fill.why) + ' |');
out.push('', '空著或填錯：' + bad.length + '/' + files.length + ' 份。只算 scenes 欄上線後開工的：' + colBad.length + '/' + colFiles.length + ' 份。', '');
out.push('## 重畫次數', '');
out.push('| design.md | session 檔 | 設計重來 | 卡上線前／後 |', '|---|---|---|---|');
for (const f of files) out.push('| ' + f.id + ' | ' + cell(f.redo.session) + ' | ' + f.redo.text + ' | ' + (f.cards ? '後' : '前') + ' |');
out.push('', redoLine + '。task-20261129T142248 是本任務，數到 ' + iso(now) + ' 為止。', '');
out.push('## 兩個要一併記下的數字', '');
out.push('| 卡 | Draw 行 | Review 行 |', '|---|---|---|');
for (const c of cards) out.push('| ' + c.w + ' | ' + c.draw + ' | ' + c.review + ' |');
out.push('', '上限 Draw 12、Review 8（skills/fankeel-design/scenes/README.md `## 卡片規則`）；判決時「4 張卡已超過 12 行上限」（census :134），現在超過的：' + (cards.filter((c) => c.draw > 12 || c.review > 8).map((c) => c.w).join('、') || '沒有') + '。');
out.push('待決：docs/90-agent/reference/design-sources.md 表上含「待決」的列 ' + pending + ' 列（判決時表上 7 列加表外 2 處，合計 9，census :134）。', '');
out.push('## 結論', '');
out.push('- 翻盤條件一（5 份有 2 份以上 scenes 空著或填錯 → 退回只擴充現有模組）：' + bad.length + '/' + files.length + '，' + (bad.length >= 2 ? '觸發' : '沒觸發'));
out.push('- 翻盤條件二（重畫次數沒降 → 停在 4 張）：' + (redoFlip === null ? '量不出' : redoFlip ? '觸發' : '沒觸發'));
out.push('- 走哪條：' + route, '');
fs.writeFileSync(path.join(W, 'docs', '90-agent', 'reports', 'design-scene-trial.md'), out.join('\n'));
console.log('files ' + files.length + ' bad ' + bad.length + ' colBad ' + colBad.length + '/' + colFiles.length + ' redo ' + redoLine + ' route ' + route);
EOF
```

3. Run it and read the printed summary line:

```sh
node F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/scene-trial.js
```

   預期印一行 `files 5 bad … colBad …/… redo … route …`。`files` 小於 5 不是錯：報告量法行已寫出實際份數，照實留著。

4. Check 報告形狀（本任務的測試）：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node -e "const t=require('fs').readFileSync('docs/90-agent/reports/design-scene-trial.md','utf8');const need=['## scenes 填對','## 重畫次數','## 兩個要一併記下的數字','## 結論'];for(const h of need)if(!t.includes(h)){console.error('missing '+h);process.exit(1)}const rows=(/## scenes 填對[\s\S]*?\n\n([\s\S]*?)\n\n/.exec(t)[1].match(/^\| task-\d{8}T\d{6} /gm)||[]).length;if(rows<1||rows>5){console.error('rows '+rows);process.exit(1)}if(!/^- 走哪條：(退回只擴充現有模組|停在 4 張|繼續寫其餘 10 張|待使用者定（重畫次數量不出）)$/m.test(t)){console.error('no route line');process.exit(1)}console.log('ok rows '+rows)"
git status --short skills/fankeel-design/scenes lib/designtraits.js
```

   預期 `ok rows <n>`，第二行沒有輸出（場景卡與 designtraits 沒被碰）。

5. Commit：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'docs: scene-card trial measurement (design-32)' '' '- reports/design-scene-trial.md: scenes fill and design redo counts for the latest 5 designs with screens' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R22' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-m1.txt
git add docs/90-agent/reports/design-scene-trial.md
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-m1.txt
```

## Task 2: 人讀複核、給使用者的清單、記回 design-32

**Files:**
- Modify: `docs/90-agent/reports/design-scene-trial.md` — 在 `## 結論` 前加 `## 人讀複核`，檔尾加 `## 給使用者`
- Modify: `docs/90-agent/todo/design-32.md` — 只經 `node scripts/todo.js amend design-32 --append` 加一段結果
- Read: `skills/fankeel-design/scenes/README.md` — 詞表「流程步驟出現什麼就填」欄，人讀判準
- Read: `docs/90-agent/reference/todo.md` — :139-151 `amend --append` 的拒絕條件

**Interfaces:**
- Consumes: Task 1 報告的 `## scenes 填對` 表與 `- 走哪條：<…>` 行
- Produces: none

**Flows:** none
**Components:** none
**Covers:** R22

**Dispatch:** implementer, sonnet — 逐列對照詞表觸發條件，判準寫在步驟裡。

1. 對 `## scenes 填對` 表的每一份，打開主 checkout .fankeel/build 下那個任務目錄裡 design.md 的流程表，每一列（F1、F2…）讀「most frequent task」「steps」「done when」三格，對 skills/fankeel-design/scenes/README.md `## 詞表` 的「流程步驟出現什麼就填」欄：步驟明白落在某個詞的觸發描述裡、`scenes` 卻沒填那個詞，記「漏填 `<詞>`」；`scenes` 填了的詞在三格裡找不到對應的動作，記「多填 `<詞>`」；都沒有記「相符」。沒有 scenes 欄的那份整份記「欄位上線前開工，不複核」。判不出的寫「判不出：<一句理由>」，不算進填錯。

2. 在報告 `## 結論` 之前插入這一節（每列一個 flow；下面第一列是格式，照實改成量到的內容）：

In `docs/90-agent/reports/design-scene-trial.md`, before `## 結論`, add:

```md
## 人讀複核

判準：skills/fankeel-design/scenes/README.md `## 詞表` 的「流程步驟出現什麼就填」欄；只看流程表的 most frequent task、steps、done when 三格。

| design.md | flow | scenes | 人讀 | 依據（流程表原文） |
|---|---|---|---|---|
| task-20261129T142248 | F1 | none | 相符 | 「打開一個任務的任務卡，看每個承諾做到了沒」 |

人讀後空著或填錯：<份數>/<總份數>（機械判定 <份數>/<總份數>）。
```

   人讀把一份機械「填對」改判成填錯（有任一列漏填或多填）時，把 `## 結論` 的翻盤條件一那行改成人讀後的份數，並重算 `- 走哪條：`（2 份以上 → 退回只擴充現有模組；否則看翻盤條件二）；在那行後加一句 `（人讀後改判，機械判定原為 <路>）`。機械已判空著或填錯的不因人讀改回填對。

3. 檔尾加給使用者的清單段（land 時併進 design「給使用者的清單」那一頁）：

In `docs/90-agent/reports/design-scene-trial.md`, at the end, add:

```md
## 給使用者

- 結論：照上面 `走哪條` 那行；要你確認照這條路走，再關 design-32（驗收是 `user:`）。
- 份數的兩種算法：5 份全算，與只算 scenes 欄上線（8e1957021）後開工的，數字都在 `## scenes 填對` 表下；兩種算法結論不同時，由你選哪種算數。
- 重畫次數「後」組的份數與是否含本任務（task-20261129T142248 量時仍在進行），在 `## 重畫次數` 表下；份數少於 2 時這條比較只當參考。
```

   兩種算法結論相同時，把第二點改成一句「兩種算法結論相同」；後組份數 2 以上且不含本任務時刪掉第三點。

4. Check 兩節都在、結論行仍合法、場景卡沒被碰：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node -e "const t=require('fs').readFileSync('docs/90-agent/reports/design-scene-trial.md','utf8');const a=t.indexOf('## 人讀複核'),b=t.indexOf('## 結論'),c=t.indexOf('## 給使用者');if(a<0||b<0||c<0||!(a<b&&b<c)){console.error('order '+a+' '+b+' '+c);process.exit(1)}if(/<份數>|<總份數>|<路>/.test(t)){console.error('unfilled');process.exit(1)}if(!/^- 走哪條：(退回只擴充現有模組|停在 4 張|繼續寫其餘 10 張|待使用者定（重畫次數量不出）)/m.test(t)){console.error('no route line');process.exit(1)}console.log('ok')"
git status --short skills/fankeel-design/scenes lib/designtraits.js
```

5. Commit 報告，再把結果記到 design-32（amend 會拒絕 tree 裡沒有的路徑，所以報告先進 commit）：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'docs: scene-card trial review and user list (design-32)' '' '- reports/design-scene-trial.md: per-flow human review, list for the user' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R22' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-m2.txt
git add docs/90-agent/reports/design-scene-trial.md
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-m2.txt
ROUTE=$(grep -m1 '^- 走哪條：' docs/90-agent/reports/design-scene-trial.md | sed 's/^- 走哪條：//')
node scripts/todo.js amend design-32 --append "試跑做完：5 份 design.md 的 scenes 填對數與設計重來次數見 docs/90-agent/reports/design-scene-trial.md；照翻盤條件走「${ROUTE}」，等使用者確認（task-20261129T142248）。"
```

   預期印 `amended: docs/90-agent/todo/design-32.md`。被拒時照訊息改 `--append` 的字（不得像標題或三節的項目），不改條目其他部分；不跑 `todo.js done`。

6. Commit 條目：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'docs: design-32 trial result noted' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R22' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-m3.txt
git add docs/90-agent/todo/design-32.md
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-m3.txt
```

## Coverage

| R | promise | task |
|---|---|---|
| R22 | 場景卡試跑（R12 之後）：條件照 docs/90-agent/todo/design-32.md 與 docs/90-agent/judgements/2026-11-26-design-extract-census.md:128 起。取 2026-11-24 以後有畫面的最近 5 份 design.md；5 份裡 2 份以上 `scenes` 空著或填錯 → 退回只擴充現有模組；重畫次數沒降 → 停在 4 張；兩條都沒觸發 → 繼續寫其餘 10 張。結果寫 docs/90-agent/reports/design-scene-trial.md。 | Task 1, Task 2 |
