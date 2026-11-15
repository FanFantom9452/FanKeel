---
status: current
last_verified: 2026-10-28
source_of_truth: docs/02-architecture/pipeline.md, docs/90-agent/reference/registry.md, lib/stages.js, README.md
---

# 概念

fankeel 把一件工作切成幾站走，每站做完停下來問你一次。這頁講五件事：七站各產出什麼、三種類別、gate 怎麼答、registry 是什麼、從哪裡開對話。每一站裡面的步驟在 [pipeline.md](../02-architecture/pipeline.md)。

## 七站

每一站用它的產出命名：

| 站 | 產出 |
|---|---|
| `survey` | 這裡已經有什麼：搜程式、讀文件，確認要做的東西是不是已經存在 |
| `design` | 一個你同意的做法：它的取捨，以及一個現在會失敗、做完會通過的檢查 |
| `plan` | 拆成沒看過這個 repo 的人也能照做的 task，每個 task 自己測、自己審 |
| `build` | 改動本身：寫、測、提交，每個 task 審一次 |
| `verify` | 證據：跑測試、確認改了的東西真的改了、找出這次改動讓哪些文件變得不對 |
| `audit` | 一份清單：哪些文件已經不是真的 |
| `land` | 收尾：關掉 TODO、重寫 project map，然後 merge、開 PR 或先留著 |

每一輪 prompt 只送目前這站的規則，而且每輪重送。

## 三種類別

類別決定一個 task 走哪幾站。開 task 時決定，而且會說出來，你可以不同意：

| 類別 | route | 意思 |
|---|---|---|
| `spike` | survey → build | 可不可行的問題，產出是一個答案；做出來的東西標成用完即丟 |
| `bounded` | survey → design → build → verify → land | 在這個 repo 已經有的流程上做範圍明確的改動；design 在對話裡做，不寫 spec 也不寫 plan |
| `architectural` | 七站全走 | 新的子系統，或改動別的東西依賴的介面 |

`bounded` 量的是 repo，不是你熟不熟：要改的流程已經在這裡可以讀，才算 bounded。拿不準就選重的那個。

## gate 怎麼答

每一站做完都停在 gate，用 `AskUserQuestion` 問你，至少三個選項：

- **第一個是核准。** 它的說明寫著核准的是什麼，design 之後就是那個做法本身。選了就往 route 的下一站走；在最後一站選它，task 就收掉。
- **第二個是留在這站**，說明裡寫著還沒決定的那件事。
- **暫停：** 下一步寫進 registry，task 比 session 活得久，下次 `/fankeel` 可以接著做。

選第一個，就是在那一站交出來的東西上簽名。每一站核准的東西不一樣。survey 之後是現況的描述，design 之後是那個做法。build 之後是這次的改動就是你要的那個，verify 之後是證據夠了。audit 之後是找到的問題和打算怎麼處理。你核准的是做法和證據表，不是逐行的程式碼；想讀碼可以，但不是核准的前提。某一站靠 `/fankeel-ask` 的判決做了決定，第一個選項的說明會寫出那份記錄的路徑，例如 `judgements/2026-09-10-ramp.md`，有疑問就去讀它。

選項都不合意，就用 Other 自己寫。profile 可以替某些 gate 先寫好答案，例如收尾要 merge 還是開 PR，見 [profile.md](profile.md)。設了 `gate.station` 的話，gate 也會出現在監控站上，可以在頁面上答。

每一站也帶著它報告的骨架，不只是一段描述。`build` 的骨架長這樣：

```text
- path +12/-3 — what changed
- path (new) — what it is

done: <n> of <m> — ledger or file table
docs-check: clean, or <n> fixed and <n> left
task-check: pass, or Task <n> red after five rounds, or none declared
listed: <file>:<line> <rule> — <reason> and 起點就紅：<dir>: <run>、<n> 行 lines, or none
deferred: <heading> — <TODO entry, or omit this line>
then AskUserQuestion
```

## 指令

