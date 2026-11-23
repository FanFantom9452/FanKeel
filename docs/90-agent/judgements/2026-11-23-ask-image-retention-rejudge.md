---
judged: 2026-11-23T15:12:14.660Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 31f404f6-1d89-42e4-8f84-33d1d475c46f
stage: ask
human: no
---

# 108 — 截圖留存重問：使用者要「每次問，或可以設定」

## Question

record: docs/90-agent/judgements/2026-11-23-ask-image-retention.md

# 108 — 截圖留存重問：使用者要「每次問，或可以設定」

## Question

上一份判決（record 那行）pick 了「自動把貼圖從 transcript 抽到 `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`（本機、git 忽略）＋ brief 寫文字描述，不加 gate」，並以 `ask human:` 問使用者「截圖要不要跟著判決進 git」，假設的選項是「只存本機、不進 git」。

使用者的回答不在選項裡，原文：

「最好都是問 或是可以設定 因為有時候有些截圖可能不能進入 GIT 但是可以儲存在本地」

使用者沒有補充。

請在這個回答下重新判：進不進 git 要怎麼決定——每張圖都問、用 profile 設定、還是兩者並存（例如 profile 鍵的值之一是「每次問」）？若有設定，鍵名、值域、預設值是什麼？「每次問」時這一題放在 ask 流程哪一步、和既有 `ask human:` 那題怎麼合併或排序、離開（away）模式時怎麼處理？進 git 的那張圖存哪（judgements 資料夾旁？），judgepage 與手機頁 `lib/gatepage.js` 要怎麼顯示它？

## Options

- A. profile 鍵（例如 `ask.images`），值 `ask`（每次問，預設）／`local`（只存本機）／`git`（自動進 git）；`ask` 時在 brief 寫完、派判官前問一次，每張圖一個選項（multiSelect）。
- B. 不加設定，每次帶圖都問。
- C. profile 鍵，預設 `local`，使用者要時改 `ask`。
- D. 其他組合，判官自定。

## Background

上一份判決已查證的事實（直接沿用，不必重查；有疑再派 reader）：
- 貼圖只以 base64 image block 存在 parent transcript 的使用者訊息裡（例 `C:/Users/user/.claude/projects/F--ymlab-fankeel/398cc390-8239-42f0-8311-1f7f73c7bb88.jsonl:277`）；`image-cache` 不存在；`uploads` 只存部分。
- subagent（判官、reader）只收純字串 prompt，看不到貼圖。
- `lib/conversation.js:117` 丟掉 image block；`scripts/judge.js:249` 只抄 brief 文字。
- `.fankeel/build/` 被 `.fankeel/.gitignore:3` 忽略；`docs/90-agent/judgements/` 是追蹤的；手機頁 `lib/gatepage.js:54-59` 只在 `.fankeel/build/` 供應 png，judgements 下只供應 `.html`。
- `hooks/guard.js:265` 在受控階段擋主對話 shell 寫入；寫圖必須是外掛 script（judge.js）。
- `lib/sensitive.js:96` 跳過二進位檔，png 不會被敏感字檢查。
- ask 目前只有一個額外提問（`ask human:`，SKILL.md `:122`），「It never opens the gate」（`:44`）。
- 使用者記憶：away 模式不排隊提問，略過的 hard stop 列在收工清單；gate 選項 `(Recommended)` 放 label；fankeel 長期方向是做成一整套。
- profile 鍵定義在 `F:/ymlab/fankeel-dist/lib/profile.js`（`sensitive.mode` 在 `:140` 附近，可參照同類鍵的寫法）。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-23-ask-image-retention.md`（上一份判決全文）
- `F:/ymlab/fankeel-dist/lib/profile.js`
- `F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md`
- `F:/ymlab/fankeel-dist/lib/gatepage.js`、`F:/ymlab/fankeel-dist/lib/judgepage.js`
- `F:/ymlab/fankeel-dist/scripts/judge.js`

## What counts as an answer

一個做法：設定鍵（若有）的名字、值域、預設與理由；「問」發生在哪一步、問法（每張圖一題或一題多選）、與 `ask human:` 的關係、away 時的預設行為；進 git 的圖存放路徑與兩種頁面怎麼顯示；不進 git 的圖照上一份 pick。

## Answer shape

fankeel-judge 七欄，`pick:` 一個做法，`ask human:` 沒必要就寫 `nothing`。`## 白話` 繁體中文。

## Answer

