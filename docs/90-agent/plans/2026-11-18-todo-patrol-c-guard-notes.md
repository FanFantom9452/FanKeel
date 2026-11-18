# C guard — notes for the plan-stage session

1. **`design.skill` 列與 `open >= 1`（已解決，索引 owns 已放寬）。** C 的 Task 2 把 `land.push` 與 `design.skill` 兩列都改成一致，並把 `tests/hook-reads-profile.test.js:75` 換成：沒有非一致列時，斷言這兩列還在、判決以一致開頭並點名 `tests/guard-push-profile.test.js`、`tests/design-skill-inject.test.js`。新斷言只比對文字，不檢查 B 的測試檔在不在磁碟，所以 C 的 worktree 在 B 合進來前也綠。但 `design.skill` 的「一致」要等 B 組 Task 3 改好 `skills/fankeel-design/SKILL.md:144-145` 才屬實：land 時 B 與 C 要一起合併，不要只合 C。

2. **TODO 由誰關。** guard-18、profile-6、profile-7 在 land 時關，不在 C 的任務裡。

3. **profile-6 的完成條件寫的測試檔和索引不同。** TODO 寫的是 `tests/hook-reads-profile.test.js`，索引給 C 的是 `tests/guard-push-profile.test.js`。計畫照索引走。關 TODO 時以新的檔案為準。

4. **放行範圍。** profile-6 說「只認推目前分支到它的上游」，所以計畫只放行不帶遠端、分支、旗標的 `git push`（也可以加 `-C <dir>`）。`git push origin main` 和推 gitea 仍會排隊（記憶裡「push 兩邊」= origin + gitea）。如果使用者要的是 land 一次推兩邊，就要另外判一次。

5. **重新錨定到 `f537ba8e8`。** 鄰居的 `f537ba8e8` 在 `lib/guard.js:483-523` 加了 38 行（`peelLead`），所以 guard-18 的段落移到 1171-1287，profile-6 的移到 1007-1106。profile-keys.md 的 `land.integration` 列還寫 `lib/guard.js:987`，實際已在 1025；測試只檢查行號不超過檔尾，所以沒紅。Task 2 第 9 步順手改掉。另外舊計畫新增的 `const CD_WORD` 會和 `lib/guard.js:468` 既有的 `CD_WORD` 撞名，整個模組會 SyntaxError；已改名 `SEARCH_CD`。guard-18 的四個洞在 HEAD 都還開著（`6079c4200` 是 guard-17 本身），沒有可以拿掉的。
