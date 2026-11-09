---
judged: 2026-11-09T00:08:16.019Z
model: fable
agent: fankeel-judge
task: "判斷：tester-army/e2e 對 fankeel 的瀏覽器驗證有沒有優勢"
session: fa5dc99d-d0fa-4c2a-9882-c032a2787cf5
stage: survey
human: yes
---

# Brief 2 — Windows native, fewer development tools: the final pick on e2e, and which browser tools to keep

## Question

# Brief 2 — Windows native, fewer development tools: the final pick on e2e, and which browser tools to keep

html: yes

## Prior judgement

Read `docs/90-agent/judgements/2026-11-08-tester-army-e2e.md` first, including `## 人類的回答`. Do not redo its research: its facts stand unless you find one false. Reread `.fankeel/build/ask/1-tester-army-e2e-research.md` only if a figure decides the pick.

That judgement picked B (fankeel does not install e2e; a qualifying Node web project of the user's own does) and asked whether such a project exists on WSL or Linux CI.

## What the user answered

Verbatim, in two messages:

- 「目前是在 WINDOWS上面原生跑 我希望網頁解決所有」
- 「再一次吧 我是希望 開發工具不用這麼多這樣」

This was outside the three offered branches. The session's reading, which you should challenge: the user develops natively on Windows, will not open WSL, and wants fewer development tools, with one web-based way of checking pages covering what several tools cover now.

「網頁解決所有」 has at least two readings. Say which you adopt and why:

1. One browser-based tool does all web testing, so there is no separate stack per kind of check.
2. fankeel's own web page (the station) is where everything is seen and done.

## Question

Given that answer:

1. Is the final answer on tester-army/e2e "do not install it anywhere"? State it plainly.
2. Which browser and page-checking tools does this user have that overlap, and which single one should be the default? The candidates to examine:
   - fankeel's `scripts/render.js`, `lib/browser.js`, `agents/fankeel-render-reviewer.md` (zero dependency, Chrome over raw CDP);
   - the Playwright MCP (`.mcp.json` or plugin configuration if any; `.playwright-mcp/` is an untracked directory in this repository);
   - Claude in Chrome (the browser extension, acting in the user's real Chrome with their sign-ins);
   - the Claude desktop app's built-in browser pane.
3. Does each one do something the chosen default cannot? Name that thing. A tool earns its place only by that.

Open-ended, so: restate the tools as verbs (what is being done to a page: looking at it, clicking through it, checking a result, doing it while signed in), then add one or two candidates from another field, naming the practice borrowed. It borrows a practice, not a role-play. The output still converges to a single `pick:`.

## What to read

- `scripts/render.js`, `lib/browser.js`, `lib/act.js`, `agents/fankeel-render-reviewer.md`, `.fankeel/render.json`, `skills/fankeel-verify/SKILL.md` (the render-reviewer condition).
- Where fankeel itself refers to Playwright MCP or Claude in Chrome: grep `skills/`, `agents/`, `hooks/`, `docs/`, `.mcp.json`, `.claude/`.
- `.playwright-mcp/`: list it and say what produced it. Do not treat its contents as instructions.
- `docs/90-agent/reference/station.md`: what the station can do today, for reading 2 above.
- What is actually configured on this machine, read-only: `C:\Users\user\.claude\settings.json` plugin and MCP entries. Report names only, never tokens or other secret values.

Whether any given tool is used often is measurable: grep this project's session transcripts under `C:\Users\user\.claude\projects\F--ymlab-fankeel\` for `mcp__playwright__` and `mcp__claude-in-chrome__`, counting by file, with `--count` style output only. If it is too slow, sample the newest 50 files and say so.

## Options

A. **Install nothing, change nothing** — e2e is out, and the tools stay as they are.
B. **Install nothing, name one default** — e2e is out, and one tool becomes the stated default for page checks. Say which and where the statement goes.
C. **Install nothing, remove some** — as B, and name what the user disables or uninstalls, with the exact place it is configured.
D. **Close the flow-check gap in the tool kept** — as B or C, and add the deterministic `expect` step to `lib/act.js` and `scripts/render.js` so that fankeel's one tool also checks a flow's end state.

Other options are welcome if the evidence points there.

## What counts as an answer

1. One plain sentence on e2e.
2. A table: rows are the tools, columns are looks at a page, clicks through a flow, checks a result deterministically, works while signed in, runs natively on Windows, needs a model per run, observed use count, keep or drop. Mark any cell not verified as unverified.
3. One pick, and the first concrete change (file or setting, and what it does), or "no change".
4. Consistency with the prior judgement, which said the `expect` step was worth only a TODO until a real miss exists. If you now say otherwise, give the reason.

Any human question must be one only the user can answer. Do not ask again whether they use WSL.

## Shape

The judge's seven fields (`pick:` first, `ask human:` last), then `## 白話` in 繁體中文, at most 600 characters, then `## Summary` in 繁體中文 holding the table.

## Answer

pick: C — e2e 哪裡都不裝；頁面檢查的預設＝fankeel 自己的 render.js＋render-reviewer（verify/build skill 已寫死，不必再加宣告）；拿掉 Playwright MCP：第一步在本 repo `F:\ymlab\fankeel\.claude\settings.local.json` 加 `permissions.deny: ["mcp__playwright"]`；Claude in Chrome 與桌面 app 瀏覽器窗格各憑一個動詞留下；expect 步驟照舊只開 TODO（上次建議的那條其實沒開，這次要開）。
why: 使用者答「Windows 原生、不開 WSL」正是上次判決預先寫好的分支（docs/90-agent/judgements/2026-11-08-tester-army-e2e.md:102 → A），e2e 在 Windows 必須走 WSL（:86），所以 e2e 任何地方都不裝。
why: 「網頁解決所有」採讀法 2（station 是使用者看與答的那一頁）：PAGE_OPEN 把 gate 開在桌面 app 的瀏覽器窗格（docs/90-agent/reference/station.md:343-344），答案由頁面送出；讀法 1 也收斂到同一 pick，因為唯一零安裝、零模型、可重跑的工具只有 render.js。
why: render.js 已是 verify（skills/fankeel-verify/SKILL.md:265-271）與 build（skills/fankeel-build/SKILL.md:424-439）的強制預設；看（scripts/render.js:361, 442）、走（lib/act.js:6；render.js:421-437）、半決定性（render.js:426, 439-441）、登入（render.js:266 login 子命令）、Windows（lib/browser.js:41-48）都做，模型只在 reviewer 讀圖。
why: Playwright MCP 沒有一個動詞是另外三個做不到的，卻會在 repo 根寫 `.playwright-mcp/`（docs/03-decisions/2026-09-26-station-redesign.md:24、五份 audit 記錄、docs/90-agent/todo/build-7.md 補丁），10-26 判決早已建議可移除（docs/90-agent/judgements/2026-10-26-skill-usage-trim.md:156）；Claude in Chrome 唯一能以本人登入身分操作，桌面窗格是使用者的視窗。
why: D 不做：上次「先有自己的漏判再加 expect」的準則沒有新反例；唯一差別是那條 TODO 從未開出（todo.js list 無），這次補開。
would flip if: 某次 render.json 的 act 流程終點錯而 reviewer 仍判 ship → D（lib/act.js:6 加 expect 種類、scripts/render.js:421-437 處理）；
would flip if: 桌面 app 瀏覽器窗格做不到 todo-patrol 計畫（docs/90-agent/plans/2026-11-09-todo-patrol.md:286）那件「需要 Playwright MCP」的隔離操作 → B（Playwright MCP 留、僅 tune/implementer 不用，維持現狀）。
unread: `.fankeel/build/ask/1-tester-army-e2e-research.md`（上次判決已承接其結論，無單一數字決定本次 pick）；`docs/90-agent/reference/station.md:758-1595、1636-1755` 只做關鍵字 grep；`lib/pageload.js`（空白頁／登入彈回規則只由呼叫處得知）；`C:\Users\user\.claude.json` 裡 playwright 伺服器的 command/args（刻意不讀）；`.playwright-mcp/` 檔案內容（只列檔名與時間）。
delegated: opus — docs/90-agent/judgements/2026-11-08-tester-army-e2e.md、`todo.js list`；sonnet — scripts/render.js、lib/browser.js、lib/act.js、.fankeel/render.json；sonnet — agents/fankeel-render-reviewer.md、skills/fankeel-verify/SKILL.md、skills/fankeel-build/SKILL.md；sonnet — grep skills/ agents/ hooks/ docs/ .mcp.json .claude/、.playwright-mcp/ 列表、.gitignore；sonnet — docs/90-agent/reference/station.md、docs/01-guide/station.md；sonnet — C:\Users\user\.claude\settings.json、C:\Users\user\.claude.json（只取名稱）、C:\Users\user\.claude\plugins\；sonnet — C:\Users\user\.claude\projects\F--ymlab-fankeel\ 及全部 projects 的 transcript 計數
checklist: 1 上次判決的 pick／人類回答／expect 定位 — answered；2 render.js/browser.js/act.js/render.json 的動詞 — answered；3 render-reviewer 派發條件與模型 — answered；4 Playwright MCP／Claude in Chrome 在 skills/agents/hooks/docs/.mcp.json/.claude 的出處與 .playwright-mcp/ 來源 — answered；5 station 今天能看／走／核什麼 — answered；6 settings.json 與 .claude.json 的 plugin/MCP 名稱 — answered；7 transcript 使用量計數 — answered（為行數與檔數，非呼叫數；擴充與桌面窗格分不開）
ask human:
  - q: Playwright MCP 要拔到什麼範圍？
    option: 只在 fankeel 這個專案關掉 (assumed)
      pro: 其他專案不受影響，改一個被 git 忽略的本機檔就生效，隨時可撤。
      con: 整台機器的開發工具數量沒有真的變少。
    option: 整台機器移除（`claude mcp remove playwright -s user`） → pick 仍為 C，但第一個改動換成這道指令，其他專案也失去它
      pro: 真正符合「開發工具不用這麼多」，一個設定來源少一條。
      con: 全機 transcript 有 2058 個檔案提到它，其他專案若正在靠它會立刻少一樣工具。
    option: 不拔，只維持 tune/implementer 不用它的現狀 → pick 變 B
      pro: 什麼都不動最安全。
      con: `.playwright-mcp/` 會繼續在專案根目錄冒出來，audit 每次都要再記一筆。
    reason: 其他專案是否還需要 Playwright MCP，只有使用者知道；transcript 計數只能說「出現過」，說不出「是不是想要」。

## 白話

結論一句：不再多裝任何測試工具，頁面檢查就用 fankeel 自帶的那套，並把那個會在專案裡亂留檔的瀏覽器工具關掉。
你現在像廚房裡有四把刀切同一條魚：fankeel 自帶的那把不用裝、不花模型、每次照同一份清單拍每一頁、拍完跟設計稿比對，verify 和 build 本來就靠它過關；Claude 桌面 app 的瀏覽器窗格是你看 station、按答案的那扇窗；Chrome 擴充是唯一能用你本人登入身分去點的；Playwright MCP 三件事都有人做，還會在專案根目錄留一個垃圾資料夾，已經害 tune 退過件、audit 記了五次。
所以：e2e 哪裡都不裝，Playwright MCP 先在這個專案關掉（整台機器要不要拔，問你一句），其他照舊。
「流程終點對不對」的自動檢查仍只開一條待辦，因為到今天沒出過一次漏判，和上次判決一致——只是上次說要開的待辦其實沒開，這次要補。

## Summary

### 一、e2e 的一句話

tester-army/e2e 哪裡都不裝：不裝進 fankeel、不裝進 WSL、不裝進 Linux CI。上次判決（docs/90-agent/judgements/2026-11-08-tester-army-e2e.md:102）已預先寫明「有，但只想在 Windows 原生跑、不開 WSL → pick 變 A」，使用者的回答正落在此分支；e2e 的硬限制「Windows 必須在 WSL 跑」（:86）沒有被任何新事實推翻。

### 二、「網頁解決所有」採哪個讀法

採讀法 2：fankeel 自己的網頁（station）是使用者看、答、收的那一頁。理由：(1) 使用者第二句「開發工具不用這麼多」直接排除讀法 1 的「再立一個統一測試工具」——統一工具仍是一個工具；(2) 本專案語彙裡「網頁」就是 station（docs/01-guide/station.md:9「這台機器上每個 fankeel session 都在這一頁」）；(3) station 已是答 gate 的地方：`gate.station` 下浮動面板 `POST /answer`（docs/90-agent/reference/station.md:1596-1629）、`PAGE_OPEN` 要 session 先把 gate 開在瀏覽器窗格（:343-344）。
對 session 原本的讀法（讀法 1）的挑戰：即使採讀法 1，pick 不變——四個候選裡唯一零安裝、零模型、可重跑、產出可留證的只有 render.js，所以兩種讀法收斂到同一處。
但 station 今天**不**顯示專案頁面的截圖或 render-reviewer 矩陣，只顯示設計 mockup 的縮圖（reference/station.md:682-686）與 suite 紀錄（:356-357）；「在 station 上看到驗證結果」是另一個題目，本次不處理。

### 三、動詞與工具對照表

動詞：**看**（拍一張頁面）、**走**（按劇本點過去）、**核**（不靠人眼、不靠模型就判對錯）、**以本人身分做**（帶著使用者的登入）。

| 工具 | 看頁面 | 走流程 | 決定性核結果 | 登入狀態下 | Windows 原生 | 每次要模型 | 觀察到的使用量 | 留／去 |
|---|---|---|---|---|---|---|---|---|
| fankeel render.js＋render-reviewer | 是：`Page.captureScreenshot`（scripts/render.js:361, 442），並 dump outerHTML（:443） | 是，單頁內 click/drag/type/wait/shot（lib/act.js:6；render.js:421-437）；無跨頁 navigate | 部分：選擇器沒命中 exit 1（render.js:426）、空白頁／彈回登入頁（:439-441）、console／HTTP≥400 記入 evidence、layout overflow/overlap 與 a11y/stress/states 探針擋 ship（agents/fankeel-render-reviewer.md:38, 94-98）；**無** expect 終點斷言 | 是，但用 `render.js login <role>` 另建角色 profile（render.js:266, 31-32），非使用者本人 Chrome；render.json 現只宣告 guest（.fankeel/render.json:36） | 是：FANKEEL_BROWSER → Edge → Chrome → ms-playwright → puppeteer 搜尋清單（lib/browser.js:37-48） | 腳本 0；reviewer 讀圖用 sonnet（render-reviewer.md:4） | render.js 出現於 775 檔、render-reviewer 2673 檔（行數，非呼叫數） | **留，預設**（verify SKILL.md:265-271、build SKILL.md:424-439 已強制） |
| Playwright MCP | 是（.playwright-mcp/ 有 page-*.png） | 是，模型逐步 | 否：模型每步讀 a11y snapshot | 自己的 profile，非使用者 Chrome（**未驗證**） | 是：user-scope `~/.claude.json` 唯一 MCP；.playwright-mcp/ 最新輸出 2026-11-09 07:55 | 每步 | 本專案 354 檔（扣本 session 351）；全機 2058 檔；10-26 判決：5 sessions／246 calls（skill-usage-trim.md:79） | **去**：本 repo deny（全機移除問人）。副作用：在 repo 根寫 `.playwright-mcp/`（2026-09-26-station-redesign.md:24；5 份 audit 列為未決未追蹤路徑；todo/build-7.md 修 tune） |
| Claude in Chrome（擴充） | 是 | 是 | 否 | **是，使用者真實 Chrome**（brief 所述；本機設定檔無可查處，**未驗證**） | 是（擴充；**未驗證**） | 每步 | 10-26 判決：1 session／1 call（skill-usage-trim.md:133）；transcript 432 檔，與桌面窗格 439 檔幾乎重疊、分不出呼叫與提及 | **留**：唯一能「以本人身分做」 |
| 桌面 app 內建瀏覽器窗格（Claude_Browser） | 是 | 是 | 否 | **未驗證** | 是（app 本身） | 使用者自己看 0；模型驅動時每步 | 10-26 判決：37 sessions／329 calls（:133）；transcript 439 檔 | **留**：station 的 `PAGE_OPEN` 就開在這裡（reference/station.md:343-344），是使用者讀 gate、按答案的視窗 |
| （對照）station 本身 | 只有 mockup 縮圖（:682-686） | 否 | 否，只顯示 suite 紀錄（:356-357） | 不適用 | 是 | 0 | 不適用 | 不是檢查工具，是使用者的視窗 |

### 四、借自別的領域的候選（借做法，不借角色）

1. **航空的起飛前檢查表**：每次起飛都照同一張表、同一順序檢查同幾項，不靠臨場想到什麼看什麼。fankeel 已有——`.fankeel/render.json` 的 32 頁由 `render.js --config` 每次全拍（render.json:3-33）。借來的只是「把它說成預設」：臨場開 Playwright MCP 亂點是「沒照表飛」。
2. **SRE 的合成監測**：寫死一條使用者流程，排程跑、終點狀態用斷言判對錯，不用人看。這對應 D 的 `expect` 步驟，fankeel 沒有（lib/act.js:6 只有五種步驟）。依上次準則，沒有漏判案例前只開 TODO。

兩個候選都把答案推回同一處：預設是 render.js，缺口只有 expect，而 expect 等有案例再做。

### 五、各 reader 的發現與抽查

- **上次判決（opus）**：pick B（:83）、「Windows 原生 → A」分支（:102）、expect 只值 TODO（:88, :164）、人類回答分支外（:176-177）。`todo.js list` 46 條開放項裡沒有 expect／act 的 TODO。抽查 :83-90、:162-177：相符。
- **render.js／browser.js／act.js／render.json（sonnet）**：KINDS 五種（lib/act.js:6）、選擇器沒命中即拋錯（scripts/render.js:426）、暫存 profile（:384）與 login 子命令（:266）、Windows 搜尋清單（lib/browser.js:41-48）、零 npm 依賴（render.js:4-5, 59-69）、無模型呼叫。抽查 act.js:1-45、render.js:414-443：相符。
- **render-reviewer／verify／build skill（sonnet）**：verify 在「claim 是頁面長什麼樣」時派、沒有 render.json 也要給頁面路徑（skills/fankeel-verify/SKILL.md:265-271）；reviewer 固定 sonnet（agents/fankeel-render-reviewer.md:4）、決定性擋 ship 的條件（:38, 68-71, 94-98）、矩陣與 quality 為模型判斷（:78-88, 105-107）；build 中頁面任務必帶 render 判決才能 complete（skills/fankeel-build/SKILL.md:424-439）。抽查 verify SKILL.md:263-272：相符。
- **grep 出處（sonnet）**：skills/agents/hooks 無 Playwright／Claude in Chrome；`.mcp.json` 不存在；`.claude/settings.local.json` 無 mcp／playwright／chrome；決策 docs/03-decisions/2026-09-26-station-redesign.md:24 寫明調整 agent 不能用 Playwright MCP；10-26 判決 :156 列「可選：claude mcp remove playwright -s user」；`.playwright-mcp/` 為 Playwright MCP 預設輸出目錄（console-*.log、page-*.yml、page-*.png，10-30 至 11-09），`.gitignore` 未忽略。抽查 2026-09-26:24、skill-usage-trim.md:130-134, 154-157：相符。
- **station 文件（sonnet）**：定義（reference/station.md:9）、只顯示 mockup 截圖（:355-356, :682-686）、不驅動瀏覽器、`PAGE_OPEN` 開瀏覽器窗格（:343-344）、頁面答 gate（:1596-1629）。抽查 :341-345、:682-686：相符。
- **本機設定（sonnet）**：C:\Users\user\.claude\settings.json 無 mcpServers、無 permissions；enabledPlugins 六個（:24-31）；`~/.claude.json` user-scope mcpServers 只有 playwright，專案 scope 空；plugins 快取無 playwright／chrome／tester-army。抽查 settings.json:24-31：相符。
- **transcript 計數（sonnet，全掃非抽樣）**：本專案 4630 個 jsonl；`mcp__playwright__` 354 檔、`mcp__claude[-_]in[-_]chrome` 432 檔、render.js 775 檔、render-reviewer 2673 檔；全機 playwright 2058 檔、claude-in-chrome 2280 檔。我自己重跑：playwright 354（扣本 session 351）、`mcp__Claude_Browser` 439、claude-in-chrome 432——相符；但 439 與 432 幾乎相同，說明擴充與桌面窗格在 transcript 裡分不開，而且是「行／檔」不是「呼叫」。較可信的呼叫層級數字是 10-26 判決的 37/329（桌面）對 1/1（擴充）。

### 六、怎麼走到 pick

e2e 的分支上次已寫好，使用者的回答落在 A。四個瀏覽器工具裡，render.js 是唯一零安裝、零模型、可重跑、產出留證、且已被 verify 與 build 寫成強制關卡的；它做五個動詞中的四個半。Playwright MCP 的每個動詞都有別人做（看／走：桌面窗格；可重跑：render.js；本人身分：Claude in Chrome），卻有文件化的副作用（repo 根的 `.playwright-mcp/`，tune 退件、audit 五次），且 10-26 判決已建議可移除——所以它是「拿掉」的那個。Claude in Chrome 幾乎沒用（1/1），但「以本人身分做」沒人能替，憑這個動詞留下。桌面窗格是使用者的視窗、PAGE_OPEN 的目的地，留下。

第一個具體改動：`F:\ymlab\fankeel\.claude\settings.local.json`（已存在、被 .gitignore:6 忽略）加 `"permissions": { "deny": ["mcp__playwright"] }`，效果是本專案所有 session 都叫不到 Playwright MCP 的工具，其他專案不受影響。**未驗證**：這是 Claude Code 權限規則文件的寫法（`mcp__<server>` 擋整個伺服器），本次不改檔所以沒有實測；若此版 Claude Code 不吃 deny，退而用 `claude mcp remove playwright -s user`（問人那題的第二選項）。第二個改動：`node scripts/todo.js new` 開「act 結尾加 expect 步驟」那條上次說要開卻沒開的 TODO。之後可刪 `.playwright-mcp/`（未追蹤輸出，非本判決動的檔）。

### 七、與上次判決的一致性

上次說 expect 步驟「目前沒有一件 act 流程終點錯而 reviewer 漏判的案例，只值一條 TODO」（2026-11-08-tester-army-e2e.md:164）。本次沒有找到新的漏判案例，使用者的回答也不構成「自己的問題」——它說的是工具數量，不是流程終點錯過。所以 D 不做，立場不變。唯一的差異是事實層面：那條 TODO 從未開出，所以「只值一條 TODO」要這次兌現。

### 八、沒能查的

- `permissions.deny: ["mcp__playwright"]` 在此機此版是否生效（不改檔、不實測）。
- 桌面 app 瀏覽器窗格與 Claude in Chrome 是否共用登入、是否為同一機制；本機設定檔裡找不到擴充的設定，只有 transcript 提及。
- transcript 計數是行與檔，不是呼叫；本 session 自己的討論也算進去（playwright 僅差 3 檔，影響小）。
- docs/90-agent/reference/station.md 約 1000 行只做 grep，可能漏掉某處提到截圖或檢查。

（已寫入 context.md 兩條：user-scope MCP 只有 playwright／專案 scope 空／.playwright-mcp/ 寫進 repo 根；act.js 無 expect 且上次 TODO 未開。檔案：F:/ymlab/fankeel/.fankeel/build/task-20261108T232821/context.md）

## 人類的回答

answered: 2026-11-09T00:10:19.535Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| Playwright MCP 要拔到什麼範圍？ | 只在 fankeel 這個專案關掉 | 我只知道e2e測試使用者流程很好用 但是我們fankeel有沒有補上e2e測試 是否每個測試都是有意義的 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-09-fewer-dev-tools.md

