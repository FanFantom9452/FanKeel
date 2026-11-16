---
status: current
last_verified: 2026-11-09
source_of_truth: docs/90-agent/reference/station.md, assets/station/station.js, lib/station.js, lib/desktop.js
---

# 監控站

這台機器上每個 fankeel session 都在這一頁：正在跑的、放著沒關的、已經收掉的。`/fankeel` 會寫出它並在 `station:` 那一行給網址；分頁關掉之後用 `/fankeel-station` 重開。

## 狀態

| 標記 | 意思 |
|---|---|
| `live` | registry 標著進行中，也找得到它的 process |
| `live?` | 標著進行中，但讀不到它的 Claude Code 設定目錄，確認不了；寧可當它還活著 |
| `stale` | 標著進行中，但 process 已經不在：`/clear`、關掉的 terminal、當掉 |
| `down` | 已經收掉 |

## 每個 view 看什麼

| view | 網址 | 看什麼 |
|---|---|---|
| 進行中 | `#/`、`#/live` | 首頁就是這一頁。三組卡片：「等你回答」（gate 開著、session 還沒結束）、「正在跑」與「可能停了」（`stale`）。每個 session 一列，整列點了開它的頁面。列的開頭是一個六角形圖示（顏色是狀態，亮起的段是走過的站，只有正在跑的那站會閃），專案標籤疊在任務上。後面依序是 route（寫成 n/len 加各站）、花費（主 session 加 agent），以及最後一次動作離現在多久。每列還標出它用哪個 Claude 帳號；開著的 session 分屬兩個帳號以上時，頁首多一排帳號篩選。 |
| focus 頁 | `/f/<session-id>/<tab>` | 一個 session 的精簡頁，打開就停在這一站要你看的東西；任何頁按 Ctrl+K 可以跳到某個 session |
| 全部 | `#/sessions` | 每一個 session，一頁十列。上方四塊期間卡（今天、近 7 天、近 30 天、全部）同時是摘要與日期篩選；清單上方可依專案、走到哪一站、花費下限篩選，可依最後動作、花費或經過時間排序。勾兩到三列再按「比較」，就地打開並排比較的對話框 |
| 全部清單 | `#/list` | 可排序的表，點一列在旁邊看細節 |
| 比較 | `#/cmp` | 落在「全部」清單上，下方帶著比較用的勾選列，所以永遠不是空頁 |
| 花費 | `#/days` | 四個分頁，上方共用一個日期區間（預設近 30 天）。「總覽」（預設）先回答這段時間花了多少、花在哪個帳號。區間總花費底下列出各帳號的份額。帳號以額度重置時間命名，例如「週四 04:00 重置」。每個帳號底下另有一行小字 `重置 · uuid`，uuid 是這個帳號見過的每個 uuid 的前 8 碼。在這裡存下名稱，會寫在重置時間鍵底下，也寫在只屬於這個帳號的每個 uuid 前 8 碼鍵底下，進行中頁的帳號標記因此讀得到；兩個帳號共用的 uuid 不寫 uuid 鍵。讀不出帳號的 session 歸在「未知」。每日花費的柱子依帳號分色，右邊是區間內最貴的 5 個 task，點一列會切到「7d 額度」並選中它。「7d 額度」與「5h 額度」每個帳號畫一條額度用量的階梯線。線下用同一條時間軸畫那段時間的 task 條，點一條看它佔了這段額度上升的多少。金額一律是美元，不附百分比。「明細」保留一天一根柱子，高度可切 token、錢、時間，分段可切 model、專案、站、主 session 對 agent、版本、成本組成、task，下方是成本組成、三張表與價目表 |
| 專案 | `#/projects` | 兩個分頁「總覽」與「分析」，共用一個期間切換（7、30、90 天，預設 30）。總覽一個專案一列，分「需要注意」（有 gate 在等、有 session 在跑、有到期的 Blocked）與「其他」；分析從五個角度畫圖。花費只留約 30 天，選 90 天時頁面也會寫明 |
| 專案報告 | `#/p/<key>` | 一個專案的報告頁。上半是頁首（名稱與正在跑的 session）、近 30 天的 KPI 卡和四週的花費與落地趨勢。下半是每站一張卡（做事與等你的中位數）、TODO 分頁（`#/p/<key>/todo/<id>` 直接開那一條），以及最近的落地 |
| 文件 | `#/docs` | 文件健檢：上方有全文搜尋，下面是一張矩陣，一個專案一列（附文件數與最新日期），六欄是 drift、landed、index、diagram、broken、unfiled；0 是勾，數字是按鈕，按了在旁邊的發現清單列出該項（路徑、行號、說明與修法），點一列用閱讀器開那一頁。點專案名開專案對話框，看它 `.fankeel/map.md` 的狀態分布、planned 未做與歸檔表。重新檢查會重跑；要從 serve 開的頁面用 |
| 週報 | `#/weekly` | 歷次週報，依迄日新的在前，點一列在站內開；頁首的按鈕複製 `/fankeel-weekly` 指令。週報由 skill 產生，站列出與開啟，在站內開的那份還會存讀者的回覆 |
| 設定 | `#/settings` | 快速設定：十個問題，每題先填好建議（依你的紀錄或作者推薦），見 [profile.md](profile.md)。詳細設定在 `#/settings/detail`，一次一題、分章節，可從任一步開始。「手機遠端」卡片在詳細設定裡，見下方〈從手機看〉 |

