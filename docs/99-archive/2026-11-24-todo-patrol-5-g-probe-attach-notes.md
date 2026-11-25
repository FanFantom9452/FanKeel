# G probe-attach — notes

The G plan sends two things to the session holding the plan stage. Neither one is in G's `owns`.

1. **A stale citation outside G.** G Task 2 deletes `scripts/station.js:1406-1410`, the attach branch, so every line after it moves up 5. G shifts the citations in `docs/90-agent/reference/station.md`, which G owns. `docs/90-agent/reference/profile-keys.md:31` cites `scripts/station.js:1671` (`station.hide`), and after Task 2 that line is :1666. No row of the index owns profile-keys.md. Either give it to G, or fix it in whichever group runs after G's commit (M or L). If H also edits `scripts/station.js`, it shifts the line again, so recompute after H.
2. **An H-owned comment.** `station-ui/src/components/MobileSession.test.tsx:149` says "/phone/say and /phone/attach on through /station/peer/<machine>/". Once G lands, that comment is out of date. H owns the file, so H should drop `/phone/attach` from the comment. Keep the assertion at :343: it now guards the removal. Station-116's done condition ("git grep phone/attach … 只剩歷史紀錄") counts this comment.
