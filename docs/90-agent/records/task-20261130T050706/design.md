# Design — 有 fankeel 任務的 session 自動打包完整對話

## Situation

- 誰會用：使用者本人（唯一開發者）。他事後要回顧一個 fankeel 任務的完整過程，`/fankeel-retro-all` 也要讀得到；他也想刪掉 Desktop session 而不丟失過程。
- user story 1：我把一個有 fankeel 任務的 session 停下來（收工、down、暫停、換下一個任務、關掉 session）之後，不用再做任何事，`.fankeel/bundles/` 就有這個 session 的完整對話包，包含所有子代理的對話。
  - 驗收：在 survey 就 `task.js down` 的任務，down 跑完後，`.fankeel/bundles/<日期>-<id8>.jsonl.gz` 存在，裡面有主對話與子代理對話，而且敏感字已經遮掉。
- user story 2：我跑 `/fankeel-retro-all` 時，每個開過任務的 session 都在清單上，不只是在 land 選過「匯出並回顧」的那幾個。
  - 驗收：`record.js sessions --list` 列出上面那個包。
- user story 3：同一個 session 被打包很多次（暫停很多次、跨好幾天）時，硬碟上只留最新的一包，因為對話檔只會往後加，最新的包涵蓋舊的。
- 規模：registry 有 672 個 session，現有 19 包共 143 MB，單包 1.2 到 31 MB。包只留在本機（`.fankeel/bundles/` 被 git 忽略），不進 git，也不推送。
- 不做：Claude Code 自己清舊對話檔的規則（`cleanupPeriodDays`）。那是使用者自己的設定，這次不碰。

## Approach

停下點一律在背景啟動 `record.js session --auto`：`--auto` 等於 `--closed`，不需要完工紀錄；先寫暫存檔再改名，寫完才刪掉本機 `.fankeel/bundles/` 裡同一個 session（含被接手的來源 session）較舊的包；停下的指令不等它跑完。

| file | change | dispatch |
|---|---|---|
| scripts/record.js | `session --auto`：不要求 `mine.record`，有紀錄才加「對話紀錄」那一行；寫完新包後刪掉同一個 id8 的舊包；ask 項目（沒有任務名稱）也照樣打包 | implementer, sonnet |
| lib/autopack.js（新檔） | `autoPack(root, sessionId)`：用 detached、不繼承 stdio 的子行程啟動上面的指令，馬上返回；啟動失敗只寫一行到 `.fankeel/bundles/autopack.log`，不擋停下的流程 | implementer, sonnet |
| scripts/task.js | `down`、`next`（暫停）、`task`（換下一個任務）、`adopt`（被接手的來源）在寫完 registry 之後呼叫 `autoPack` | implementer, sonnet |
| hooks/leave.js | SessionEnd 時，這個 session 有 fankeel entry（不論 active）就呼叫 `autoPack`。這涵蓋沒有 down 就直接關掉的 session | implementer, sonnet |
| skills/fankeel-land/SKILL.md | 「匯出並回顧」改成直接用自動包，不再另外打包；刪掉 `--closed` 那句 | implementer, sonnet |
| tests/autopack.test.js（新檔） | 在 survey 就 down 的任務：包存在、`sessions --list` 列得出來、同一個 id8 只留一包；直接跑 hooks/leave.js 時 ask 項目也會打包，對話檔沒變就不重包 | implementer, sonnet |

costliest: hooks/leave.js 那一處。少了它，沒有 down 就直接關掉或刪掉的 session 不會留下包，使用者事後會發現回顧不到。
proves it done: tests/autopack.test.js。現在會紅，因為 down 不打包，而且 `record.js session` 沒有完工紀錄就拒絕。
against the map: .fankeel/map.md 沒有提到打包或 bundles，沒有衝突。
unverified: Desktop 刪除 session 時會不會觸發 SessionEnd，以及 Windows 上 detached 子行程能不能在 hook 結束後繼續跑，這兩件我都沒驗證。如果不行，那種 session 要靠最後一次 down 或暫停留下的包。
spec: in chat (bounded) — this file is the handoff
mockup: none — 這次不改任何畫面

