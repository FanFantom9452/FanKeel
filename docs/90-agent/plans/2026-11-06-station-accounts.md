---
status: design-intent
last_verified: 2026-11-06
---

# Station accounts Implementation Plan

**Goal:** the station lists every running session from every Claude account on the machine — Desktop tabs and CLI sessions from extra config dirs — and live page, phone /m and RC rows say which account each runs under, with an account filter once two accounts are open.
**Architecture:** `lib/desktop.js` indexes Claude Desktop's per-account list by readdir; `lib/live.js` keeps `hostSessionId` and reads a config dir's signed-in account; `lib/station.js` `gather` reads `[configDir, ...station.configDirs]` and puts `account` (accountUuid) on every row — Desktop tabs by `hostSessionId` → Desktop folder, everything else by that dir's `.claude.json`. Serialized rows carry it as `accountId` (the name `account` is already the 花費 page's 7d-reset key); `station.accounts` also takes `<uuid first 8>=名稱`. The live page and the phone draw the badge and the filter from the approved mockup, with the twelve review findings fixed.
**Tech Stack:** Node >=22.13, no dependencies, `node --test`; plain ES5-style browser scripts under `assets/station/`.
**Spec:** [../../../.fankeel/build/task-20261106T041101/design.md](../../../.fankeel/build/task-20261106T041101/design.md)

## Global Constraints

From `node F:/ymlab/fankeel-dist/scripts/map.js` (`.fankeel/map.md`), `package.json`, `CONTRIBUTING.md` and the test suite:

- `package.json` `"engines": { "node": ">=22.13" }`, `"private": true`, no `dependencies` — add none.
- `lib/*.js`: pure functions, tested directly; nothing in `lib/` requires `scripts/` or `hooks/` (CONTRIBUTING.md:15).
- Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it (CONTRIBUTING.md:19; `tests/source.test.js:144`).
- Never hand-edit a file `station.js serve` writes (CONTRIBUTING.md:21).
- `docs/01-guide/profile.md`'s key table is generated: after any `KEYS` change run `node scripts/profile-table.js`; `tests/profile-table.test.js:13` asserts the committed page equals the regenerated one.
- `station.accounts`: 1 to 20 pairs, `;`-separated, a name 1 to 24 characters with no `=` or line break, machine profile only, the error text starting `station.accounts is up to 20` (`lib/profile.js:372-390`, `tests/profile-station-accounts.test.js:20-25`).
- No station CSS rule sets text under 11px (`tests/station-css-floor.test.js`).
- `assets/station/live-page.js`: every CJK literal sits in `loc('<group>.<key>', '<中文>')` on one line and every `EN` key is used (`tests/station-module.js` `stringsLeft`, asserted at `tests/station-live-redesign.test.js:148`).
- `assets/station/mobile.js`: `STR.en` and `STR.zh` have the same keys and no English value holds CJK (`tests/station-mobile-page.test.js:177-178`).
- Liveness fixtures name the test process's own pid, the only pid sure to be running (`tests/station-unregistered.test.js:30-33`); scratch dirs come from `tests/tmp.js`.
- A `.claude.json` is read for `oauthAccount.accountUuid` and nothing else — no email, no name (`hooks/pane-limits.ts:57-60`).
- Phone touch targets are at least 44px high (`assets/station/mobile.css:572`, `.mf a{...min-height:44px...}`).
- `lib/` indents four spaces; a test file keeps its own file's indentation.
- Commits use the repository's prefixes: `feat:`, `fix:`, `docs:` (git log). The version number moves only through `scripts/version.js`, at land, never in a task.
- An implementer runs only its own test file; the build session runs `npm run test:fast` before committing a group.
- Plan tooling: a task's `Modify:` files read at most 1500 lines (`READ_CAP`) and number at most 3 (`FILE_CAP`); a file over 1500 lines is named as `path:a-b`.
- The map rows touched: `lib/station.js` (the station's model), `lib/live.js` (which sessions are running), `assets/` (the station page); `docs/90-agent/reference/station.md` is the reference page whose sources paragraph this rewrites.

## Risks

- The serialized session already has `account` — the 花費 page's 7d-reset key from `accountQuota` (`lib/station.js` serialize, read by `assets/station/days-page.js`) — and overwriting it breaks the spend page — Task 3 — the uuid goes out as `accountId`; the task greps `account:` in `serialize` first and leaves that line alone.
- `tests/mobile-model.test.js:30`, `:43`, `:114-115` deep-equal phone row and model shapes — Task 4 — updates exactly those four expectations in the same commit.
- Whether a second account's Desktop tabs write their liveness file into `~/.claude/sessions/` is unverified (only account 904971ae had running sessions on 2026-11-06) — Task 3 — such a tab falls back to its config dir's account; Task 7 writes the gap down as unverified.
- `~/.claude.json` is 101,454 bytes here and `gather` runs every 3 s — Task 3 — one read per config dir per gather through the `signedIn` map.
- 116 Desktop session files sit under one root here — Task 1 — `index` uses readdir only; Task 3 reads a file only for a nameless unregistered Desktop tab.
- Every other station test now reads the real `%LOCALAPPDATA%` (no `desktopRoots`) — Task 3 — the index only annotates rows the config dirs already found, never adds one; the proof test injects `desktopRoots`.
- `days-page.js:663-684` writes `station.accounts` back whole from a map that keeps every `k=v` pair, so uuid pairs reach `parseAccountNames` on the 花費 page's save — Task 2 — the parser accepts them; its test feeds a mixed value.
- A registered row whose process is not running is put on its config dir's current account, which can be wrong for a Desktop session that ended before an account switch — Task 3 — accepted; only a running row has a `hostSessionId` to trace.
- `assets/station/mobile.js` is 2150 lines — Task 6 — every edit sits in 76-1370; the boot code is untouched, so the chips' loading state comes from a computer in state `wait`, not from a fetch flag.
- `docs/90-agent/reference/station.md` cites code as `path:line` with the quoted line, and Tasks 5-6 move lines — Task 7 — runs `node scripts/docs-check.js` and re-points every citation it reports.

## File structure

| file | responsibility |
|---|---|
| `lib/desktop.js` (new) | Claude Desktop's per-account list: where it is, `local_<id>` → account folder, one session file read |
| `lib/live.js` | `runningSessions` keeps `hostSessionId`; `accountOf(configDir)` reads the signed-in account |
| `lib/profile.js` | `station.configDirs` key; `station.accounts` takes `<id8>=名稱`; `accountLabels` |
| `docs/01-guide/profile.md` | regenerated key table |
| `lib/station.js` | `configDirsOf`; `discover`/`gather` over every config dir; `account` on rows; `accountId` in the data file |
| `lib/mobile.js`, `lib/rcseen.js` | `accountId` on every phone row, `accounts` names, rc-seen keeps it |
| `scripts/station.js:1026-1041` | `/station/unreg.json` finds a transcript in any read config dir |
| `assets/station/live-page.js`, `assets/station/live-page.css` | 進行中's badge and filter |
| `assets/station/mobile.js:76-1370`, `assets/station/mobile.css:565-615` | the phone's badge and filter |
| `docs/90-agent/reference/station.md:103-1480`, `docs/01-guide/station.md` | the sources paragraph, the badge, the filter, the new fields |

## Task 1: Desktop index and the signed-in account

**Files:**
- Modify: `lib/desktop.js` — new: `defaultRoots`, `index`, `readSession`
- Modify: `lib/live.js` — `runningSessions` keeps `hostSessionId`; new `accountOf`
- Read: `lib/json.js` — `readObject`
- Read: `tests/tmp.js` — scratch dirs
- Test: `tests/station-desktop.test.js`

**Interfaces:**
- Consumes: none
- Produces: `desktop.defaultRoots`, `desktop.index`, `desktop.readSession`, `live.accountOf`, `hostSessionId` — `defaultRoots(env?) → string[]`; `index(roots: string[]) → Map<'local_<id>', { account: string, file: string }>`; `readSession(file) → { title, cwd, model, cliSessionId, lastActivityAt: number|null, isArchived: boolean } | null`; `accountOf(configDir, home?) → string|null`; each `runningSessions` row gains `hostSessionId: string` (`''` when absent)

**Dispatch:** implementer, opus

1. Write the failing test. In `tests/station-desktop.test.js`, write:

```js
'use strict';
// lib/desktop.js and lib/live.js for the station's accounts
// (docs/90-agent/plans/2026-11-06-station-accounts.md Task 1): Claude Desktop's
// per-account list read by directory alone, a session file read for its title,
// and the account a config dir is signed in to.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const desktop = require('../lib/desktop.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const ACC_C = 'cccccccc-0000-4000-8000-00000000000c';
const ACC_D = 'dddddddd-0000-4000-8000-00000000000d';
const ORG = '0e0e0e0e-0000-4000-8000-0000000000ee';

function deskRoot() {
    const root = tmp('fankeel-desktop-');
    const put = (account, id, body) => {
        const dir = path.join(root, account, ORG);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(Object.assign({ sessionId: id }, body)));
    };
    put(ACC_C, 'local_x', { cliSessionId: 'cli-x', cwd: 'D:\\work\\x', title: '記帳語音輸入的錯字', model: 'claude-opus-5-5', lastActivityAt: 1792019652972, isArchived: false });
    put(ACC_D, 'local_y', { title: 'other' });
    fs.writeFileSync(path.join(root, ACC_D, ORG, 'notes.txt'), 'not a session');
    return root;
}

test('index maps each local_<id> to the account folder it sits under, from readdir alone', () => {
    const idx = desktop.index([deskRoot()]);
    assert.deepEqual([...idx.keys()].sort(), ['local_x', 'local_y']);
    assert.equal(idx.get('local_x').account, ACC_C);
    assert.equal(idx.get('local_y').account, ACC_D);
    assert.ok(idx.get('local_x').file.endsWith(path.join(ACC_C, ORG, 'local_x.json')));
});

test('index of nothing, or of a root that is not there, is empty', () => {
    assert.equal(desktop.index([]).size, 0);
    assert.equal(desktop.index([path.join(tmp('fankeel-desktop-none-'), 'missing')]).size, 0);
    assert.equal(desktop.index(undefined).size, 0);
});

test('readSession takes the fields the station reads, and null from a file that does not parse', () => {
    const root = deskRoot();
    const got = desktop.readSession(desktop.index([root]).get('local_x').file);
    assert.deepEqual(got, { title: '記帳語音輸入的錯字', cwd: 'D:\\work\\x', model: 'claude-opus-5-5', cliSessionId: 'cli-x', lastActivityAt: 1792019652972, isArchived: false });
    const bad = path.join(root, 'bad.json');
    fs.writeFileSync(bad, '{not json');
    assert.equal(desktop.readSession(bad), null);
});

test('defaultRoots finds both Windows layouts under LOCALAPPDATA, and nothing without it', () => {
    const local = tmp('fankeel-localappdata-');
    const a = path.join(local, 'Claude-Data', 'claude_pzs8sxrjxfjjc', 'claude-code-sessions');
    const b = path.join(local, 'Packages', 'Claude_pzs8sxrjxfjjc', 'LocalCache', 'Roaming', 'Claude', 'claude-code-sessions');
    fs.mkdirSync(a, { recursive: true });
    fs.mkdirSync(b, { recursive: true });
    fs.mkdirSync(path.join(local, 'Claude-Data', 'claude_empty'), { recursive: true });
    assert.deepEqual(desktop.defaultRoots({ LOCALAPPDATA: local }).sort(), [a, b].sort());
    assert.deepEqual(desktop.defaultRoots({}), []);
});

test('runningSessions keeps hostSessionId, empty when the file has none', () => {
    const cfg = tmp('fankeel-live-host-');
    fs.mkdirSync(path.join(cfg, 'sessions'));
    fs.writeFileSync(path.join(cfg, 'sessions', '1.json'), JSON.stringify({ pid: process.pid, sessionId: 's-desk', hostSessionId: 'local_x', entrypoint: 'claude-desktop' }));
    fs.writeFileSync(path.join(cfg, 'sessions', '2.json'), JSON.stringify({ pid: process.pid, sessionId: 's-cli', entrypoint: 'cli' }));
    const by = Object.fromEntries(live.runningSessions(cfg).map((r) => [r.sessionId, r.hostSessionId]));
    assert.deepEqual(by, { 's-desk': 'local_x', 's-cli': '' });
});

test('accountOf reads oauthAccount.accountUuid from the dir own .claude.json', () => {
    const cfg = tmp('fankeel-acct-');
    const home = tmp('fankeel-acct-home-');
    fs.writeFileSync(path.join(cfg, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: ACC_C, emailAddress: 'x@y' } }));
    assert.equal(live.accountOf(cfg, home), ACC_C);
});

test('accountOf falls back to the home .claude.json only for the default .claude dir', () => {
    const home = tmp('fankeel-acct-home-');
    fs.mkdirSync(path.join(home, '.claude'));
    fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: ACC_D } }));
    assert.equal(live.accountOf(path.join(home, '.claude'), home), ACC_D);
    const other = tmp('fankeel-acct-other-');
    assert.equal(live.accountOf(other, home), null, 'another dir does not borrow the home file');
    fs.writeFileSync(path.join(other, '.claude.json'), '{broken');
    assert.equal(live.accountOf(other, home), null);
    assert.equal(live.accountOf('', home), null);
});
```

2. Run it and watch it fail (`lib/desktop.js` does not exist):

```
node --test tests/station-desktop.test.js
```

3. Write the minimal implementation. In `lib/desktop.js`, write:

```js
'use strict';
// Claude Desktop's own list of its Code sessions, read so the station can say
// which Claude account a Desktop tab runs under
// (docs/90-agent/plans/2026-11-06-station-accounts.md). Desktop keeps one file
// per session at `claude-code-sessions/<accountUuid>/<orgUuid>/local_<id>.json`
// — fields `cliSessionId`, `cwd`, `title`, `model`, `lastActivityAt`,
// `isArchived`, `bridgeSessionIds` — and a running tab's liveness file
// (`<config>/sessions/<pid>.json`) names the same `local_<id>` as its
// `hostSessionId`. The folder the file sits in is the account; nothing in the
// file has to be read for that.
//
// Nothing here writes, and nothing is cached: the station reads it once per
// gather, by readdir.

const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('./json.js');

const isDir = (p) => {
    try {
        return fs.statSync(p).isDirectory();
    } catch (e) {
        return false;
    }
};
const subdirs = (at) => {
    try {
        return fs.readdirSync(at, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    } catch (e) {
        return [];
    }
};

// Where Desktop keeps the list on Windows, both seen on 2026-11-06: the
// unpackaged install's `%LOCALAPPDATA%/Claude-Data/claude_<id>/` and the Store
// package's `%LOCALAPPDATA%/Packages/Claude_<id>/LocalCache/Roaming/Claude/`.
// Only directories that exist; none without LOCALAPPDATA (any other OS).
function defaultRoots(env) {
    const local = (env || process.env).LOCALAPPDATA;
    if (!local) return [];
    const out = [];
    const under = (dir, prefix, tail) => {
        for (const name of subdirs(dir)) if (name.startsWith(prefix)) out.push(path.join(dir, name, ...tail));
    };
    under(path.join(local, 'Claude-Data'), 'claude_', ['claude-code-sessions']);
    under(path.join(local, 'Packages'), 'Claude_', ['LocalCache', 'Roaming', 'Claude', 'claude-code-sessions']);
    return out.filter(isDir);
}

// `local_<id>` → `{ account, file }` across every root, by readdir alone: 116
// files sat under one root on 2026-11-06, and the station gathers every three
// seconds. The first root to list an id keeps it.
function index(roots) {
    const out = new Map();
    for (const root of Array.isArray(roots) ? roots : []) {
        for (const account of subdirs(root)) {
            for (const org of subdirs(path.join(root, account))) {
                let names;
                try {
                    names = fs.readdirSync(path.join(root, account, org));
                } catch (e) {
                    continue;
                }
                for (const name of names) {
                    if (!/^local_[^.\\/]+\.json$/.test(name)) continue;
                    const id = name.slice(0, -'.json'.length);
                    if (!out.has(id)) out.set(id, { account, file: path.join(root, account, org, name) });
                }
            }
        }
    }
    return out;
}

// One session's file, the fields the station reads; null when it does not parse.
function readSession(file) {
    const d = readObject(file);
    if (!d) return null;
    return {
        title: typeof d.title === 'string' ? d.title : '',
        cwd: typeof d.cwd === 'string' ? d.cwd : '',
        model: typeof d.model === 'string' ? d.model : '',
        cliSessionId: typeof d.cliSessionId === 'string' ? d.cliSessionId : '',
        lastActivityAt: Number.isFinite(d.lastActivityAt) ? d.lastActivityAt : null,
        isArchived: d.isArchived === true,
    };
}

module.exports = { defaultRoots, index, readSession };
```

4. In `lib/live.js`, find the `bridge:` line inside `runningSessions`' `out.push({ ... })`:

```text
            bridge: typeof data.bridgeSessionId === 'string' && data.bridgeSessionId !== '',
```

In `lib/live.js`, add directly below it:

```js
            // station-accounts: a Desktop tab names its host id, `local_<id>`,
            // which lib/desktop.js files under the account it runs on.
            hostSessionId: typeof data.hostSessionId === 'string' ? data.hostSessionId : '',
```

5. In `lib/live.js`, directly above `module.exports`, add:

```js
// station-accounts: the account a config dir is signed in to,
// `oauthAccount.accountUuid` out of its `.claude.json`, and nothing else from
// that file (hooks/pane-limits.ts accountOf reads the same field). Claude Code
// keeps the file beside the home directory when no CLAUDE_CONFIG_DIR is set, so
// the default `<home>/.claude` falls back to `<home>/.claude.json`; any other
// dir does not, because only its own file speaks for it. Null when neither
// reads. `home` is a seam for tests.
function accountOf(configDir, home) {
    const dir = String(configDir == null ? '' : configDir);
    if (!dir) return null;
    const h = home || os.homedir();
    const files = [path.join(dir, '.claude.json')];
    if (path.resolve(dir) === path.resolve(h, '.claude')) files.push(path.join(h, '.claude.json'));
    for (const file of files) {
        const d = readObject(file);
        const id = d && d.oauthAccount && d.oauthAccount.accountUuid;
        if (typeof id === 'string' && id) return id;
    }
    return null;
}
```

and in `lib/live.js` change the export line to:

```js
module.exports = { liveHostId, liveConfigDir, runningSessions, runningIds, readLive, isLive, running, envSession, accountOf };
```

Also extend the `station-57 added ...` comment above `runningSessions` with one sentence: `station-accounts added hostSessionId.`

6. Run it and watch it pass, then the neighbours that read `runningSessions`:

```
node --test tests/station-desktop.test.js tests/live.test.js tests/live-fields.test.js
```

7. `git add lib/desktop.js tests/station-desktop.test.js`, then commit `feat: read Claude Desktop's per-account session list and a config dir's account`.

## Task 2: profile keys for accounts and config dirs

**Files:**
- Modify: `lib/profile.js` — `station.accounts` takes `<id8>=名稱`; new `station.configDirs` with `parseConfigDirs`; new `accountLabels`
- Modify: `docs/01-guide/profile.md` — regenerated table
- Read: `scripts/profile-table.js` — the generator
- Read: `tests/profile-station-accounts.test.js` — the existing contract the parser keeps
- Read: `tests/tmp.js` — scratch dirs
- Test: `tests/profile-station-config-dirs.test.js`

**Interfaces:**
- Consumes: none
- Produces: `station.configDirs`, `profile.accountLabels` — `KEYS['station.configDirs']` stored as one `;`-joined string of absolute dirs; `accountLabels(raw: string) → { [id8: string]: string }`; `parseValue('station.accounts', '<id8>=名稱')` accepted, the id lower-cased

**Dispatch:** implementer, opus

1. Write the failing test. In `tests/profile-station-config-dirs.test.js`, write:

```js
'use strict';
// lib/profile.js: station.configDirs, the extra config dirs the station reads
// (docs/90-agent/plans/2026-11-06-station-accounts.md Task 2), and the
// `<uuid first 8>=名稱` keys station.accounts takes beside the 7d-reset ones.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('station.configDirs takes absolute directories, ;-separated, kept once each', () => {
    assert.deepEqual(profile.parseValue('station.configDirs', ' C:/Users/me/.claude-lab ; D:\\b ;C:/Users/me/.claude-lab'), { value: 'C:/Users/me/.claude-lab;D:\\b' });
    assert.deepEqual(profile.parseValue('station.configDirs', '/home/me/.claude-b'), { value: '/home/me/.claude-b' });
});

test('station.configDirs refuses a relative path, nothing, a line break and more than ten', () => {
    const many = Array.from({ length: 11 }, (_, i) => 'C:/d' + i).join(';');
    for (const raw of ['', ';', 'relative/dir', 'C:/a;b', 'C:/a\nb', many]) {
        const got = profile.parseValue('station.configDirs', raw);
        assert.ok(got.error && got.error.startsWith('station.configDirs is 1 to 10'), JSON.stringify(raw));
    }
});

test('station.configDirs is free text, off the wizard, unset by default, with a row in the guide', () => {
    const spec = profile.KEYS['station.configDirs'];
    assert.ok(spec && spec.free && spec.desc && !spec.desc.includes('\n'));
    assert.equal(spec.builtin, null);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'station.configDirs'), false);
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    assert.ok(page.includes('| `station.configDirs` |'), 'no row on docs/01-guide/profile.md');
});

test('a config dir list written to the machine profile reads back the same', () => {
    const cfg = tmp('fankeel-configdirs-cfg-');
    const res = profile.write(profile.machineFile(cfg), 'station.configDirs', 'D:/claude-b');
    assert.equal(res.ok, true, res.reason);
    assert.equal(profile.read(null, cfg).values['station.configDirs'], 'D:/claude-b');
});

test('station.accounts also takes <uuid first 8>=name, lower-cased, beside the 7d-reset keys', () => {
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=工作;1E4FEB89=研究室'), { value: '4 12:00=工作;1e4feb89=研究室' });
    for (const raw of ['1e4feb8=a', '1e4feb890=a', 'zzzzzzzz=a']) {
        const got = profile.parseValue('station.accounts', raw);
        assert.ok(got.error && got.error.startsWith('station.accounts is up to 20'), raw);
    }
});

test('accountLabels keeps the uuid pairs and leaves the 7d-reset ones to the 花費 page', () => {
    assert.deepEqual(profile.accountLabels('4 12:00=工作;1e4feb89=研究室;904971AE=工作帳號'), { '1e4feb89': '研究室', '904971ae': '工作帳號' });
    assert.deepEqual(profile.accountLabels(undefined), {});
});
```

2. Run it and watch it fail:

```
node --test tests/profile-station-config-dirs.test.js
```

3. In `lib/profile.js`, replace the whole `'station.accounts': { ... },` entry in `KEYS` (keep the comment above it, adding the line `// station-accounts also keys it by an account uuid's first eight characters.`) with:

```js
    'station.accounts': { values: [], builtin: null, free: '分號分隔的 `<星期> HH:MM=名稱` 或 `<帳號 uuid 前 8 碼>=名稱`，如 `4 12:00=工作;1e4feb89=研究室`', desc: '監控站每個帳號顯示的名稱：花費頁以帳號的 7d 重置時間為鍵，進行中頁與手機的帳號標記以帳號 uuid 前 8 碼為鍵；只讀機器層 profile，頁面也寫在機器層' },
    // docs/90-agent/plans/2026-11-06-station-accounts.md: the config dirs the
    // station reads beside its own — one Claude account signs in per config
    // dir. Machine profile only (lib/station.js gather reads it there); free
    // text, checked by `parseConfigDirs`.
    'station.configDirs': { values: [], builtin: null, free: '分號分隔的絕對路徑，例如另一個帳號的 CLAUDE_CONFIG_DIR', desc: '監控站除了自己的 Claude 設定目錄，另外掃描哪些設定目錄裡的 session；只讀機器層 profile' },
```

4. In `lib/profile.js`, replace the body of `parseAccountNames` from `const bad =` to its `return { value: ... };` with:

```js
    const bad = { error: 'station.accounts is up to 20 <weekday> HH:MM=name or <uuid first 8>=name pairs, ;-separated, such as 4 12:00=work;1e4feb89=lab' };
    const items = String(raw).split(';').map((s) => s.trim()).filter(Boolean);
    if (!items.length || items.length > 20) return bad;
    const names = new Map();
    for (const item of items) {
        const i = item.indexOf('=');
        if (i < 1) return bad;
        const typed = item.slice(0, i).trim().replace(/\s+/g, ' ');
        // station-accounts: an account uuid's first eight characters, lower-cased.
        const key = /^[0-9a-f]{8}$/i.test(typed) ? typed.toLowerCase() : typed;
        const name = item.slice(i + 1).trim();
        if (!(/^[0-6] \d\d:\d\d$/.test(key) || /^[0-9a-f]{8}$/.test(key)) || !name || [...name].length > 24 || /[=\r\n]/.test(name)) return bad;
        names.set(key, name);
    }
    return { value: [...names].map(([k, v]) => k + '=' + v).join(';') };
```

5. In `lib/profile.js`, directly below `parseAccountNames`, add:

```js
// `station.configDirs`: 1 to 10 absolute directories, `;`-separated — a
// Windows path carries `:` and may carry `,`, so neither separates. Kept as the
// normalized string, each dir once; lib/station.js splits it on `;`. A dir that
// does not exist is not refused: a drive unplugged today is back tomorrow, and
// the station reads a missing dir as nothing running.
function parseConfigDirs(raw) {
    const bad = { error: 'station.configDirs is 1 to 10 absolute directories, ;-separated, such as C:/Users/me/.claude-lab;D:/claude-b' };
    const list = String(raw).split(';').map((s) => s.trim()).filter(Boolean);
    const absolute = (s) => path.isAbsolute(s) || /^[A-Za-z]:[\\/]/.test(s);
    if (!list.length || list.length > 10 || !list.every(absolute) || list.some((s) => /[\r\n]/.test(s))) return bad;
    return { value: [...new Set(list)].join(';') };
}

// The names `station.accounts` gives accounts by uuid, its `<id8>=名稱` pairs,
// as `{ id8: name }`; the 7d-reset pairs are the 花費 page's and are left out.
// lib/mobile.js sends these to the phone.
function accountLabels(raw) {
    const out = {};
    for (const item of String(raw || '').split(';')) {
        const i = item.indexOf('=');
        if (i < 1) continue;
        const key = item.slice(0, i).trim().toLowerCase();
        if (/^[0-9a-f]{8}$/.test(key)) out[key] = item.slice(i + 1).trim();
    }
    return out;
}
```

6. In `lib/profile.js` `parseValue`, below `if (key === 'station.accounts') return parseAccountNames(raw);`, add:

```js
    if (key === 'station.configDirs') return parseConfigDirs(raw);
```

and in the `module.exports = { ... }` line add `accountLabels` before the closing ` };`.

7. Regenerate the guide's table and run the tests:

```
node scripts/profile-table.js
node --test tests/profile-station-config-dirs.test.js tests/profile-station-accounts.test.js tests/profile-table.test.js tests/profile.test.js
```

8. In `docs/01-guide/profile.md:68-76`, re-point the `lib/profile.js:618-627` citation to where those lines now sit after steps 3-6 (`node scripts/docs-check.js` reports it), then run `node scripts/docs-check.js` until it no longer names `docs/01-guide/profile.md`.

9. `git add tests/profile-station-config-dirs.test.js`, then commit `feat: station.configDirs and uuid keys for station.accounts`.

## Task 3: the station reads every config dir and every account

**Files:**
- Modify: `lib/station.js` — `configDirsOf`; `discover` over every dir; `gather` puts `account` on rows and returns `configDirs`; `unregisteredOf` and `serialize` send `accountId`
- Read: `lib/desktop.js` — `index`, `defaultRoots`, `readSession`
- Read: `lib/live.js` — `runningSessions` rows with `hostSessionId`, `accountOf`
- Read: `lib/profile.js` — `read`, `write`, `machineFile`
- Read: `lib/registry.js` — `ensureLayout`, `writeSession`
- Read: `tests/station-unregistered.test.js` — the fixture pattern copied
- Read: `tests/tmp.js` — scratch dirs
- Test: `tests/station-accounts.test.js`

**Interfaces:**
- Consumes: `desktop.defaultRoots`, `desktop.index`, `desktop.readSession`, `live.accountOf`, `hostSessionId`, `station.configDirs`
- Produces: `gather.account`, `gather.configDirs`, `STATION.accountId` — `gather(opts)` accepts `opts.configDirs: string[]` and `opts.desktopRoots: string[]` (seams); every registry row and every `model.unregistered` row carries `account: string|null` (full accountUuid), unregistered rows also `configDir`; the model carries `configDirs: string[]` (own first); `unregisteredOf` rows and `serialize`'s `sessions[]` / `unregistered[]` carry `accountId: string|null`

**Dispatch:** implementer, opus

1. Write the failing test — the design's proof of done. In `tests/station-accounts.test.js`, write:

```js
'use strict';
// The station reads every account (docs/90-agent/plans/2026-11-06-station-accounts.md
// Task 3, the design's proof of done): two config dirs signed in as A and B,
// the second named by the machine profile's station.configDirs, and a Desktop
// list filing one running tab under account C. Every running session is
// listed, each on its own account.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const station = require('../lib/station.js');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const ACC_A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const ACC_B = 'bbbbbbbb-0000-4000-8000-00000000000b';
const ACC_C = 'cccccccc-0000-4000-8000-00000000000c';
const ORG = '0e0e0e0e-0000-4000-8000-0000000000ee';
const SA = '11111111-0000-4000-8000-0000000000a1';
const SB = '22222222-0000-4000-8000-0000000000b1';
const SC = '33333333-0000-4000-8000-0000000000c1';
const REG = '44444444-0000-4000-8000-0000000000b2';
const S = (model) => JSON.parse(station.serialize(model, {}).replace(/^window\.STATION = /, '').replace(/;\n$/, ''));

// A config dir signed in as `account`, one liveness file per session, every
// file naming the test process's own pid — the one pid sure to be running.
function configDir(base, name, account, sessions) {
    const dir = path.join(base, name);
    fs.mkdirSync(path.join(dir, 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: account, emailAddress: name + '@example.com' } }));
    sessions.forEach((s, i) => fs.writeFileSync(path.join(dir, 'sessions', (i + 1) + '.json'),
        JSON.stringify(Object.assign({ pid: process.pid, startedAt: Date.now() - i * 1000, status: 'idle' }, s))));
    return dir;
}

function machine() {
    const base = tmp('fankeel-station-accounts-');
    const work = path.join(base, 'work');
    fs.mkdirSync(work);
    const a = configDir(base, 'cfg-a', ACC_A, [
        { sessionId: SA, cwd: work, entrypoint: 'cli', name: 'cli on A' },
        { sessionId: SC, cwd: work, entrypoint: 'claude-desktop', name: '', hostSessionId: 'local_x' },
    ]);
    const b = configDir(base, 'cfg-b', ACC_B, [{ sessionId: SB, cwd: work, entrypoint: 'cli', name: 'cli on B' }]);
    const desk = path.join(base, 'desktop');
    fs.mkdirSync(path.join(desk, ACC_C, ORG), { recursive: true });
    fs.writeFileSync(path.join(desk, ACC_C, ORG, 'local_x.json'), JSON.stringify({ sessionId: 'local_x', cliSessionId: SC, cwd: work,
        title: 'Desktop tab on C', model: 'claude-opus-5-5', lastActivityAt: Date.now(), isArchived: false, bridgeSessionIds: [] }));
    assert.equal(profile.write(profile.machineFile(a), 'station.configDirs', b).ok, true);
    return { base, a, b, desk, work };
}

test('every running session is listed, each on its account: A and B by config dir, C by Desktop', () => {
    const m = machine();
    const model = station.gather({ configDir: m.a, details: false, desktopRoots: [m.desk] });
    assert.deepEqual(Object.fromEntries(model.unregistered.map((u) => [u.sessionId, u.account])), { [SA]: ACC_A, [SB]: ACC_B, [SC]: ACC_C });
    assert.deepEqual(model.configDirs, [m.a, m.b]);
    assert.equal(model.unregistered.find((u) => u.sessionId === SB).configDir, m.b);
    assert.equal(model.unregistered.find((u) => u.sessionId === SC).name, 'Desktop tab on C', 'a nameless Desktop tab takes Desktop\'s title');
});

test('serialize carries each account as accountId, on unregistered rows and registered ones', () => {
    const m = machine();
    const root = path.join(m.base, 'ws');
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, REG, { task: 't', stage: 'build', route: ['build'], active: true, started: now, updated: now, configDir: m.b });
    fs.writeFileSync(path.join(m.b, 'sessions', 'reg.json'), JSON.stringify({ pid: process.pid, sessionId: REG, cwd: root, startedAt: Date.now(), entrypoint: 'cli' }));
    const model = station.gather({ configDir: m.a, roots: [root], details: false, desktopRoots: [m.desk] });
    const row = model.registries.find((r) => r.root === root).sessions.find((s) => s.sessionId === REG);
    assert.equal(row.state, 'live');
    assert.equal(row.account, ACC_B);
    const data = S(model);
    assert.equal(data.sessions.find((s) => s.id === REG).accountId, ACC_B);
    assert.deepEqual(Object.fromEntries(data.unregistered.map((u) => [u.id, u.accountId])), { [SA]: ACC_A, [SB]: ACC_B, [SC]: ACC_C });
});

test('configDirs: the station own first, each dir once, and only its own with nothing set', () => {
    const m = machine();
    const once = station.gather({ configDir: m.a, details: false, desktopRoots: [], configDirs: [m.b, m.a, m.b + path.sep] });
    assert.deepEqual(once.configDirs, [m.a, m.b]);
    assert.equal(once.unregistered.filter((u) => u.sessionId === SB).length, 1);
    const alone = station.gather({ configDir: m.b, details: false, desktopRoots: [] });
    assert.deepEqual(alone.configDirs, [m.b]);
    assert.deepEqual(alone.unregistered.map((u) => [u.sessionId, u.account]), [[SB, ACC_B]]);
});

test('a Desktop tab Desktop does not list is on its config dir account; an unreadable .claude.json is null', () => {
    const m = machine();
    fs.writeFileSync(path.join(m.b, '.claude.json'), '{broken');
    const model = station.gather({ configDir: m.a, details: false, desktopRoots: [] });
    assert.equal(model.unregistered.find((u) => u.sessionId === SC).account, ACC_A);
    assert.equal(model.unregistered.find((u) => u.sessionId === SB).account, null);
});
```

2. Run it and watch it fail (today SB is not listed and no row has `account`):

```
node --test tests/station-accounts.test.js
```

3. In `lib/station.js`, below `const live = require('./live.js');`, add:

```js
const desktop = require('./desktop.js');
```

4. In `lib/station.js` `discover`, find the three source loops:

```text
    for (const lead of badge.readLeads(configDir)) add(lead.fields.root);
    for (const s of live.runningSessions(configDir) || []) {
        if (s.cwd) add(registry.findStateRoot(s.cwd));
    }
    for (const root of Object.keys(readRoots(configDir))) add(root);
```

In `lib/station.js`, replace them with:

```js
    // station-accounts: every config dir this station reads (`opts.configDirs`,
    // gather's `configDirsOf`), each for its leads, running sessions and
    // remembered roots; the one dir alone when none is handed.
    const dirs = Array.isArray(opts.configDirs) && opts.configDirs.length ? opts.configDirs : [configDir];
    for (const dir of dirs) {
        for (const lead of badge.readLeads(dir)) add(lead.fields.root);
        for (const s of live.runningSessions(dir) || []) {
            if (s.cwd) add(registry.findStateRoot(s.cwd));
        }
        for (const root of Object.keys(readRoots(dir))) add(root);
    }
```

5. In `lib/station.js`, directly above `function gather(opts) {`, add:

```js
// station-accounts (docs/90-agent/plans/2026-11-06-station-accounts.md): the
// config dirs one station reads — its own first, then the machine profile's
// `station.configDirs` (`;`-separated) — each once by resolved path. One
// account signs in per config dir, so a second account's CLI sessions are
// visible only from its own dir.
function configDirsOf(configDir, extra) {
    const keyOf = (d) => { const r = path.resolve(d); return process.platform === 'win32' ? r.toLowerCase() : r; };
    const out = [configDir];
    const seen = new Set(configDir ? [keyOf(configDir)] : []);
    for (const raw of Array.isArray(extra) ? extra : String(extra || '').split(';')) {
        const d = String(raw || '').trim();
        if (!d || seen.has(keyOf(d))) continue;
        seen.add(keyOf(d));
        out.push(d);
    }
    return out;
}
```

6. In `lib/station.js` `gather`, find:

```text
    const now = typeof opts.now === 'number' ? opts.now : Date.now();
    const found = discover(opts);
```

In `lib/station.js`, replace it with:

```js
    const now = typeof opts.now === 'number' ? opts.now : Date.now();
    const machineProfile = profile.read(null, configDir);
    // `opts.configDirs` and `opts.desktopRoots` are seams: a test names its
    // fake dirs; production reads the machine profile and LOCALAPPDATA.
    const dirs = configDirsOf(configDir, opts.configDirs !== undefined ? opts.configDirs : machineProfile.values['station.configDirs']);
    const desk = desktop.index(Array.isArray(opts.desktopRoots) ? opts.desktopRoots : desktop.defaultRoots());
    // The account a running session is on. A Desktop tab's liveness file names
    // its host id (`hostSessionId`, `local_<id>`), and Desktop files that id
    // under the account's folder; anything else is on the account its config
    // dir's .claude.json is signed in to — one read per dir per gather.
    const signedIn = new Map();
    const accountFor = (dir, row) => {
        const hit = row && row.hostSessionId ? desk.get(row.hostSessionId) : null;
        if (hit) return hit.account;
        if (!signedIn.has(dir)) signedIn.set(dir, live.accountOf(dir));
        return signedIn.get(dir);
    };
    const found = discover(Object.assign({}, opts, { configDirs: dirs }));
```

7. In `lib/station.js` `gather`'s registry loop, find:

```text
            const bridge = Boolean(running && ids && bridged(theirs, sessionId));
```

In `lib/station.js`, add directly below it:

```js
            // Only a running session has a liveness file to name its host; one
            // that is not running is put on its config dir's account.
            const account = accountFor(theirs, running && ids ? rowsIn.get(theirs).find((r) => r.sessionId === sessionId) : null);
```

then in `lib/station.js` change the held-row line `sessions.push(Object.assign({}, held.row, { detailFresh: false, bridge }));` to:

```js
                sessions.push(Object.assign({}, held.row, { detailFresh: false, bridge, account }));
```

and in `lib/station.js`, in the `const row = {` literal, directly below `bridge,`, add:

```js
                account,
```

8. In `lib/station.js` `gather`, find the unregistered block:

```text
    idsIn(configDir);
    // An ended ('down') registry entry whose process still runs with Remote
    // Control attached is a live tab the page would otherwise lose.
    const unregistered = rowsIn.get(configDir)
        .filter((r) => !listed.has(r.sessionId) && (r.bridge || !registered.has(r.sessionId)))
        .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
        .filter((r, i, all) => all.findIndex((x) => x.sessionId === r.sessionId) === i)
        .map((r) => ({ sessionId: r.sessionId, cwd: r.cwd, pid: r.pid, entrypoint: r.entrypoint, name: r.name, status: r.status, bridge: r.bridge, startedAt: r.startedAt }));
```

In `lib/station.js`, replace it with:

```js
    for (const dir of dirs) idsIn(dir);
    // An ended ('down') registry entry whose process still runs with Remote
    // Control attached is a live tab the page would otherwise lose. Every
    // config dir's running sessions, each carrying the dir it was read from.
    const unregistered = dirs.flatMap((dir) => rowsIn.get(dir).map((r) => Object.assign({ dir }, r)))
        .filter((r) => !listed.has(r.sessionId) && (r.bridge || !registered.has(r.sessionId)))
        .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
        .filter((r, i, all) => all.findIndex((x) => x.sessionId === r.sessionId) === i)
        .map((r) => {
            // A Desktop tab with no name of its own takes the title Desktop gave it.
            const hit = r.hostSessionId ? desk.get(r.hostSessionId) : null;
            const title = !r.name && hit ? ((desktop.readSession(hit.file) || {}).title || '') : '';
            return { sessionId: r.sessionId, cwd: r.cwd, pid: r.pid, entrypoint: r.entrypoint, name: r.name || title, status: r.status,
                bridge: r.bridge, startedAt: r.startedAt, account: accountFor(r.dir, r), configDir: r.dir };
        });
```

9. In `lib/station.js` `gather`'s `return { ... }`, replace `machineProfile: profile.read(null, configDir),` with:

```js
        configDirs: dirs,
        machineProfile,
```

10. In `lib/station.js` `unregisteredOf`, change its final `.map(...)` to:

```js
        .map((u) => ({ id: u.sessionId, cwd: u.cwd, entrypoint: u.entrypoint, name: u.name, status: u.status, bridge: Boolean(u.bridge), started: u.startedAt, accountId: u.account || null }));
```

11. In `lib/station.js` `serialize`'s `sessions:` map, leave `account: q.bySession[s.sessionId] || null,` (the 花費 page's 7d-reset key) untouched and add directly below it:

