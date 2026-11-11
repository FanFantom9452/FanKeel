---
status: current
last_verified: 2026-11-11
---

# build 階段是否平行到最快：2026-11-01 起的實測

一句話：否，但慢的不是平行度——屬 2026-10-18 簡報的 **A**：除 patrol 與 todo-patrol-5 外（patrol：最寬組 6、同時最多 5，因 8、9 標 `in-session`；todo-patrol-5：最寬組 5、同時最多 4，因任務 5 標 `user`），每場 build 的「同時最多」都等於 plan 允許的最寬組，牆鐘卻有 156.3 分鐘耗在預答關卡下守門要 implementer 等人核准（station-accounts 佔 build 視窗 46%，patrol 佔 78%），另有一處 C 型假相依（`''` 被當成介面名）讓兩個 task 晚派約 23 分。

## 怎麼量的

`build-parallel.js`（附錄 1）讀 `C:/Users/user/.claude/projects/F--ymlab-fankeel/<session>/subagents/` 下每個 `*.meta.json`，`agentType` 是 `fankeel:fankeel-implementer` 的取同名 `.jsonl`，span 是它第一筆到最後一筆 `timestamp`。每個 session 一列：implementer 數、reviewer 數、同時最多（span 重疊的最大數）、span 加總、牆鐘（第一個開始到最後一個結束，扣掉沒有任何 implementer 在跑的空檔），以及加總／牆鐘（1.0 是完全序列，數字越大越平行）。範圍是最後一個 span 結束於 2026-11-01 之後的 session；全專案共 906 個 implementer meta（2026-11-11 當天的計數；之後進行中的 session ad5edafe 又多了一個，成 907，所以 todo-patrol-5 那列〔進行中〕只是部分計數），落在此範圍的只有 6 個 session。

腳本的 span 會把 agent 被 resume 前的閒置、以及等人核准的時間都算進去，所以另寫 `active.js`（附錄 2）：同一 agent 內兩筆時間相差超過 3 分鐘就切段，切掉的空檔記為「卡住」，並只算 build 視窗（第一個 task implementer 開始到最後一個 task 審查結束）。

手算核對（第 3 步）取 implementer 最多的 20dc4607（18 個）：`agent-ab6170b9cccb0f35`（Task 5 render layout flag）首行 13:08:37.534Z、末行 13:11:22.941Z，165.4 秒 = 2.76 分，腳本 2.8；`agent-a45fb390c92df4c7`（Fix close-suite failures）13:52:13.593Z 到 14:02:22.244Z，608.7 秒 = 10.14 分，腳本 10.1。兩者 meta 皆 `spawnDepth: 2`、`spawnedWithWorktree: true`，即由 build brain 以 worktree 派出。

每列對應的 plan 由主 transcript 裡的 `ledger.js --plan` 取得，最寬組取 `.fankeel/build/<plan>/progress.md` 的 `## groups`（station-accounts 與 patrol-spend 的 progress 沒有該段，改跑 `ledger.js --plan docs/99-archive/<plan>.md groups`）。

## 結果

| 日期 | session 前 8 碼 | plan | 最寬組 | 同時最多 | implementer | 加總分鐘 | 牆鐘分鐘 | 加總／牆鐘 |
|---|---|---|---|---|---|---|---|---|
| 2026-11-01 | cd7716d6 | 2026-11-02-retro-zip | 1（3 組各 1） | 1 | 8 | 16.6 | 16.6 | 1.00 |
| 2026-11-01 | fb7b3f4d | 2026-11-01-todo-patrol-two | 1（只有 1 個 task） | 1 | 1 | 0.4 | 0.4 | 1.00 |
| 2026-11-03 | 20dc4607 | 2026-11-03-patrol-spend ＋ 2026-11-03-saas-user-map | 4 ／ 3 | 4 ／ 3 | 18 | 38.0 | 30.8 | 1.24 |
| 2026-11-06 | 38b2fdf8 | 2026-11-06-station-accounts | 2 | 2 | 15 | 99.3 | 94.7 | 1.05 |
| 2026-11-06 | 5d0f1b0f | 2026-11-07-patrol | 6（8、9 標 `in-session`） | 5 | 13 | 112.5 | 102.2 | 1.10 |
| 2026-11-11 | ad5edafe | 2026-11-11-todo-patrol-5（進行中） | 5（task 5 是 `user`） | 4 | 6 | 126.3 | 121.7 | 1.04 |

只看 build 視窗、切掉 3 分鐘以上空檔（`active.js`）：