點任一個 session 會進它自己的頁面 `#/s/<id>`。頁首是任務、專案標籤與三條長條：時間（做事對等你回答的比例）、花費、派工；每個數字放在它那一段的 tooltip 裡，滑到哪段才說哪段。下面有三個分頁。經過（預設）是每站一列，畫在兩條共用的刻度上。派工（`#/s/<id>/dispatch`）是每站派出哪些 agent，寬度是花費，再一列一個派工，寫耗時與花費。對話（`#/s/<id>/talk`）是這個 session 的整段對話，一次 100 則，文字只留在這台機器上；每一則都可以展開，「全部展開」一次打開或收起全部，「專注」把對話單獨放進一個全螢幕的對話框，`j`、`k` 上下移動，`o` 打開游標所在那則，`Esc` 關閉。session 正在等 gate 時，頁首多一個「關卡」連結，沒在等就不出現。這個 session 的 plan 有 task 時，下方多一張「落地」卡，列出 plan 的 task，分已完成與未完成。

計畫（`#/s/<id>/plan`）畫出這個 session 最新的 plan：一組一欄，每個 task 一張卡，寫它改哪些檔、等哪幾個 task。停在 plan gate 時，上方會問你要不要核准，答案在 Claude Desktop 給。關卡（`#/s/<id>/gate`）把 survey、design、plan、build、verify、audit、land 這一站交回的報告排成一頁。最上面先寫 AI 的決策，也就是這個 gate 的四段摘要：做了什麼、結果、要你決定什麼、風險。下面接著列發現、要改的檔、改了什麼。land 這一站則是六欄完成紀錄：要求、做了什麼、為什麼這樣做、驗過・沒驗過、花費、還剩什麼。停在那一站的 gate 時，上方多一條問題，答案一樣在 Claude Desktop 給。session 卡上若這個任務畫過圖，會多一塊「AI 畫的圖」，點開是那張 `.board` 畫成的 SVG；專案卡則連到專案的架構圖。

停在 gate 時，關卡頁會把這個任務的第一塊板子畫在頁面裡，可以直接改。狀態列寫「session 停在 gate，可以編輯」；session 不在 gate 時是「唯讀：session 不在 gate」，只能看。工具列有選取、新增節點、新增連線、標記給 AI、刪除、復原：拖曳節點改位置，雙擊節點改名字，用「標記給 AI」在節點上留一句話請 AI 看。每一筆改動都列在板子下方，可以逐筆復原；一批改動整批套用或整批退回，會新增引用問題的那一批整批被拒。你在 Claude Desktop 回答這個 gate 時，改動和標記會一起附進答案。例子：雙擊 `parse` 節點、改成 `parse-csv`，下方會多一行「改名 parse：parse → parse-csv」，檢查列仍是「✓ 0 個問題」。

## 週報

週報是給教授看的一頁 HTML：選一段日期與幾個 repo，說這段時間做了哪幾件事、為什麼、下一步。每份都附每個專案的架構圖（這週改到的模組依改動行數上色）；出頁時若選了「每天的工作量」，再附每日提交次數的格子，卡片也才印日期。站本身不寫週報（站沒有模型），寫的是 `/fankeel-weekly` 這個 skill；站上的 `#/weekly` 頁負責列出與開啟，並在站內開的那份存下讀者的回覆。