pick: 加一個 profile 鍵 `judge.images`，值 `ask`（每張問，預設）／`local`（只存本機）／`git`（一律進 git）；值是 `ask` 時，在 `judge.js open` 印出圖之後、寫 brief 與派判官之前問，一張圖一題單選（`只存這台電腦 (Recommended)`／`存進 git`），不併入 `ask human:`；離開時照 Recommended 只存本機並記一筆 `later:`；進 git 的圖由 `judge.js record` 複製到判決旁 `<判決檔名>-img-<k>.<ext>`，judgepage 直接顯示，手機頁放行這類圖檔；不進 git 的圖照上一份判決。
why: 使用者原話是「最好都是問，或是可以設定」，所以預設值是 `ask`，另兩個值讓他在某個專案關掉提問；`/fankeel-ask` 的設定已放在 `judge.*`（`lib/profile.js:43`），`guard` 是「`ask` 當值又當預設」的前例（`lib/profile.js:33`），加一筆 KEYS 就夠。
  一題多選走不通：只有一張圖時湊不到兩個選項（`lib/handoff.js:688` 規定 2 到 4 個），超過四張放不下，離開時多選題不會被代答（`hooks/gate.js:233`）；一張圖一題單選，單張圖時離開模式會自動選 Recommended（`hooks/gate.js:231-237`）。
  不能併進 `ask human:`：那幾題由 `record` 印出、hook 逐字比對，最多四題可能已滿；`record` 寫檔時就要知道答案，而 `ask human:` 在 `record` 之後才問；離開時 `ask human:` 會等人（`hooks/gate.js:290-291`），圖的題要自動走預設。
  問在 `open` 之後、寫 brief 之前，因為使用者剛送出訊息、人還在；判官讀的是本機那份圖，答案不影響 brief。
  圖平鋪在判決旁：`lib/gatepage.js:58` 只認 judgements 資料夾的直接子檔，放寬一個條件就能供應；主對話在受控階段不能自己寫檔（`hooks/guard.js:265`），所以複製交給 `record`。
would flip if: 多選題在電腦與手機上都能一張不勾就送出，而且使用者常一次貼三四張圖：兩張以上改成一題多選比較省點擊，單張仍是單選。
  `judge.js open` 當下抽不到圖（上一份判決留下的未實測風險）：沒有檔案可複製，這題不問，整套退回只寫文字描述。
unread: nothing；brief 點名的五組路徑都由 reader 讀完，我只抽查行段。
delegated: `docs/90-agent/judgements/2026-11-23-ask-image-retention.md` 與 `.fankeel/build/ask/107-ask-image-retention-brief.md`（sonnet）；`fankeel-dist/lib/profile.js` 與 `fankeel/.fankeel/profile.json`（sonnet）；`fankeel-dist/skills/fankeel-ask/SKILL.md`（sonnet）；`fankeel-dist/scripts/judge.js`、`lib/conversation.js` 90-140 行、`lib/askhuman.js` 相關段（sonnet）；`fankeel-dist/lib/judgepage.js`（sonnet）；`fankeel-dist/lib/gatepage.js` 與 `scripts/station.js` 路由段（sonnet）；離開模式的搜尋，含 `scripts/task.js`、`lib/registry.js`、`lib/guard.js`、`lib/stages.js`、`hooks/gate.js`、`hooks/inject.js`、`lib/queued.js`（sonnet）；judgements 進 git 的檢查，含 `.fankeel/docs.json`、`lib/docs.js`、`scripts/docs-check.js`、`scripts/todo-check.js`、`lib/tracked.js`、`hooks/guard.js`、`lib/sensitive.js`、`.gitattributes`、`.fankeel/.gitignore`、`git ls-files`（sonnet）；提問上限與白話規則，含 `lib/handoff.js`、各 skill 的 multiSelect 用法、`station-ui` 的 `MobileSession.tsx` 與 `GatePage.tsx`、`docs/90-agent/reference/plain-language.md`（sonnet）。
checklist: 上一份判決定了什麼 — answered
  profile 鍵怎麼宣告、有沒有「每次問」的前例 — answered
  ask 流程的步驟與 `ask human:` 怎麼問 — answered
  `judge.js` 寫哪些檔、碰不碰 git — answered
  judgepage 怎麼畫、有沒有圖片處理 — answered
  手機頁供應哪些資料夾與副檔名 — answered
  離開模式遇到提問怎麼辦 — answered
  judgements 資料夾放 png 會不會被檢查擋 — answered（`docs-health.js`、`onboard.js` 的過濾條件沒讀）
  一題最多幾個選項、白話規則 — answered
  cold read: 未派，`ask human:` 沒有題目可讀
ask human: nothing

## 白話