| plan | build 視窗 | 視窗分鐘 | implementer 牆鐘 | reviewer 牆鐘 | 兩者聯集 | implementer 卡住 | 加總／牆鐘 |
|---|---|---|---|---|---|---|---|
| retro-zip | 20:24–20:38 | 14.4 | 7.2 | 3.0 | 10.1 | 0 | 1.00 |
| saas-user-map | 13:08–13:41 | 33.0 | 10.5 | 10.4 | 20.9 | 0 | 1.56 |
| station-accounts | 05:06–07:20 | 134.4 | 27.1 | 14.3 | 41.4 | 62.2 | 1.17 |
| 2026-11-07-patrol | 22:28–00:28 | 119.9 | 11.7 | 5.9 | 17.3 | 94.1 | 1.52 |
| todo-patrol-5（至 13:09） | 13:04–13:09 | 4.2 | 4.2 | — | — | — | 2.50 |

第一張表的加總／牆鐘偏低（1.00–1.24），主因是 span 含 resume 前的閒置與等人的時間（ad5edafe 的 init 階段兩個 agent 被 resume，span 105.1 與 14.7 分，內含 99.2 與 9.2 分閒置）；第二張表才是 build 本身。

## 哪裡序列化了，為什麼

**1. 守門要 implementer 等人（不必要，最大宗）。** station-accounts 三次、patrol 一次，PreToolUse:Bash 回 `permissionDecision: ask`，理由都是「this task's gates are pre-answered (task.js preanswer), so `delete`／`merge` waits for a person」：

- station-accounts task 1：`rm <Temp>/fankeel-t1-mutate.js`（自己寫的暫存）等 23.4 分；task 3 依賴 task 1，跟著晚。
- station-accounts task 3 fix：在自己的 `.claude/worktrees/agent-*` 裡 `git reset --hard 569f37d4b` 等 12.5 分。
- station-accounts task 7：`rm -f <Temp>/fk-task7-*.js` 等 26.3 分，它是最後一個 task，build 收尾跟著晚。
- patrol task 9：`git merge-base --is-ancestor …; git cherry -v main <branch>; git worktree list` 被歸為 `merge`，等 94.1 分，build 從 23:06 拖到 00:28。這串全是唯讀查詢。

四次都在相依鏈或收尾上，沒有別的 task 能補位：station-accounts 視窗 134.4 分中 62.2 分（46%）、patrol 119.9 分中 94.1 分（78%）是 implementer 停在等人。這不是 plan 分組、也不是派工，是守門的歸類。另外 patrol 的 task 8、9 在 plan 標 `in-session`（task 9 的理由正是「刪分支要等使用者說好」），實際卻在 22:53 派給 implementer，使用者不在時就只能停著。

**2. 介面字面值造出的假相依（不必要，C 型）。** 2026-11-07-patrol 的 task 4 Consumes 散文寫了 `git`、`null`、`''`，task 5 的 Produces 寫了 `''`；`ticked(text, true)`（`lib/plantasks.js:50`）把每段反引號都當名字，`conflict()`（`lib/plantasks.js:164`）以 `''` 判 4-5 相依。22:46 的 `ready` 輸出 `2 3 7 8 9`，沒有 5；task 5 在 22:50 才派（22:27 就可派），讀它 `lib/stagegate.js` 的 task 6 也晚到 22:54。該場收尾被上一條的 94 分鐘蓋過，所以這次對總時長幾乎沒影響，但換一場就會直接拉長相依鏈。

**3. 相依鏈本身（必要）。** 其餘分組界都是真的相依：retro-zip 1→2→3 是 `lib/zip.js` → `record.js export` → skill 的介面鏈；saas-user-map 1→2→4→6 是 `users.md` → `data-action` → `?state=extreme`／`layout`（brain 已用 depth 切法，把 3、5 併進第 1 波、7 併進第 2 波，`groups --levels` 印出的 `[[1,3,5],[2,7],[4],[6]]` 就是實際派法）；station-accounts 的 5 組是 `Read:` 鄰居剛寫的檔加上 `STATION.accountId`、`mobile.json accounts` 等介面。這些 task 讀的是前一個 task 審查後的內容，提前派只會讓下游按舊契約寫。

**4. 波與波之間的審查與修正（必要，記錄代價）。** `ready` 要前一個 task 記為 complete 才放下游，complete 在審查（與修正、再審）之後。saas-user-map 三個波間空檔 11、8、5 分；station-accounts 4、3、12、17 分。不改，理由同上：task 1 的修正回合改了 `users:` 那行模板，正是 task 2 消費的東西；先派下游等於讓它對未定案的契約實作，修正回合會變兩倍。