怎麼產生一份：在 `#/weekly` 頁按「複製指令」，貼到任一個 Claude Code session 執行。skill 會先問三題：區間（預設從上一份的迄日隔天到今天，沒有上一份就從上週五起）、要收哪幾個 repo，以及「顯示」。「顯示」有兩個勾選：「每天的工作量」與「製作成本」（產生這份週報的 session 花的 token 與約合美元，放在頁尾）。兩個預設都不勾：什麼時候在做事，不必讓教授看到。收完後把事的清單列成表給你確認（Gate 1），確認了才畫頁，畫好開給你看（Gate 2）。例：

    /fankeel-weekly

產出在 config dir 的 `fankeel/weekly/<迄日>.html`（旁邊一份同名 `.json` 是下一份接續用的紀錄），不進任何 repo，因為工作內容不能 commit 進外掛的 repo。要寄出去就寄這個 html 檔：CSS 與圖都在檔案裡，不引外部檔。

從站上開一份週報時，頁首會多一條導覽列：「← 回週報列表」回到 `#/weekly`，「上一份／下一份」跳到相鄰的週報。這條導覽列只在站上看得到，寄出去的檔案沒有它，教授看不到站的連結。

週報有「本週想請教的問題」時，從站上打開，每題底下的回覆欄可以輸入，按「儲存」會寫回 `fankeel/weekly/<迄日>.json` 並重畫那份 html；存不成會在欄位旁寫出原因，文字留在框裡。寄出去的檔案與直接開檔時，回覆欄是唯讀的，只顯示已存的回覆或「尚未回覆」。之後要找某週問了什麼、回了什麼，用 `node <plugin>/scripts/weekly.js questions --grep <詞>`。

掃哪些 repo 由 profile 的 `weekly.roots` 決定：一個或多個絕對路徑、逗號分隔，沒設就是 registry 根目錄的上一層；每個根目錄往下一層、再下一層，有 `.git` 的才算。registry 旁有 `.fankeel/projects.json` 時，改讀清單上的專案，不看 `weekly.roots`（見 concepts.md 的「兩種起點」一節）。見 [profile.md](profile.md)。

## 從手機看

監控站可以經這台機器的 Tailscale 讓手機連進來，但預設是關的。開關是 profile 的 `station.remote`，只讀機器層 profile，內建 `false`；關著時只有本機（`127.0.0.1`）連得到，因為監控站看得到每個 session 的整段對話，不該在你沒說要的時候離開這台機器。打開時監控站跑 `tailscale serve`，只在你自己的 tailnet（Tailscale 串起來的私人網路）裡開放，從不跑 `tailscale funnel` 對外公開；Tailscale 沒裝、沒在跑或 Funnel 開著時，遠端維持關閉，原因寫在卡片上，本機照常可用。打開開關時卡片會先跳出確認視窗，確認後才寫入 `station.remote`；Tailscale 沒回應時原因寫在卡片上，也會接在 `station:` 那行後面（`remote off: …`），開著時該行接 `phone: <網址>`。

開關在 `#/settings` 精靈下面的「手機遠端」卡片：打開後卡片給出 tailnet 網址（附「複製」）、一張配對 QR、已配對的手機（可「解除」）。配對碼一次性、10 分鐘內有效，因為從 tailnet 來的請求沒有配對過的手機一律擋下。手機掃 QR 後打開的是手機頁 `/m`：從 tailnet 打開監控站根網址 `/` 會自動轉到 `/m`，本機瀏覽器開 `/` 仍是桌面版。要關掉時把卡片的開關關上；監控站下一個請求起就拒絕 tailnet。第一次接上自己的 Tailscale 的步驟見 [tailscale-setup.md](tailscale-setup.md)。

`tailscale serve` 代理若是這個監控站自己開的，監控站會在三個時候把它撤掉：開關關上時、監控站關閉時（包括 Ctrl+C），以及閒置太久自己結束時。撤掉的方式是跑 `tailscale serve --https=443 --set-path=/ off`。這個指令只撤監控站自己掛在 `/` 的那一條，你在 443 埠其他路徑上掛的 `tailscale serve` 不會動。依 Tailscale 文件，`off` 加在建立 mapping 的旗標後面只撤那一個 mapping（https://tailscale.com/kb/1242/tailscale-serve）。代理在監控站啟動前就已經存在時，監控站沒開它，也就不撤它。撤不掉時只在 stderr 寫一行，關閉照常進行。