## Rules the build follows

- 沒有完工紀錄（survey 就 down、ask 項目）：照樣打包，不寫 `record.bundle`，也不加「對話紀錄」那一行。有紀錄時，紀錄裡的包路徑改成指向新包。
- 沒有任務名稱或 project 的 entry（ask 項目）：project root 用 registry root。
- 只刪本機 `.fankeel/bundles/` 裡的舊包，而且要比新包的檔案時間舊才刪。紀錄目錄 `sessions/` 裡已經 commit 的包永遠不刪。
- 同一個 session 同時只跑一個打包：用 `.fankeel/bundles/<id8>.lock` 鎖住，鎖被占用就跳過，超過 10 分鐘的舊鎖視為失效。先寫到 `.tmp` 再改名，`listBundles` 列清單時跳過 `.tmp`。
- 子行程的 stderr，以及每次成功或失敗各一行，都寫進 `.fankeel/bundles/autopack.log`。
- SessionEnd 只打包 hook 收到的這個 session 自己的 entry，而且對話檔比現有的包新時才打包。這樣關 session 不會每次都重包，也不會去重包別的 session。
- ask 項目沒有 down、next、task、adopt 這些停下點，所以只靠 SessionEnd 打包。
- `--closed` 旗標保留，當成 `--auto` 的別名。land 的「匯出並回顧」：包比對話檔新就直接用，否則先打包。

## Design review

1. 沒有紀錄時 `record.js:309` 寫 `d.record.bundle` 會丟 TypeError → fixed（沒有紀錄就不寫）
2. 停下後 entry 已經不是 active，`activeEntry` 會拒絕；ask 項目沒有 project root → fixed（`--auto` 等於 `--closed`，並改用 registry root）
3. 已經 commit 的包和紀錄裡的連結會被刪掉 → fixed（只刪本機舊包，紀錄改指向新包）
4. 被接手的來源 session 的舊包會留下來 → fixed（一起刪）
5. 兩個打包同時跑，或跑到一半被砍，會留下壞檔 → fixed（加鎖，先寫 `.tmp` 再改名）
6. 子行程自己失敗時沒有留下任何紀錄 → fixed（stderr 寫進 log）
7. 沒驗證 Windows 上 detached 子行程能不能活過 hook 結束，也沒測 leave.js → fixed（測試直接跑 hooks/leave.js；子行程存活列進 unverified）
8. 每次 SessionEnd 都重包所有 session → fixed（只包自己，而且對話檔有變才包）
9. ask 項目只有 SessionEnd 會打包 → fixed（已寫明）
10. 沒說 `--closed` 要留還是拿掉 → fixed（保留為別名）

- design-review: 10 items, 10 fixed

```json gate
{
  "plain": {
    "done": "我寫好了自動打包的設計，派一個審查者看過，它找出的 10 個漏洞都已經補進設計。",
    "result": "停下、暫停、換任務、被接手和關掉 session 時都會在背景打包，每個 session 只留最新一包，只存在這台電腦。",
    "decide": "你要決定是否照這個設計開始做，以及要交棒讓它自己跑完，還是每站都問你。",
    "risk": "因為沒有實測，所以還不知道 Desktop 刪掉 session 時會不會觸發結束程序，也不知道背景打包能不能在 hook 結束後繼續跑。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 有 fankeel 任務的 session 自動打包完整對話，照這個設計做嗎？",
      "short": "照這個設計做",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "照這個設計做：停下點在背景打包，每個 session 只留最新一包。之後每站自動走推薦選項。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "照同一個設計做，但 verify 和 land 的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Design",
          "description": "留在設計，先實測 Desktop 刪 session 會不會觸發結束程序、背景打包能不能活下來，再問一次。"
        },
        {
          "label": "暫停 Design",
          "description": "任務停在設計，下次從這份設計接著做 build。"
        }
      ]
    }
  ],
  "next": "build：record.js session --auto、lib/autopack.js、task.js 四個停下點、hooks/leave.js、測試"
}
```
