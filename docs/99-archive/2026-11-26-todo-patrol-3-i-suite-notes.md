# group I notes

- The index's `## 共用介面` row "suite timing" says I runs `node scripts/suite.js` **once**. test-19's 完成條件 asks for 連續三次綠, so the plan runs it three times back to back (stopping at the first red). If the plan session wants one run only, the 完成條件 cannot be met by this group and test-19 stays open by construction; change that row to "three times" or strike the 三次 condition.
- Closing or annotating test-19 at land writes `docs/90-agent/todo/test-19.md`, which J owns. The plan leaves that to the land session (record.js write on met, one dated line on not met) and lists the file only under `Read:`.
- Task 1 lists `run-1.json` under `Modify:` as the stand-in for `run-2.json`, `run-3.json` and the three `run-<n>.nodes` files, to stay at FILE_CAP 3; all are inside the owned folder.
