---
status: current
last_verified: 2026-11-24
source_of_truth: lib/profile.js, docs/90-agent/reference/station.md, docs/90-agent/reference/registry.md, scripts/task.js
---

# Profile

profile 是 gate 的常備答案：先寫好，fankeel 就不再問那一題。gate 是 fankeel 在關鍵處停下來問你的那一題，例如收尾要 merge 還是開 PR；每回答一次都是一次打斷，同一題你每次都答一樣的話，寫進 profile 就不必再答。

它有兩層檔案加上內建預設，逐個 key 合併：

| 層 | 放在哪 |
|---|---|
| 專案 | 專案裡的 `.fankeel/profile.json`，會提交 |
| 機器 | Claude Code 設定目錄下的 `fankeel/profile.json` |
| 內建 | 寫死在 `lib/profile.js` |

專案層蓋過機器層，機器層蓋過內建。一個 key 三層都沒有值，就表示「到時候問我」。

之所以逐個 key 合併、而不是整檔取代，是讓專案只需要寫它跟機器習慣不同的那幾個 key：專案只設了 `land.push`，仍然會拿到機器層的 `guard`。專案層會提交，所以隊友拿到的是同一份答案；只屬於你個人的習慣（例如 `model.lang`、`ui.lang`）放機器層就不會影響別人。

兩種壞掉的情形都不會擋住 fankeel，只會讓那個 key 退回下一層：檔案裡某個值不在可選值內，該值當作沒寫；整個檔案不是合法 JSON，該層整個當作沒有，`profile show` 會在最後印出 `unreadable:` 和檔案路徑讓你去修。要補一個 key 時，用下面的 `profile set`，它遇到壞檔會拒絕寫入、請你先手動修好，不會蓋掉你的內容。

## 每個 key

「建議」一欄取自「平衡」組合（`lib/profile.js` 的 `PRESETS.balanced`，即 `profile preset balanced` 套的那組）；那組沒設的 key，建議就是內建值或不設。程式碼多半只記了每個值是什麼，沒有記為什麼選它；「平衡」的說明文字是照這個 repo 今天的習慣收尾，只在值得停的地方停。唯一有記下理由的是 `stage.agents`，見表後的說明。

起任務時，fankeel 會把來源不是內建的 key 記進這個 session 的紀錄（`guard` 記在自己的欄位，其餘記在 `profile` 欄位），事後翻紀錄就能看出這個任務是照哪些常備答案跑的。