**5. 派工寬度（沒有序列化）。** 除 patrol 外，每列「同時最多」都達到 plan 允許的寬度（patrol 最寬組 6、同時最多 5，差的是標 `in-session` 的 task 8、9）：patrol-spend 4/4、saas-user-map 3/3、station-accounts 2/2、patrol 5 個（第 1 組 6 個裡 8、9 標 in-session，其餘 4 個加 1 個蓋章 agent 同時在 22:28 派出）、todo-patrol-5 4/4（第 5 個是 `user` task）。`dispatch.inflight` 預設 8，這段期間沒有一組超過 6，沒綁到任何一場。B 型（執行把組拆成批）一次也沒出現。

## 處置

| 序列化 | 處置 | TODO |
|---|---|---|
| 唯讀 git 查詢被當成 `merge` 等人 | 守門只認會寫入的合併；`merge-base`、`cherry` 不算 | `speed-7`：`node scripts/todo.js new --label speed --title "唯讀 git 查詢不當成 merge" …` |
| implementer 清自己的暫存與自己的 worktree 被當成 `delete` 等人 | 暫存一律放 scratch（land 會刪）；守門放行 agent 自己 worktree 與 scratch 內的刪除 | `speed-8`：`node scripts/todo.js new --label speed --title "自己的暫存與 worktree 不等人" …` |
| Interfaces 字面值 `''` 造出假相依 | 比對 Consumes／Produces 時略過非識別字的字面值 | `speed-9`：`node scripts/todo.js new --label speed --title "Interfaces 字面值不造假相依" …` |
| 相依鏈、波間審查 | 不修，理由見上節第 3、4 段 | — |

`speed-7`、`speed-8` 與 `away-9`（判官盤點近 200 個 session 的攔截）同源；判官列表若已涵蓋，以判官結論為準，兩條隨之結案或合併。

量不到的：Workflow 內的 agent 沒有 `meta.json`，若有 build 走 Workflow 就不在表內（本期間 6 場皆走 Agent）；2026-11-01 以來只有 6 個 session 派過 implementer，樣本小；todo-patrol-5 是本 session、仍在進行，那一列只到 13:09；「波間空檔」裡 parent 自己的 commit、ledger、suite 時間與審查重疊，未再細分。

## 附錄 1：量測腳本 build-parallel.js

```js
'use strict';
// usage: node build-parallel.js <projects dir> [since YYYY-MM-DD]
// One row per session that dispatched implementers: how many, the most at once,
// the sum of their spans, the wall clock from the first start to the last end
// with gaps removed, and sum/wall (1.0 means fully serial).
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const since = Date.parse(process.argv[3] || '2026-11-01');
const rows = [];
for (const s of fs.readdirSync(dir, { withFileTypes: true })) {
  if (!s.isDirectory()) continue;
  const sub = path.join(dir, s.name, 'subagents');
  if (!fs.existsSync(sub)) continue;
  const spans = [];
  let reviewers = 0;
  for (const f of fs.readdirSync(sub)) {
    if (!f.endsWith('.meta.json')) continue;
    let m;
    try { m = JSON.parse(fs.readFileSync(path.join(sub, f), 'utf8')); } catch (e) { continue; }
    if (m.agentType === 'fankeel:fankeel-reviewer') reviewers++;
    if (m.agentType !== 'fankeel:fankeel-implementer') continue;
    let text;
    try { text = fs.readFileSync(path.join(sub, f.replace('.meta.json', '.jsonl')), 'utf8'); } catch (e) { continue; }
    let a = Infinity; let b = -Infinity;
    for (const line of text.split('\n')) {
      if (!line) continue;
      let t;
      try { t = Date.parse(JSON.parse(line).timestamp); } catch (e) { continue; }
      if (Number.isFinite(t)) { a = Math.min(a, t); b = Math.max(b, t); }
    }
    if (Number.isFinite(a)) spans.push({ d: m.description, a, b });
  }
  if (!spans.length || spans.reduce((x, y) => Math.max(x, y.b), 0) < since) continue;
  spans.sort((x, y) => x.a - y.a);
  const sum = spans.reduce((n, x) => n + (x.b - x.a), 0);
  let wall = 0; let start = spans[0].a; let end = spans[0].b;
  for (const x of spans.slice(1)) {
    if (x.a > end) { wall += end - start; start = x.a; end = x.b; } else end = Math.max(end, x.b);
  }
  wall += end - start;
  const ev = spans.flatMap((x) => [[x.a, 1], [x.b, -1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  let c = 0; let peak = 0;
  for (const [, d] of ev) { c += d; peak = Math.max(peak, c); }
  rows.push({ session: s.name, day: new Date(spans[0].a).toISOString().slice(0, 10), implementers: spans.length, reviewers, peak,
    sumMin: +(sum / 6e4).toFixed(1), wallMin: +(wall / 6e4).toFixed(1), ratio: wall ? +(sum / wall).toFixed(2) : null });
}
rows.sort((x, y) => x.day.localeCompare(y.day));
process.stdout.write(JSON.stringify(rows, null, 1) + '\n');
```