```js
            // station-accounts: the uuid of the Claude account the session runs under (gather's `account`).
            accountId: s.account || null,
```

12. Run the new test and the station tests that read the same paths:

```
node --test tests/station-accounts.test.js tests/station-unregistered.test.js tests/station.test.js tests/station-gather-cache.test.js tests/station-spend-page.test.js
```

13. `git add tests/station-accounts.test.js`, then commit `feat: the station reads every config dir and puts each session on its account`.

## Task 4: the phone's data carries the account

**Files:**
- Modify: `lib/mobile.js` — `accountId` on every row kind; `accounts` names; peers' names merged; `unregModel` carries it
- Modify: `lib/rcseen.js` — `note` keeps `accountId`
- Modify: `scripts/station.js:1026-1041` — `/station/unreg.json` looks for the transcript in every read config dir
- Read: `lib/station.js` — `unregisteredOf` rows with `accountId`, the model's `configDirs`
- Read: `lib/profile.js` — `accountLabels`, `write`, `machineFile`
- Read: `tests/station-unreg-route.test.js` — the server fixture pattern copied
- Read: `tests/tmp.js` — scratch dirs
- Test: `tests/station-mobile-accounts.test.js`
- Test: `tests/mobile-model.test.js` — four expectations gain the new fields

**Interfaces:**
- Consumes: `gather.account`, `gather.configDirs`, `STATION.accountId`, `profile.accountLabels`
- Produces: `mobile.json accountId`, `mobile.json accounts` — every row of `gates`, `tasks`, `stopped`, `done`, `unregistered`, `rc.live`, `rc.ended` carries `accountId: string|null`; the answer carries `accounts: { [id8]: name }` (this machine's names win, a paired computer's fill the rest); `unregModel(...).accountId`; rc-seen rows keep `accountId`

