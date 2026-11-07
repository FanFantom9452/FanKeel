---
status: design-intent
last_verified: 2026-11-08
---

# CLI 2.1.319 花費（station-77）Implementation Plan

**Goal:** 讓沒有對話紀錄的 CLI 2.1.319 session，由 Stop hook 把每一輪的 usage 記進登記簿 entry 的 `usage` 欄位，station 的花費列因此不再是 `$0`。
**Architecture:** 新增純函式 `lib/hookusage.js`（從 hook payload 取一輪的 usage、折進 entry 的 `usage`），`hooks/stop.js` 只在 `transcript_path` 沒有檔案時呼叫它。station 的計價本來就讀 entry 的 `usage`（`lib/station.js:632` `cost: usage && usage.models ? prices.costOf(usage.models) : null`），所以不改 station；有 transcript 的 session 照舊由 `hooks/leave.js` 在 SessionEnd 用 transcript 整個覆寫。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴。
**Spec:** `../records/task-20261107T175528/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（HEAD cbe611029）、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- `lib/*.js` 是純函式、直接被測；`lib/` 不得 require `scripts/` 或 `hooks/`（CONTRIBUTING.md 的 Core logic 列）。
- `hooks/*.js` 任何路徑都 exit `0`，包括自己的錯誤（Hooks 列）；`hooks/stop.js` 的新程式一律包在 `try`，失敗只當 housekeeping 吞掉。
- 登記簿規則（`docs/90-agent/reference/registry.md`）：只有 hook 寫 `updated` 與 `claims`；本計畫不碰這兩欄。
- 測試：`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」`lib/hookusage.js` 與三個新測試檔都必須 `git add`；`fromPayload`、`addTo` 都由 `hooks/stop.js` 與測試引用。
- `package.json`：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`，`"test:fast"` 另加 `--test-skip-pattern=@slow`；implementer 只跑自己的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加；`lib/hookusage.js` 只用 `node:crypto`。
- CONTRIBUTING.md 的 Maintenance 列：「no new file under `hooks/`」；本計畫沒有新增 hook 檔，只改 `hooks/stop.js`。
- 程式風格照 `hooks/stop.js` 與 `lib/usage.js` 現狀：`lib/` 與 `hooks/` 用 4 空白縮排、單引號、檔頭 `'use strict';`、分號；`tests/stop-hook.test.js` 用 2 空白，`tests/station-gather-cache.test.js` 用 4 空白，新測試檔各自跟同類既有檔。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 commit 由 controller 在 land 處理，不在本計畫。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）；本計畫改到的檔都在 1500 行以內（`hooks/stop.js` 83 行、`registry.md` 853 行、`station.md` 小於 1500 行）。
- 用量 bucket 的形狀釘在 `lib/usage.js:23`：`{ input, output, cacheRead, cacheWrite5m, cacheWrite1h }`，`lib/prices.js` `costOf` 讀這五欄；`lib/hookusage.js` 必須產出同一形狀。
- 不動 `hooks/gate.js`、`scripts/station.js`、`assets/station/i18n.js`（別組擁有）。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案。

## Risks

- 沒有任何證據顯示 2.1.319 的 hook payload 帶 usage：repo 內所有 hook 讀的欄位只有 `session_id`、`transcript_path`、`cwd`、`hook_event_name`、`last_assistant_message`、`background_tasks`、`agent_transcript_path`、`reason` 等（`grep payload\.` 於 `hooks/*.js`），`grep total_cost_usd|current_usage` 於 `lib/`、`hooks/` 為零 — Task 1 — 第一步先用真的 `claude -p`（2.1.319）加一個傾印 stdin 的 Stop／SessionEnd hook 看實際欄位；`fromPayload` 只認三種形狀（`payload.usage`、`payload.message.usage`、`payload.context_window.current_usage`），都不見就停下回報，不憑空猜第四種。
- 這台機器上找不到 2.1.319 的對話紀錄位置：`~/.claude/projects/F--ymlab-fankeel/` 只有 `bae6cf91-…jsonl` 一個 session，它是 Desktop 開的，`~/.claude/sessions/29536.json` 記 `"version":"2.1.317"`；沒有任何 `version` 為 2.1.319 的 session 檔，所以無法從檔案系統判定 2.1.319 把紀錄放哪。上一輪 survey（`records/task-20261106T110923/survey.md:22`）已在 `~/.claude`、`AppData/Local`、`AppData/Roaming`、`~/.local`、`~/.config` 以 session id 搜尋（含 `history.jsonl` 內文）皆無，整碟 find 沒完成。`claude --version` 為 2.1.319。`registry.touch` 已把 hook 被告知的 `transcript_path` 記成 `data.transcript`（`lib/registry.js:481`），`lib/detail.js` `findTranscript` 也會用它——Task 1 的傾印會順便印出 `transcript_path` 與該檔是否存在，若檔在別處，station 其實本來就找得到，本計畫的 usage 欄位只是沒有檔案時的後備 — Task 1 — 傾印結果。
- 每輪 Stop 的 usage 是單輪還是累計不明：本計畫把每個 payload 當作一個請求相加，並以請求 id（`message.id`／`request_id`，沒有就用 usage 加 model 加回覆文字的雜湊）去重，最後 50 個 id 留在 `usage.ids`。若傾印顯示欄位其實是整個 session 的累計，`addTo` 會重複計算 — Task 1 — 傾印時連跑兩輪，比較第二輪的數字是否包含第一輪。
- `usage` 多出 `source`、`ids` 兩個鍵，既有讀者（`lib/station.js:590`、`:631-634`）只讀 `models`、`subagents`、`requests`、`wakes`；`hooks/leave.js` 有 transcript 時整個換掉它 — Task 2 — 站台測試釘住有這兩個鍵時 `row.cost.usd` 仍等於 `prices.costOf(models).usd`。
- hook 只在 `transcript_path` 沒有檔案時寫：有檔案的 session 絕不能被 hook 的數字蓋掉或加倍 — Task 2 — 測試釘住「檔案存在則 entry 沒有 `usage`」，以及「已有沒有 `source: 'hook'` 的 `usage`（transcript 總數）則 `addTo` 回 `null`」。
- agent（SubagentStop）的 usage 不在本計畫：`usage.subagents` 在沒有 transcript 的 session 仍為空，花費列只有主對話那部分 — 不屬任何 task — 兩輪後如果使用者要求 agent 部分，另開 TODO。

## Task 1: 傾印真實 payload，並寫 `fromPayload` / `addTo`

**Files:**
- Modify: `lib/hookusage.js` — 新檔：`fromPayload`、`addTo`
- Test: `tests/hookusage.test.js`

**Interfaces:**
- Consumes: none
- Produces: `fromPayload(payload: object) → { id: string, model: string, usage: object } | null`（`usage` 是 Anthropic 原生形狀：`input_tokens`、`output_tokens`、`cache_read_input_tokens`、`cache_creation_input_tokens`、可選 `cache_creation: { ephemeral_5m_input_tokens, ephemeral_1h_input_tokens }`）；`addTo(prev: object | undefined, got: { id, model, usage }) → object | null`（回新的 `usage`：`{ requests, models, wakes: 0, source: 'hook', ids }`，`models` 與 `lib/usage.js` 同形；回 `null` 表示不該寫：`prev` 是沒有 `source: 'hook'` 的 transcript 總數，或 `got.id` 已在 `prev.ids`）

**Dispatch:** in-session — 第一步是在這個 session 對真的 `claude` 2.1.319 跑傾印，結果決定 `fromPayload` 認哪種形狀；實作者看不到那份輸出，之後的程式又短，分兩個 context 比一個貴。

- [ ] **Step 1: 傾印 2.1.319 的 hook payload（唯讀，不碰 repo）**

  這步用 `claude -p` 實跑一次，會用掉一次呼叫；它只寫暫存目錄。

  ```sh
  D=$(mktemp -d) && DW=$(cygpath -m "$D") && cat > "$D/dump.js" <<'EOF'
  const fs = require('fs');
  let s = '';
  process.stdin.on('data', (c) => { s += c; }).on('end', () => {
      let p = {};
      try { p = JSON.parse(s); } catch (e) { /* keep {} */ }
      fs.appendFileSync(process.argv[2], JSON.stringify({
          event: p.hook_event_name, keys: Object.keys(p), transcript: p.transcript_path,
          exists: !!p.transcript_path && fs.existsSync(p.transcript_path),
          usage: p.usage || null, message: p.message || null, context_window: p.context_window || null, model: p.model || null,
      }) + '\n');
  });
  EOF
  cat > "$D/settings.json" <<EOF
  {"hooks":{"Stop":[{"hooks":[{"type":"command","command":"node $DW/dump.js $DW/out.jsonl"}]}],"SessionEnd":[{"hooks":[{"type":"command","command":"node $DW/dump.js $DW/out.jsonl"}]}]}}
  EOF
  claude -p "say ok" --settings "$DW/settings.json" --output-format json > "$D/result.json"; cat "$D/out.jsonl"; head -c 600 "$D/result.json"
  ```

  讀輸出：每行 `keys` 是該事件 payload 的鍵；`exists` 為 `false` 就是 2.1.319 沒有把紀錄放在 `transcript_path`。判定：`usage`、`message.usage`、`context_window.current_usage` 其中之一非空且有 model → 直接做 Step 2。三種都空 → 停止這個 task，把 `keys` 與 `result.json` 的 `usage`／`total_cost_usd` 原樣回報給 controller，不要寫 Step 2 之後的程式。再用同一個 `settings.json` 以 `claude -p "say ok again" --continue` 跑第二輪，看 `usage` 是單輪還是包含第一輪，結果記在回報裡。

- [ ] **Step 2: 先寫會失敗的測試**

  Write `tests/hookusage.test.js`:

  ```js
  'use strict';

  // lib/hookusage.js: the usage a hook payload carries for one turn, and how it
  // folds into an entry's `usage` when the session has no transcript.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const { fromPayload, addTo } = require('../lib/hookusage.js');

  const USAGE = { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200 };

  test('fromPayload reads the three payload shapes', () => {
      const flat = fromPayload({ usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
      assert.deepEqual(flat, { id: 'req_1', model: 'claude-sonnet-5-5', usage: USAGE });
      const message = fromPayload({ message: { id: 'msg_1', model: 'claude-sonnet-5-5', usage: USAGE } });
      assert.deepEqual(message, { id: 'msg_1', model: 'claude-sonnet-5-5', usage: USAGE });
      const window = fromPayload({ model: { id: 'claude-opus-5-5', display_name: 'Opus' }, context_window: { current_usage: USAGE } });
      assert.equal(window.model, 'claude-opus-5-5');
      assert.deepEqual(window.usage, USAGE);
      assert.match(window.id, /^[0-9a-f]{40}$/);
  });

  test('fromPayload gives null for a payload with no tokens or no model', () => {
      assert.equal(fromPayload({}), null);
      assert.equal(fromPayload({ hook_event_name: 'Stop', last_assistant_message: 'hi' }), null);
      assert.equal(fromPayload({ usage: USAGE }), null);
      assert.equal(fromPayload({ usage: { input_tokens: 0, output_tokens: 0 }, model: 'claude-sonnet-5-5' }), null);
      assert.equal(fromPayload(null), null);
  });

  test('addTo builds the bucket shape costOf reads, and adds a second turn', () => {
      const one = addTo(undefined, { id: 'a', model: 'claude-sonnet-5-5', usage: USAGE });
      assert.deepEqual(one.models['claude-sonnet-5-5'], { input: 100, output: 50, cacheRead: 1000, cacheWrite5m: 200, cacheWrite1h: 0 });
      assert.equal(one.requests, 1);
      assert.equal(one.source, 'hook');
      assert.deepEqual(one.ids, ['a']);
      const two = addTo(one, { id: 'b', model: 'claude-sonnet-5-5', usage: USAGE });
      assert.equal(two.requests, 2);
      assert.equal(two.models['claude-sonnet-5-5'].input, 200);
      assert.deepEqual(two.ids, ['a', 'b']);
      assert.equal(one.models['claude-sonnet-5-5'].input, 100, 'the previous usage is not mutated');
  });

  test('addTo splits cache writes when the payload does', () => {
      const split = addTo(undefined, { id: 'a', model: 'claude-opus-5-5', usage: { input_tokens: 1, output_tokens: 1, cache_creation: { ephemeral_5m_input_tokens: 7, ephemeral_1h_input_tokens: 9 } } });
      assert.equal(split.models['claude-opus-5-5'].cacheWrite5m, 7);
      assert.equal(split.models['claude-opus-5-5'].cacheWrite1h, 9);
  });

  test('addTo refuses a turn it already counted and a transcript total', () => {
      const one = addTo(undefined, { id: 'a', model: 'claude-sonnet-5-5', usage: USAGE });
      assert.equal(addTo(one, { id: 'a', model: 'claude-sonnet-5-5', usage: USAGE }), null);
      const fromTranscript = { requests: 3, models: { 'claude-sonnet-5-5': { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }, wakes: 0 };
      assert.equal(addTo(fromTranscript, { id: 'z', model: 'claude-sonnet-5-5', usage: USAGE }), null);
  });

  test('addTo keeps only the last 50 ids', () => {
      let usage;
      for (let i = 0; i < 60; i++) usage = addTo(usage, { id: 'id' + i, model: 'claude-sonnet-5-5', usage: USAGE });
      assert.equal(usage.ids.length, 50);
      assert.equal(usage.ids[0], 'id10');
      assert.equal(usage.requests, 60);
  });
  ```

- [ ] **Step 3: 跑測試，確認失敗**

  ```
  node --test tests/hookusage.test.js
  ```

  預期整個檔失敗於 `Cannot find module '../lib/hookusage.js'`。

- [ ] **Step 4: 寫實作**

  Write `lib/hookusage.js`:

  ```js
  'use strict';

  // What one hook payload says a turn spent, for a session that has no
  // transcript to read it from (station-77: CLI 2.1.319 writes none where
  // `lib/detail.js` looks). `hooks/stop.js` calls `fromPayload` each turn and
  // folds the result into the entry's `usage` with `addTo`; a session with a
  // transcript never comes here, `hooks/leave.js` reads that whole.
  //
  // The entry's `usage.models` has the shape `lib/usage.js` builds and
  // `lib/prices.js` `costOf` reads, so the station prices it without knowing
  // where it came from. `source: 'hook'` says it did not come from a
  // transcript, which is also what lets `addTo` refuse to add to one that did.
  const crypto = require('node:crypto');

  const MAX_IDS = 50;
  const TOKEN_KEYS = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'];

  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const hasTokens = (u) => isObj(u) && TOKEN_KEYS.some((k) => num(u[k]) > 0);

  // `model` is a string in a hook payload and `{ id, display_name }` in a status
  // line's; both are read.
  function modelOf(v) {
      if (typeof v === 'string' && v) return v;
      if (isObj(v) && typeof v.id === 'string' && v.id) return v.id;
      return null;
  }

  // The usage of one turn, from the first of three shapes that has tokens and a
  // model. `id` is the request's own when the payload names one, else a hash of
  // what the turn said, so the same Stop firing twice counts once.
  function fromPayload(payload) {
      if (!isObj(payload)) return null;
      const message = isObj(payload.message) ? payload.message : null;
      const window = isObj(payload.context_window) ? payload.context_window : null;
      const shapes = [
          { usage: payload.usage, model: payload.model, id: payload.request_id },
          { usage: message && message.usage, model: message && message.model, id: message && message.id },
          { usage: window && window.current_usage, model: payload.model, id: null },
      ];
      for (const s of shapes) {
          const model = modelOf(s.model);
          if (!model || !hasTokens(s.usage)) continue;
          const id = typeof s.id === 'string' && s.id ? s.id
              : crypto.createHash('sha1').update(JSON.stringify([model, s.usage, payload.last_assistant_message || ''])).digest('hex');
          return { id, model, usage: s.usage };
      }
      return null;
  }

  const blank = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });

  // `prev` plus one turn, as a new object; `null` when nothing should be written
  // — `prev` is a transcript total (no `source: 'hook'`), or this turn is
  // already in `prev.ids`.
  function addTo(prev, got) {
      if (isObj(prev) && prev.source !== 'hook') return null;
      const base = isObj(prev) ? prev : { requests: 0, models: {}, ids: [] };
      const ids = Array.isArray(base.ids) ? base.ids : [];
      if (ids.includes(got.id)) return null;
      const models = {};
      for (const [id, m] of Object.entries(base.models || {})) models[id] = Object.assign(blank(), m);
      const m = models[got.model] || (models[got.model] = blank());
      const u = got.usage;
      m.input += num(u.input_tokens);
      m.output += num(u.output_tokens);
      m.cacheRead += num(u.cache_read_input_tokens);
      if (isObj(u.cache_creation)) {
          m.cacheWrite5m += num(u.cache_creation.ephemeral_5m_input_tokens);
          m.cacheWrite1h += num(u.cache_creation.ephemeral_1h_input_tokens);
      } else {
          m.cacheWrite5m += num(u.cache_creation_input_tokens);
      }
      return { requests: num(base.requests) + 1, models, wakes: 0, source: 'hook', ids: ids.concat(got.id).slice(-MAX_IDS) };
  }

  module.exports = { fromPayload, addTo };
  ```

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/hookusage.test.js
  ```

- [ ] **Step 6: Stage**

  ```
  git add lib/hookusage.js tests/hookusage.test.js
  ```

## Task 2: Stop hook 在沒有 transcript 時記 usage，station 據此計價

**Files:**
- Modify: `hooks/stop.js` — 在 `if (!mine) return;` 之後記 usage
- Modify: `docs/90-agent/reference/registry.md:1-32` — frontmatter 的 `source_of_truth` 與寫入者那一列加 `hooks/stop.js`、`lib/hookusage.js`
- Modify: `docs/90-agent/reference/station.md:1-620` — frontmatter 的 `source_of_truth` 與「Where per-stage spend comes from」那段的「nothing writes cost per prompt」改成實情
- Read: `lib/station.js:499-640` — `gather()` 的 `cost` 怎麼來
- Test: `tests/stop-usage.test.js`
- Test: `tests/station-hook-usage.test.js`

**Interfaces:**
- Consumes: `fromPayload(payload) → { id, model, usage } | null`、`addTo(prev, got) → usage | null`（Task 1）；`registry.update(root, sessionId, change) → boolean`（`change` 回 `false` 即不寫，`lib/registry.js:408`）；`station.gather({ configDir, roots, cwd }) → { registries: [{ sessions: [row] }] }`，`row.cost = prices.costOf(usage.models)`
- Produces: entry 的 `usage` 在無 transcript 的 session 上由 `hooks/stop.js` 寫成 `{ requests, models, wakes: 0, source: 'hook', ids }`；沒有新 export

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的 hook 測試**

  Write `tests/stop-usage.test.js`:

  ```js
  'use strict';

  // hooks/stop.js records the turn's usage into the entry when the session has
  // no transcript on disk (station-77), and only then.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const { execFileSync } = require('node:child_process');
  const mkTmp = require('./tmp.js');

  const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
  const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000f2';
  const USAGE = { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200 };

  function project(extra) {
    const root = mkTmp('fankeel-stop-usage-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const file = path.join(root, '.fankeel', 'sessions', SESSION + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign({
      task: 't', claims: [], stage: 'build', active: false, started: '2026-11-08T00:00:00.000Z', updated: '2026-11-08T00:00:00.000Z',
    }, extra)));
    return { root, file, read: () => JSON.parse(fs.readFileSync(file, 'utf8')) };
  }

  function fire(p, payload) {
    return execFileSync(process.execPath, [HOOK], {
      input: JSON.stringify(Object.assign({ session_id: SESSION, cwd: p.root, hook_event_name: 'Stop', stop_hook_active: false }, payload)),
      encoding: 'utf8',
      env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
    });
  }

  test('a turn with no transcript on disk is recorded in usage', () => {
    const p = project();
    const out = fire(p, { transcript_path: path.join(p.root, 'missing.jsonl'), usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
    assert.equal(out, '');
    const usage = p.read().usage;
    assert.equal(usage.source, 'hook');
    assert.equal(usage.requests, 1);
    assert.deepEqual(usage.models['claude-sonnet-5-5'], { input: 100, output: 50, cacheRead: 1000, cacheWrite5m: 200, cacheWrite1h: 0 });
  });

  test('a second turn adds, and the same turn twice counts once', () => {
    const p = project();
    const base = { transcript_path: path.join(p.root, 'missing.jsonl'), usage: USAGE, model: 'claude-sonnet-5-5' };
    fire(p, Object.assign({ request_id: 'req_1' }, base));
    fire(p, Object.assign({ request_id: 'req_1' }, base));
    assert.equal(p.read().usage.requests, 1);
    fire(p, Object.assign({ request_id: 'req_2' }, base));
    const usage = p.read().usage;
    assert.equal(usage.requests, 2);
    assert.equal(usage.models['claude-sonnet-5-5'].input, 200);
  });

  test('a session whose transcript exists is left alone', () => {
    const p = project();
    const transcript = path.join(p.root, 't.jsonl');
    fs.writeFileSync(transcript, '{}\n');
    fire(p, { transcript_path: transcript, usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
    assert.equal(p.read().usage, undefined);
  });

  test('a transcript total already in the entry is not added to', () => {
    const total = { requests: 3, models: { 'claude-sonnet-5-5': { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }, wakes: 0 };
    const p = project({ usage: total });
    fire(p, { transcript_path: path.join(p.root, 'missing.jsonl'), usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
    assert.deepEqual(p.read().usage, total);
  });

  test('a payload with no usage writes nothing, and the hook still exits clean', () => {
    const p = project();
    const before = fs.readFileSync(p.file, 'utf8');
    assert.equal(fire(p, { transcript_path: path.join(p.root, 'missing.jsonl'), last_assistant_message: 'hi' }), '');
    assert.equal(fs.readFileSync(p.file, 'utf8'), before);
  });
  ```

- [ ] **Step 2: 先寫會失敗的 station 測試**

  Write `tests/station-hook-usage.test.js`:

  ```js
  'use strict';

  // station-77: a row whose entry carries a hook-recorded `usage` and has no
  // transcript anywhere is priced from it, not left at $0.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const registry = require('../lib/registry.js');
  const station = require('../lib/station.js');
  const prices = require('../lib/prices.js');
  const tmp = require('./tmp.js');

  const ID = 'b1111111-1111-4111-8111-111111111111';

  test('a session with no transcript is priced from the usage its hook recorded', () => {
      const base = tmp('fankeel-hook-usage-');
      const cfg = path.join(base, 'cfg');
      const ws = path.join(base, 'ws');
      fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
      fs.mkdirSync(path.join(cfg, 'projects'), { recursive: true });
      registry.ensureLayout(ws);
      const models = { 'claude-sonnet-5-5': { input: 1000000, output: 100000, cacheRead: 2000000, cacheWrite5m: 50000, cacheWrite1h: 0 } };
      const now = new Date().toISOString();
      registry.writeSession(ws, ID, {
          task: 'cli turn', stage: 'build', route: ['survey', 'build'], active: false, claims: [], started: now, updated: now,
          configDir: cfg, ended: { at: now, reason: 'exit' },
          usage: { requests: 2, models, wakes: 0, source: 'hook', ids: ['a', 'b'] },
      });
      const model = station.gather({ configDir: cfg, roots: [ws], cwd: base });
      const row = model.registries.flatMap((r) => r.sessions).find((s) => s.sessionId === ID);
      const expected = prices.costOf(models).usd;
      assert.ok(expected > 0, 'the fixture model is priced');
      assert.equal(row.cost.usd, expected);
      assert.deepEqual(row.cost.priced, ['claude-sonnet-5-5']);
  });
  ```

- [ ] **Step 3: 跑兩個測試，確認失敗**

  ```
  node --test tests/stop-usage.test.js tests/station-hook-usage.test.js
  ```

  預期 `tests/stop-usage.test.js` 的第一、二個 test 失敗（`usage` 為 `undefined`）；`tests/station-hook-usage.test.js` 本來就通過——它釘住的是 station 這一半不必改。

- [ ] **Step 4: 改 `hooks/stop.js`**

  In `hooks/stop.js`, beside the other requires near the top (after `const { refusal } = require('../lib/stop.js');`), add:

  ```js
  const fs = require('node:fs');
  const hookusage = require('../lib/hookusage.js');
  ```

  In `hooks/stop.js`, in `main()`, directly after the line `if (!mine) return;` and before `const now = Date.now();`, add:

  ```js
      // station-77: a session whose transcript is not on disk (CLI 2.1.319)
      // has nothing for `hooks/leave.js` to read at the end, so the turn's own
      // usage is kept as it goes. A session that has a transcript is left to
      // leave.js, which reads it whole and would only be doubled by this.
      try {
          const tp = payload.transcript_path;
          const hasTranscript = typeof tp === 'string' && tp !== '' && fs.existsSync(tp);
          const got = hasTranscript ? null : hookusage.fromPayload(payload);
          if (got) {
              registry.update(root, sid, (d) => {
                  const next = hookusage.addTo(d.usage, got);
                  if (!next) return false;
                  d.usage = next;
              });
          }
      } catch (e) { /* housekeeping */ }
  ```

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/stop-usage.test.js tests/station-hook-usage.test.js tests/stop-hook.test.js tests/stop.test.js tests/leave.test.js
  ```

- [ ] **Step 6: 更新兩頁文件**

  In `docs/90-agent/reference/registry.md`, on line 4 (`source_of_truth:`), append `, hooks/stop.js, lib/hookusage.js` after `hooks/leave.js`. In the writers row (line 32), directly after `` `leave.js` for `ended`, `model`, `usage`, `spend` and `gates`, once, at `SessionEnd` `` add `` ; `stop.js` for `usage` alone, once per turn, only while the transcript path it was told has no file (`lib/hookusage.js`: `source: 'hook'`, the last fifty request ids in `ids`) — `leave.js` replaces it whole when a transcript is there ``.

  In `docs/90-agent/reference/station.md`, on line 4 append `, lib/hookusage.js` to `source_of_truth`. In `### Where per-stage spend comes from`, replace the sentence beginning `` `usage` is a whole-session total with no stage in it, and nothing writes cost `` through `` deliberately. `` with:

  `` `usage` is a whole-session total with no stage in it. `lib/usage.js` reads the transcript whole, once, at the end, deliberately; the one exception is a session with no transcript on disk (CLI 2.1.319), where `hooks/stop.js` adds each turn's usage as it goes (`lib/hookusage.js`) and the row prices that. ``

  Then:

  ```
  node F:/ymlab/fankeel-dist/scripts/todo-check.js
  ```

- [ ] **Step 7: Stage**

  ```
  git add hooks/stop.js tests/stop-usage.test.js tests/station-hook-usage.test.js docs/90-agent/reference/registry.md docs/90-agent/reference/station.md
  ```

## Task 3: 使用者在 station 確認 2.1.319 的 session 花費不是 $0，並結案

**Files:**
- Modify: `docs/90-agent/todo/station-77.md` — 不手改；只由 Step 3 的 `todo.js done` 結案時改動（腳本移走這一條）

**Interfaces:**
- Consumes: Task 1、Task 2 已落地並 commit，plugin 已更新
- Produces: station-77 結案

**Dispatch:** user — 要在真的 2.1.319 CLI 與 station 頁面上看；沒有 subagent 能開 CLI 的互動 session 也不能判斷畫面上的數字合不合。

- [ ] **Step 1: 開一個 2.1.319 CLI session，說一句話**

  使用者在終端機開 `claude`（`claude --version` 為 2.1.319），在這個 repo 說一句話並等回覆結束；用 `/cost` 記下它顯示的總額。

- [ ] **Step 2: 看 station**

  開 station，找到那個 session 的列：花費欄應為非零，且與 `/cost` 的數字相差在一輪的取整範圍內（只有主對話，沒有 agent）。若仍是 `$0.00`：`.fankeel/sessions/<session-id>.json` 的 `usage` 有沒有 `"source": "hook"`？沒有 → Task 1 的傾印顯示 payload 沒帶 usage，回頭看 Risks 第一條；有但花費為零 → `usage.models` 的 model id 是 `prices.js` 不認得的（列上會標 unpriced）。

- [ ] **Step 3: 結案**

  使用者確認後：

  ```
  node F:/ymlab/fankeel-dist/scripts/todo.js done station-77 --sha <sha>
  ```

  `<sha>` 是 Task 2 落地的 commit。

## Coverage

| promise | task |
|---|---|
| station-77 CLI 2.1.319 花費顯示 $0 — `claude --version` 仍是 2.1.319，上輪使用者延後實機確認；do now（使用者在場，一起做） | Task 2（hook 記 usage、station 據此計價）、Task 3（使用者實機確認） |
| find where 2.1.319 keeps its usage, or have the hook record usage in the registry entry itself, so the station can price a session without a transcript | Task 1（傾印真 payload、`fromPayload`／`addTo`）、Task 2（`hooks/stop.js` 寫進 entry）；紀錄位置見 Risks 第二條，這台機器上找不到 |
| Done when a 2.1.319 session's row shows a non-zero spend that matches its usage | Task 2（`tests/station-hook-usage.test.js` 釘住 `row.cost.usd`）、Task 3 |
| registry entry 多一個 usage 欄位（名稱與形狀由本組定），station 沒有 transcript 時用它計價 | Task 1（形狀：`usage.source`、`usage.ids`，`models` 同 `lib/usage.js`）、Task 2 |