## 附錄 2：build 視窗與卡住時間 active.js

用法：`node active.js <projects dir> <session> [from HH:MM] [to HH:MM]`（UTC）。`stalledMin` 不受視窗裁切，ad5edafe 那一列因此不採。

```js
'use strict';
// usage: node active.js <projects dir> <session> [from HH:MM] [to HH:MM]
// Like build-parallel.js, but each implementer span is cut wherever two stamps sit more than
// 3 minutes apart (a wait on a person, not work), and reviewers' union is reported beside it.
const fs = require('fs');
const path = require('path');
const sub = path.join(process.argv[2], process.argv[3], 'subagents');
const CUT = 18e4;
const segs = { implementer: [], reviewer: [] };
let stalled = 0;
let day = null;
for (const f of fs.readdirSync(sub)) {
  if (!f.endsWith('.meta.json')) continue;
  const m = JSON.parse(fs.readFileSync(path.join(sub, f), 'utf8'));
  const kind = m.agentType === 'fankeel:fankeel-implementer' ? 'implementer' : /reviewer$/.test(m.agentType || '') ? 'reviewer' : null;
  if (!kind) continue;
  let text;
  try { text = fs.readFileSync(path.join(sub, f.replace('.meta.json', '.jsonl')), 'utf8'); } catch (e) { continue; }
  const ts = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    try { const t = Date.parse(JSON.parse(line).timestamp); if (Number.isFinite(t)) ts.push(t); } catch (e) {}
  }
  ts.sort((a, b) => a - b);
  if (!ts.length) continue;
  day = day || new Date(ts[0]).toISOString().slice(0, 10);
  let a = ts[0];
  for (let i = 1; i < ts.length; i++) {
    if (ts[i] - ts[i - 1] > CUT) { segs[kind].push([a, ts[i - 1]]); if (kind === 'implementer') stalled += ts[i] - ts[i - 1]; a = ts[i]; }
  }
  segs[kind].push([a, ts[ts.length - 1]]);
}
const clip = (list) => {
  const at = (hm) => { if (!hm) return null; const all = segs.implementer.map((s) => s[0]).sort((x, y) => x - y); const base = new Date(all[0]); const [h, mm] = hm.split(':').map(Number); const t = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), h, mm); return t < all[0] - 864e5 / 2 ? t + 864e5 : t; };
  const from = at(process.argv[4]); const to = at(process.argv[5]);
  return list.filter((s) => (from == null || s[0] >= from) && (to == null || s[0] <= to));
};
const union = (list) => {
  const s = [...list].sort((x, y) => x[0] - y[0]);
  let wall = 0; let st = s[0][0]; let en = s[0][1];
  for (const x of s.slice(1)) { if (x[0] > en) { wall += en - st; st = x[0]; en = x[1]; } else en = Math.max(en, x[1]); }
  return wall + en - st;
};
const imp = clip(segs.implementer);
const rev = clip(segs.reviewer);
const sum = imp.reduce((n, x) => n + x[1] - x[0], 0);
const wall = union(imp);
const ev = imp.flatMap((x) => [[x[0], 1], [x[1], -1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
let c = 0; let peak = 0;
for (const [, d] of ev) { c += d; peak = Math.max(peak, c); }
const lo = Math.min(...imp.map((x) => x[0])); const hi = Math.max(...imp.map((x) => x[1]), ...rev.map((x) => x[1]));
const min = (n) => +(n / 6e4).toFixed(1);
const hm = (t) => new Date(t).toISOString().slice(11, 16);
console.log(JSON.stringify({ session: process.argv[3].slice(0, 8), day, window: `${hm(lo)}-${hm(hi)}`, windowMin: min(hi - lo), segments: imp.length, peak,
  sumMin: min(sum), implWallMin: min(wall), ratio: wall ? +(sum / wall).toFixed(2) : null, reviewWallMin: rev.length ? min(union(rev)) : 0,
  eitherWallMin: min(union([...imp, ...rev])), stalledMin: min(stalled) }));
```