**Dispatch:** implementer, opus

1. Write the failing test. In `tests/station-mobile-accounts.test.js`, write:

```js
'use strict';
// The phone's data carries each row's account (docs/90-agent/plans/2026-11-06-station-accounts.md
// Task 4): accountId on every row kind, the names station.accounts gives by uuid as `accounts`,
// another computer's names folded in, rc-seen keeping it, and an unregistered session from a
// second config dir read from that dir's own transcript.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const mobile = require('../lib/mobile.js');
const rcseen = require('../lib/rcseen.js');
const profile = require('../lib/profile.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NOW = Date.UTC(2026, 10, 6, 12, 0);
const A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const B = 'bbbbbbbb-0000-4000-8000-00000000000b';
const row = (o) => Object.assign({ sessionId: 's', task: 't', project: '', stage: 'build', route: ['build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, bridge: false, account: A }, o);
const model = (sessions, more) => Object.assign({ registries: [{ root: '/ws/app', profiles: {}, sessions }], unregistered: [],
    machineProfile: { values: { 'station.accounts': '4 12:00=花費名;aaaaaaaa=工作' }, sources: {}, unreadable: [] } }, more);

test('every row kind carries its account as accountId, null when none was read', () => {
    const m = mobile.mobileModel(model([row({ sessionId: 'a', bridge: true }), row({ sessionId: 'b', account: null })], {
        unregistered: [{ sessionId: 'u', cwd: '/w', entrypoint: 'cli', name: 'u', status: 'idle', bridge: true, startedAt: NOW - 6e4, account: B }],
    }), NOW, 'office', new Set(), null, null, [], { rcEnded: [{ id: 'e', kind: 'unreg', task: '', name: 'gone', cwd: '/w', entrypoint: 'cli', last: NOW - 7200e3, accountId: B }] });
    assert.deepEqual(m.tasks.map((x) => [x.id, x.accountId]).sort(), [['a', A], ['b', null]]);
    assert.deepEqual(m.unregistered.map((x) => [x.id, x.accountId]), [['u', B]]);
    assert.deepEqual(m.rc.live.map((x) => [x.id, x.accountId]), [['a', A], ['u', B]]);
    assert.deepEqual(m.rc.ended.map((x) => [x.id, x.accountId]), [['e', B]]);
});

test('accounts: the uuid names station.accounts gives, the 7d-reset ones left to the 花費 page', () => {
    assert.deepEqual(mobile.mobileModel(model([row({})]), NOW, 'office').accounts, { aaaaaaaa: '工作' });
    assert.deepEqual(mobile.mobileModel({ registries: [] }, NOW, 'h').accounts, {});
});

test('another computer\'s account names fill in what this one does not name', () => {
    const peer = { name: 'lab', url: 'https://lab/m', state: 'on', seen: NOW, paired: NOW, refused: false,
        body: { tasks: [], stopped: [], done: [], gates: [], unregistered: [], rc: { live: [], ended: [] }, accounts: { aaaaaaaa: '別名', bbbbbbbb: '研究室' } } };
    const m = mobile.mobileModel(model([row({})]), NOW, 'office', new Set(), null, null, [], { peers: [peer] });
    assert.deepEqual(m.accounts, { aaaaaaaa: '工作', bbbbbbbb: '研究室' });
});

test('rc-seen keeps a session\'s account, so an ended one still shows it', () => {
    const cfg = tmp('fankeel-rcseen-acct-');
    rcseen.note(cfg, [{ id: 'x', kind: 'unreg', name: 'X', cwd: '/x', entrypoint: 'cli', task: '', accountId: B }], NOW);
    assert.equal(rcseen.find(cfg, 'x').accountId, B);
    assert.deepEqual(rcseen.note(cfg, [], NOW + 1000).map((r) => [r.id, r.accountId]), [['x', B]]);
});

test('unregModel carries the account', () => {
    const u = { id: 'u', cwd: '/w', entrypoint: 'cli', name: 'u', status: 'busy', bridge: false, started: NOW, accountId: B };
    assert.equal(mobile.unregModel(u, [], NOW, 'office', true).accountId, B);
});

const line = (o) => JSON.stringify(o) + '\n';
const request = (port, p) => new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path: p }, (res) => {
        let t = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { t += c; });
        res.on('end', () => resolve({ status: res.statusCode, text: t }));
    }).on('error', reject);
});
const was = process.cwd();
test.after(() => process.chdir(was));

test('unreg.json reads a second config dir\'s session from that dir\'s transcript; mobile.json names its account', async () => {
    const base = tmp('fankeel-station-acct-route-');
    const cfg = path.join(base, 'cfg');
    const other = path.join(base, 'cfg-b');
    const side = path.join(base, 'side');
    const U = 'dddddddd-0000-4000-8000-00000000000d';
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(other, 'sessions'), { recursive: true });
    fs.mkdirSync(side);
    fs.writeFileSync(path.join(other, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: B } }));
    fs.writeFileSync(path.join(other, 'sessions', 'u.json'), JSON.stringify({ pid: process.pid, sessionId: U, cwd: side, entrypoint: 'cli', name: 'b job', status: 'busy', startedAt: Date.now() }));
    const proj = path.join(other, 'projects', 'side');
    fs.mkdirSync(proj, { recursive: true });
    fs.writeFileSync(path.join(proj, U + '.jsonl'), line({ type: 'user', timestamp: '2026-11-06T11:00:00.000Z', message: { role: 'user', content: 'on account b' } }));
    assert.equal(profile.write(profile.machineFile(cfg), 'station.configDirs', other).ok, true);
    assert.equal(profile.write(profile.machineFile(cfg), 'station.accounts', 'bbbbbbbb=研究室').ok, true);
    process.chdir(base);
    const s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, open: false,
        tailscaleRun: () => ({ status: 1, stdout: '', stderr: 'no tailscale in a test' }), probeGet: async () => ({ status: 404 }) });
    try {
        const port = Number(new URL(s.url).port);
        const r = await request(port, '/station/unreg.json?id=' + U);
        assert.equal(r.status, 200, r.text);
        assert.deepEqual(JSON.parse(r.text).chat.map((x) => [x.role, x.text]), [['desktop', 'on account b']]);
        const m = JSON.parse((await request(port, '/station/mobile.json')).text);
        assert.equal(m.unregistered.find((x) => x.id === U).accountId, B);
        assert.equal(m.accounts.bbbbbbbb, '研究室');
    } finally {
        s.close();
    }
});
```

2. Run it and watch it fail:

```
node --test tests/station-mobile-accounts.test.js
```

3. In `lib/mobile.js`, below `const registry = require('./registry.js');`, add:

```js
const profile = require('./profile.js');
```

4. In `lib/mobile.js`, replace `function base(root, s) { ... }` with:

```js
// What every list's row carries, and nothing else of the entry. station-accounts:
// `accountId` is the account uuid lib/station.js gather put on the row as `account`.
function base(root, s) {
    return { id: s.sessionId, root, task: s.task || '', project: s.project || tail(root), stage: s.stage || '', route: Array.isArray(s.route) ? s.route : [], accountId: s.account || null };
}
```

(the comment line `// What every list's row carries, and nothing else of the entry.` above the old function goes; the new block carries it).

5. In `lib/mobile.js` `unregOf`, inside the mapped object add `accountId: u.accountId || null,` after `machine: String(host || ''),`. In `rcLive`, the `reg` map's object ends `..., machine: name, accountId: s.account || null }` and the `un` map's object ends `..., machine: name, accountId: u.accountId }`. In `lib/mobile.js` `mobileModel`, the `ended` map's object ends `..., machine: name, accountId: x.accountId || null }`, and the `own` object becomes:

```js
    const own = {
        host: name, at: now, device, gates, tasks, stopped, done: done.slice(0, DONE_MAX), others: Array.isArray(others) ? others : [],
        unregistered: unregOf(model, hidden, name), rc: { live: rcLive(model, hidden, name), ended },
        // station-accounts: the names station.accounts gives by account uuid (lib/profile.js accountLabels).
        accounts: profile.accountLabels(model && model.machineProfile && model.machineProfile.values ? model.machineProfile.values['station.accounts'] : ''),
    };
```

6. In `lib/mobile.js` `merge`, add `accounts: Object.assign({}, own.accounts),` to the `Object.assign({}, own, { ... })` literal, and directly below `if (!b || (p.state !== 'on' && p.state !== 'off')) continue;` add:

```js
        // station-accounts: another computer's names fill in an account this one does not name.
        if (b.accounts && typeof b.accounts === 'object') {
            for (const [k, v] of Object.entries(b.accounts)) {
                if (typeof v === 'string' && !Object.prototype.hasOwnProperty.call(out.accounts, k)) out.accounts[k] = v;
            }
        }
```

7. In `lib/mobile.js` `unregModel`, add `accountId: u.accountId || null,` to the returned object after `entrypoint: u.entrypoint || '',`.

8. In `lib/rcseen.js` `note`, replace the `const row = { ... };` line with:

```js
        const row = { id: r.id, kind: r.kind === 'reg' ? 'reg' : 'unreg', name: r.name || '', cwd: r.cwd || '', entrypoint: r.entrypoint || '', task: r.task || '', accountId: r.accountId || null, last: now };
```

9. In `scripts/station.js`, in the `/station/unreg.json` branch, find:

```text
            const file = detail.transcriptOf(configDir, id);
```

In `scripts/station.js`, replace it with:

```js
            // station-accounts: a session from another config dir (station.configDirs) keeps its transcript there.
            const file = (Array.isArray(model.configDirs) && model.configDirs.length ? model.configDirs : [configDir])
                .map((d) => detail.transcriptOf(d, id)).find(Boolean) || null;
```

10. In `tests/mobile-model.test.js`, update the four shape expectations: line 30's `m.gates[0]` object gains `accountId: null` before `machine: 'ymlab-pc'`; line 43's key list becomes `['accountId', 'attached', 'away', 'background', 'gate', 'holdUntil', 'id', 'last', 'machine', 'project', 'root', 'route', 'stage', 'state', 'task', 'updated']`; lines 114 and 115 each gain `accounts: {},` after `rc: { live: [], ended: [] },`.

11. Run them and watch them pass:

```
node --test tests/station-mobile-accounts.test.js tests/mobile-model.test.js tests/mobile-sources.test.js tests/rcseen.test.js tests/station-unreg-route.test.js
```

12. `git add tests/station-mobile-accounts.test.js`, then commit `feat: phone rows carry their account; unreg.json reads any config dir`.

## Task 5: 進行中's account badge and filter

**Files:**
- Modify: `assets/station/live-page.js` — badge on rows, the 帳號 seg, the kept 未登記 header
- Modify: `assets/station/live-page.css` — badge and filter rules with the review fixes
- Read: `.fankeel/build/2026-11-06-station-accounts/mockup.html` — the approved blocks `live-account-badge`, `live-account-filter`
- Read: `tests/station-module.js` — `page`, `stringsLeft`
- Test: `tests/station-live-accounts.test.js`

**Interfaces:**
- Consumes: `STATION.accountId`, `station.accounts` — `S.sessions[].accountId`, `S.unregistered[].accountId`, `S.profiles.machine.values['station.accounts']`; `o.redraw` (station.js `modOpts`)
- Produces: `live-account-badge`, `live-account-filter` — `FK_LIVE.unreg(S)[].accountId`; `data-lv-acct` buttons

**Dispatch:** implementer, opus

1. Write the failing test. In `tests/station-live-accounts.test.js`, write:

