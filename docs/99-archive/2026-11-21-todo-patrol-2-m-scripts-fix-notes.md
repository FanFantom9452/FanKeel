# M scripts-fix — notes

- pane-32 的完成條件寫「tests/pane-svg.test.js 新增多組無 plan 的 tabCounts 測試」，但 M 組 owns 是 `tests/pane-svg-groups.test.js`，`tests/pane-svg.test.js` 不在 owns。計畫把新測試寫進 `tests/pane-svg-groups.test.js`，`tests/pane-svg.test.js` 只跑不改；關檔的 `--record` 寫明測試所在檔。若要照字面放進 `tests/pane-svg.test.js`，需要 index 把它加進 M 的 owns。
- task-5 只修 `git log` 那一半；`scripts/task.js` 的 `git status` 段在共用 checkout 上仍會讀到鄰座尚未 commit 的檔，這次不在範圍內。