以後你提問時貼了截圖，fankeel 會先把圖存在這台電腦。接著它馬上問你一句：這張圖要不要跟答案紀錄一起進 git。
就像寄包裹時櫃台問你「這件要不要保價」：每件問一次，你也可以先跟櫃台說「以後都不要」或「以後都要」，它就不再問。
這個「先說好」是一個設定，有三個值：每張都問（預設）、一律只存這台電腦、一律進 git。
一張圖問一題，選項只有「只存這台電腦」和「存進 git」。你貼三張就問三題，可以一張一張決定。
你交代過先離開的時候，它不會停下來等你。圖先只存這台電腦，收工清單會記一筆，你回來再決定要不要補進 git。
進 git 的圖放在答案紀錄旁邊，電腦上的頁面和手機頁都直接看得到圖。沒進 git 的圖只留文字描述和這台電腦上的連結。

## Summary

### 一、這次判的是什麼

上一份判決（`F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-23-ask-image-retention.md`）定了「圖自動抽到 `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`、brief 寫文字描述、不加 gate」，並假設圖只存本機。使用者的回答在選項之外：「最好都是問 或是可以設定 因為有時候有些截圖可能不能進入 GIT 但是可以儲存在本地」（該檔 192 行）。這句話有兩個要求：預設要問，而且能設定成不問。所以 brief 裡「鍵預設為只存本機」和「不加設定、每次都問」兩個做法各只滿足一半；「鍵加上每次問為預設」是對的骨架，但它寫的「每張圖一個選項的多選題」要改。

### 二、做法的完整規格

**設定鍵。** 名字 `judge.images`，值 `ask`／`local`／`git`，內建預設 `ask`。建議的宣告，放在 `F:/ymlab/fankeel-dist/lib/profile.js:43` 的 `judge.model` 旁邊：

```js
'judge.images': { values: ['ask', 'local', 'git'], builtin: 'ask', desc: '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）' },
```

- 為什麼叫 `judge.images` 而不是 brief 舉例的 `ask.images`：profile 沒有 `ask` 這一組；`judge.model` 的說明寫「判官（/fankeel-ask）用哪個模型」，所以 `/fankeel-ask` 的設定已經住在 `judge.*`。`ask.images: ask` 讀起來也會撞字。
- 為什麼 `ask` 是明寫的值：`guard: { values: ['ask', 'deny', 'off'], builtin: 'ask' }`（`lib/profile.js:33`，我抽查過）就是這個寫法。另一個前例是 `builtin: null` 代表「沒設就問」（`lib/profile.js:20`），但那樣使用者設過 `local` 之後要回到「每次問」只能 unset，不如明寫的值好找。
- 成本：reader 回報一個固定清單的鍵只要一筆 KEYS，驗證、`profile show`、說明表都從 KEYS 推出來（`lib/profile.js:601-639`、`:849`）。寫在 KEYS 字面值裡的鍵會不會自動進 station 的設定精靈，我沒有自己查證。
- 為什麼保留 `git`：使用者說「可以設定」，私有 repo 的專案可能想全自動。說明文字帶上「敏感字檢查讀不了圖」當警告。profile 有專案層與機器層，所以可以一個專案一個值。

**問在哪一步。** 在 `/fankeel-ask` 的第一步裡，`judge.js open` 抽完圖、印出圖檔路徑之後，寫 brief 之前（`F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md:49`，我抽查過 47-76 行）。抽圖那一步多印一行 `images: ask|local|git`，由 script 讀 profile，主對話不用自己判斷：

- `local`：不問，全部只存本機。
- `git`：不問，`record` 全部複製進 git，並印出每張圖的追蹤路徑讓使用者看得到。
- `ask`：主對話立刻問。

選這個時間點有三個理由。使用者剛送出帶圖的訊息，人一定在；等判官跑完幾分鐘再問，人可能已經走開。判官與 reader 讀的是本機那份圖，答案不影響 brief 內容。`record` 是寫追蹤檔的那一步，它動手時必須已經知道答案。

**問法。** 一張圖一題單選，一次呼叫最多四題，超過四張再呼叫一次：

- header：`圖 1`
- question：`圖 1（<一句描述>）要不要跟答案紀錄一起存進 git？`
- 選項一：`只存這台電腦 (Recommended)`，說明寫「圖留在這台電腦的 fankeel 暫存資料夾，不會被 push；別台電腦只看得到文字描述；之後還能補進 git」。
- 選項二：`存進 git`，說明寫「圖複製到答案紀錄旁邊，一起 commit、一起 push；敏感字檢查讀不了圖，進了歷史很難拿掉」。