```js
'use strict';
// 進行中's account badge and filter (docs/90-agent/plans/2026-11-06-station-accounts.md Task 5;
// mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks live-account-badge and
// live-account-filter), with the mockup review's fixes: a scale padding, an error state, the
// link's active and disabled states, the 未登記 header kept when the filter empties it, logical
// margins, dir="auto" names, and the pressed button's focus ring outside its fill.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'live-page.css'), 'utf8');
const NOW = Date.parse('2026-11-06T09:00:00.000Z');
const iso = (m) => new Date(NOW - m * 60000).toISOString();
const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
const s = (id, accountId, o) => Object.assign({ id, root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', task: 'Task ' + id, route: ['survey', 'build'], stage: 'build',
    state: 'live', started: iso(60), updated: iso(5), usd: 0, agentUsd: 0, gateAt: null, accountId }, o);
const u = (id, accountId) => ({ id, cwd: 'D:\\w\\' + id, entrypoint: 'cli', name: 'job ' + id, status: 'idle', bridge: false, started: NOW - 6e5, accountId });
const prof = (v) => ({ machine: { values: { 'station.accounts': v }, sources: {}, unreadable: [] }, projects: {} });

function bound(S, lang) {
    const on = [];
    const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
    const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null, activeElement: null,
        addEventListener(type, fn) { if (/live-page\.js/.test(new Error().stack)) on.push([type, fn]); } };
    const { win } = page(['tip.js', 'live-page.js'], {}, { document });
    if (lang) win.FK_I18N = { lang };
    let draws = 0;
    const draw = () => win.FK_LIVE.page(S, { names: {}, now: NOW, redraw: () => { draws += 1; } });
    const pick = (id, disabled) => on.forEach(([t, fn]) => {
        if (t === 'click') fn({ target: { closest: (sel) => (sel === '[data-lv-acct]' ? { disabled: Boolean(disabled), getAttribute: () => id } : null) } });
    });
    return { draw, pick, draws: () => draws, EN: win.FK_LIVE.EN };
}

test('every open row carries its account: the station.accounts name, else the first eight in mono', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B, { state: 'stale' })], unregistered: [u('u1', A)], profiles: prof('4 12:00=花費名;904971ae=工作') };
    const html = bound(S).draw();
    assert.equal((html.match(/data-block="live-account-badge"/g) || []).length, 3);
    assert.match(html, /<span class="lv-acct" data-block="live-account-badge" title="帳號：工作（904971ae）">[\s\S]*?<span class="lv-acct-n" dir="auto">工作<\/span><span class="hm-sr">，帳號<\/span>/);
    assert.match(html, /<span class="lv-acct un" data-block="live-account-badge"[^>]*>[\s\S]*?<span class="lv-acct-n">1e4feb89<\/span>/);
});

test('rows that carry no account draw neither badge nor filter, as before', () => {
    const html = bound({ sessions: [s('aaaa0001', null), s('bbbb0002', null)], unregistered: [u('u1', null)] }).draw();
    assert.doesNotMatch(html, /live-account-badge|live-account-filter/);
});

test('one account draws badges and no filter; two draw the 帳號 seg with counts', () => {
    assert.doesNotMatch(bound({ sessions: [s('aaaa0001', A)], unregistered: [u('u1', A)] }).draw(), /live-account-filter/);
    const html = bound({ sessions: [s('aaaa0001', A), s('bbbb0002', B, { state: 'stale' })], unregistered: [u('u1', A)], profiles: prof('904971ae=工作') }).draw();
    assert.match(html, /<div class="lv-acf" data-block="live-account-filter">/);
    assert.match(html, /<button type="button" data-lv-acct="" data-key="lv-acct-all" aria-pressed="true"><span class="lv-acf-n">全部<\/span><b class="n">3<\/b><\/button>/);
    assert.match(html, /data-lv-acct="904971ae" data-key="lv-acct-904971ae" aria-pressed="false" title="工作">[\s\S]*?<span class="lv-acf-n" dir="auto">工作<\/span><b class="n">2<\/b>/);
    assert.match(html, /data-lv-acct="1e4feb89"[^>]*>[\s\S]*?<span class="lv-acf-n mono">1e4feb89<\/span><b class="n">1<\/b>/);
});

test('a pick narrows every card; 未登記 keeps its header with a line; 全部 brings all back; a disabled one does nothing', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B)], unregistered: [u('u1', A)] };
    const b = bound(S);
    b.draw();
    b.pick('1e4feb89');
    assert.equal(b.draws(), 1, 'a pick redraws');
    const html = b.draw();
    assert.match(html, /data-lv-acct="1e4feb89" data-key="lv-acct-1e4feb89" aria-pressed="true"/);
    assert.ok(html.includes('href="#/s/bbbb0002"'));
    assert.ok(!html.includes('href="#/s/aaaa0001"'));
    assert.match(html, /data-block="live-unreg"[\s\S]*?<span class="kn z">0<\/span>[\s\S]*?<p class="lv-unreg-none" role="status">這個帳號沒有未登記的 session<\/p>/);
    b.pick('aaaaaaaa', true);
    assert.equal(b.draws(), 1, 'a disabled button is not a pick');
    b.pick('');
    assert.ok(b.draw().includes('href="#/s/aaaa0001"'));
});

test('an unreadable account is the error state; a named account with nothing open is disabled', () => {
    const html = bound({ sessions: [s('aaaa0001', A), s('cccc0003', null)], unregistered: [], profiles: prof('904971ae=工作;aaaaaaaa=舊帳號') }).draw();
    assert.match(html, /<button type="button" data-lv-acct="unknown" data-key="lv-acct-unknown" aria-pressed="false" class="err" title="[^"]+">/);
    assert.match(html, /<span class="lv-acct err" data-block="live-account-badge"/);
    assert.match(html, /data-lv-acct="aaaaaaaa"[^>]*disabled>/);
});

test('a picked account whose sessions all went says so, with 看全部帳號', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B)], unregistered: [u('u1', A)], profiles: prof('1e4feb89=研究室') };
    const b = bound(S);
    b.draw();
    b.pick('1e4feb89');
    S.sessions = [s('aaaa0001', A), s('dddd0004', null)];
    assert.match(b.draw(), /<p class="lv-acf-none" role="status"><span class="t">「<b dir="auto">研究室<\/b>」現在沒有開著的 session；用這個帳號在 Desktop 或 CLI 開一個，就會列在這裡。<\/span><button type="button" class="lnk" data-lv-acct="" data-key="lv-acct-back">看全部帳號<\/button><\/p>/);
});

test('a long name is cut in the middle, so two that differ only at the end still read apart', () => {
    const html = bound({ sessions: [s('aaaa0001', A), s('bbbb0002', B)], profiles: prof('904971ae=Lab shared account group one;1e4feb89=Lab shared account group two') }).draw();
    assert.match(html, /<span class="lv-acct-n" dir="auto">Lab shared…one<\/span>/);
    assert.match(html, /<span class="lv-acct-n" dir="auto">Lab shared…two<\/span>/);
});

test('in English the badge and the filter carry no CJK, and every string is keyed', () => {
    const b = bound({ sessions: [s('aaaa0001', A), s('cccc0003', null)], unregistered: [u('u1', B)], profiles: prof('904971ae=work') }, 'en');
    const head = /data-block="live-account-filter"[\s\S]*?<\/div><\/div>/.exec(b.draw())[0];
    assert.doesNotMatch(head, /[\u3400-\u9fff\uff00-\uffef]/);
    assert.deepEqual(stringsLeft('live-page.js', b.EN), []);
});

test('the css: a scale padding, the error, active and disabled states, logical margins, the focus ring outside the fill', () => {
    const rules = CSS.split('\n').filter((l) => /\.lv-acf|\.lv-acct|\.lv-unreg-none/.test(l)).join('\n');
    assert.match(rules, /\.lv-acf \.seg button\{[^}]*padding:0 8px/);
    assert.doesNotMatch(rules, /padding:0 12px/);
    assert.match(rules, /\.lv-acf \.seg button:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
    assert.doesNotMatch(rules, /outline-offset:-2px/);
    for (const re of [/\.lv-acf \.seg button\.err\{/, /\.lv-acf \.lnk:active\{/, /\.lv-acf \.lnk:disabled\{/, /\.lv-acf \.seg button:disabled\{/, /\.lv-acct\{[^}]*margin-inline-end:8px/]) assert.match(rules, re);
});
```

2. Run it and watch it fail:

```
node --test tests/station-live-accounts.test.js
```

3. In `assets/station/live-page.js`, add to the `EN` table, after `'lv.notBack': 'not back yet',`:

```js
        'lv.acct': 'Account',
        'lv.acctAll': 'All',
        'lv.acctSr': ', account',
        'lv.acctTitle': 'Account: {name} ({id})',
        'lv.acctUnnamed': 'Account: unnamed ({id}); name it with station.accounts in the profile',
        'lv.acctUnknown': 'Unknown',
        'lv.acctUnknownWhy': 'This session\'s account could not be read: its config dir has no .claude.json, or no oauthAccount in it',
        'lv.acctIdle': 'No open session now',
        'lv.acctNone': '“{name}” has no open session now; open one with this account in Desktop or the CLI and it is listed here.',
        'lv.acctNoneUnknown': 'No open session has an unreadable account now.',
        'lv.acctBack': 'Show every account',
        'lv.unregNone': 'No unregistered session on this account',
```

4. In `assets/station/live-page.js`, directly below the `var CHEV = ...;` statement, add:

```js
    // station-accounts (mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks
    // live-account-badge and live-account-filter): a session's account is its uuid's first eight
    // characters (`accountId`, lib/station.js serialize), named by the machine profile's
    // `station.accounts` `<id8>=名稱` pairs, else the id itself in mono. One whose account could
    // not be read is 'unknown', the filter's error state. A page whose rows carry no account at
    // all (a file written before this) draws neither the badge nor the filter.
    var USER = '<svg class="ico acct-i" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';
    var ALERT = '<svg class="ico acct-i" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>';
    var acct = '', redraw = null;
    function idOf(x) { return x && x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown'; }
    function acctNames(S) {
        var mp = S && S.profiles && S.profiles.machine && S.profiles.machine.values;
        var out = {};
        String((mp && mp['station.accounts']) || '').split(';').forEach(function (p) {
            var i = p.indexOf('='), k = i > 0 ? p.slice(0, i).trim().toLowerCase() : '';
            if (/^[0-9a-f]{8}$/.test(k)) out[k] = p.slice(i + 1).trim();
        });
        return out;
    }
    // A long name is cut in the middle, so two names that differ only at the end still read apart.
    function midCut(s, n) {
        var c = Array.from(String(s || ''));
        return c.length <= n ? c.join('') : c.slice(0, n - 4).join('') + '…' + c.slice(-3).join('');
    }
    function unknownWhy() { return loc('lv.acctUnknownWhy', '讀不到這個 session 的帳號：它的設定目錄沒有 .claude.json，或裡面沒有 oauthAccount'); }
    function badge(x, o) {
        var id = idOf(x), sr = '<span class="hm-sr">' + esc(loc('lv.acctSr', '，帳號')) + '</span>';
        if (id === 'unknown') {
            return '<span class="lv-acct err" data-block="live-account-badge" title="' + esc(unknownWhy()) + '">' + ALERT
                + '<span class="lv-acct-n">' + esc(loc('lv.acctUnknown', '帳號不明')) + '</span>' + sr + '</span>';
        }
        var name = o.acctNames[id] || '';
        var tip = name ? loc('lv.acctTitle', '帳號：{name}（{id}）', { name: name, id: id }) : loc('lv.acctUnnamed', '帳號：未命名（{id}），可用 profile 的 station.accounts 取名', { id: id });
        return '<span class="lv-acct' + (name ? '' : ' un') + '" data-block="live-account-badge" title="' + esc(tip) + '">' + USER
            + '<span class="lv-acct-n"' + (name ? ' dir="auto"' : '') + '>' + esc(name ? midCut(name, 14) : id) + '</span>' + sr + '</span>';
    }
    // The accounts the open rows carry, most rows first and 'unknown' last, then each account
    // station.accounts names that has no open session, at 0 (drawn disabled).
    function accounts(rows, names) {
        var n = {}, order = [];
        rows.forEach(function (x) {
            var id = idOf(x);
            if (!Object.prototype.hasOwnProperty.call(n, id)) { n[id] = 0; order.push(id); }
            n[id] += 1;
        });
        var list = order.map(function (id) { return { id: id, n: n[id] }; }).sort(function (a, b) {
            return (a.id === 'unknown') - (b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1);
        });
        Object.keys(names).sort().forEach(function (id) { if (!Object.prototype.hasOwnProperty.call(n, id)) list.push({ id: id, n: 0 }); });
        return list;
    }
    // The 帳號 seg in the head (live-account-filter), drawn only with two accounts or more open:
    // 全部, then one button an account with its count. The pressed one's focus ring sits outside
    // its fill (live-page.css). A picked account whose sessions have all gone says so, with a way back.
    function filterHtml(list, pick, o) {
        var total = 0;
        list.forEach(function (a) { total += a.n; });
        var btn = function (a) {
            var unknown = a.id === 'unknown', name = unknown ? '' : o.acctNames[a.id] || '';
            var tip = !a.n ? loc('lv.acctIdle', '現在沒有開著的 session') : unknown ? unknownWhy() : name;
            var label = unknown ? ALERT + '<span class="lv-acf-n">' + esc(loc('lv.acctUnknown', '帳號不明')) + '</span>'
                : USER + '<span class="lv-acf-n' + (name ? '' : ' mono') + '"' + (name ? ' dir="auto"' : '') + '>' + esc(name || a.id) + '</span>';
            return '<button type="button" data-lv-acct="' + esc(a.id) + '" data-key="lv-acct-' + esc(a.id) + '" aria-pressed="' + (pick === a.id) + '"'
                + (unknown ? ' class="err"' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + (a.n ? '' : ' disabled') + '>' + label + '<b class="n">' + a.n + '</b></button>';
        };
        var gone = pick && !list.some(function (a) { return a.id === pick && a.n; });
        var named = '<b dir="auto">' + esc(o.acctNames[pick] || pick) + '</b>';
        var none = !gone ? '' : '<p class="lv-acf-none" role="status"><span class="t">'
            + (pick === 'unknown' ? esc(loc('lv.acctNoneUnknown', '現在沒有帳號不明的 session。'))
                : loc('lv.acctNone', '「{name}」現在沒有開著的 session；用這個帳號在 Desktop 或 CLI 開一個，就會列在這裡。', { name: named }))
            + '</span><button type="button" class="lnk" data-lv-acct="" data-key="lv-acct-back">' + esc(loc('lv.acctBack', '看全部帳號')) + '</button></p>';
        return '<div class="lv-acf" data-block="live-account-filter"><span class="lv-acf-l" id="lv-acf-l">' + esc(loc('lv.acct', '帳號')) + '</span>'
            + '<div class="seg" role="group" aria-labelledby="lv-acf-l"><button type="button" data-lv-acct="" data-key="lv-acct-all" aria-pressed="' + !pick + '"><span class="lv-acf-n">'
            + esc(loc('lv.acctAll', '全部')) + '</span><b class="n">' + total + '</b></button>' + list.map(btn).join('') + '</div>' + none + '</div>';
    }
```

5. In `assets/station/live-page.js` `bind()`, replace the click listener with:

```js
        doc.addEventListener('click', function (e) {
            var t = e.target, sm = t && typeof t.closest === 'function' ? t.closest('summary[data-lv-sum]') : null;
            if (sm && sm.parentNode) openUn[sm.getAttribute('data-lv-sum')] = !sm.parentNode.open;
            // The 帳號 seg and 看全部帳號: pick, redraw, and keep the focus on what is picked.
            var b = t && typeof t.closest === 'function' ? t.closest('[data-lv-acct]') : null;
            if (!b || b.disabled) return;
            acct = b.getAttribute('data-lv-acct') || '';
            if (!redraw) return;
            redraw();
            var again = typeof doc.querySelector === 'function' ? doc.querySelector('[data-key="lv-acct-' + (acct || 'all') + '"]') : null;
            if (again && typeof again.focus === 'function') again.focus();
        });
```

6. In `assets/station/live-page.js` `row(s, kind, o)`, change `'<span class="hm-lv-p">' + chip(s, o) + rc(s.bridge) + '</span>'` to:

```js
            + '<span class="hm-lv-p">' + chip(s, o) + (o.badges ? badge(s, o) : '') + rc(s.bridge) + '</span>'
```

7. In `assets/station/live-page.js`, in `unreg(S)`'s mapped object add `accountId: u.accountId || null` after `started: u.started`. Replace `unregRow` and `unregCard` with:

