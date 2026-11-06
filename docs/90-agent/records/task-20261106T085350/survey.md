fankeel map — 1719 markdown files, 5 planned, not built, 444 retired, 284 undeclared (HEAD 3b9f3d070)
fankeel survey — 3571 files, matching: inject.js, renderMachine, controlRules, compact; skipped: 1 over the size cap, 1539 with no pattern for their extension（皆與 hooks/skills 無關，只報數）

這是第三版：第一輪判決對照、第二輪（按需載入、依設定檔變化）、第三輪（逐鍵查 profile、實測 origin 時序）合在一起。

## 判決對照（屬實）

- hooks/inject.js:272 — 只用 `<task-notification>` 前綴擋 `back`/`queued`/`clearAway`；:317 每句 `render()` 全文；無 hand-back 判斷、計數器、stub
- lib/stages.js:757 — `controlRules` 是唯一規則陣列，stub 必須從它抽條，不另寫文字
- tests/skills.test.js:493,517,531,1372,1376-1379 — 釘住 `### Dispatch by default…`、`## Calibration`、`## Common rationalizations`；搬段落要同步改斷言（判決沒提）
- docs/90-agent/reference/rationale-build.md — 已存在，有 `## What delegation costs`(:297)，沒有 `Common rationalizations`；subagents.md:1040 已有 Calibration 頁
- tests/away-hold.test.js:81 — A 唯一直接相關的既有測試

## 分流來源：hook 端 prompt 前綴無法驗證，但 transcript 的 origin 可用，時序有風險

hook payload 不帶來源；debug 檔與 compact-probe 證據只有一般 prompt，要驗 `payload.prompt` 得暫改 inject.js 記錄，本階段不能改程式。替代：transcript 每筆 user 訊息帶 `origin.kind`（`human`、`peer` 且 `handback: true`、`task-notification`），inject.js 已把 `transcript_path` 交給 `lib/context.js:127` `inspect()`，`lib/conversation.js:100` 也已用此欄。

我對本 session 的 53 筆 UserPromptSubmit 注入逐筆量了「前一筆 user 訊息」的 origin 與時間差：多數是 human／peer／task-notification，注入比 user 訊息晚 371–845 毫秒，表示 user 訊息在 hook 跑完前已寫入。但有成對的反例：同一筆 user 訊息之後出現兩次注入，第二次差 6.9–15.5 秒（例如 transcript 第 287、384、808 行），這時「最後一筆 user」其實是舊的，來源會被誤判。結論：用 `origin.kind` 分流可行，但必須以「讀不到、或這筆 user 訊息已被前一次注入用過」為全文的預設，錯了只是多送，不會漏規則。這也解釋判決裡 14 筆「無法判定」。

「壓縮後第一句」：`hooks/compact.ts` 沒留旗標，但 `lib/context.js:127` 的 `inspect()` 已回 `dropped`（由 `compact_boundary` 算出），inject.js 可比對上次記下的值，不必改 compact.ts。

## 按需載入：現成機制

- brain 進站才讀自己的 skill：`lib/render.js:667`；主控不讀。
- 一次性進站句（`GATE_REPORT_RULE`、`PREANSWER_ASK`、`AWAY_RULE`、`LIST_RULE`）只在 `task.js` 進站時印一次，不進每句規則（`lib/stages.js:614-660`）。
- 階段／事件條件：`BUILD_GROUP_RULE` 只在 build，`COMMIT_RULE` 只在 build/design/plan/verify，`inflightRule` 只在有 brain 在跑；INIT 只在 `/fankeel`；`renderResume` 只在 gate 答完；`budget.js` 只管 subagent。
- reference 頁分工（rationale-*.md、subagents.md、registry.md）：skill 說做什麼，reference 說為什麼。

可再按需化：`skills/fankeel/SKILL.md` 746 行整份在 `/fankeel` 進對話，逐站說明與 Dispatch by default 對受控階段的主控用不到（即判決 D 四段）；`controlRules` 的「TODO wanted」「Deep thought?」只在特定事件才用，可只在人類 prompt 給。

## 依設定檔變化：逐鍵結果

- `stage.agents`：整組換成 controller 規則（`render.js:217`）；`gateReportRule` 受控時為 null（`stages.js:622`）。已隨設定走。
- `design.mockup`／`design.skill`：`rulesFor` 以 `when` 過濾，受控 design 強制關掉（`stages.js:266,607`）；`mockupClause` 填字（`profile.js:745`）。已隨設定走，但 `skills/fankeel-design/SKILL.md` 有 20 處 mockup 字樣，不論設定整份被 brain 讀。
- `land.integration`／`land.push`：只經 `landClause` 填進 land 站規則（`profile.js:731`、`render.js:405`），其他站不帶。已隨設定走。
- `dispatch.floor`／`dispatch.inflight`／class：`dispatchFor`、`dispatchClause` 只在 plan/build/verify（`ECONOMY_STAGES`，`render.js:86,646,689-693`）進 brain 簡報。已隨設定走。
- `guard`：只出現在 `profile.summary` 的「有人設過才列」那行（`profile.js:762`，由 `render.js:127` 帶入），不另加規則。無漏送。
- `station.link`：決定 LINK_RULE 或 REPORT_RULE（`stages.js:766`）。已隨設定走。
- `ALWAYS_WHEN` 通用 `when` 機制存在但是空陣列（`stages.js:139`），可作按設定過濾的現成掛點。

漏網（設定變了仍照送）：skills 完全不隨 profile 變；受控 build 每句仍帶 `touched:/seen:/also in progress:/facts:` 狀態行；`controlRules` 所有受控站共用一套，不問該站是否用得到每一條。

planned, not built: 5 頁 design-intent，與本任務無關
not found: `renderMachine`（要新增）
unknown: transcript 最後一筆 user 的 `origin` 在 hook 觸發當下是否已寫入——上面的量測只證明「多數情況先寫入」，反例確實存在；`payload.prompt` 前綴未驗
skipped: 1 個超過大小上限、1539 個無宣告樣式的檔案，與 hooks/skills 無關，不另派 reader
users: none — no front end
class: bounded — 改的流程都在本 repo 可讀；不引入新子系統
route: unchanged

reads:
hooks/inject.js — :268-345 分流落點、transcript_path 與 registry.touch
lib/context.js — :127 `inspect()`，已回 `dropped`；可加讀最後一筆 user 的 `origin.kind`，並記下已用過的那筆
lib/stages.js — :757-788 controlRules 與 :139 ALWAYS_WHEN 空殼
lib/render.js — :148-231 受控分支、:474 renderResume
tests/skills.test.js — 搬段落前看 :493-531、:1372-1379

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 主控注入瘦身（分流 + 搬 skill + 按需／依設定）","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類與 A+D。分流讀 transcript origin.kind，但讀不到或該筆已用過就給全文；壓縮後第一句用 inspect() 的 dropped；design 一併決定是否按事件或設定過濾狀態行與少用的 controlRules 條目，並同步改 tests/skills.test.js。profile 逐鍵已查完：guard、land、class 都已按需，不需另改。"},{"label":"Stay in Survey","description":"要真的驗 payload.prompt 前綴，需要先在 inject.js 暫加記錄並跑一次真實 hand-back；這要在 build 才能改程式，survey 無法做。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"Design：定分流判斷來源與全文預設、壓縮偵測、按需/依設定過濾範圍，與要改的測試。"}
```
