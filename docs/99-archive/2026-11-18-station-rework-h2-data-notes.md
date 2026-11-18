# H2 station data — notes for the index

- `quota[].out5`: `serialize()` ships quota as `quota: { accounts: [...] }` (lib/station.js:1188), so the field lands at `STATION.quota.accounts[].out5`. L, P and T should read it there; the 共用介面 row's shape is unchanged, only its path is written loosely.
- `projects[].gates`: one `projects[]` entry is one registry root (lib/station.js:1166-1171), not a pkey as station-ui `Projects.tsx` `rowsOf` groups. O, splitting by pkey, matches `gates[].session` to `sessions[].id` and takes that row's `pkey`.
- `sessions[].account` stays the quota account key (a 7d `resetKey`); the uuid is `sessions[].accountId`. After entry-8 both follow the registry's newest `accounts` pair, so the card, the phone badge and the 花費 page agree.
- Dispatch is `opus, high` on both tasks: the survey classed this round `architectural`, and `dispatchFor` (lib/profile.js:522-526) raises that class's floor above the brief's "floor sonnet".