```js
    // An unregistered row is not a link: no registry, so no session page to open.
    function unregRow(u, o) {
        var busy = u.status === 'busy';
        return '<div class="hm-lv sxu">'
            + '<span class="lv-mk ' + (busy ? 'busy' : 'idle') + '" aria-hidden="true"></span>'
            + '<span class="hm-lv-p"><span class="lv-ent">' + esc(u.via) + '</span>' + (o.badges ? badge(u, o) : '') + rc(u.bridge) + '</span>'
            + '<span class="hm-lv-t' + (u.name ? '' : ' un') + '">' + esc(u.label) + '</span>'
            + '<span class="lv-cwd" title="' + esc(u.cwd || '') + '">' + esc(u.cwd || '') + '</span>'
            + '<span class="lv-st' + (busy ? ' busy' : '') + '">' + (busy ? loc('lv.busy', '忙碌') : loc('lv.idle', '閒置')) + '</span>'
            + '<span class="hm-lv-r">' + loc('lv.since', '開始 {t}', { t: since(u.started, o.now) }) + '</span>'
            + '</div>';
    }
    // Not drawn when no unregistered session is open; kept with its header, a 0 and one line
    // when the account filter leaves it empty, so the group does not vanish under a pick.
    function unregCard(list, o, total) {
        if (!total) return '';
        var t = loc('lv.unreg', '未登記');
        return '<section class="dcard sx-unreg" data-block="live-unreg" aria-label="' + esc(t) + '">'
            + '<div class="dcard-h">' + kit().icon('sessions') + '<b>' + t + '</b><span class="kn' + (list.length ? '' : ' z') + '">' + list.length + '</span>'
            + '<span class="sp"></span><span class="sx-hnote" title="' + esc(loc('lv.unregWhy', '沒跑過 /fankeel 的，或 fankeel 裡已結束、仍掛著 Remote Control 的')) + '">' + loc('lv.unregNote', '還開著、fankeel 沒在追的 session') + '</span></div>'
            + (list.length ? '<div class="dlist">' + list.map(function (u) { return unregRow(u, o); }).join('') + '</div>'
                : '<p class="lv-unreg-none" role="status">' + esc(loc('lv.unregNone', '這個帳號沒有未登記的 session')) + '</p>') + '</section>';
    }
```

8. In `assets/station/live-page.js`, replace `function page(S, o) { ... }` with:

```js
    function page(S, o) {
        o = o || {};
        bind();
        redraw = typeof o.redraw === 'function' ? o.redraw : null;
        var names = acctNames(S);
        var all = (S && S.sessions) || [], g = groups(all), n = g.wait.length + g.run.length + g.stop.length;
        var un = unreg(S), open = g.wait.concat(g.run, g.stop, un);
        var known = open.some(function (x) { return x.accountId; });
        var list = known ? accounts(open, names) : [];
        var shown = list.filter(function (a) { return a.n > 0; }).length >= 2;
        var pick = shown && list.some(function (a) { return a.id === acct; }) ? acct : '';
        var keep = function (x) { return !pick || idOf(x) === pick; };
        var opt = { names: o.names || {}, now: isFinite(o.now) ? o.now : Date.now(), clear: o.clear, acctNames: names, badges: known };
        return '<div class="sxp" data-block="live-page">'
            + '<div class="phead khead sxh" data-block="live-head"><nav class="subtabs" aria-label="Sessions">'
            + '<a href="#/live" aria-current="page">' + loc('lv.live', '進行中') + '<b class="kn">' + n + '</b></a>'
            + '<a href="#/sessions">' + loc('lv.all', '全部') + '<b class="kn">' + all.length + '</b></a></nav>' + (shown ? filterHtml(list, pick, opt) : '') + '</div>'
            + card('wait', g.wait.filter(keep), opt) + card('run', g.run.filter(keep), opt) + card('stop', g.stop.filter(keep), opt)
            + unregCard(un.filter(keep), opt, un.length) + '</div>';
    }
```

