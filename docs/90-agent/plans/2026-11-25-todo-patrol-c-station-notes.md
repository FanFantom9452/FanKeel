---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# C station — notes for the plan session

1. **No vitest file is owned.** C owns `Mobile.tsx`, `Mobile.css` and `Shell.tsx`, but not `station-ui/src/components/Mobile.test.tsx` or `Shell.test.tsx`. So the plan pins notify-3's chime with node text checks only (`tests/notify-gone-station.test.js`), and pins station-117 with a render `--stress` shot before and after the change. If you add `station-ui/src/components/Mobile.test.tsx` to C's `owns`, Task 2 can also carry this behaviour case (Task 2 already exports the three names it uses):

   ```tsx
   import { chimeTitle, freshGates, gateKey } from '@/components/Mobile';
   import type { MRow } from '@/components/Mobile';
   const row = (o: Partial<MRow>): MRow => ({ id: 's1', root: 'r', task: 't', project: 'p', stage: 'verify', route: [], gate: true, state: 'gate', updated: null, away: null, ...o });
   test('the first read seeds; a gate not seen before is fresh; a machine that is off does not ring', () => {
     const a = row({ ask: { questions: [{ question: 'Verify -> Land', header: '', options: [], multiSelect: false }], plain: [] } });
     expect(freshGates(null, [a])).toEqual([]);
     expect(freshGates(new Set([gateKey(a)]), [a])).toEqual([]);
     const b = row({ id: 's2' });
     expect(freshGates(new Set([gateKey(a)]), [a, b])).toEqual([b]);
     expect(freshGates(new Set(), [row({ id: 's3', was: true })])).toEqual([]);
     expect(chimeTitle(a)).toBe('Verify -> Land');
     expect(chimeTitle(b)).toBe('verify gate 在等你');
   });
   ```

   Check the `PQuestion` shape in `MobileInbox.tsx` before you paste it. I did not check it.

2. **`scripts/station.js` is owned but not changed.** `/station/mobile.json` (scripts/station.js:1264) already sends the gate rows with `ask`, so the chime needs no server change. The plan lists the file under `Read:` only.

3. **station-ui-10 is shot in Task 3.** The design's `## Not in this round` puts station-ui-10 "after the reshoot". But station-ui-24's 完成條件 needs it closed. Task 3 shoots `m-away-305` and `m-away-412` in the same run, and land closes station-ui-10 only if the reviewer says ship. If you want it out of this group, drop those two cells and the station-ui-10 line in Step 9.

4. **station-ui-24 cannot close this round.** Its last step archives the round-5 plans after five other entries close. One of them is pane-21, which is not in this round. So Task 3 records ship and the ledgers, and at land station-ui-24 gets an `amend --append` instead of `done`.

5. **Writes outside `owns`, through the scripts.** `todo.js amend` touches `docs/90-agent/todo/station-ui-12.md` (Step 9, the reviewer's per-row results, which its 完成條件 asks for), `notify-3.md` and `station-ui-24.md` (Step 10). `todo.js new` may create new entries (Step 6). `ledger.js complete` writes `.fankeel/build/2026-11-24-todo-patrol-5-*/progress.md` (path from `lib/ledger.js:53`). Task 3's Files block now names each of them as "Written through todo.js/ledger.js at land", the way index :58 says entries close.