| 指令 | 做什麼 |
|---|---|
| `/fankeel` | 開始、接續、接手或收掉 task |
| `/fankeel-station` | 重開監控站 |
| `/fankeel-phone` | 把這個 session 交給手機 |
| `/fankeel-audit` | 文件與程式碼的整套稽核 |
| `/fankeel-ask` | 把卡住的一題交給更強的模型判 |
| `/fankeel-init` | 第一次在一個專案使用時的導入 |
| `/fankeel-explain` | 簡報、報告、進度同步 |
| `/fankeel-upgrade` | 舊專案升級到新版的設定 |
| `/fankeel-retro-all` | 回顧所有匯出的 session |
| `/fankeel-weekly` | 給教授的區間週報：收紀錄與 git、確認清單、畫一頁 HTML |
| `/fankeel-panel` | 開關側邊的 Pane |

## registry

registry 是專案裡的 `.fankeel/sessions/` 目錄（`.fankeel/` 本身還放 map.md、docs.json、profile.json 等其他檔），每個 session 一個檔：

```
.fankeel/
├── .gitignore
└── sessions/
    └── {session_id}.json
```

裡面記著這個 session 在做的 task、在哪一站、試過什麼（`notes`）、下一步（`next`），以及它動過的檔案（`claims`）。檔案不用你宣告，編輯落地時由 hook 記下。兩個 live session 動到同一個檔，badge 會變成 `[FANKEEL:CLASH]`，預設另一邊編輯前會先問你。

`sessions/` 不進 git。監控站就是把這台機器上所有 registry 讀出來畫成一頁。每個欄位的說明在 [registry.md](../90-agent/reference/registry.md)。

## 兩種起點：專案資料夾或工作區

registry 不一定在專案裡。開對話時，fankeel 往上找最近一個已經有 `.fankeel/sessions/` 的資料夾，像 git 找 `.git` 一樣，找到家目錄為止；都沒有，就在開對話的資料夾建一本。所以「從哪裡開對話」決定了 session 記在哪一本。

### 預設：進專案資料夾開

- **何時用：** 一次只做一個專案。大多數人、大多數時候都是這種。
- **怎麼開始：** 在專案資料夾開 Claude Code，打 `/fankeel`。registry 就在 `<專案>/.fankeel/sessions/`。
- **怎麼退回：** 這就是預設，不用退。

### 選用：在幾個專案共用的上層資料夾放一本 registry（工作區）

- **何時用：** 常常一次讀好幾個專案，或希望不同專案的 session 互相看得到（同一本裡的 session 才看得到彼此在改什麼）。
- **怎麼開始：** 在上層資料夾開 Claude Code，打 `/fankeel` 起一個任務，registry 就建在 `<上層>/.fankeel/sessions/`。之後在底下任何專案資料夾開的對話都會往上找到這一本。起任務時用 `--project <子資料夾名>` 指出是哪個專案。上層資料夾不必是 git repo，裡面也可以放不進 git 的私人資料，`sessions/` 本身不進 git。
- **專案清單（選用）：** 專案不在上層資料夾底下，或想用名字叫它時，在 `<上層>/.fankeel/projects.json` 列出來：

  `{ "projects": [ { "name": "launch-video", "path": "F:/work/launch-video", "purpose": "產品影片", "kind": "media", "remote": null } ] }`

  `path` 可以是上層資料夾以外的絕對路徑；清單上的名字優先於同名的子資料夾。有清單時，`--project` 給了清單和磁碟上都沒有的名字會被拒絕，並印出最接近的名字；weekly 與監控站改讀清單上的專案，不再自己掃描。沒有這個檔，一切照舊。
- **怎麼退回：** 把 `<上層>/.fankeel/sessions/` 移走（例如改名成 `sessions.old`），之後各專案在自己的資料夾開，就各用自己的一本；`projects.json` 一起移走，weekly 與監控站就回到掃描。

### 兩本 registry 互相看不到

上層有一本、某個專案自己也有一本時，在專案裡開的對話記進專案那本，在上層開的記進上層那本，兩邊的 session 互相看不到，撞檔也不會互相提醒。這時 `task.js start` 會多印一行 `two registries: …`，點名兩本的位置。要合成一本，就把專案那本 `sessions/` 移走，或一律從同一處開對話。