9. In `assets/station/live-page.css`, append (the mockup's rules with the review fixes: seg padding 12px → 8px; the focus ring moved outside the pressed fill — `--keel` against `--inset` is about 5.3:1 light and 6.1:1 dark, and 2px width plus 2px offset fit the seg's 4px padding that `.seg`'s overflow would otherwise clip; the error state; `.lnk` active and disabled; logical margins):

```css
/* station-accounts (mockup .fankeel/build/2026-11-06-station-accounts/mockup.html): a row's account (live-account-badge) */
.lv-acct{display:inline-flex;align-items:center;gap:4px;flex:none;max-width:16em;min-width:0;margin-inline-end:8px;font:500 12px var(--f-ui);line-height:18px;color:var(--ink2)}
.lv-acct .acct-i{flex:none;width:12px;height:12px;color:var(--muted)}
.lv-acct-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lv-acct.un .lv-acct-n{font:12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--muted)}
.lv-acct.err,.lv-acct.err .acct-i{color:var(--stale-ink)}
/* the 帳號 seg in the head (live-account-filter), the spend page's seg */
.lv-acf{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;margin-inline-start:auto;min-width:0}
.lv-acf-l{flex:none;font-size:12px;color:var(--ink2)}
.lv-acf .seg{padding:4px}
.lv-acf .seg button{display:inline-flex;align-items:center;gap:8px;min-height:32px;max-width:16em;padding:0 8px;touch-action:manipulation;user-select:none;transition:transform 120ms ease-out,background-color 160ms ease-out}
.lv-acf .seg button .acct-i{flex:none;width:12px;height:12px}
.lv-acf-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lv-acf-n.mono{font-family:var(--f-mono);font-variant-numeric:tabular-nums}
.lv-acf .seg .n{font:600 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--muted)}
.lv-acf .seg button[aria-pressed="true"] .n{color:inherit}
.lv-acf .seg button:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.lv-acf .seg button:active{transform:scale(.97)}
.lv-acf .seg button:disabled{cursor:not-allowed;color:var(--faint)}
.lv-acf .seg button:disabled:hover{color:var(--faint)}
.lv-acf .seg button.err{color:var(--stale-ink)}
.lv-acf .seg button.err[aria-pressed="true"]{background:var(--stale-ink);color:var(--panel)}
.lv-acf-none{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;margin:0;font-size:12px;line-height:1.7;color:var(--ink2)}
.lv-acf-none b{font-weight:600;color:var(--ink)}
.lv-acf .lnk{min-height:28px;padding:0 4px;border:0;background:none;font:600 12px var(--f-ui);color:var(--keel-deep);text-decoration:underline;text-underline-offset:3px;cursor:pointer;touch-action:manipulation}
.lv-acf .lnk:focus-visible{outline:2px solid var(--keel);outline-offset:2px;border-radius:4px}
.lv-acf .lnk:active{color:var(--ink);transform:translateY(1px)}
.lv-acf .lnk:disabled{color:var(--faint);text-decoration:none;cursor:not-allowed}
@media (hover:hover) and (pointer:fine){.lv-acf .lnk:hover{color:var(--ink)}}
@media (pointer:coarse){.lv-acf .seg button,.lv-acf .lnk{min-height:44px}}
.lv-unreg-none{margin:0;padding:8px 16px;font-size:12px;line-height:1.7;color:var(--muted)}
@media (prefers-reduced-motion:reduce){.lv-acf .seg button{transition:none}.lv-acf .seg button:active,.lv-acf .lnk:active{transform:none}}
```

10. Run it and the live page's neighbours:

```
node --test tests/station-live-accounts.test.js tests/station-live-redesign.test.js tests/station-live-unregistered.test.js tests/station-live-subs.test.js tests/station-css-floor.test.js
```

11. `git add tests/station-live-accounts.test.js`, then commit `feat: account badge and filter on the live page`.

## Task 6: the phone's account badge and filter

**Files:**
- Modify: `assets/station/mobile.js:76-1370` — strings, the `i-user` symbol, `?a=` in `parseRoute` and `screen`, the badge on every row kind, the account chips, the kept 未登記 header
- Modify: `assets/station/mobile.css:565-615` — badge and chip rules with the review fixes
- Read: `.fankeel/build/2026-11-06-station-accounts/mockup.html` — the approved blocks `m-account-badge`, `m-account-filter`
- Test: `tests/station-mobile-account-ui.test.js`

**Interfaces:**
- Consumes: `mobile.json accountId`, `mobile.json accounts`
- Produces: `m-account-badge`, `m-account-filter` — parseRoute returns `acct` from an a= query (an id8 or unknown); the chips link to the home hash with a= set

**Dispatch:** implementer, opus

1. Write the failing test. In `tests/station-mobile-account-ui.test.js`, write:

```js
'use strict';
// The phone's account badge and filter (docs/90-agent/plans/2026-11-06-station-accounts.md Task 6;
// mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks m-account-badge and
// m-account-filter), with the mockup review's fixes: the whole name reachable by touch, names that
// differ only at the end kept apart, every chip state, logical margins, dir="auto" names, and the
// 未登記 group kept with its header when the filter empties it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const NOW = Date.UTC(2026, 10, 6, 12, 0);
const APP = { mode: 'app', open: {} };
const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
const task = (id, accountId, o) => Object.assign({ id, root: '/r', task: 'T ' + id, project: 'app', stage: 'build', route: ['build'], gate: false, updated: NOW - 6e4,
    state: 'running', attached: false, background: [], last: null, holdUntil: null, machine: 'office', accountId }, o);
const ur = (id, accountId) => ({ id, cwd: 'D:\\w\\' + id, entrypoint: 'cli', name: 'job ' + id, status: 'busy', bridge: false, started: NOW - 6e5, machine: 'office', accountId });
const M = (o) => Object.assign({ host: 'office', at: NOW, device: null, gates: [], stopped: [], done: [], others: [], tasks: [], unregistered: [], rc: { live: [], ended: [] },
    machines: [{ name: 'office', url: null, state: 'on', me: true, seen: NOW, paired: null, refused: false, n: 0 }], accounts: {} }, o);
const home = (m, hash) => P.screen(m, P.parseRoute(hash || '#/'), NOW, APP);

test('parseRoute reads ?a= beside ?m=', () => {
    assert.deepEqual(P.parseRoute('#/?a=1e4feb89'), { view: 'home', id: null, pair: null, acct: '1e4feb89' });
    assert.deepEqual(P.parseRoute('#/?m=lab&a=unknown'), { view: 'home', id: null, pair: null, pick: 'lab', acct: 'unknown' });
    assert.deepEqual(P.parseRoute('#/?a=nothex!!'), { view: 'home', id: null, pair: null });
    assert.deepEqual(P.parseRoute('#/?m=lab'), { view: 'home', id: null, pair: null, pick: 'lab' });
});

test('every row carries its account: the name station.accounts gives, else the first eight in mono', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', B)], unregistered: [ur('u1', A)], accounts: { '904971ae': '工作' } }));
    assert.equal((h.match(/data-block="m-account-badge"/g) || []).length, 3);
    assert.match(h, /<span class="acct" data-block="m-account-badge" title="帳號：工作（904971ae）">[\s\S]*?<span class="acct-n" dir="auto">工作<\/span>/);
    assert.match(h, /<span class="acct un" data-block="m-account-badge"[^>]*>[\s\S]*?<span class="acct-n">1e4feb89<\/span>/);
});

test('rows that carry no account draw neither badge nor filter', () => {
    assert.doesNotMatch(home(M({ tasks: [task('t1', null)] })), /m-account-badge|m-account-filter/);
});

test('a long name is cut in the middle on the row, whole on its chip', () => {
    const accounts = { '904971ae': '研究室共用帳號-第一組', '1e4feb89': '研究室共用帳號-第二組' };
    const h = home(M({ tasks: [task('t1', A), task('t2', B)], accounts }));
    assert.match(h, /<span class="acct-n" dir="auto">研究室共用帳…第一組<\/span>/);
    assert.match(h, /<span class="acct-n" dir="auto">研究室共用帳…第二組<\/span>/);
    assert.match(h, /data-block="m-account-filter"[\s\S]*?<span class="acf-n" dir="auto">研究室共用帳號-第一組<\/span>/);
});

test('one account with a long name says the whole name once under the title, with no chips', () => {
    const h = home(M({ tasks: [task('t1', B)], accounts: { '1e4feb89': '研究室共用帳號-第二組' } }));
    assert.match(h, /<p class="m-acf-one" data-block="m-account-filter">[\s\S]*?<b dir="auto">研究室共用帳號-第二組<\/b>/);
    assert.doesNotMatch(h, /aria-label="依帳號篩選"/);
});

const TWO = () => M({ tasks: [task('t1', A), task('t2', A), task('t3', B)], unregistered: [ur('u1', A)], accounts: { '904971ae': '工作' } });

test('two accounts: 全部 then one chip an account, counted, each a #/?a= link', () => {
    const h = home(TWO());
    assert.match(h, /<a href="#\/" data-acct="" aria-current="true"><span class="chip"><span class="acf-n">全部<\/span><b class="n">4<\/b>/);
    assert.match(h, /<a href="#\/\?a=904971ae" data-acct="904971ae">[\s\S]*?<b class="n">3<\/b>/);
    assert.match(h, /<a href="#\/\?a=1e4feb89" data-acct="1e4feb89">[\s\S]*?<span class="acf-n mono">1e4feb89<\/span><b class="n">1<\/b>/);
});

test('a pick narrows the lists and keeps 未登記 with its header and a line', () => {
    const h = home(TWO(), '#/?a=1e4feb89');
    assert.match(h, /<a href="#\/\?a=1e4feb89" data-acct="1e4feb89" aria-current="true">/);
    assert.match(h, /T t3/);
    assert.doesNotMatch(h, /T t1|T t2|job u1/);
    assert.match(h, /data-block="list-unregistered"><p class="gh">[\s\S]*?<span class="n">0<\/span>[\s\S]*?<p class="ur-none" role="status">這個帳號沒有未登記的 session<\/p>/);
});

test('a named account with nothing open is a disabled chip; picked, it says so with 看全部帳號', () => {
    const h = home(M({ tasks: [task('t1', A), task('t3', B)], accounts: { '904971ae': '工作', aaaaaaaa: '舊帳號' } }), '#/?a=aaaaaaaa');
    assert.match(h, /<span class="dis" aria-disabled="true"[^>]*><span class="chip">[\s\S]*?舊帳號/);
    assert.match(h, /<p class="m-acf-none" role="status"><span>「舊帳號」現在沒有開著的 session。<\/span><a href="#\/" data-acct="">看全部帳號<\/a><\/p>/);
});

test('an unreadable account is the error state; a computer still loading marks the chips loading', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', null)],
        machines: [{ name: 'office', state: 'on', me: true, seen: NOW, n: 2 }, { name: 'lab', state: 'wait', me: false, seen: null, n: 0 }] }));
    assert.match(h, /<a href="#\/\?a=unknown" data-acct="unknown" class="err"/);
    assert.match(h, /<span class="acct err" data-block="m-account-badge"/);
    assert.match(h, /<nav class="mf" aria-label="依帳號篩選" aria-busy="true">/);
    assert.match(h, /<p class="m-acf-wait"/);
});

test('RC rows carry the badge too', () => {
    const m = M({ tasks: [task('t1', A)], rc: { live: [Object.assign(ur('u9', B), { kind: 'unreg' })], ended: [] } });
    assert.match(P.screen(m, P.parseRoute('#/rc'), NOW, APP), /data-block="m-rc-live"[\s\S]*?data-block="m-account-badge"/);
});

test('the css: a scale padding, hover, active, disabled, loading and error states, logical margins', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    const rules = css.split('\n').filter((l) => /\.m-acf|\.acct\b|\.acct-n|\.ur-none/.test(l)).join('\n');
    assert.match(rules, /\.m-acf \.mf \.chip\{[^}]*padding:0 16px/);
    assert.doesNotMatch(rules, /padding:0 12px/);
    for (const re of [/\.m-acf \.mf a:hover \.chip\{/, /\.m-acf \.mf a:active \.chip\{/, /\.m-acf \.mf \.dis \.chip\{/, /\.m-acf \.mf\[aria-busy="true"\]/,
        /\.m-acf \.mf a\.err \.chip/, /\.m-acf-none a:active\{/, /\.m-acf-none\{[^}]*margin-inline-end:16px/, /\.acct\{[^}]*margin-inline-end:4px/]) assert.match(rules, re);
    assert.doesNotMatch(rules, /margin:0 16px 0 0/);
});
```

2. Run it and watch it fail:

```
node --test tests/station-mobile-account-ui.test.js
```

3. In `assets/station/mobile.js`, in `STR.zh`, add a line directly below the line that begins `'mf.label': '依電腦篩選'`:

```js
            'acf.label': '依帳號篩選', 'acf.all': '全部', 'acf.unknown': '帳號不明', 'acf.unknownWhy': '讀不到這個 session 的帳號', 'acf.idle': '{name}，現在沒有開著的 session',
            'acf.none': '「{name}」現在沒有開著的 session。', 'acf.noneUnknown': '現在沒有帳號不明的 session。', 'acf.back': '看全部帳號', 'acf.wait': '還在等其他電腦的資料，數字可能不完整', 'acf.one': '帳號：',
            'acct.sr': '，帳號', 'acct.title': '帳號：{name}（{id}）', 'acct.unnamed': '帳號：未命名（{id}）', 'ur.noneAcct': '這個帳號沒有未登記的 session',
```

and in `STR.en`, below the line that begins `'mf.label': 'Filter by computer'`, in `assets/station/mobile.js` add:

```js
            'acf.label': 'Filter by account', 'acf.all': 'All', 'acf.unknown': 'Unknown', 'acf.unknownWhy': 'This session\'s account could not be read', 'acf.idle': '{name}, no open session now',
            'acf.none': '“{name}” has no open session now.', 'acf.noneUnknown': 'No open session has an unreadable account now.', 'acf.back': 'Show every account', 'acf.wait': 'Still waiting for another computer; the counts may be short', 'acf.one': 'Account: ',
            'acct.sr': ', account', 'acct.title': 'Account: {name} ({id})', 'acct.unnamed': 'Account: unnamed ({id})', 'ur.noneAcct': 'No unregistered session on this account',
```

4. In `assets/station/mobile.js`'s sprite, directly above the `        + '</svg>';` that follows the `i-flag` symbol, add:

```js
        + '<symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></symbol>'
```

5. In `assets/station/mobile.js` `parseRoute`, replace from `var pick = q >= 0 ? ...` through its last `return` with:

```js
        var query = q >= 0 ? h.slice(q + 1) : '';
        var pick = q >= 0 ? ((/(?:^|&)m=([a-z0-9-]+)(?:&|$)/.exec(query) || [])[1] || null) : null;
        // station-accounts: one account's rows, by its uuid's first eight characters or 'unknown'.
        var acct = q >= 0 ? ((/(?:^|&)a=([0-9a-f]{8}|unknown)(?:&|$)/.exec(query) || [])[1] || null) : null;
        if (q >= 0) h = h.slice(0, q);
        var m = /^\/pair\/([A-Za-z0-9]{8})$/.exec(h);
        if (m) return { view: 'home', id: null, pair: m[1].toUpperCase() };
        m = /^\/(?:s|gate|task)\/([0-9A-Za-z-]+)(?:\/(talk|timeline|plan|dispatch|events|gate))?$/.exec(h);
        if (m) return { view: 'chat', id: m[1], pair: null, pane: m[2] || 'talk' };
        m = /^\/m\/([a-z0-9-]+)\/([0-9A-Za-z-]+)(?:\/(talk|timeline|plan|dispatch|events|gate))?$/.exec(h);
        if (m) return { view: 'chat', id: m[2], pair: null, pane: m[3] || 'talk', machine: m[1] };
        m = /^\/u\/([a-z0-9-]+)\/([0-9A-Za-z-]+)(?:\/(talk|events))?$/.exec(h);
        if (m) return { view: 'unreg', id: m[2], pair: null, pane: m[3] || 'talk', machine: m[1] };
        if (h === '/done') return { view: 'done', id: null, pair: null };
        if (h === '/ask') return { view: 'ask', id: null, pair: null };
        var r = { view: h === '/rc' ? 'rc' : 'home', id: null, pair: null };
        if (pick) r.pick = pick;
        if (acct) r.acct = acct;
        return r;
```

6. In `assets/station/mobile.js`, directly below `function wasName(x) { ... }`, add:

```js
    // station-accounts (mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks m-account-badge
    // and m-account-filter): a row's account is its uuid's first eight characters (`accountId`), named by
    // mobile.json's `accounts` (station.accounts' <id8>=名稱 pairs), else the id in mono; 'unknown' when it
    // could not be read, the error state. A phone whose rows carry no account draws neither.
    function acctId(x) { return x && x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown'; }
    function acctName(m, id) { return id !== 'unknown' && m && m.accounts && Object.prototype.hasOwnProperty.call(m.accounts, id) ? String(m.accounts[id]) : ''; }
    function known(m) {
        return [m.tasks, m.stopped, m.unregistered, m.rc && m.rc.live, m.rc && m.rc.ended]
            .some(function (l) { return (l || []).some(function (x) { return x && x.accountId; }); });
    }
    // Cut in the middle, so two names that differ only at the end still read apart on a narrow row;
    // the whole name is on its chip, or under the title when only one account is open.
    function midCut(s, n) {
        var c = Array.from(String(s || ''));
        return c.length <= n ? c.join('') : c.slice(0, n - 4).join('') + '…' + c.slice(-3).join('');
    }
    function acctBadge(m, x) {
        if (!known(m)) return '';
        var id = acctId(x);
        if (id === 'unknown') {
            return '<span class="acct err" data-block="m-account-badge" title="' + esc(t('acf.unknownWhy')) + '">' + ic('alert') + '<span class="acct-n">' + t('acf.unknown') + '</span><span class="vh">' + t('acct.sr') + '</span></span>';
        }
        var name = acctName(m, id);
        var tip = name ? t('acct.title', { name: esc(name), id: id }) : t('acct.unnamed', { id: id });
        return '<span class="acct' + (name ? '' : ' un') + '" data-block="m-account-badge" title="' + tip + '">' + ic('user')
            + '<span class="acct-n"' + (name ? ' dir="auto"' : '') + '>' + esc(name ? midCut(name, 10) : id) + '</span><span class="vh">' + t('acct.sr') + '</span></span>';
    }
    // The accounts the rows carry, most rows first and 'unknown' last, then each named account with
    // nothing open, at 0.
    function acctList(m, rows) {
        var n = {}, order = [];
        rows.forEach(function (x) {
            var id = acctId(x);
            if (!Object.prototype.hasOwnProperty.call(n, id)) { n[id] = 0; order.push(id); }
            n[id] += 1;
        });
        var list = order.map(function (id) { return { id: id, n: n[id] }; })
            .sort(function (a, b) { return (a.id === 'unknown') - (b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1); });
        Object.keys((m && m.accounts) || {}).sort().forEach(function (id) { if (!Object.prototype.hasOwnProperty.call(n, id)) list.push({ id: id, n: 0 }); });
        return list;
    }
    function acctOn(m, rows) { return known(m) && acctList(m, rows).filter(function (a) { return a.n > 0; }).length >= 2; }
    function acctHash(pick, id) {
        var q = [];
        if (pick) q.push('m=' + esc(pick));
        if (id) q.push('a=' + esc(id));
        return '#/' + (q.length ? '?' + q.join('&amp;') : '');
    }
    // The account chips under the title (m-account-filter), only while two accounts or more are open:
    // 全部, then each account, its whole name on the chip; a named one with nothing open disabled; the
    // unreadable one in the error colour. While a paired computer is still in state 'wait' its rows
    // have not arrived, so the counts are marked loading.
    function acctFilter(m, u, rows) {
        if (!known(m)) return '';
        var list = acctList(m, rows);
        var open = list.filter(function (a) { return a.n > 0; });
        if (open.length < 2) {
            var one = open.length === 1 ? acctName(m, open[0].id) : '';
            return Array.from(one).length > 10 ? '<p class="m-acf-one" data-block="m-account-filter">' + ic('user') + '<span>' + t('acf.one') + '<b dir="auto">' + esc(one) + '</b></span></p>' : '';
        }
        var pick = u.acct || '';
        var wait = shown(m).some(function (x) { return x.state === 'wait'; });
        var count = function (k) { return wait ? ic('spin', 'ld') : '<b class="n">' + k + '</b>'; };
        var total = 0;
        open.forEach(function (a) { total += a.n; });
        var chip = function (a) {
            var unknown = a.id === 'unknown', name = acctName(m, a.id);
            var label = unknown ? ic('alert') + '<span class="acf-n">' + t('acf.unknown') + '</span>'
                : ic('user') + '<span class="acf-n' + (name ? '' : ' mono') + '"' + (name ? ' dir="auto"' : '') + '>' + esc(name || a.id) + '</span>';
            if (!a.n) return '<span class="dis" aria-disabled="true" title="' + esc(t('acf.idle', { name: name || a.id })) + '"><span class="chip">' + label + '<b class="n">0</b></span></span>';
            return '<a href="' + acctHash(u.pick, a.id) + '" data-acct="' + esc(a.id) + '"' + (pick === a.id ? ' aria-current="true"' : '')
                + (unknown ? ' class="err" title="' + esc(t('acf.unknownWhy')) + '"' : '') + '><span class="chip">' + label + count(a.n) + '</span></a>';
        };
        var picked = list.filter(function (a) { return a.id === pick; })[0];
        var none = pick && !(picked && picked.n) ? '<p class="m-acf-none" role="status"><span>'
            + (pick === 'unknown' ? t('acf.noneUnknown') : t('acf.none', { name: esc(acctName(m, pick) || pick) })) + '</span><a href="' + acctHash(u.pick, '') + '" data-acct="">' + t('acf.back') + '</a></p>' : '';
        return '<div class="m-acf" data-block="m-account-filter"><nav class="mf" aria-label="' + t('acf.label') + '"' + (wait ? ' aria-busy="true"' : '') + '>'
            + '<a href="' + acctHash(u.pick, '') + '" data-acct=""' + (pick ? '' : ' aria-current="true"') + '><span class="chip"><span class="acf-n">' + t('acf.all') + '</span>' + count(total) + '</span></a>'
            + list.map(chip).join('') + '</nav>' + (wait ? '<p class="m-acf-wait" role="status">' + ic('spin', 'ld') + '<span>' + t('acf.wait') + '</span></p>' : '') + none + '</div>';
    }
```

7. In `assets/station/mobile.js`, put the badge on every row kind: in `urCard`, change `+ '<span class="cr-2">' + (via ? '<span class="ent">' + esc(via) + '</span>' : '')` to `+ '<span class="cr-2">' + (via ? '<span class="ent">' + esc(via) + '</span>' : '') + acctBadge(m, x)`; in `card`, change `stwI(x.stage) + chip(x)` to `stwI(x.stage) + acctBadge(m, x) + chip(x)`; in `askCard`, change `stwI(x.stage) + mtag(m, x, u)` to `stwI(x.stage) + acctBadge(m, x) + mtag(m, x, u)`.

8. In `assets/station/mobile.js` `homeHtml`, directly below `var unreg = (m.unregistered || []).filter(mine);`, add:

```js
        // station-accounts: the chips count what the computer pick shows, then narrow it to one account.
        var pool = tasks.concat(gone, unreg);
        var acct = u.acct && acctOn(m, pool) ? u.acct : '';
        var ofAcct = function (x) { return !acct || acctId(x) === acct; };
        var unregAll = unreg.length;
        tasks = tasks.filter(ofAcct);
        gone = gone.filter(ofAcct);
        unreg = unreg.filter(ofAcct);
```

then in `assets/station/mobile.js`, in the same function, change `var any = tasks.length || gone.length || unreg.length;` to `var any = tasks.length || gone.length || unreg.length || (acct && unregAll);`, replace the `+ (unreg.length ? '<div class="grp-b" data-block="list-unregistered">...' : '');` expression with:

```js
                + (unregAll ? '<div class="grp-b" data-block="list-unregistered"><p class="gh">' + ic('term') + t('grp.unreg') + ' <span class="n">' + unreg.length + '</span></p><p class="ur-why">' + t('ur.why') + '</p>'
                    + (unreg.length ? '<div class="cl">' + unreg.map(function (x) { return urCard(m, x, at, u, {}); }).join('') + '</div>' : '<p class="ur-none" role="status">' + t('ur.noneAcct') + '</p>') + '</div>' : '');
```

and in its `return`, change `+ filterHtml(m, u, 'home') + '</header>'` to `+ filterHtml(m, u, 'home') + acctFilter(m, u, pool) + '</header>'`.

9. In `assets/station/mobile.js` `screen`, change `var v = Object.assign({}, u, { pick: r.pick || null });` to:

```js
        var v = Object.assign({}, u, { pick: r.pick || null, acct: r.acct || null });
```

10. In `assets/station/mobile.css`, directly below `@media (prefers-reduced-motion:reduce){.mf .chip{transition:none}}`, add (the mockup's rules with the review fixes: chip padding 12px → 16px; the badge cut in the middle by mobile.js with the whole name wrapping on its chip; hover, disabled, loading and error chip states; `:active` on 看全部帳號; `margin-inline-end` in place of `margin:0 16px 0 0`):

```css
/* station-accounts (mockup .fankeel/build/2026-11-06-station-accounts/mockup.html): a row's account (m-account-badge) */
.acct{display:inline-flex;align-items:center;gap:4px;flex:none;max-width:9em;min-width:0;margin-inline-end:4px;font:500 12px var(--f-ui);color:var(--ink2)}
.acct .ic{flex:none;width:13px;height:13px;stroke-width:2;color:var(--muted)}
.acct-n{min-width:0;overflow:hidden;white-space:nowrap}
.acct.un .acct-n{font:12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--muted)}
.acct.err,.acct.err .ic{color:var(--stale-ink)}
/* the account chips under the title (m-account-filter): the machine chips, every state */
.m-acf{flex:1 1 100%;min-width:0}
.m-acf .mf a,.m-acf .mf .dis{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;touch-action:manipulation;user-select:none}
.m-acf .mf .chip{gap:8px;height:auto;min-height:32px;padding:0 16px;white-space:normal;text-align:start;transition:transform 120ms ease-out,background-color 160ms ease-out}
.m-acf .acf-n{min-width:0;overflow-wrap:anywhere}
.m-acf .mf .chip .n{font:600 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--muted)}
.m-acf .mf a[aria-current="true"] .chip .n{color:inherit}
@media (hover:hover) and (pointer:fine){.m-acf .mf a:hover .chip{background:var(--wash);color:var(--ink)}}
.m-acf .mf a:active .chip{transform:scale(.97)}
.m-acf .mf .dis .chip{color:var(--faint);box-shadow:inset 0 0 0 1px var(--rule);cursor:not-allowed}
.m-acf .mf a.err .chip,.m-acf .mf a.err .chip .ic{color:var(--stale-ink)}
.m-acf .mf a.err[aria-current="true"] .chip{background:var(--stale-bg);box-shadow:inset 0 0 0 1px var(--stale-ink)}
.m-acf .mf[aria-busy="true"] .chip{color:var(--muted)}
.m-acf .ic.ld{width:12px;height:12px;animation:acf-spin 900ms linear infinite}
@keyframes acf-spin{to{transform:rotate(360deg)}}
.m-acf-wait,.m-acf-one{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;line-height:1.7;color:var(--ink2)}
.m-acf-one b{font-weight:600;color:var(--ink)}
.m-acf-none{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;margin:0;margin-inline-end:16px;font-size:13px;line-height:1.7;color:var(--ink2)}
.m-acf-none b{font-weight:600;color:var(--ink)}
.m-acf-none a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--keel-deep);touch-action:manipulation}
.m-acf-none a:focus-visible{outline:2px solid var(--keel);outline-offset:2px;border-radius:4px}
.m-acf-none a:active{color:var(--ink);transform:translateY(1px)}
.ur-none{margin:0;padding:8px 4px;font-size:13px;line-height:1.7;color:var(--muted)}
@media (prefers-reduced-motion:reduce){.m-acf .mf .chip{transition:none}.m-acf .mf a:active .chip,.m-acf-none a:active{transform:none}.m-acf .ic.ld{animation:none}}
```

11. Run it and the phone's neighbours:

```
node --test tests/station-mobile-account-ui.test.js tests/station-mobile-page.test.js tests/station-mobile-unreg.test.js tests/station-mobile-machines.test.js tests/station-mobile-route.test.js tests/station-css-floor.test.js
```

12. `git add tests/station-mobile-account-ui.test.js`, then commit `feat: account badge and filter on the phone`.

## Task 7: documents for the sources, the badge and the filter

**Files:**
- Modify: `docs/90-agent/reference/station.md:103-1480` — the sources paragraph, 進行中's badge and filter, the phone's, the new data fields
- Modify: `docs/01-guide/station.md` — 進行中 row, a 多個帳號 section
- Modify: `docs/90-agent/reference/subagents.md:595-615,895-900` — re-point `lib/profile.js` citations Task 2 moved
- Read: `scripts/docs-check.js` — re-points moved `path:line` citations

**Interfaces:**
- Consumes: `gather.configDirs`, `STATION.accountId`, `mobile.json accounts`, `live-account-filter`, `m-account-filter`
- Produces: none

**Dispatch:** implementer, opus

1. Write the failing check: run the docs check, which today passes, and grep for the new words, which today are absent:

```
node scripts/docs-check.js
grep -c "station.configDirs" docs/90-agent/reference/station.md docs/01-guide/station.md
```

2. In `docs/90-agent/reference/station.md`, in the sources table, change the row that begins `` | `~/.claude/sessions/<pid>.json`, its `cwd`, walked up | `` to:

```md
| `<config dir>/sessions/<pid>.json`, its `cwd`, walked up, for every config dir the station reads (below) | every registry a running session is in, whether or not it has started a task |
```

3. In `docs/90-agent/reference/station.md`, directly after the sources table and before the paragraph that begins `A root whose`, add:

```md
**Every config dir, every account.** One Claude account signs in per config dir, so the station reads more than its own: `gather` takes `configDirsOf(configDir, station.configDirs)` (`lib/station.js`) — its own dir first, then each dir the machine profile's `station.configDirs` names, once each by resolved path — and reads the leads, the running sessions and `roots.json` above from every one of them; the model carries the list as `configDirs`. Each running session gets `account`, the uuid of the Claude account it runs under. A Desktop tab's liveness file names its host id (`hostSessionId`, `local_<id>`), and Claude Desktop files `claude-code-sessions/<accountUuid>/<orgUuid>/local_<id>.json` under `%LOCALAPPDATA%/Claude-Data/claude_*/` or `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude/`, so the folder that file sits in is its account (`lib/desktop.js` `index`, by readdir alone, 116 files on 2026-11-06). Any other session is on the account `oauthAccount.accountUuid` in its config dir's `.claude.json` names (`lib/live.js` `accountOf`; the default `~/.claude` falls back to `~/.claude.json`, no other dir does), read once per dir per gather. A registered session that is not running has no liveness file, so it is put on its config dir's current account. The data file carries the uuid as `accountId` on every session and unregistered row — `account` there stays the 花費 page's 7d-reset key. Unverified: whether a second account's Desktop tabs write their liveness file into `~/.claude/sessions/`; on 2026-11-06 only one account had running sessions on the machine measured.
```

4. The live page.
   In `docs/90-agent/reference/station.md`, directly after the sentence that ends ``carries the mark `data-block="live-rc"`.``, add:

```md
Once rows carry an account, every row in the four cards shows it, `data-block="live-account-badge"`: the name `station.accounts` gives the uuid's first eight characters, else those eight in mono, a long name cut in the middle, and `帳號不明` in the stale colour for one whose account could not be read. With two accounts or more open, `live-head` also holds `data-block="live-account-filter"`, a 帳號 seg — 全部, then each account with its count, a named account with nothing open disabled — that narrows the four cards; 未登記 keeps its header with a 0 and one line when the pick empties it, and a picked account whose sessions have all gone says so with 看全部帳號 (`assets/station/live-page.js`, `function filterHtml(list, pick, o) {`).
```

5. The phone.
   In `docs/90-agent/reference/station.md`, directly after the phone sentence that ends with `function urCard(m, x, at, u, o) {`).`, add:

```md
Every row, in the lists and on the RC tab, carries its account, `data-block="m-account-badge"`, the name cut in the middle; with two accounts or more the home head has account chips, `data-block="m-account-filter"` (`?a=<id8>` on the hash, beside `?m=`), each carrying the whole name, a named account with nothing open disabled, the unreadable one in the error colour, the counts marked loading while a paired computer is still in state `wait`; with one account whose name the row cut, the head says the whole name once (`assets/station/mobile.js`, `function acctFilter(m, u, rows) {`).
```

6. The data fields.
   In `docs/90-agent/reference/station.md`, at the end of the `mobile.json also carries device` paragraph, add:

```md
Every row of `gates`, `tasks`, `stopped`, `done`, `unregistered` and `rc` carries `accountId`, the uuid of the account it runs under or null, and the answer carries `accounts`, the names `station.accounts` gives by uuid prefix (`lib/profile.js` `accountLabels`) — this computer's names first, a paired computer's filling the rest. `rc-seen.json` keeps `accountId`, and `GET /station/unreg.json` looks for the transcript in every config dir the station reads.
```

7. The guide.
   In `docs/01-guide/station.md`, at the end of the 進行中 row's 看什麼 cell (before its closing ` |`), add the sentence `每列還標出它用哪個 Claude 帳號；開著的 session 分屬兩個帳號以上時，頁首多一排帳號篩選。`. Then, directly above `## 數字怎麼讀`, add:

```md
## 多個帳號

一台電腦可以登入不只一個 Claude 帳號：Desktop 自己記得每個帳號的 session，CLI 則是一個設定目錄（`CLAUDE_CONFIG_DIR`）登入一個帳號。監控站會讀 Desktop 的帳號清單，也會讀你在機器層 profile `station.configDirs` 列出的其他設定目錄，所以另一個帳號開的 session 也列得出來。例如另一個帳號的 CLI 用 `D:/claude-b` 當設定目錄：

    node scripts/task.js profile set station.configDirs D:/claude-b --default

每列 session 都標出它的帳號。帳號沒取名時顯示 uuid 的前 8 碼；要取名，在 `station.accounts` 加上 `<前 8 碼>=名稱`，和花費頁用的 7d 重置時間鍵寫在同一個值裡，例如：

    node scripts/task.js profile set station.accounts "4 12:00=工作;1e4feb89=研究室" --default

開著的 session 分屬兩個帳號以上時，進行中頁頁首與手機首頁會出現帳號篩選；讀不到帳號的 session 標成「帳號不明」。
```

8. Re-point every `path:line` citation the docs check now reports as moved (Task 2 moved lines in `lib/profile.js`, Tasks 3 and 4 in `lib/station.js`, `lib/live.js` and `lib/mobile.js`, Tasks 5 and 6 in `assets/station/live-page.js` and `assets/station/mobile.js` — including the citations in `docs/90-agent/reference/subagents.md`; Task 2 already re-pointed `docs/01-guide/profile.md`), then run it again until clean, and run the doc tests:

```
node scripts/docs-check.js
node --test tests/station-doc.test.js tests/source.test.js
```

9. Commit `docs: the station reads every account — sources, badge, filter`.

## Coverage

| promise | task |
|---|---|
| 站台改成多來源掃描：讀 Desktop 的 `claude-code-sessions/<accountUuid>/` 與 `station.configDirs` 列的額外 config dir | Task 1, Task 2, Task 3 |
| 每列 session 帶 `account`（Desktop 由 `hostSessionId` 對檔，CLI 由該 config dir 的 `.claude.json` `oauthAccount.accountUuid`） | Task 1, Task 3 |
| live／手機／remote 顯示帳號徽章與兩帳號以上才出現的帳號篩選 | Task 5, Task 6 |
| lib/desktop.js（新）讀 `%LOCALAPPDATA%/Claude-Data/claude_*/claude-code-sessions`，回 `local_<id>` → `{account, title, cwd, lastActivityAt}` | Task 1 |
| lib/live.js `runningSessions` 保留 `hostSessionId`；新增 `accountOf(configDir)` | Task 1 |
| lib/station.js `discover`／`idsIn` 對 `[configDir, ...station.configDirs]` 各跑一次，每列補 `account` | Task 3 |
| lib/mobile.js `unregModel` 與列模型加 `account` | Task 4 (as `accountId`; lib/rcseen.js and the unreg route too) |
| lib/quota.js／profile：`station.accounts` 另接受 `<uuid前8碼>=名稱` 鍵 | Task 2 (the parser lives in lib/profile.js; lib/quota.js keys the 花費 page by 7d reset and needs no change) |
| assets/station/live-page.js、mobile.js、css：徽章與篩選，照 mockup | Task 5, Task 6 |
| docs/01-guide/profile.md、station.md：`station.configDirs`、帳號鍵 | Task 2 (profile.md table), Task 7 |
| against the map：docs/90-agent/reference/station.md 的來源段落需改寫 | Task 7 |
| proves it done：兩個假 config dir（uuid A、B）加一個假 Desktop 目錄（帳號 C 的 `local_x.json`，其 `hostSessionId` 對上 A 目錄的 running 檔），三列都在且 `account` 各為 A／B／C | Task 3 (`tests/station-accounts.test.js`, first test) |
| unverified：第二帳號跑起來時是否也寫 `~/.claude/sessions/<pid>.json` | Task 3 (falls back to the config dir account), Task 7 (written down as unverified) |
| review — operate：篩選 padding 12px 不在刻度（live-account-filter、m-account-filter） | Task 5 (8px), Task 6 (16px) |
| review — operate：狀態不全（live 缺 error、`.lnk` 缺 active/disabled；手機 chip 缺 hover/disabled/loading/error） | Task 5, Task 6 |
| review — operate：篩選後空分組連標題一起隱藏（live-unreg、list-unregistered） | Task 5, Task 6 |
| review — mobile-web：「看全部帳號」缺 `:active`（兩處） | Task 5, Task 6 |
| review — mobile-web：mockup 手機框 412px 加 260px 左距在 390px 寬橫捲 | struck — the mockup's own frame, not station code |
| review — data-extremes：手機徽章 7.5em 截尾只有 `title`，觸控看不到全名（m-account-badge） | Task 6 (middle cut; whole name on the chip, or under the title with one account) |
| review — data-extremes：`.m-acf-none` 實體 margin、帳號名無 `dir="auto"`（m-account-filter） | Task 5, Task 6 |
| review — a11y：選中的帳號 seg 按鈕焦點環對比 2.8:1／1.7:1 不足 3:1（live-account-filter） | Task 5 (ring outside the fill, `--keel` on `--inset` ≈5.3:1 light, 6.1:1 dark) |
