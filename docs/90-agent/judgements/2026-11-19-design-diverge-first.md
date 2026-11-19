---
judged: 2026-11-19T07:02:34.285Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 69d3790a-cfb1-4b95-8dc6-948250145e5f
stage: ask
human: yes
---

# 1 — design 階段該不該先問「要不要發散」，再收斂

## Question

# 1 — design 階段該不該先問「要不要發散」，再收斂

## Question

fankeel 的 design 階段（`skills/fankeel-design/SKILL.md`）今天只走一條路：問幾題 → 寫 `## Situation` → 一個 approach → 派 `fankeel:fankeel-mockup` 畫一張 → tune 迴圈 → gate。使用者觀察到：session 271dac13（桌面 station 重設計，2026-11-19）大量反覆改前端，根因是一開始使用者的定義很模糊，畫出來的成品不好，之後一直在修。使用者提議：**design skill 先問使用者是否要先做發散設計（多個方向的草圖），確定方向後再收斂**。

要判的是：這個改法該不該做、做成什麼形狀、放在 design 的哪一步、由什麼條件觸發。

## Options

- A. 不改。現有的 Situation 問答 + 單張 mockup + tune 迴圈已足夠；271dac13 的問題是別的原因（例如 Situation 沒確認好、survey 沒做 user map），修那個原因即可。
- B. 每個前端 task 在 Situation 確認後，都用 AskUserQuestion 問一次「先發散（N 個方向草圖）還是直接收斂（一張）」。
- C. 由 session 判斷觸發：當需求模糊（例如使用者的描述是「全部重新設計」「取代 IDE」這種範圍大、無具體畫面的話，或 Situation 的 Q 列寫不出、或 task class 為 architectural）時才提議發散；具體的小改直接一張。發散產出 2–4 張低保真方向稿（同一頁並排或分頁），使用者挑一個（或混搭）後寫進 design.md 一行 `direction: …`，再走現有的 mockup + tune 收斂。
- D. 其他你看完證據認為更好的形狀（例如把發散放到 survey 末尾、或做成 profile 開關 `design.diverge: ask|auto|off`）。

## Background

- 271dac13 的使用者訊息（時間 UTC）：
  1. 04:59「我現在是希望 桌面版本 STATION 也來調整 因為我希望 STATION 可以滿足大部分需求 甚至是 取代 IDE 可以查看檔案」
  3. 05:01「手機我當然希望也可以看 但是手機可能很難整合 可能可以開下載端點這樣 手機只能看 不能改」
  5. 06:01「請你都幫我打開 我來看看」
  6. 06:16「桌面 STATION 怎麼沒有全部重新設計? 那些花費 曲線 我不是說要先從開發者的角度下去看 他想要看到甚麼 他今天為甚麼會來看 STATION 就是因為 簡單的 PANE 還有這些 已經無法滿足開發者需要的資訊 所以 STATION 入門可以有簡單的內容 然後也可以看到詳細的 等等 還有 使用者 PROFILE 等等 開發習慣 語言 這些 /fankeel:fankeel-ask」
  7. 06:38「這些看法 要不要繪製一些畫面 決定我們的方向先? 先用發散的想法?」
  —— 使用者在第 7 則自己提出了發散；在那之前 session 已經畫過一輪而被否定。
- 那個 session 內已經問過一次判官：`docs/90-agent/judgements/2026-11-19-station-desktop-ia.md`（未 commit）。
- 同一 session 寫出的設計文件：commit d9d3825a7「docs: station redesign and file viewer design spec」。
- design skill 現況要點：`skills/fankeel-design/SKILL.md` step 1「One question at a time」與「Situation before the mockup」（guard.js `situationProblem` 擋 mockup 直到 Situation confirmed）；`lib/stages.js:270` 要求 `one approach`（SKILL.md:24 的 Not-a-defect 表說第二個 approach 是 catalogue）；`design.mockup: auto` 不問就派；tune 迴圈逐 block 改。
- profile：`dispatch.workflow: true` 時「design 第一張之後的 mockup 由主對話自己寫、自己開」。
- `why.js 發散 mockup skills/fankeel-design/SKILL.md` 沒有命中——過去沒有關於發散的決定紀錄。
- 2026-11-18 有一次沒 Situation 就畫了兩個 layout（SKILL.md:56），因此加了 Situation 關卡；新設計不能把那個關卡拆掉。
- 使用者的長期方向：fankeel 長成一整套 suite；回覆用繁體中文。

