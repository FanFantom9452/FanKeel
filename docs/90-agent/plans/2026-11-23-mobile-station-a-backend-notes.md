# A backend — notes for the plan-stage session

Four existing tests outside row A's `owns` assert the shapes §3 changes. After Tasks 1–3 they fail; nothing in A's owned files can keep them green. Add these four paths to row A's `owns` (then fold each edit into the task named), or land the edits yourself with the group.

| file:line | today | after | task |
|---|---|---|---|
| `tests/phone.test.js:32` | `assert.deepEqual(phone.say(root, SID, 'stale', 2), { ok: true });` | `assert.deepEqual(phone.say(root, SID, 'stale', 2), { ok: true, attached: false });` | Task 1 |
| `tests/phone.test.js:40` | `assert.equal(phone.say(root, SID, 'hi', 1).code, 409);` | delete the line — an unattached say now attaches (covered by `tests/phone-say-attach.test.js`); left in, it writes `hi` into the inbox and line 44 then gets 409 | Task 1 |
| `tests/phone.test.js:44` | `assert.deepEqual(phone.say(root, SID, '  跑吧 ', 2), { ok: true });` | `assert.deepEqual(phone.say(root, SID, '  跑吧 ', 2), { ok: true, attached: false });` | Task 1 |
| `tests/phone.test.js:38` (test title) | `say refuses empty, too long, unattached and a second message; …` | `say refuses empty, too long and a second message; …` | Task 1 |
| `tests/station-phone.test.js:82` | `assert.equal((await request(s.url + 'phone/say', { headers: as(f.cookie), body: body({ text: 'x' }) })).status, 409);` | delete the line — it now answers 201 and leaves `x` in the inbox, so line 85 would get 409 | Task 1 |
| `tests/remote-profile-keys.test.js:92` | `assert.match(off.text, /a paired phone may set only phone\.hold: ui\.panels/);` | `assert.match(off.text, /a paired phone may set only phone\.hold, gate\.station: ui\.panels/);` | Task 3 |
| `tests/mobile-model.test.js:43` | key list `['accountId', 'attached', …]` | `['accountId', 'ask', 'attached', 'away', 'background', 'gate', 'holdUntil', 'id', 'last', 'machine', 'project', 'root', 'route', 'stage', 'state', 'task', 'updated', 'waitFor', 'waitedBy']` | Task 2 |

Also, for groups D and C (no action in A): after Task 1, `/phone/say` never answers `the phone has not attached this session`, so that row of `station-ui/src/lib/phoneWhy.ts:5` and `sayWhy` in `MobileSession.tsx:51` become unreachable; a 409 `that session is not running` is the new refusal for an unattached session that is not live.
