# Group B notes: how `SpendPayload` cells are read

The index leaves these open. Group B's plan fixes them as follows, and D and H should read them the same way.

- `rows[].pct` is a fraction of `total` from 0 to 1, not a percent.
- Every amount is rounded to 4 decimals: usd, pct, spark, daily, kinds, models, agents and cells.
- Under `by=kind`, `rows[].key` is one of the five `Kind`s or `unsplit`. `unsplit` is labelled 沒有分成分 and is spend from an older cache that has no split. That spend is in `total` but not in `detail.kinds`.
- Under `by=stage`, `detail.heat.stages` holds agent types, not stages, as mockup-review-F4.md:8 and :39 describe. The field name stays `stages`. H's heading should say 列是 agent 類型.
- `heat.stages` is the top 7 plus `其他` only when there are more than 7. With 7 or fewer there is no `其他`.
- `q.account` matches any of three things: the quota account key (`station.accountQuota`), the session's full uuid, or the uuid's first 8 characters. `all` and an empty value mean no filter, and `account` is then null.
- `q.row` that names no key in the range gives `selected: null`, and the detail covers every row with `label: '全部'`.
- `q.days` other than 7, 30 or 90 falls back to 30. `q.by` outside `By` falls back to `task`.