## Paths to read

- `C:/Users/user/.claude/projects/F--ymlab-fankeel/271dac13-e40d-4d57-883c-fd0cca72f110.jsonl` — 4.2 MB，用 `node F:/ymlab/fankeel-dist/scripts/conversation.js --session 271dac13-e40d-4d57-883c-fd0cca72f110` 讀（加 `--tools` 看工具呼叫）。重點：第一次 mockup 前問了什麼、Situation 寫了什麼、畫了幾張、使用者怎麼否定、修了幾輪、哪些 commit 是之後的修補（`git log --since=2026-11-19 -- station-ui`）。
- `F:/ymlab/fankeel/skills/fankeel-design/SKILL.md`、`skills/fankeel-design/design-guide.md`、`agents/fankeel-mockup.md`
- `F:/ymlab/fankeel/lib/stages.js`（design 段，約 250–300 行）、`hooks/guard.js` 的 `situationProblem`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-station-desktop-ia.md`
- `git show d9d3825a7 --stat` 與其中的 design spec
- 可參考已安裝的 `impeccable:impeccable` skill 怎麼處理方向（它有 "direction contract" 與 "approved comp" 的概念）

## Open-ended: widen before converging

這是開放題。先把名詞換成動詞（例如「發散設計」→「在承諾前並列幾個方向讓人挑」「把模糊的需求變成可指的圖」），再從其他領域借一到兩個候選做法並寫明借的是什麼實務（例如 IDEO/設計衝刺的 crazy 8s 或 Google Ventures sprint 的 sketch→vote、建築的 schematic design 階段、Figma 的 low-fi wireframe 先於 hi-fi）。借的是實務，不是角色扮演。最後仍收斂成一個 `pick:`。

## What counts as an answer

- 先判 271dac13 的重工主因是不是「需求模糊、沒有方向稿可挑」，用 transcript 的具體行佐證；若主因是別的，說是什麼。
- 給一個選項（A–D）和具體形狀：觸發條件、問法（AskUserQuestion 的題目與選項）、發散產出幾張、什麼保真度、由哪個 agent 畫、挑完怎麼寫進 design.md、和現有 Situation 關卡 / `one approach` 規則 / tune 迴圈 / `design.mockup: auto` 的關係、成本（mockup agent 是 opus）。
- 要改哪些檔（SKILL.md 哪段、stages.js、guard.js、mockup agent），以及一個可以失敗的成功判準。
- 若有需要使用者拍板的分岔（例如每次都問 vs session 自己判），放在 `ask human:`。

## Answer shape

七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`。

## Answer

pick: 選 C 的改良版 — 情境確認後、寫 approach 之前加一步「方向」：session 判斷方向沒定（要重排畫面或換外框導覽、畫新畫面、或需求沒點到具體畫面）才問一題；選了就派三張粗略方向草圖給使用者挑或混搭，結果寫成 design.md 的 `direction:` 一行，guard 擋沒有這一行的完整 mockup；小改由 session 自己寫 `direction: one` 直接畫一張；不加 profile 鍵。
why: 271dac13 的重工主因是方向從沒被攤開：桌面情境已確認（design.md:104），使用者還核准了寫著五頁「照現狀，只換到新外框裡」的表（design.md:99），之後十一次 mockup 派工每張都只畫一種排法，06:01 第一次看到畫面、06:16 整個否定。
  「修情境」已經試過：11-18 也是畫了兩版才被點出方向，因此加了 Situation 擋點（docs/03-decisions/2026-11-18-station-rework.md:28）；11-19 擋點過了還是錯，文字確認擋不住方向錯。
  成本站得住：那次四張方向草圖每張 7.2–8.5 萬 token、共 31 萬；一張完整 mockup 派工 17.8–28.8 萬；被否定前有用量紀錄的十次派工共約 207 萬。
  不該每次都問：兩次方向畫錯都是整頁重排；53 次整頁繪製 0 次因不完整重畫（docs/90-agent/todo/design-17.md:27），小改多一題只是打擾。
  既有規則幾乎不動：`one approach` 只是提示文字（lib/stages.js:270），guard 只認 agent 類型與 `confirmed:`（hooks/guard.js:344、lib/situation.js:27）；但 design 的 stage 規則區塊約 2636/2640、SKILL.md 21003/21100，新規則要放 guard 訊息與另一個檔。