問題上方先印每張圖的網址，一行一個，手機上才看得到是哪張圖。`.fankeel/build/` 底下的 png 今天手機頁就會供應（`lib/gatepage.js:54`），reader 回報 `scripts/judge.js:183-189` 的 `stationUrl` 能組出這個網址。

Recommended 給「只存這台電腦」，因為它可以反悔：本機的圖之後能補進 git，推出去的圖收不回來。

不採用「一題多選、每張圖一個選項」的理由都有行號：

- 只有一張圖時只有一個選項，而選項必須 2 到 4 個（`lib/handoff.js:688`，我抽查過）。單張圖是最常見的情況。
- 五張以上放不進一題。
- 離開時多選題不會被代答：`hooks/gate.js:233` 遇到 `multiSelect === true` 直接回 null（我抽查過）。
- 「一張都不勾」能不能送出，檔案裡查不到電腦端的行為。

**和 `ask human:` 的關係。** 不合併，圖的題在前，`ask human:` 照舊在 `record` 之後的 3b。理由：

- `ask human:` 的題目由 `record` 印出 `questions:`，主對話要逐字照問，「the gate refuses a paraphrase」（SKILL.md 122-124 行，reader 引文，我沒有抽查這三行）。圖的題不是判官寫的，塞不進那一次呼叫。
- `ask human:` 最多四題，正好是一次呼叫的上限（`lib/askhuman.js:26`、`lib/handoff.js:346`，reader 回報）。
- 離開時兩者走不同的路：判官的題「is not refused」，會等人（`hooks/gate.js:290-291`，我抽查過）；圖的題要自動走預設。
- 第二份 brief（使用者的回答在選項外、重問判官）不再問同一張圖；決定跟著圖走，一張圖只問一次。

SKILL.md 44 行的「It never opens the gate」不受影響：這是階段中的一題提問，不是階段 gate。

**離開模式。** 不用新程式。`hooks/gate.js:230-238` 的 `handoverFor` 在離開或交棒生效時，只代答「剛好一題、單選、剛好一個 Recommended」的呼叫；其他提問由 `awayMiss` 拒絕，訊息叫主對話自己取 Recommended、跑 `task.js note "later: <題目> → <選的選項>"` 讓它上收工清單（`hooks/gate.js:313-315`，我抽查過）。所以：

- 一張圖：hook 自動答「只存這台電腦」。
- 兩張以上：呼叫被拒，skill 寫明「被拒或被代答都代表使用者不在：每張圖都只存本機，記一筆 `later:`，寫上圖檔路徑，不要重問」。

這符合使用者記憶裡的「離開時不排隊提問，略過的列在收工清單」，也符合上一份判決 153 行的「那個預設值就是設計本身」。主對話怎麼分辨「hook 代答」和「使用者親手點」，我沒有讀到（`hooks/gate.js:340` 附近有標記，未開）；保守寫法是兩種情況都記 `later:`，只要 hook 有出聲。

為了讓收工清單那一筆做得下去，要有一個補進 git 的入口：`judge.js images --record <判決.md> --git <k,...>`，和 `record` 共用同一個複製函式，複製後補上圖片行並重畫頁面。主對話在受控階段自己 `cp` 會被擋（`hooks/guard.js:265`，我抽查過；`cp` 在清單裡是上一份判決 133 行的說法）。

**進 git 的圖存哪、誰寫。** `judge.js record` 多一個旗標 `--git-images <k,...>`，沒給就是一張都不進。profile 是 `git` 時 `record` 自己全部複製，是 `local` 時一張都不複製。存放位置是判決檔旁邊、平鋪：`docs/90-agent/judgements/<判決檔名>-img-<k>.<ext>`，其中判決檔名用 `record` 實際寫出的那個（`freePath` 可能加 `-2`，`scripts/judge.js:232`，我抽查過）。`record` 把每張進 git 的圖印成一行，主對話 commit 判決時一起加；`judge.js` 自己不跑 git（reader 回報檔內沒有 add 或 commit）。

選平鋪而不是 `img/` 子資料夾的理由：

- 手機頁的規則認的是「父資料夾名叫 judgements」（`lib/gatepage.js:58`，我抽查過），平鋪只要放寬型別這一個條件。
- 圖和判決、HTML 頁排在一起，搬檔或改名時一眼看得到是一組。
- 檢查不會擋：docs 檢查只看 `.md`（`lib/docs.js:266`、`scripts/docs-check.js:99`），`todo-check` 的跳過清單含 png、jpg、webp（`lib/tracked.js:146-149`）。這三處是 reader 回報，我沒有抽查。
- repo 現有的圖片慣例是 guide 的 `img/` 與 evidence 旁的 `shots/`，judgements 底下目前沒有圖（追蹤 308 個檔，全是 md 或 html），所以沒有既有慣例要遵守。

