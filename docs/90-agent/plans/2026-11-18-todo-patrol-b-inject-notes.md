# B inject — notes for the plan session

1. profile-7 的完成條件要求 `docs/90-agent/reference/profile-keys.md:29` 的 `design.skill` 列判決改成一致，但該檔在索引裡屬 C 組（guard），不在 `## 共用介面`。B 的 Task 3 只改 `skills/fankeel-design/SKILL.md` 與自己的測試。需要有人（C，或 F 在最後）把那一格改成例如：`一致：design 站自己從 task.js profile show 讀；見 [profile-7](../todo/profile-7.md)` 或拿掉連結。
2. 兩個連鎖：
   - `tests/hook-reads-profile.test.js:75` 斷言至少一列不是 `一致`（`open >= 1`）。若 C 把 `land.push`（profile-6）那列也改成一致，兩列同時變一致就會讓這個測試紅。改判決的那一組要同時改 :75 的斷言（該測試檔不在任何組的 owns）。
   - 同檔 :64-74：非一致的判決要連到仍在磁碟上的 TODO。F 關掉 `docs/90-agent/todo/profile-7.md` 時，若那一列還連著它就會紅——先改列，再關 entry。
3. `hooks/compact.ts` 新增的 `compacts` 不改 `isActive`；`hooks/pane.ts:762` 的註解（"isActive leaves out only init with no task"）仍然正確，H 不必跟著改。