would flip if: 「先從開發者的角度」其實在更早的 session 或文件說過（這次只查了 271dac13 和它讀過的檔）→ 主因變成需求沒被帶進情境，該修的是情境怎麼承接，不是發散。
  使用者挑完那四張草圖後，完整 mockup 仍被整張否定 → 草圖預測不了成品，改回選項 A、加強畫之前的提問。
unread: brief 點名的路徑都由 reader 讀了。沒查的：271dac13 的 226 個 subagent transcript；其他 session 的 transcript；Workflow 跑的 mockup agent 會不會經過 guard.js；impeccable 的 live.md 與 generate.md；BLOCK_CAP 目前實際餘量（只依 lib/stages.js:261-262 的註解）。
delegated: 271dac13 transcript 開頭到 06:16（opus）；同一份 06:16 到結尾（sonnet）；docs/90-agent/judgements/2026-11-19-station-desktop-ia.md（sonnet）；skills/fankeel-design/SKILL.md 與 design-guide.md（sonnet）；agents/fankeel-mockup.md（sonnet）；lib/stages.js 220–330、hooks/guard.js、lib/situation.js、tests/situation.test.js、tests/guard-situation.test.js（sonnet）；impeccable 4.10.0 的 reference/new-work.md、visualize.md、new-work-world.md 與兩個 agent 檔（sonnet）；git show d9d3825a7、docs/90-agent/plans/2026-11-19-station-redesign-design.md、station-ui 的 git log、.fankeel/build 下的 mockup（sonnet）；.fankeel/profile.json、lib/profile.js、lib/stages.js 的 CLASSES、scripts/task.js（sonnet）；skills/fankeel-survey/SKILL.md、docs/90-agent/reference/plain-language.md、docs/03-decisions/2026-11-18-station-rework.md、docs/90-agent/todo/design-*.md、gate-layout.md（sonnet）；網路 14 頁，寫成 research-diverge.md（researcher，sonnet）；ask human 冷讀（sonnet）。
checklist: 1 transcript 前半、重工主因 — answered；2 transcript 後半、發散後的結果與成本 — answered（使用者還沒挑，tune 工具留言存哪沒找到）；3 design skill 與 guide — answered；4 mockup agent — answered；5 stages.js 與 guard — answered（reader 對 BLOCK_CAP 的說法有一處不準，見 Summary）；6 前一份判決 — answered；7 spec 與 git — answered（commit 數 reader 自己對不上，見 Summary）；8 impeccable — answered；9 profile 與 class — answered；10 survey、舊紀錄、白話規則 — answered；11 網路實務 — 部分 answered（Dow 2010 與 Tohidi 全文、GV 的投票規則、建築方案張數沒有開到來源）；cold read: 重寫一次。
ask human:
  - q: 設計階段什麼時候要停下來問你「先看三張方向草圖，還是直接畫一張完整的」？（方向草圖：同一個情境、同一份資料，用三種不同排法各畫一個畫面，粗略、不做細節，只用來挑方向。）
    option: 只在這次要重排整個畫面或導覽、或你的需求沒有點到具體畫面時才問；小改不問，直接畫一張 (assumed)
      pro: 改一個區塊、調一段文字這類小工作，你不會多被問一題，畫面照舊直接出來。
      con: 要不要問由 AI 判斷；它把工作當成小改、而其實方向還沒定的時候，你會像 11-19 桌面監控站那次一樣，畫了好幾張才發現整個方向不對。
    option: 每一個有畫面的工作都問一次 → 改成：每個有畫面的工作，在你確認「誰、在什麼情況下打開這個畫面」之後固定問這一題；AI 只依工作大小決定把哪個選項標成建議
      pro: 不會漏問，要不要先看草圖每次都由你決定。
      con: 連改一個按鈕也會多一題，你大多數時候都在回答「直接畫」。
    option: 不問，AI 判斷方向還沒定就直接畫三張草圖給你挑 → 改成：符合上面條件時不先問就畫草圖，你只需要回答「選哪一張」
      pro: 你少回答一題，回來時三張草圖已經開好。
      con: 你心裡其實已經有方向的時候，這三張草圖是白畫的，花掉的費用大約等於一張完整畫面。
    reason: 這是你想被問多少次的偏好；紀錄裡只有 11-18、11-19 兩次方向畫錯的例子，推不出你願不願意為了不漏問而每次多回答一題。
  - q: 11-19 桌面監控站那次對話的最後，AI 畫了四張方向草圖（時刻四頁、IDE 工作台、版面預設組、對話為主，每張只有一個畫面；四個 HTML 檔在 .fankeel/build/2026-11-19-station-concepts/，用瀏覽器打開）。你看了之後，這個粗細夠不夠讓你決定要往哪個方向走？
    option: 夠，一個方向畫一個畫面就能挑 (assumed)
      pro: 之後都照這個粗細畫，預設三張，三張加起來的費用大約等於一張完整畫面。
      con: 你只看得到每個方向的第一個畫面，點進去之後長怎樣要等選完方向才畫。
    option: 不夠，每個方向還要多一個「點進去的詳細畫面」才能判斷 → 改成：每個方向畫兩個畫面（入口加一個詳細頁）
      pro: 你挑方向時看得到「入口簡單、點進去詳細」實際怎麼接起來。
      con: 草圖這一輪的費用和等待時間大約變成兩倍。
    option: 草圖幫不上忙，我還是要看到完整畫面才知道對不對 → 改成：不加草圖這一步，改去加強畫之前的提問（先問「你為什麼會打開這個畫面」）
      pro: 不會多出一輪你覺得沒用的草圖。
      con: 方向畫錯的時候，仍然是整張畫完才發現，像 11-19 那次一樣重來。
    reason: 那四張草圖畫完之後對話就停了，紀錄裡沒有你的反應；只有你看過畫面，才知道這個粗細夠不夠用。

