fankeel map — 1638 markdown files, 5 planned, not built, 441 retired, 243 undeclared（snapshot of HEAD 2598d212）

fankeel survey — 3506 files, matching: suite, claims, registry, sendmessage（source: git；skipped: 1 over the size cap, 1529 with no pattern）。命中的檔案：lib/suite.js、scripts/suite.js、lib/registry.js、lib/guard.js、skills/registry.json、tests/suite*.test.js（suite.test.js、suite-tap.test.js、suite-tap-line.test.js、suite-retry.test.js、suite-tiers.test.js、suitelock.test.js）。

結論：這件事可以在現有零件上做，registry 讀取和 claims 比對都有現成函式；唯一推不出來的是「registry 的 session id 對應哪個 local_<id>」，設計階段要先決定怎麼處理這一點。

- scripts/suite.js:108-166 — main() 跑完後呼叫 suite.record(...)，紅時結果行尾端接 ` — TAP: <suite.tap 路徑>`（第 157 行）；多印一行「owned by」最自然的位置就是這裡，或把它併進同一行。
- lib/suite.js:29-49 — failedLeaves(text) 已經解析 TAP：回傳每個葉節點 `not ok` 的 { name, file }，file 來自 yaml 的 `location:` 行，也就是「測試所在檔」，不是被測的檔。錯誤訊息與 stack 裡的路徑（例如 lib/diagram/measure.js）目前沒有人解析，這是要新寫的部分。
- lib/suite.js:258-273 — tapPath(file) 是 suite.json 同資料夾的 suite.tap；record() 只在紅時寫它，綠時刪掉。suite.json 的 `failed` 只有測試名稱。
- lib/registry.js:170-207 — readAll(root)／readActive(root) 回傳 { sessionId, data }；lib/registry.js:859 claimsOf(data) 回傳 claims（相容舊的 scope）；lib/registry.js:1070 seenOf(data) 是 git 看到的寫入。lib/guard.js:221 effectiveClaims(data, liveOthers) 與 guard.js:210 treeOf(data) 已經處理「同一個 checkout 才算鄰座」，可直接重用；guard.js 也有路徑正規化（把 `.fankeel/worktrees/<id8>/` 與 `.claude/worktrees/agent-*/` 前綴剝掉）。
- 活 session 的判斷：data.active === true，另有 lib/registry.js:939 isStale(data, now)，可以用來排除過期的。entry 有 task、stage、claims、seen，沒有 cwd、沒有 transcript 路徑、沒有任何 local_ 之類的欄位。
- local_<id> 無法由 registry 推得：lib/registry.js:64 的 SESSION_ID 是 hook payload 的 session_id（UUID 形狀），repo 裡 lib、hooks、scripts 完全搜不到 `local_`。我沒有驗證 SendMessage 的 `to` 在這個環境接受什麼；本機 ~/.claude/sessions/ 只有 pid 命名的檔（27488.json 等），我沒有打開看是否含對應資訊。這是 unknown。
- gate 選項的定義位置：land 的四個選項寫在 skills/fankeel-land/SKILL.md:252-258（Wrap up、Stay in Land、匯出並回顧、暫停），lib/stages.js 只有通則（第 125 行 stage rules，第 639 行預答），沒有逐選項的程式碼。verify 的 gate 在 skills/fankeel-verify/SKILL.md:337 附近以文字描述。
- skills/registry.json — 每站有 prompt_bytes 與 prompt_byte_budget；land 現在 2461／2550（只剩 89 bytes）。若新規則要進 lib/stages.js 的 land 或 verify 提示，會撞預算，應該只放在 skill 文字。tests/stage-registry.test.js:19 讀這個檔。
- 對應測試：tests/suite-tap.test.js、tests/suite-tap-line.test.js（用 main([...'--session', id, '--root', dir]) 在暫存 git repo 跑一個必紅的測試，斷言結果行以 ` — TAP: <路徑>` 結尾，是新測試最好的範本）、tests/suite.test.js:343 指到 scripts/suite.js。
- 驗證本次實例：.fankeel/build/task-20261104T121931/suite.tap 存在，可作為 TAP 區塊格式的真實樣本（含 `# Subtest` 與 yaml 區塊）。