兩種情況不會撤：process 被強制結束（工作管理員結束工作、`kill -9`）時什麼都來不及跑；在 Windows 上，SIGTERM 也一樣不會觸發撤除。這時代理還開著，要自己跑一次：

```
tailscale serve --https=443 --set-path=/ off
```

監控站目前不推播通知：2026-10-26 拔掉了第三方推播服務，之後會改成不經第三方服務的做法再做回來。gate 在等你時，手機開 `/m` 就看得到。

### 手機接上 session

在手機的 session 清單點一個跑中的 session，按「接上這個 session」；或在電腦上的
session 裡打 `/fankeel-phone`。之後每回合結束，Stop hook 會等手機的下一句，最多
`phone.hold` 秒（預設 1800，`task.js profile set phone.hold 600` 可改）；逾時就把
session 交還電腦。手機上按「交還電腦」，或在電腦上直接打字，也會把 session 拿回來。

手機上每個 session 是五種狀態之一：等你答、手機接著、跑中、背景跑中、閒置（停下來）。
閒置的 session 手機推不動，要先在電腦上 `/fankeel-phone`。按 Esc 中斷的回合沒有 Stop，
會一直顯示跑中，直到下一句。

輸入框旁的麥克風用瀏覽器的語音辨識（zh-TW），講的字先填進框裡，不會自己送出；瀏覽器
沒有語音辨識時不畫麥克風，用鍵盤上的語音鍵即可。

Claude Code 預設最多連續接受 8 次 Stop hook 擋下，所以手機最多連講 8 句就會停。要講
更多，在自己的 `settings.json` 的 `env` 加 `"CLAUDE_CODE_STOP_HOOK_BLOCK_CAP": "50"`；
fankeel 不會替你寫這一行。

## 多個帳號

一台電腦可以登入不只一個 Claude 帳號：Desktop 自己記得每個帳號的 session，CLI 則是一個設定目錄（`CLAUDE_CONFIG_DIR`）登入一個帳號。監控站會用 Desktop 的帳號清單，標出它找到的 Desktop session 屬於哪個帳號；另一個帳號的 CLI 要列出來，得把它的設定目錄放進機器層 profile `station.configDirs`，監控站才會去讀。例如另一個帳號的 CLI 用 `D:/claude-b` 當設定目錄：

```
node <plugin>/scripts/task.js profile set station.configDirs D:/claude-b --default
```

進行中頁的卡片與手機頁（完成列除外）都標出 session 的帳號。帳號沒取名時顯示 uuid 的前 8 碼；要取名，在 `station.accounts` 加上 `<前 8 碼>=名稱`，和花費頁用的 7d 重置時間鍵寫在同一個值裡，例如：

```
node <plugin>/scripts/task.js profile set station.accounts "4 12:00=工作;1e4feb89=研究室" --default
```

開著的 session 分屬兩個帳號以上時，進行中頁頁首與手機首頁會出現帳號篩選；讀不到帳號的 session 標成「帳號不明」。花費只算監控站自己的設定目錄；另一個帳號放在 `station.configDirs` 的 CLI 花費不會算進去。

## 數字怎麼讀

- **錢**是 transcript 的用量乘上價目表算出來的，不是帳單。session 自己和它派出去的 agent 分開算，再加總。
- **花費頁的卡片**：「總覽」分頁放各帳號的花費總數。「明細」分頁的圖表下方有六張。這是從 serve 開啟的頁面；沒有 serve 的存檔副本，或區間花費還在計算、計算失敗時，前兩張換成一個「—」，只剩五張。前兩張是全機花費與 session 數，各自附上和前一段的比較。接著是 token、active 時間與等待佔比，同樣和前一段比。等待佔比用百分點算，往上是變差。前一段沒有資料時，等待佔比會顯示「前期無資料」，不給變化率。最後一張「最常被換掉」是第一個選項最常被換成別的答案的那個 gate 題目。
- **等了多久**：從問題送出那一刻算起（registry 的 `gateAt`，gate 送出時記下）。舊的 session 沒有這個欄位，才退回 pending 檔的時間或那個 session 最後一次寫 registry 的時間，這樣算出來可能比實際等的短。
- **在站時間**來自 registry 的時鐘：那一站第一次到最後一次寫入之間。

每個數字從哪裡來、欄位的完整說明，在 [station.md](../90-agent/reference/station.md)。