## 白話

建議要加，但只在方向還沒定時才問你，小改照舊直接畫一張。
這像蓋房子：建築師先給三張簡單平面草圖讓你挑，挑好才畫施工圖。
上次桌面監控站少了這一步。AI 用文字跟你確認情境後，畫了五張完整畫面又改了六次，你看到畫面才說整個方向不對。
前一天也發生過一次，當時補了「先問情境」這一關；這次那一關過了，還是畫錯。
三張草圖合起來，花費大約等於一張完整畫面，比畫錯重來便宜很多。
有兩件事要你決定：多久問一次，以及上次那四張草圖夠不夠你挑。

## Summary

### 1. 271dac13 的重工主因

判定：主因是「一個只講目標的大需求，被文字一路收窄成一種排法，使用者到看見畫面才有辦法反應」。這和使用者的觀察一致，但要補一句：不是沒問情境，而是情境問了、確認了，還是擋不住。

證據（時間為 UTC，檔案為 `F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/design.md`）：

- 04:59 的需求只有目標：「希望 STATION 可以滿足大部分需求 甚至是 取代 IDE 可以查看檔案」。
- 第一張桌面圖（05:06）之前，session 問的都是範圍、功能、版面；沒有一題問「誰、為什麼會打開桌面 station」（transcript 前半 reader 的計數）。
- 桌面情境由 session 用使用者那句話寫成（design.md:75–77），使用者 05:02 回「照上面 還要加上 每個功能 我要看到甚麼 這樣的設計」（design.md:90）。
- 05:03 使用者選「照這張表畫」。那張表的 design.md:99 寫著「Sessions、專案、花費、文件、設定 | D5 | 照現狀，只換到新外框裡」。design.md:104 是 `confirmed: 照這樣畫 …`，所以 Situation 擋點是過的。
- 03:52 到 06:15 共十一次 `fankeel:fankeel-mockup` 派工（五張頁面加六次修改），每張都只有一種排法。
- 06:01 使用者第一次說「請你都幫我打開 我來看看」；06:16「桌面 STATION 怎麼沒有全部重新設計? 那些花費 曲線 我不是說要先從開發者的角度下去看…」。
- 06:37 判官用文字給了三種資訊架構並挑了一種；06:38 使用者回「這些看法 要不要繪製一些畫面 決定我們的方向先? 先用發散的想法?」。文字選項擺在面前，使用者要的仍是圖。