planned, not built: 5 頁 design-intent，與本任務無關（沒有一頁談 suite 紅燈歸屬）
not found: SendMessage/local_ 在 lib、hooks、scripts 沒有任何對應邏輯；沒有現成的「路徑 → 擁有者 session」函式（只有 overlap／covers 的路徑比對）
host id（協調者查到）: env CLAUDE_CODE_SESSION_ID 是 registry id；CLAUDE_CODE_HOST_SESSION_ID 是 local_<uuid>（桌面 app 的 local session id，與 registry id 不同）；CLAUDE_CODE_ENTRYPOINT=claude-desktop。get_session("self") 與該 env 一致，list_sessions 只有 local_ id、title、cwd，沒有 CLI id；SendMessage 的 to 接受 local_<id>。方向：registry 新增 host 欄位，suite.js 紅時印 local_ 位址；欄位缺（CLI 終端、舊 entry）時只印 id8，gate 說明改請使用者轉告或用 list_sessions 依 title／cwd 找。我自己讀過的：lib 與 scripts 只讀 CLAUDE_CODE_SESSION_ID（lib/live.js:166），沒有任何地方讀 HOST_SESSION_ID。
寫入點: hooks/inject.js:143-146 建 init entry（registry.replace，已帶 configDir: live.liveConfigDir()），但 scripts/task.js:654 的 start 與 task.js:1462 的 adopt 會整份重建 entry、各帶一次 configDir，所以 host 欄位要在這三處與 configDir 並排寫入；只改 inject.js 會在 start 後消失。可仿 liveConfigDir() 加 liveHostId()。
文件: docs/90-agent/reference/registry.md:32 的欄位表（寫入者清單）要加新欄位，第 76 行散文說明 configDir 為何記錄，可在旁邊加一句；host 是單一短字串，不屬 claims／seen 的 60 筆 cap，不需新 cap。
已實測：這個 session 的 Bash（CLI 的子行程，與 hook 同一個父行程）環境變數有 CLAUDE_CODE_HOST_SESSION_ID=local_…、CLAUDE_CODE_ENTRYPOINT=claude-desktop，所以 hook 很可能也繼承；我無法直接跑一個 hook，這點仍是推論。
TAP 實測（.fankeel/build/task-20261104T121931/suite.tap 第 62 行起的 not ok 區塊）：每個失敗是 yaml 區塊，含 `location:` 絕對路徑（反斜線雙寫，帶 :行:欄）、單行 `error: '<message>'`，以及 `stack: |-` 多行，stack 行是 `(F:\...\tests\x.test.js:59:3)` 形式的絕對 Windows 路徑，且含 node 內部框架（node:internal/…）。所以抽路徑要：先解雙反斜線、轉成相對 repo 根、丟掉 node: 與 tests/ 自己（測試檔不是被測的檔）。assert 類失敗的 message 是否直接寫出 lib/diagram/measure.js，這份樣本是逾時失敗，沒有範例，仍未確認。
已實測 assert 類 TAP（在暫存資料夾寫一個 assert.deepEqual(['lib/diagram/measure.js: LINE_HEIGHT'], [], msg) 的小測試，用 node --test --test-reporter=tap 前景跑；tests/source.test.js:144-160 的真實斷言是 orphans.push(rel + ' — ' + name) 再 deepEqual(orphans, [])）：被測的檔不在 stack（stack 只有測試檔與 node 內部框架），而在 `error: |-` 的 `+ 'lib/diagram/measure.js — LINE_HEIGHT'` 差異行，和 `actual:` 區塊的 `0: '…'` 行裡。所以抽路徑的規則是：對整個 not ok 區塊（error、actual、expected、stack）掃 repo 相對路徑形狀的字串，再用 claims 比對過濾——比對本身就是篩子，不需要精確解析 yaml；stack 與 location 的絕對路徑要轉成相對 repo 根才能比。
git log 備援已查（git log -6 與近 400 筆 message）：作者全是同一人 FanFantom9452，message 與 trailer 只有 Co-Authored-By: Claude 模型名，沒有任何 session id；commit 又是控制端用 commit.js 提交，作者資訊更不會指向哪個 session。registry 的 seen 欄位（lib/registry.js:1070-1086）註解自己說「git 看得到每個 session 的每個髒檔，指不出寫入者，只是弱證據」。結論：git 備援不可行，不做；對不到活 session 就維持現狀，只用 claims（含 effectiveClaims 對 seen 的處理，不另加）。
unknown: none。
skipped: 1529 個無宣告樣式的檔案（多為 md、json、css）與 1 個超過大小上限的檔，皆不影響結論
users: none — no front end
class: bounded — 流程（suite.js 紅燈輸出、land／verify gate）都已存在，只是加一個歸屬查詢與一個 gate 選項；不新增子系統，也不改 invariant 1
route: unchanged

reads:
lib/suite.js — failedLeaves、record、tapPath 是要擴充的地方
scripts/suite.js — 第 108-166 行結果行組裝，多印的那一行放這裡
lib/guard.js — effectiveClaims、treeOf、路徑正規化可重用
lib/registry.js — readActive、claimsOf、seenOf、isStale
skills/fankeel-land/SKILL.md — 第 252-258 行 gate 四個選項的定義
skills/fankeel-verify/SKILL.md — 第 337 行附近的 gate 描述
tests/suite-tap-line.test.js — 新測試的範本
skills/registry.json — land 提示只剩 89 bytes 預算

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : suite 紅時對回鄰座 session，gate 加「通知鄰座」","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類與範圍：只用 claims 對回活 session，不做 git 備援；registry 新增 host 欄位，land 與 verify 加「通知鄰座」選項。"},{"label":"Stay in Survey","description":"還想補查其他事實時留在這裡；目前沒有未解的 unknown。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"進入 design：host 欄位寫入點、整區塊掃路徑比對 claims 的規則、多印一行的格式、skill 的 gate 說明。"}
```