<!-- PROFILE_TABLE:START -->
| key | 意思 | 可選值 | 建議 |
|---|---|---|---|
| `land.integration` | 收尾時怎麼整合：merge、pr 或 keep | `merge`、`pr`、`keep` | `merge` |
| `land.push` | 收尾時要不要 push | `true`、`false` | `false` |
| `land.archivePlan` | 計畫落地後的處置：true 直接封存，false 收尾時先問再封存，cited 依誰還引用它刪或封存；預設未設（先問） | `true`、`false`、`cited` | `true` |
| `branch.limit` | 不在基底分支上的工作線，離開幾天或領先幾筆就算太久：land 時超過且有沒推的 commit 就問要不要推所有遠端；branch.theme 宣告過的主題線改看到期日 | `<天>d,<筆>`，例如 `3d,100`，先到先算；內建 `3d,100` | 不設，維持內建 |
| `branch.theme` | 刻意開的主題線，與預計回基底分支的日子：起跑在這些分支上不問切回，land 只在過了到期日才問推送 | 逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30` | 不設 |
| `class.default` | 起任務沒指定類別時的預設（spike／bounded／architectural） | `spike`、`bounded`、`architectural` | 不設 |
| `guard` | 別的 session 佔了檔案時：ask 問、deny 擋、off 只警告 | `ask`、`deny`、`off`；內建 `ask` | `ask` |
| `dispatch.floor` | 派給實作者與 reader 的最低模型；architectural 類的任務自動抬到至少 `opus`、effort `high` | `sonnet`、`opus`、`fable`、`haiku`；內建 `sonnet` | 不設，維持內建 |
| `dispatch.inflight` | 同一回應最多同時派幾個 Agent，超過就先問；擋的是 API 用量、主對話 context 與共用 checkout 的檔案衝突，不是 CPU | 1 到 20 的整數，或 `unlimited`（平台上限減一，預設 19）；內建 `8` | 不設，維持內建 |
| `dispatch.workflow` | 打開時，survey、verify、audit 的站 agent 與判官把 reader 扇出寫成一支 Workflow script 交主對話跑，同時數照 dispatch.inflight 分批；design 第一張之後的 mockup 由主對話自己寫、自己開；false 照舊用 Agent 一次派 | `true`、`false`；內建 `false` | 不設，維持內建 |
| `judge.model` | 判官（/fankeel-ask）用哪個模型 | `sonnet`、`opus`、`fable`、`haiku`；內建 `fable` | 不設，維持內建 |
| `judge.images` | 提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖） | `ask`、`local`、`git`；內建 `ask` | 不設，維持內建 |
| `design.mockup` | 有前端的專案，design 站先做頁面時用哪個模型；auto 一樣先問關卡 A，答完不再多問、畫完開頁面；false 不問也不畫 | `false`、`auto`、`sonnet`、`opus`、`fable`；內建 `false` | 不設，維持內建 |
| `design.skill` | mockup 另外載入哪些 design skill，可多選（逗號分隔）；fankeel 指南一律載入 | `taste-skill:taste-skill`、`taste-skill:soft-skill`、`taste-skill:minimalist-skill`、`frontend-design:frontend-design`、`ui-ux-pro-max:ui-ux-pro-max`、`impeccable:impeccable` | 不設 |
| `design.phone` | 只決定 design 關卡 A 題 2（手機版）哪一項當建議項：true 時「加畫手機版」，false 或未設時「只畫桌面」；手機題每件前端工作照樣問 | `true`、`false` | 不設 |
| `station.hide` | 這個專案要不要從監控站隱藏 | `true`、`false`；內建 `false` | 不設，維持內建 |
| `gate.station` | gate 發出後，等監控站作答幾秒；off 不等，逾時照常在 terminal 問 | `off`、`60`、`120`、`300`；內建 `off` | 不設，維持內建 |
| `phone.hold` | 手機接上 session 時，每回合結束後 Stop hook 等手機下一句最多幾秒；逾時把 session 交還電腦 | 1 到 1800 的秒數；內建 `1800` | 不設，維持內建 |
| `station.link` | 哪幾站的主控只印 station gate 頁連結（gate page:、phone:），station 沒開時只印一行啟動提示，不印交接路徑與報告全文；不在清單上的站另把報告全文印在 gate 上方 | `false`，或逗號分隔的站名清單；內建 `survey,design,plan,build,verify,audit,land` | 不設，維持內建 |
| `station.remote` | 監控站要不要經這台機器的 Tailscale（tailscale serve）讓手機連進來；只讀機器層 profile，預設關，關著時只有 127.0.0.1 連得到；這是進階功能，從 CLI 設成 true 要帶 `--confirm` | `true` 或 `false`；內建 `false` | 不設，維持內建 |
| `station.accounts` | 監控站每個帳號顯示的名稱：花費頁以帳號的 7d 重置時間為鍵，現在頁的帳號標記以帳號 uuid 前 8 碼為鍵（手機只顯示「帳號 N」）；只讀機器層 profile，頁面也寫在機器層 | 分號分隔的 `<星期> HH:MM=名稱` 或 `<帳號 uuid 前 8 碼>=名稱`，如 `4 12:00=工作;1e4feb89=研究室` | 不設 |
| `station.configDirs` | 監控站除了自己的 Claude 設定目錄，另外掃描哪些設定目錄裡的 session；只讀機器層 profile | 分號分隔的絕對路徑，例如另一個帳號的 CLAUDE_CONFIG_DIR | 不設 |
| `local.dir` | fankeel 放只屬於這台機器的資料（例如背景瀏覽器紀錄）的資料夾；不設時是 Claude 設定目錄下的 fankeel/；只讀機器層 profile | 一個絕對路徑，例如 D:/fankeel-local | 不設 |
| `gate.away` | context 超過 200k 時，gate 對要離開的人怎麼辦：off 不管、hint 提示先 /compact、ask 多問一題，答要離開就繼續做到下一個要你決定的地方，在那裡先壓縮再停；答「要離開，後面的站自己過」就把路線上每一站都預答（同 task.js away），硬停在人不在時被拒絕並排隊 | `off`、`hint`、`ask`；內建 `hint` | 不設，維持內建 |
| `compact.at` | 主對話累積多少 token 就自動壓縮；off 不壓縮。只對跑 fankeel 任務的 session 生效 | `350000`、`450000`、`600000`、`1000000`、`off`；內建 `350000` | `350000` |
| `stage.agents` | 哪幾站交給站 agent 在乾淨 context 裡跑，主控只轉路徑 | `false`、`true`、`all`、或逗號分隔的站名清單；內建 `false` | `survey,build,verify` |
| `stage.model.survey` | survey 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `stage.model.design` | design 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `stage.model.plan` | plan 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `stage.model.build` | build 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `stage.model.verify` | verify 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `stage.model.audit` | audit 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `stage.model.land` | land 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話 | `sonnet`、`opus`、`fable` 或 `haiku` | 不設 |
| `security.local` | verify 的 security lens 先交給哪個本地 ollama 模型篩候選；沒設照原流程 | 一個 ollama 模型名稱 | 不設 |
| `prompt.all`、`prompt.<站>` | 附在每一站（或某一站）規則最後的一句自訂 prompt | 一行文字 | 需要時才設 |
| `model.lang` | 站 agent 寫報告與 gate 用的語言；不設就照 brief 的英文（舊名 language） | 一種語言的名稱，例如 繁體中文 | 不設 |
| `ui.lang` | 監控站頁、面板與 band 的介面語言：zh 中文、en 英文；只讀機器層，在監控站偏好的「介面語言」選；不設時站頁照瀏覽器、面板照中文 | `zh`、`en` | 不設 |
| `pane.lang` | 桌面側欄面板的介面語言：zh 中文、en 英文、both 雙語（中文(English)）；只讀機器層；不設時照 ui.lang | `zh`、`en`、`both` | 不設 |
| `worktree` | 起任務時開自己的 git worktree（.fankeel/worktrees/<id 前 8 碼>，分支 fk/<id 前 8 碼>；session 已在 `.claude/worktrees/*` 的檢出裡就不開）：true 一律開，bounded 對 bounded 以上，architectural 只對 architectural | `true`、`false`、`bounded`、`architectural`；內建 `false` | 不設，維持內建 |
| `worktree.limit` | 閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立 | 大於等於 1 的整數，例如 `10`；內建 `10` | 不設，維持內建 |
| `init.skip` | 跳過首次使用的 init 整理；true 時 task.js start 不再印 onboard: 行 | `true`、`false`；內建 `false` | 不設，維持內建 |
| `sensitive.mode` | commit 帶到 .fankeel/sensitive.txt 的詞時：warn 只提醒、block 擋下 | `warn`、`block`；內建 `warn` | 不設，維持內建 |
| `sensitive.review` | reviewer 審查時要不要多跑 ## Sensitive lens，確認敏感資料沒寫進去 | `true`、`false`；內建 `false` | 不設，維持內建 |
| `verify.blast` | verify 派對手審查員前，改到的檔被這麼多個檔以上 require／import，就把呼叫者列進簡報（## Blast radius）；off 不算 | `off`，或 1 到 1000 的整數；內建 `10` | 不設，維持內建 |
| `commit.format` | commit.js 提交前，每則訊息第一行要符合的正規式；不設就不檢查 | 一個 JavaScript 正規式，比對訊息第一行 | 不設 |
| `weekly.roots` | 週報（/fankeel-weekly）掃描 repo 的根目錄；不設就用 registry root 的上一層 | 逗號分隔的絕對路徑目錄 | 不設 |
| `weekly.facets` | 週報卡片的面向詞表與各自的受眾；不設就用預設六個 | 逗號分隔的 名稱:受眾，受眾是 general、both 或 tech | 不設 |
| `prose.style` | 站 agent 與 writer 寫給人看的文字用哪種風格：writer 先結論再附例子、plain 白話短句、sepia 長短句交錯、custom 讀 .fankeel/prose.md | `writer`、`plain`、`sepia`、`custom`；內建 `writer` | 不設，維持內建 |
| `preanswer.rules` | 預答時硬停的自訂規則：allow 放行某類硬停裡符合的指令片段，stop 加一條額外要停的樣式（stop 優先於 allow）；不設就只有內建四類 | 每行一條 `allow|stop <push|delete|merge|launch> <正規式>` | 不設 |
| `schema.snapshot` | schema 快照（JSON Lines，一行一欄）的路徑；verify gate 據此列出任務改了哪些表與欄；不設則整個紅線功能靜默，全程不連資料庫 | 專案內的相對路徑，例如 db/schema.jsonl；內建為空 | 不設，維持內建 |
| `schema.migrations` | migration 目錄；它最新一筆 commit 晚於 schema 快照時，紅線標「落後」 | 專案內的相對目錄，例如 alembic/versions；內建 `migrations` | 不設，維持內建 |
| `ui.panels` | 監控站各面板放在哪一邊，面板選單一改就自動記住；只讀機器層；不設照各頁預設 | 逗號分隔的 面板:位置，位置是 left、right、bottom 或 hidden | 不設 |
| `ui.files.mode` | 檔案頁左側先列什麼：changes 改動、flat 只看檔案、path 路徑、tree 完整樹；只讀機器層 | `changes`、`flat`、`path`、`tree`；內建 `changes` | 不設，維持內建 |
| `foreign.mode` | 外部模型實驗的總開關：off 任何工作都不送外部模型；shadow 照跑、結果只記錄比對、不採用；on 由 Claude 逐條確認才算數，要先在 shadow 連續 10 次零漏報；只讀機器層 | `off`、`shadow`、`on`；內建 `off` | 不設，維持內建 |
| `foreign.url` | 外部模型的端點：本機位址直接收，區網另一台或第三方要帶 --confirm；只讀機器層 | 一個 http:// 或 https:// 網址（只到埠號），例如 http://127.0.0.1:11434，或 false | 不設 |
| `foreign.model` | 送到 foreign.url 時用的模型名；只讀機器層 | 一個模型名稱，例如 qwen3.8:27b，或 false | 不設 |
| `foreign.tasks` | 哪幾件工作可以走外部模型：名字要先在 bench 全對，由改程式加進名單；只讀機器層 | 逗號分隔的工作名，只收已在 bench 全對的（目前沒有），或 false | 不設 |
| `foreign.via` | 外部模型走哪條路：這一輪只有 http，直連 foreign.url；只讀機器層 | `http`；內建 `http` | 不設，維持內建 |
| `notify.push` | 鎖屏通知：on 時 gate 一開出，監控站經 Web Push 對每支在 /m 訂閱過的手機推一則只帶第一題題目的通知（iPhone 經 Apple 的推播服務轉送），同一個 gate 不推第二次；只讀機器層 | `off` 或 `on`；內建 `off` | 不設，維持內建 |
<!-- PROFILE_TABLE:END -->

`worktree.limit` 是閒置 worktree 的提醒門檻，內建 `10`，值是大於等於 1 的整數。閒置指的是已登記、沒有進行中的任務指著、而且兩小時沒動的 worktree。開 `/fankeel` 時 orient 印一行 `worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`；閒置數超過門檻，這行結尾多 `— 超過 worktree.limit <n>`。`task.js land` 也印同一行，超過時再逐行列出留下的 worktree 與原因，land gate 要報告帶著這一行才放行。它從不擋開新的 worktree。想先看會清掉哪些，跑 `node <plugin>/scripts/residue.js --dry-run`；要清就跑 `--sweep`。例：`node <plugin>/scripts/task.js profile set worktree.limit 20`。

`preanswer.rules` 讓你自己調整預答（`task.js preanswer`、`task.js away`）時的硬停。每行一條，寫成 `allow <類別> <正規式>` 或 `stop <類別> <正規式>`，類別是 `push`、`delete`、`merge`、`launch` 之一，正規式不分大小寫、整行 200 字內、最多 30 行。`allow` 只放行「內建樣式攔下、而且你的正規式也符合」的那一段指令（以 `&&`、`||`、`;`、`|`、換行切段，所以 `ruff.exe check; notepad.exe` 不會因為放行 ruff 而放行 notepad）；`stop` 在整條指令上比對，符合就停，優先於 `allow`。例：`task.js profile set preanswer.rules "allow launch ruff\.exe"`，之後 `.venv/Scripts/ruff.exe check` 在預答下不再詢問；沒設的專案維持內建四類。預答期間改 `preanswer.rules`（`profile set/unset`，或直接寫 `.fankeel/profile.json`）本身就是硬停，任何 `allow` 都放行不了。規則在 `task.js preanswer` 或 `task.js away` 開始時就凍結，預答期間改 profile 要到下一次預答才生效，`profile show` 看到的是現行 profile，不是凍結的那份。目前生效的規則用 `task.js profile show` 看。

`compact.at` 不是唯一會壓縮的東西。Claude Code 2.1.314 起，Desktop 與 VS Code 在 200K 以上的對話閒置、prompt cache 過期時，會先用摘要壓縮，可在 `/config` 關掉 Idle compaction；2.1.302 的 auto mode 過長壓縮與 2.1.311 的 200K 壓縮續跑也是外部觸發。所以 `compact.at` 設 `350000` 以上時，只在你沒離開的時候才輪到 fankeel 自己壓；你離開到 cache 過期，由 Claude Code 先壓，時機不由 fankeel 決定。沒有 1M 的帳號，`compact.at` 在 `350000` 以上永遠不會先觸發。要讓 fankeel 決定壓縮的時機，就在 `/config` 關掉 Idle compaction；接受它也可以，代價是離開期間壓縮的內容不由 fankeel 挑。`gate.away` 只在 gate 問到且你答要離開時動作，不替閒置壓縮擋任何事。（[判決](../90-agent/judgements/2026-11-02-cc-2-1-300-316.md)）

`station.remote` 只讀機器層 profile：專案的 `.fankeel/profile.json` 設了也不算數，所以 clone 下來的 repo 沒辦法替你打開手機遠端。2026-10-26 起 fankeel 不再用 ntfy 推播（[判決](../90-agent/judgements/2026-10-26-remove-ntfy.md)），舊的 `notify.server`、`notify.topic`、`notify.gate`、`notify.stage`、`notify.end` 與 `station.chartroom` 留在機器 profile 裡不會被讀，想清掉可以手動刪。

`notify.push` 是 2026-11-26 加回來的鎖屏通知（TODO notify-3），也只讀機器層，內建 `off`。打開後，gate 一開出，監控站就對每支訂閱過的手機推一則通知，內容只有那一題的題目（沒有題目時是「<站> gate 在等你」），同一個 gate 不推第二次。送法是 Web Push：手機的瀏覽器給一個推播位址，監控站用這台機器自己的 VAPID 金鑰簽名（RFC 8292）、照 RFC 8291 加密後送過去，再由手機自己的推播服務轉送；iPhone 用的是 Apple 的推播服務，所以這一則會經過 Apple，這是 2026-11-26 盤點時明知 10-26 拔掉第三方推播、仍為鎖屏這一則選的。金鑰與訂閱放在 Claude 設定目錄下的 `fankeel/push.json`，不進 repo。打開：`node <plugin>/scripts/task.js profile set notify.push on --default`；再在手機的 /m「等你」按「開鎖屏通知」、允許通知。iPhone 的 Safari 沒有推播，要先按分享 › 加入主畫面，從主畫面的 fankeel 打開 /m 再按；那裡若顯示還沒配對，就在裡面再配對一次。

`stage.agents` 建議打開，理由記在 `lib/profile.js:860-864`，`the user, 2026-10-02`（使用者，2026-10-02）：主 session 跑長任務時，用 remote control 的人看不到它的 context 堆了多少，除非手動 compact；當時 Claude 本身沒有 context 回收機制，所以最好的做法是開背景的站 agent，每一站在自己的乾淨 context 裡跑，靠檔案互相傳遞資訊，主控只轉路徑。內建值仍是 `false`（`lib/profile.js:92`，`builtin: 'false'`），要打開得自己設。這段理由支持的是「把站交給 agent」這個方向，以及 `all`（每一站都交出去）；它沒有解釋為什麼「建議」欄只挑 survey、build、verify 這三站。這三站是經驗選擇：repo 裡沒有任何一處記下為什麼挑這三站，使用者 2026-10-02/03 裁定維持原樣、不補編理由；`PRESETS.balanced` 那一行的註解也這樣寫。`PRESETS.balanced` 的值是 `survey,build,verify`，`PRESETS.lean`（標籤也叫「省 context」）的值是 `all`（`lib/profile.js:811` 起的 `PRESETS`）；`/fankeel-init` 的習慣那一步用 `task.js profile preset` 套這幾組。`true` 是舊寫法，只等於只交 survey。快速設定的 `ctx` 題有三個答案：「留著，每站都在主對話跑」清掉 `stage.agents`；「讀和做交出去」設 `survey,build,verify`；「全部交出去」設七站全列（`station-ui/src/components/ProfileSetup.tsx` 的 `ctx` 題）。2026-10-05 起 fankeel 自帶一支 mod（`hooks/compact.ts`，由 `hooks/mod.ts` 載入，`hooks/hooks.json` 把它宣告為 module）。它在互動式 session 裡、這個 session 已在 `/plugin` 按過 Enable 讓 mod 載入（[重開 mod 路線](../03-decisions/2026-10-07-mod-reopen.md)），主 session 又有 active 的 fankeel task 時才動作。這時 context 一到門檻，它就在 turn 結束後自動壓縮，並要摘要留下 session id、task、stage 與還在跑的 agent。門檻預設 350k（`lib/profile.js` 的 `compact.at` 內建值，`hooks/compact.ts` 的 `MAIN_AT` 照抄一份；subagent 的上限 `lib/context.js` 的 `HARD` 是另一個數，仍是 450k），profile 的 `compact.at` 可以改成 450000、600000、1000000 或 `off`（不壓縮）。環境變數 `FANKEEL_COMPACT_AT` 有設時以它為準（`hooks/compact.ts`）。`gate.away` 由 `hooks/gate.js` 帶：context 超過 200k 時 gate 多一行 /compact 提示，設 `ask` 還多問一題 `離開`；答要離開時，`hooks/resume.js` 在紀錄上記 `leavingAt`，工作照常往下做；到下一題要你決定時，`hooks/gate.js` 把那題扣住並記 `awayAt`，`hooks/compact.ts` 在那個 turn 結束時壓縮，不論門檻。所以 `stage.agents` 不打開也不會撞 1M。同一支 mod 也畫兩樣東西（`hooks/pane.ts`）。在 Claude Desktop（`e.surface === 'desktop'`）這兩樣畫成 Svg 圖，圖的 `alt` 就是下面講的文字列；終端與其他畫得出來的介面照舊畫文字列，所以下面先講文字列，Desktop 的畫法接在各處之後。session 有 active 的 task 時，輸入框上方多兩行（畫面上有 survey 時讓位，`hooks/pane.ts` 的 `hasSurvey`）。第一行只講流程：階段徽章、route 的圓點、plan 有 ledger 時的 `tasks N/M`、這一站到現在的分鐘，以及等你回答了幾分鐘；有 gate 在等時多一個黃底的「gate 在等」與 `還 N 秒` 的倒數，題目本身不在這一行。列寬夠時，這一行最後是「遠端」：Remote Control 連著畫綠色 ✓，沒連畫灰色 ✗，讀不到是 null，畫成「不明」，讀的是 Claude Code 自己的 session 檔。第二行是三條長條。`ctx` 是目前用掉的 token 除以模型的 context window，數字寫成 `212k/1M`。長條上的一條白線是自動壓縮發生的位置（`compact.at` 的門檻），顏色與 `⚠` 照 TokenBar 的分級，看用掉的 token 佔 context window 的百分比，不看離壓縮門檻多近。200k、500k、800k 與更大的視窗各有一組門檻，窗口大於 800k 時 `⚠` 往上換成 💥、💀 的階梯。`5h` 與 `7d` 是引擎回報的用量額度，`7d` 後面帶正負號的數字是比平均進度超前或落後幾點；別的還活著的 session 在改同一批檔案時，行尾多一個 `⚑N`，兩行左邊的色條變紅。2026-10-27 起，任務進行中 `5h` 或 `7d` 的百分比每變一次、或換了站，`hooks/pane.ts` 就在 `.fankeel/build/limits/<session id>.jsonl` 記一行；`node scripts/limits.js --session <id>` 印成表，加 `--svg <檔名>` 畫成兩條線的圖。讀數來自引擎，不需要 TokenBar。`compact.at` 設成 `off` 時長條照畫，只是沒有白線；引擎沒有回報 window 時，`ctx` 對照門檻畫，顏色與 `⚠` 也看離門檻多近。Desktop 的 Pane 總覽有 gate 在等時，`hooks/pane-svg.ts` 的 `gateSvg` 畫一列：琥珀色的 GUARD 側條、一個倒數的環、字，右端是剩下的秒數；環從 gate 開始等的那刻（`at`）到截止（`until`）滿到空。總覽的 `limitsSvg` 為 `ctx`、`5h`、`7d` 各畫一條長條：`ctx` 上有 compact 的位置（有 window 時才畫），`5h` 與 `7d` 上有一根細刻度標出平均進度。圖裡的說明文字是灰色；講狀態的字才帶顏色：`FANKEEL <STAGE>` 標籤用階段色，gate、等待的分秒、「還有 N 個是你的」與「已到門檻」的提示用琥珀色（「快到門檻」還是灰字），撞檔的 ⚑ 與檔名用紅色。⚠ 與偏差標記跟著長條的顏色。Pane 裡你的任務編號與 `80%` 標示用琥珀色，走完與正在跑的任務格，編號是填色格上的深色字。站名一律是灰色：band 的站點圓點與左側豎條用階段色；Pane 的路線圓點走完的是綠色實心，目前這一站是空心、外框用這一站的顏色，還沒到的是灰色空心。長條的畫法與顏色照 TokenBar 的漸層，寫在 `hooks/pane-bar.ts`。/fankeel init 時側邊的面板會自己打開，之後不會自己關，打 `/fankeel-panel` 可以關掉或再開。面板每一塊的第一列左邊有一條色條：任務區塊的不指定顏色，tasks、agents 與 notes 共用同一個灰色，同一塊底下的各列開頭只空一格。撞檔是要你出手的事，每一列都有色條。最上面是任務區塊：任務標題全文與 `next` 全文，其下是 route：先是一列「路線 第 2/6 站」（英文 route stage 2/6）按鈕（目前是第幾站／共幾站），再是站名。這個任務路線上的站名用 › 相連，做完的站綠色，目前這一站粗體、用終端機自己的顏色，還沒到的灰色，欄寬不夠時在站與站之間換行。面板不畫 gate，也不因 gate 自動打開或跳提示；gate 在等只看輸入框上方第一行的徽章與倒數，要回答請到終端或 station 頁（`hooks/pane-gate.ts` 只讀 pending 檔，給那個倒數用）。接著是撞檔：別的還活著的 session 也握著的檔案，每個檔案一行 `⚑ <路徑>`，其下是對方的任務、所在階段與多久前動過；沒有共用的檔案就沒有這一塊。「還活著」看的是 `hooks/inject.js` 在有任務的 session 收到 prompt 時寫下的 `.fankeel/build/live.json`；不在名單裡的鄰居，只要它的 registry 檔寫得比名單晚，也算還活著，所以名單寫下之後才開始或才送出 prompt 的 session 馬上就看得到；那個檔讀不到時，所有 active 的鄰居都算。再來是 tasks，標頭是「計畫步驟 3/5」按鈕（英文 plan steps；完成幾個／共幾個），沒有 plan 時寫「本站步驟」（英文 stage steps）。其下 plan 的任務在六個以內就全列，更多就折成「完成幾個、第一個未完成的與之後兩個、還有幾個」，有 agent 在這一站外出時，那一列寫 `出去 N 分`，滿 20 分鐘轉琥珀色。接著是 agents：這個任務派出的 subagent，標頭是「▾ agents」按鈕，旁邊寫幾個在跑、幾個完成（含各層底下的）。其下最多六個最上層的 agent 各佔一列（Desktop 的 agents 分頁每一層列到八個），○ 在跑、● 完成，後面是標題、模型、effort、分鐘，以及它用掉的 token（input、cache 寫入與 output 相加，寫成 `79.4k`；讀不到它的 transcript 時這一段不畫）；它自己派的 agent 縮在 ├ └ 底下，每個最多三個，其餘折成「還有 N 個」。自己還在跑、或底下任何一層還有在跑的 agent 排在前面，其餘新的在前，所以被折掉的先是跑完的；沒有 subagent 就沒有這一塊。Desktop 的面板（`paneParts`）把三塊換成圖，任務標題、`next`、agents、notes 與頁尾仍是文字列：route 每一站一欄，欄裡有這一站花的分鐘，gate 等過的分鐘用琥珀色接在後面；撞檔畫成一張小圖，左邊是共用的檔案，右邊是握著它們的 session，有握就連一條線；tasks 九個以內排成一列，十個排成一列十格，超過十個就畫成四段的一條長條，游標停在格子上會顯示該任務的標題。route 與 tasks 的標頭在 Desktop 上也是按鈕，收合時那一塊的圖不畫。重置時間不畫在任何地方。最後是最新三則 notes、TODO 與頁尾。TODO 只在 station 在跑時出現。標頭是「▾ TODO 30」按鈕，數字是這個專案未完成的條目數。條目來自 `.fankeel/docs.json` 裡 role 為 `todo` 的資料夾：每個 `.md` 檔一條，state 不是 `done` 的都算。標頭下不列條目標題，而是四顆狀態按鈕：Ready、Needs a decision、Blocked、Watch，每顆帶這個狀態的條數；按一顆，就在 station 開 TODO 的那個狀態。頁尾是 session 編號，和一列兩顆按鈕。主要鈕是「開啟 station」，打開這個 session 自己的頁，快捷鍵 `s`；次要鈕是語言鈕，按一次依序換成 中、EN、雙語，標籤寫出動作（例如「換語言：中→EN」），快捷鍵 `l`。頁尾不再畫網址列；瀏覽器打不開時，提示訊息帶完整網址，可以手抄。station 沒開時，主要鈕換成外框按鈕「啟動監控站」，按下去在背景啟動 station，期間寫「啟動中…」，起來後變回「監控站」鈕；啟動失敗寫「沒啟動：<原因>」，可以再按一次；語言鈕照樣在。Pane 的標頭、分頁與 TODO 狀態按鈕都走同一張字串表，語言由機器層 profile 的 `pane.lang` 決定：`zh` 全中文，`en` 全英文，`both` 把每個標籤寫成「中文(English)」，例如「代理(Agents)」；沒設 `pane.lang` 時照 `ui.lang`，`ui.lang` 也沒設就是中文。語言鈕按下去會寫進 `pane.lang`。Pane 另有一塊花費，把主對話、前景 agent、背景 agent 與 Workflow 四類的花費並排比較，讀不到資料的那一類標「尚無資料」，不當成 0。route、tasks、agents、shells 與 TODO 的標頭按一下，那一塊就收成只剩標頭一列，箭頭變成 ▸。route 的標頭收合時會多帶目前這一站；再按一下就展開。收合只記在這個 session 的記憶裡，新的 session 一律展開。列數不夠時，依 TODO 的清單（留標頭）、notes、shells、agents 的清單（留標題列）、tasks 的清單（留標頭）的次序讓出位置；任務、撞檔與頁尾不丟（`hooks/pane-status.ts`）。Desktop 的 Pane 頂端有六個分頁（overview、agents、shell、tasks、notes、spend；`hooks/pane-tabs.ts` 的點擊層、`hooks/pane-svg.ts` 的 `tabsSvg`）：overview 依 `lib/overview-fields.json` 的次序列 gate、撞檔、away、任務與 route、ctx／5h／7d、計數與花費，除撞檔外每塊帶 ›，點了開對應分頁；其餘每個分頁整塊列出自己的內容，不走讓位次序（notes 列全部）；away 併進 tasks 分頁，TODO 只在 station。agents 分頁每一層列到八個，每個 agent 的子 agent 按它的 chevron 折起來。終端機的 Pane 不變。Remote Control 與手機不畫 mod，這兩樣在那裡都看不到。Claude Desktop 讀的是安裝時的快照，不是工作目錄；改版後要跑 `claude plugin update fankeel@fankeel` 才看得到新的。2026-10-07 在互動式 session 實測壓縮成功：transcript 的 `compact_boundary` 記的 trigger 是 `manual`，同一時間 debug log 有 `fankeel compact` 那一行，要判斷是不是 mod 壓的就看這兩樣；`claude -p` 這種 headless session 裡 Claude Code 會拒絕壓縮。不想每個 session 按 Enable 的話，可以改用 Claude Code 自己的自動壓縮。用環境變數 `CLAUDE_CODE_AUTO_COMPACT_WINDOW`。你選過 `compact.at` 之後，`task.js start` 會替你寫進 `~/.claude/settings.json` 的 `env`（下面會說），你不用手動加，寫入後重開 Claude Code；沒選過就不碰。`/fankeel-init` 的第 1 步（習慣）套完組合之後，會先跑 `scripts/compact-window.js show`，看這台機器有沒有設這個變數，再問你 fankeel 自己的 mod 要在多少 token 壓縮。答案寫進機器層 profile 的 `compact.at`。之後每次 `task.js start` 開任務，只要 `compact.at` 是專案或機器層明確選過的，就會把 `settings.json` 的 `env.CLAUDE_CODE_AUTO_COMPACT_WINDOW` 對齊成合併後的 `compact.at`：值一樣就不動，不一樣才寫。`settings.json` 原本就存在時，才會留一份 `.fankeel-bak` 備份。哪裡都沒設 `compact.at` 時，`start` 不碰 `settings.json`，這台機器原有的視窗照舊（不套用 `compact.at` 的內建值）。你自己在 `settings.json` 手設的數字，會被 `compact.at` 換掉。`settings.json` 解析不了時，`start` 會印出 `compact window: not synced` 和原因，任務照常開始。`compact.at` 是 `off`，或這台機器有早先的 init 留下的 `compact-window.declined` 標記，就完全不碰 `settings.json`。寫入後 `start` 會印出 `compact window:` 那一行，這時請重開 Claude Desktop；已經開著的 session 仍用舊的視窗。2026-10-12 在 headless 用環境變數量過 100000 與 200000 兩個視窗（[量測](../90-agent/reports/2026-10-12-compact-window-probe.md)）。主機在 context 到大約視窗減 3 萬的地方自己壓，turn 進行中也壓。不用 mod，也不用你打任何字。還沒量的有三樣：寫在 `settings.json` 的 `env` 是否一樣生效、450000 的實際觸發點、Claude Desktop。寫在 `env` 的變數會套用到之後開的每個 session，不只有 fankeel task 的，這一點同樣沒有量過。沒有設、context 到 400k 以上、而且這個 session 還沒壓縮過時，`context:` 行會多一句。`compact.at` 選過之後 `task.js start` 就設好了，所以那一句多半只在 `compact.at` 是 `off`、從沒選過，或這台機器選過不設時才出現。出現時請 Claude 轉告你，或自己打 `/compact`。站 agent 仍值得開，因為每一站從乾淨的 context 開始，而壓縮會丟掉細節。headless 的證據見 [2026-10-05-compact-probe.md](../90-agent/reports/2026-10-05-compact-probe.md)。要自己設，把站名用逗號串起來：

```
node <plugin>/scripts/task.js profile set stage.agents survey,build,verify
node <plugin>/scripts/task.js profile set stage.agents all --default
```

本 repo 的 `stage.agents` 現在是 `survey`、`build`、`verify`（`.fankeel/profile.json`）。2026-10-09 起原本只交 `survey`：工作流評審指出 build 加 verify 占長任務花費的 63.9%，當時只量過 survey 打平；之後 build 與 verify 也加了回來。對照腳本在 `docs/90-agent/reports/evidence/2026-10-09-build-verify-ab/ab.sh`，判定規則寫在旁邊的 README。

`security.local`、`commit.format`、`weekly.roots`、`weekly.facets`、`model.lang` 與 `prompt.all`、`prompt.<站>` 幾列是自由文字，站頁雖然在詳細設定裡有欄位，直接用下面的指令設最清楚。自由文字各有限制，是因為它們會被注入每一輪或交給 `commit.js` 執行：`prompt.*` 與 `model.lang` 限一行、200 字以內，因為每一輪都要付這段 token 的錢，而且各站的規則區塊已經接近上限；`commit.format` 同樣一行、200 字內，而且必須能編譯成正規式；`security.local` 必須是 `ollama list` 印出的模型名稱，例如 `qwen3:14b`，填 `false` 則關掉。`weekly.roots` 是週報掃描 repo 的根目錄，逗號分隔、每個都要是絕對路徑，例如 `F:/ymlab,F:/ymlab/SBIR`；週報會看每個根目錄往下一層與兩層、有 `.git` 的目錄；registry 旁有 `.fankeel/projects.json` 時，改讀清單上的專案，不看 `weekly.roots`（見 concepts.md 的「兩種起點」一節）。`weekly.facets` 是週報卡片的面向詞表：逗號分隔的「名稱:受眾」，受眾是 `general`（一般讀者）、`both`（兩者）或 `tech`（技術讀者），最多 12 個、名稱不可重複，例如 `商業／產品:general,後端／資料:tech`；不設就用預設六個（商業／產品、文件／流程為 general，使用者介面、研究／實驗為 both，後端／資料、維運／工具為 tech）。設 `prompt.*` 時指令會當場印出多吃幾個 token、各站離上限還剩多少，超過只警告、不拒絕。例：

```
node <plugin>/scripts/task.js profile set commit.format '^(feat|fix|docs)(\([^)]+\))?: '
node <plugin>/scripts/task.js profile set model.lang 繁體中文
```

`model.lang` 在 2026-10-22 以前叫 `language`。檔案裡還寫著 `language`、沒寫 `model.lang` 的，照樣讀成 `model.lang`；`profile set language` 會被拒絕，並告訴你改用 `model.lang`。`ui.lang` 是監控站頁、面板與 band 的介面語言，只讀機器層：在監控站偏好（頂端列的齒輪）的「介面語言」選，就會寫進機器層 profile，面板和 band 在下一次更新就換過去，不用重開。

`prose.style` 決定站 agent 和 writer 寫給人看的文字用哪種風格，內建 `writer`。`writer` 先講結論再講原因，每一節附一個可以照抄的例子。`plain` 是[中文受控規則](../90-agent/reference/plain-language.md)的白話短句。`sepia` 讓長句和短句交錯，規則改寫自 sepia 外掛的專業文體檢查。三種都不合用時，設成 `custom`，再把自己的規則寫進專案的 `.fankeel/prose.md`，整個檔案就是規則。設定時，指令會印出規則有幾個字、約多少 token，並和建議的 550 字比較；超過只警告。超過 1200 字的上限時，brief 改用 `writer`，檔案不存在時也一樣。build 站的 agent 不注入風格，因為它的 brief 已經貼近 10,000 字元的上限；它派出去的 writer 仍然照風格寫。不論選哪一種，句子不超過 160 欄和不用裸代號這兩項檢查都照舊擋 gate。例：

```
node <plugin>/scripts/task.js profile set prose.style sepia
node <plugin>/scripts/task.js profile set prose.style custom
```

`.fankeel/prose.md` 目前在監控站裡沒有編輯頁：沒有任何路由畫出寫作風格的編輯器，請直接編輯專案的 `.fankeel/prose.md`。要讓 custom 生效，仍要用 `profile set prose.style custom`，或在偏好的「專案設定」寫入。字數建議 550 字、超過 1200 字的上限時 brief 改用 `writer`，同上。

金額旁的額度佔比不用設定。2026-10-31 起，監控站從每個帳號自己的 5h／7d 額度讀數，算出每 1% 週額度、每 1% 5H 額度各值多少美元（API 價格換算）。這個「≈ 週 x% · 5H y%」只算在屬於單一 session 的金額上；目前四頁外殼裡沒有畫 session 頁的花費列，也沒有畫全部 sessions 表，所以站頁現在不顯示它。跨 session 加總的金額沒有單一帳號，不標。帳號的線在一個窗口裡還沒漲到 10 個百分點時量不到，就不顯示。以前的 `quota.week`、`quota.calibrated` 兩個 key 與校準腳本已經刪掉；機器層 profile 檔裡留著的這兩個值不再讀，可以留著，也可以刪。

另外有一類不在表裡的 key：`agent.<name>.model` 與 `agent.<name>.effort`，`<name>` 是 plugin 裡某個 agent 的名字，用來單獨調那個 agent 的模型與思考力道。模型的可選值同 `dispatch.floor`，effort 是 Claude Code 接受的五級。設下去時指令會順便把覆寫檔寫到 `.claude/agents/`（加 `--default` 則寫到機器層的 `agents/`）。

## 在站頁精靈怎麼套

站頁有一個設定精靈，第一次設、或想把常用習慣一次對好時用它，省得你逐個 key 去對可選值。它一次只對一個專案（頁面知道不只一個專案時，上面有下拉選單可換）和這台機器的 profile 寫；寫入走監控站自己的伺服器，所以要從 station 開的頁面才寫得進去。

**快速設定**在 偏好（頂端列的齒輪，`#/prefs`）裡的「專案設定」，共十一題，分五塊：改動怎麼收、同時跑多少、主對話與報告、驗證與成本、離開電腦時。「驗證與成本」裡的「手機版面」寫 `design.phone`，只在專案裡找到前端時才問：選「要」，design 畫 mockup 時加畫手機框、載入手機規則；選「不要」只畫桌面；選「還沒決定」就不設，design 第一次遇到前端工作時再問你。已經設過的值會被當成推薦，所以「全部套用推薦」不會把它清掉。每一題一打開就已經選好答案，旁邊標著這個答案的來源。「依你的紀錄」是 fankeel 讀了這個專案的 git 歷史、過去 session 的重疊情形、有沒有前端之後推的。「作者推薦」是紀錄推不出來、或伺服器還沒回答時的預設（`station-ui/src/components/ProfileSetup.tsx` 匯入的 `AUTHOR`）。推薦由 `lib/settingsuggest.js` 的 `suggestFor` 經 `GET /station/suggest` 給。這樣設計，是讓你多半只要看過、改幾題，而不是從空白開始填。「全部套用推薦」一鍵把所有題目退回推薦的答案。最後一頁列出每個會變的 key，格式是舊值 → 新值，分成「專案」和「這台機器」兩組；跟現在一樣的值不會重寫，所以重按一次不會動到檔案。`commit.format` 是這一頁另外給的一個不勾選的選項，內容是 git 紀錄推出的格式。「常離開」會多一張機器卡（`station.remote`），要另外按確認才寫進機器層。不是從 station 開的頁面（例如直接開檔案）不能寫入，最後一頁只會顯示一行說明，不會替你印指令；那種情形請用下面的指令。

以前的「詳細設定」（`#/settings/detail`，逐題問、分十章）已經不在站頁上，`#/settings/…` 一律進偏好。要逐項調、或要設快速設定沒問的 key（例如 `prompt.*`、`agent.<name>.model` 與 `agent.<name>.effort`），用下面的指令。

不開站頁也可以直接設：

```
node <plugin>/scripts/task.js profile set land.integration merge
node <plugin>/scripts/task.js profile set guard ask --default
node <plugin>/scripts/task.js profile show
node <plugin>/scripts/task.js profile unset guard
node <plugin>/scripts/task.js profile suggest
node <plugin>/scripts/task.js profile preset balanced
```

`--default` 寫進機器層；不加就寫進目前這個專案。四個動詞各做一件事：

- `show` 列出每個 key 目前的值與它來自哪一層（`project`、`machine`、`builtin`，沒值的留空，值印成 `(ask)`），改完用它確認。
- `unset` 把那個 key 從指定的檔案拿掉，讓下一層來回答；key 本來就不在檔案裡不算錯，也不會為了它新建檔案。要「退回問我」用它，而不是設成某個值。
- `suggest` 只印不寫：它從 git 的 merge 紀錄、有沒有 remote、沒推出去的 commit 數、registry 裡過去收尾與類別的紀錄。它由這些紀錄推 `land.integration`、`land.push`、`class.default`，以及近 50 則 commit 有八成以上長得像 `type(scope): ` 時的 `commit.format`。證據不足（例如 merge 不到三次）就不建議，印「nothing the history answers」。每個建議都附一行可以直接複製去跑的 `profile set`，由你決定要不要採用。
- `preset` 一次套一整組：`manual`、`balanced` 或 `lean`，值照 `lib/profile.js` 的 `PRESETS` 寫，組合裡是 `null` 的 key 從檔案拿掉，和 `unset` 一樣。`balanced` 的 `land.integration` 與 `land.push` 改用 `suggest` 從這個 repo 歷史讀到的值，輸出在那幾行後面標 `(from history)`，再列出它讀到的證據；加 `--default` 寫機器層時不讀歷史，照組合本身的值寫。`balanced` 與 `lean` 都明確寫 `compact.at` `350000`（`manual` 不寫，留給 init 那一題問）：寫了之後來源不再是 `builtin`，下次 `task.js start` 會把 `settings.json` 的 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 同步成 350000，Claude Desktop 重開後主機也在 turn 進行中壓縮。站頁快速設定的三種風格（穩健、平衡、放手）同樣補上 `compact.at` `350000`。`/fankeel-init` 的第 1 步就是跑這一行。

專案還沒有 `.fankeel/profile.json` 時，`task.js start` 會自己印出同樣的建議，所以第一次起任務多半不必手動跑 `suggest`。