三個要一起看的細節：

- 「先從開發者的角度」這句話在 06:16 之前的 271dac13、station-103 的 TODO、11-18 與 11-19 的 survey 紀錄裡都找不到。所以不是「說過的需求沒被帶進去」。不過 05:02 那句「每個功能 我要看到甚麼」算是它的前身，session 把它做成了畫面表，卻自己決定五頁照現狀。
- 11-18 發生過同一件事：「這輪 design 跳過了『先問誰、在什麼情境打開』，畫了兩版才由使用者點出要以 PM 情境出發」（`docs/03-decisions/2026-11-18-station-rework.md:28`）。那次的修法就是 Situation 擋點。隔天擋點過了還是錯，所以選項 A（再修情境）不夠。
- 271dac13 的主對話沒有改過 `station-ui/` 底下任何檔，重工全在 mockup 派工。`station-ui` 這兩天約 67 個 commit（11-18 有 44 個、11-19 有 23 個）是別的任務的 build；其中約 24 個是同一天重碰同一批檔，這個數是 reader 從檔案重疊推的，沒看 diff。

### 2. 先把名詞換成動詞，再借實務

- 「發散設計」＝在承諾一種排法之前，把幾種排法並排給人指。
- 「需求模糊」＝使用者說得出目標，說不出畫面。
- 「收斂」＝把挑中的排法寫成一行，之後每張圖都對著它畫。

借了四個實務（網路部分的來源表在 `F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/scratch/research-diverge.md`）：

| 來源 | 借的是什麼 | 沒借的 |
|---|---|---|
| NN/g 的 parallel design（官方頁，已開） | 至少三個、最多五個；每個便宜粗略；合併優點比只挑贏家好（合併 +70%，挑最好 +56%） | — |
| GV design sprint（官方頁，已開） | 草圖各畫各的，挑出好的片段合成一份，才做 prototype | 投票與 Decider 規則，頁面沒開到 |
| 建築的 schematic design（次級來源） | 階段切分：方案定了才畫細部 | 方案張數，沒有來源給數字 |
| 已安裝的 impeccable 4.10.0 | 方向定了寫成 `## Direction contract`，之後 reviewer 對著它審；延伸既有畫面時「No concept tournament」（reference/new-work.md:34）；新方向給三個（reference/visualize.md:11） | 高保真 comp 與圖像生成那一輪 |

兩個限制要記著：Dow 2010 的平行組也多了一輪評論，所以證明的是「平行再迭代」，不是平行本身；Tohidi 2006 發現多個方案會讓人批評得更準，但不會讓人給出更好的建議。所以挑方向那一題必須能回答「都不對」。選擇過多的壞處整體很弱，但偏好不確定時會出現，而模糊需求正是這種情況，所以張數要少。

權衡過的五種形狀：每次都問（B）、觸發才問加三張草圖（本案）、不畫圖只多問一題「為什麼打開」（A 的變形，被 06:37→06:38 的事實否定）、放到 survey 末尾（survey 的 user map 是整個專案的，單次工作的情境本來就在 design step 1，`skills/fankeel-survey/SKILL.md:243-279`）、加 profile 鍵 `design.diverge`（現在不需要，見下）。

沒有把這一步交給 impeccable：它的 comp 那一輪需要圖像生成、畫的是三張高保真圖；這裡要的是便宜的粗圖，做在 fankeel 自己裡面，也符合 fankeel 長成一整套的方向。