**兩種頁面怎麼顯示。**

- 判決 md：`record` 在 `## Question` 抄完 brief 之後、`## Answer` 之前，自己加一小段圖片清單。進 git 的寫成 `![圖 k](<判決檔名>-img-<k>.<ext>)`。只存本機的寫成一般連結，路徑要相對於判決所在的資料夾（`../../../.fankeel/build/ask/...`），並標「只存這台電腦」。brief 原文照抄不動（`scripts/judge.js:247-253`）。
- judgepage：`F:/ymlab/fankeel-dist/lib/judgepage.js:40-45` 的 `inline()` 今天沒有圖片規則，`![..](..)` 會變成一個驚嘆號加連結（我抽查過 44 行）。加一條規則：路徑是不含斜線的單純檔名時，畫成 `<img>`；其他情況照舊是連結。這樣只有判決旁的追蹤圖會內嵌，頁面仍然「opens from disk」，不用 data URI（上一份判決 128 行已排除 data URI）。
- 手機頁：`lib/gatepage.js:58` 的 `judged` 除了 `.html`，再放行檔名符合 `-img-<數字>.<png|jpg|jpeg|webp|gif>` 的圖檔。station 原樣送出檔案、只加 `script-src 'none'`（`scripts/station.js:1063`，reader 回報；圖片不受這條限制是 reader 的推論）。本機那份圖走既有的 build 路由，從判決頁的相對連結點得到。

**不進 git 的圖。** 照上一份判決：留在 `.fankeel/build/ask/`，判決只帶文字描述、相對連結與來源位置。

### 三、抽查結果

九位 reader 的回報我各抽一處以上，全部和原檔相符：

- 上一份判決 116-156 行：圖的路徑、由 `judge.js` 寫、不用 data URI、「建議存成 profile 的一個鍵」都和 reader 引文一致。
- `lib/profile.js:20-45`：`guard`、`judge.model` 的宣告一致。
- `skills/fankeel-ask/SKILL.md:47-76`：四步驟與第一步的文字一致。
- `scripts/judge.js:225-276`：`bucketFor`、`freePath`、brief 照抄、`questions:` 與 `html:` 的輸出一致。
- `lib/judgepage.js:40-45`：只有連結規則，沒有圖片規則。
- `lib/gatepage.js:45-63`：`build`、`judged`、型別表的判斷一致。
- `hooks/gate.js:225-238`、`:287-316`、`:396-409`：代答條件、拒絕訊息、`ask human:` 不被拒，一致。
- `hooks/guard.js:260-274`：受控階段主對話的 shell 寫入被拒，一致。
- `lib/handoff.js:686-702`：選項 2 到 4 個、多選題不收 preview，一致。

### 四、沒有查證的地方

- 抽圖那一步的形狀（`open` 的旗標或新 verb）上一份判決沒定；這份判決假設它每張圖印一行路徑。使用者訊息在第一個指令執行時是否已寫進 transcript，仍是未實測。
- `node judge.js …` 能通過受控階段的寫入檢查，是上一份判決從清單推得的，沒有實跑。
- 判決由誰 commit：reader 找不到任何 script 或 skill 指示，推定是主對話手動；`land.js` 是否依路徑規則加檔沒有查。
- `lib/seen.js:101`、`lib/taskcard.js:36` 會列 judgements 資料夾，它們遇到 png 會不會出錯沒有讀；同資料夾已有追蹤的 html，推定非 md 的檔案本來就被容忍。
- `tests/judge-page.test.js:71` 允許相對路徑的 `src`，出自上一份判決，沒有重查。
- 多選題一張不勾能否送出，檔案查不到電腦端的行為；這是「would flip if」第一行的來源。

### 五、過程中寫了什麼

- 三筆事實已寫進 `F:/ymlab/fankeel/.fankeel/build/task-20261123T143354/context.md`：離開時 hook 的代答條件（`hooks/gate.js:231`）、手機頁只供應 judgements 的 html（`lib/gatepage.js:58`）、`/fankeel-ask` 的設定住在 `judge.*`（`lib/profile.js:43`）。
- reader 的派工清單太長，一次 heredoc 送不進 `fanout.js`，所以我先分三段寫到 scratch 的暫存檔 `F:/ymlab/fankeel/.fankeel/build/task-20261123T143354/scratch/judge-108-items.json`，再餵給 `fanout.js write`。這個檔是輸入用的暫存檔，可以刪。除此之外沒有改任何檔案。