### 3. 具體形狀

**位置。** step 1 的末尾：`confirmed:` 寫好之後、step 2「One approach」之前。Situation 擋點完全不動；guard 只認 agent 類型（`hooks/guard.js:344`），所以 `confirmed:` 之前連草圖也會被擋，這正是要的。

**觸發**（session 判斷，寫一句讓人可以推翻，比照 `SKILL.md:84-86` 的 frontend 判斷）。任一成立就算方向沒定：

1. scale 不是 refine，也就是要 restructure screens 或 replace the shell or navigation。這三級已在 `SKILL.md:109-111`，但現在是到 gate 才挑，要提前到情境確認後就說出來。
2. 畫的是沒有現成版本的新畫面。
3. 使用者的話只有目標、沒有點到畫面或區塊（「滿足大部分需求」「取代 IDE」「全部重新設計」）。
4. 使用者自己說要先看幾個方向。

都不成立就是 refine：session 自己寫 `direction: one — refine <哪個畫面>`，不問，直接一張。task class 不當條件：design 的 stage 區塊不讀 class（`lib/stages.js:255-289`），271dac13 畫圖時的 class 是「盤點路線」。

**第一題（要不要先看草圖）。** `design.mockup` 是模型名時才問；`auto` 的語意本來就是不問就畫（`lib/profile.js:851-856`），觸發時直接派草圖；`false` 不畫。所以不需要新的 profile 鍵。

- header：`方向`
- question：`<專案> : <任務>，這次會重排<導覽／整個畫面>，方向還沒定。先看三張方向草圖，還是直接畫一張？`
- 選項一 `先看三張方向草圖 (Recommended)`：同一個情境、同一份資料，三種排法各畫一個畫面，粗略不做細節，其中一張保留現在的結構；花費約等於一張完整畫面；你挑一張或說要混哪幾塊，再畫完整的。
- 選項二 `直接畫一張`：照剛確認的情境畫一張完整畫面，之後用調整工具逐塊改。
- 選項三 `方向我已經有了`：用一句話說要怎麼排，照那個方向畫一張。

**草圖。** 三張；使用者點名第四個才畫四張。其中一張必須保留現在的結構，這樣「照現狀」長什麼樣子會被看見，11-19 缺的就是這個。三張的差別在「畫面繞著什麼組織」，不是換配色。每張只有入口第一屏、用專案的寬度、同一份情境資料、連結專案自己的 stylesheet（`design-guide.md:21` 不變）。不畫 empty、loading、error 狀態，不派 render reviewer 與模組 reviewer，只跑 lint 與一張 render shot，不需要 `data-block`，不進 tune。

**誰畫。** `fankeel:fankeel-mockup`，一張一個 agent，一次回應全部派出（271dac13 在 06:38:37–06:39:00 就是這樣做的）。prompt 第一行 `direction sketch: <字母> <名字> — <繞著什麼組織>`，帶 `## Situation` 的題目列，不帶 `## Use`。模型照 `design.mockup`（這個專案是 opus）。

**第二題（挑方向）。** 三個網址各占一行印在問題上面，再問：

- header：`挑方向`
- question：`<專案> : <任務>，三張方向草圖開好了，要往哪一張走？也可以說要哪一張的哪一塊加另一張的哪一塊。`
- 選項：`A <名字> (Recommended)`、`B <名字>`、`C <名字>`、`都不對`；每個選項帶 preview（`skills/fankeel/SKILL.md:238`），混搭寫在 Other。
- 「都不對」表示情境寫錯了：回 step 1 重新確認，最多再畫一輪，不補第四張。

**怎麼記。** `## Situation` 裡、`confirmed:` 的下一行：

```text
direction: B IDE 工作台，加 A 的「現在」首頁 — 使用者：「…」（concept-B.html）
direction: one — refine Sessions 頁的篩選列
direction: one — 使用者選直接畫一張
```

step 2 的 approach 從這一行寫；第一張完整 mockup 的 prompt 帶這一行和挑中的草圖路徑。

**和既有規則的關係。**

- Situation 擋點：不動，後面多一個條件。
- `one approach`：不動。草圖是問題，不是答案；design.md 仍只呈現一個 approach。`SKILL.md:24` 的 Not-a-defect 那一列補半句，免得審查把草圖當成第二個 approach。
- tune 迴圈：不動，草圖不進 tune。
- `dispatch.workflow: true`：草圖是第一張之前的圖，照 Agent 派工；`SKILL.md:128` 的 Workflow 寫法管的是第一張之後。

**成本**（271dac13 的 `<usage>` 數字，是 token 不是金額；我只確認了其中兩個數字出現在 jsonl 裡）：

| 項目 | token |
|---|---|
| 方向草圖，每張 | 71,605／77,460／84,614／76,423（四張共 310,102） |
| 完整 mockup 派工，每次 | 177,656 到 288,475 |
| 單塊修改，每次 | 111,176 到 180,529 |
| 06:16 被否定前有用量紀錄的十次派工 | 2,065,511（含手機 /m 的兩次） |

三張草圖約 23 萬，大約一張完整 mockup。

### 4. 要改的檔（都在 `F:/ymlab/fankeel`）

- `skills/fankeel-design/SKILL.md`：`:56` 之後加一小段「Direction before the approach」並指向新檔；`:24` 補半句；`:109-111` 的 scale 提前到情境確認後說；`:170` 的 auto 補「觸發時不問就畫草圖」。這個檔現在 21003 bytes、上限 21100（`tests/skill-size.test.js:25`），所以本文放新檔，上限仍要小幅調高。`tests/situation.test.js:73` 釘住 step 1 的字句，要一起看。
- 新檔 `skills/fankeel-design/direction.md`：觸發條件、兩題的字句、草圖的 brief、`direction:` 的格式、「都不對」的規則。
- `agents/fankeel-mockup.md`：`:40-42` 現在是「沒有 `## Use` 就不畫」，要加 direction sketch 的例外；`:200-201` 旁加「direction sketch 不派 review」。
- `lib/situation.js`：加 `directionProblem`。注意 `:17` 的 `situationLines` 只讀第一個 `## Situation`；271dac13 的 design.md 有兩個（`:10` 與 `:68`），第二片會被第一片的結果放行，新檢查應讀最後一個。
- `hooks/guard.js:414-428`：情境已確認、prompt 不是 `direction sketch`、又沒有 `direction:` 時拒絕，訊息裡寫出觸發條件與 `direction: one` 的寫法。規則的提醒就放在這則訊息裡。
- `lib/stages.js`：不加規則列。`:261-262` 的註解說加上 Situation 那句之前是 2601/2640，那句 +35，現在約 2636，放不下。
- 測試：`tests/guard-situation.test.js`、`tests/situation.test.js`、`tests/skill-size.test.js`。
- 文件：一份 `docs/03-decisions/` 決策紀錄；`docs/02-architecture/pipeline.md:726,:756` 若描述 design 流程則同步。
- `lib/profile.js` 不動。

### 5. 可以失敗的成功判準

- 測試（現在會失敗）：情境已確認但沒有 `direction:` 的 design.md，派一般 mockup 會被拒絕；同一份 design.md，prompt 以 `direction sketch:` 開頭會放行；有 `direction:` 後一般 mockup 放行。今天第一例是放行的。
- 結果：接下來五個 `direction:` 寫著挑中草圖的 design，挑完之後同一個畫面的整頁重畫為 0 次（從 transcript 數：同一畫面的非修改、非 `F<n>` mockup 派工超過一次就算）。五個裡有兩個重畫，這一步就是沒用，撤掉。基準是 11-18 與 11-19 兩次都重畫。
- 成本：草圖每張平均不超過 10 萬 token；一輪草圖超過一張完整 mockup（約 29 萬）就是不夠粗，算失敗。
- 漏判：`direction: one` 的工作，第一張 mockup 被整張否定算一次；十個裡有兩次，就改成每次都問。

### 6. 抽查結果

每個 reader 抽了一處，下列都和原文相符：design.md:75–77、:90、:99、:104；transcript 的 06:16、06:38 兩則與 session 的「值得先發散」回覆；四個 concept 檔存在；判決 :77–78；`SKILL.md:24`、`:43-56`、`:109-111`、`:170-171`；`agents/fankeel-mockup.md:40-42`、`:176-201`；`lib/stages.js:261-274`；`hooks/guard.js:342-346`、`:414-428`；`lib/situation.js:11-28`；impeccable 的三句；spec 的 `:8-13`；`lib/profile.js:42-46`；11-18 決策紀錄 `:28`、`:35`；`design-17.md:27`；研究檔的來源表。

三處和 reader 說的不一樣：

- stages-guard reader 說 design 區塊「2601/2640」。註解原文是加那一句之前 2601、那一句 +35，所以現在約 2636，幾乎沒有空間。上面的改檔清單照這個寫。
- spec-and-git reader 說 station-ui 有 71 個 commit，但它自己的分段加起來是 61；我數到 67。這個數字不影響判定。
- transcript 前半 reader 把「說過的需求沒被帶進去」完全排除。我保留一點：05:02 那句「每個功能 我要看到甚麼」是前身，只是不足以改變主因。

另外看到一處不一致，不影響判定：spec 把五張 mockup 寫成「核准的 mockup」（`docs/90-agent/plans/2026-11-19-station-redesign-design.md:9`），但前一份判決 `:260` 說使用者在那一關選的是 Stay in Design。

### 7. 沒查到的，以及我動過的檔

- 草圖 agent 實際有沒有派 reviewer，只能從 token 數推，沒有開它們的 transcript。
- 「先從開發者的角度」是否在更早的 session 說過，沒有搜其他 transcript，也沒有搜含「開發者」的 34 份文件。
- 06:21、06:25 的 tune 留言不是 user turn，沒找到存在哪。
- 使用者還沒有挑那四張草圖，所以「發散有沒有解決問題」目前沒有資料。
- 研究的缺口見研究檔的 Gaps：Dow 的證據全是新手做橫幅廣告，能不能套到 AI 畫的介面沒有人測過；「小改就略過」是推論，只有次級來源支持。

我寫過的檔：reader 的派工清單一次塞不進一行命令，所以先分六份放在 `F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/scratch/judge-items/`，再接起來交給 `fanout.js write`；另外用 `context.js add` 在 `F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/context.md` 記了四條事實（stage 區塊餘量、mockup agent 的 `## Use` 規則、`situationLines` 只讀第一個、SKILL.md 的大小上限）。專案的其他檔沒有動。

## 人類的回答

answered: 2026-11-19T07:05:49.489Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 設計階段什麼時候要停下來問你「先看三張方向草圖，還是直接畫一張完整的」？（方向草圖：同一個情境、同一份資料，用三種不同排法各畫一個畫面，粗略、不做細節，只用來挑方向。） | 只在這次要重排整個畫面或導覽、或你的需求沒有點到具體畫面時才問；小改不問，直接畫一張 | 我會希望只要今天有牽扯到 需要改動 或是新增前端畫面 就是先強制 GATE 問使用者 要不要繪製 MOCKUP 擬定方向 要發散 還是單個就好 這種 理解嗎? 然後要不要繪製手機的版本等等 這樣設計 | 分支外 |
| 11-19 桌面監控站那次對話的最後，AI 畫了四張方向草圖（時刻四頁、IDE 工作台、版面預設組、對話為主，每張只有一個畫面；四個 HTML 檔在 .fankeel/build/2026-11-19-station-concepts/，用瀏覽器打開）。你看了之後，這個粗細夠不夠讓你決定要往哪個方向走？ | 夠，一個方向畫一個畫面就能挑 | 看前面的回答 就是有時候是簡單小改 只改某個元件可能還好 除非使用者明確要求要發散元件設計 如果牽扯到版面更動 優化 等等 就需要 或是都問使用者要不要發散 然後要提醒使用者 發散可能會增加 TOKEN 消耗 要做取捨 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-19T07:06:17.133Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

