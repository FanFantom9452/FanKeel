---
judged: 2026-11-08T23:29:54.618Z
model: fable
agent: fankeel-judge
task: "判斷：資料庫設計視覺化與 schema diff"
session: 45b83f76-5d62-433a-a544-a6b3e787b96b
stage: survey
human: yes
---

# Brief 67 — 資料庫設計的視覺化與 DIFF：fankeel 該不該做、做成什麼樣

## Question

# Brief 67 — 資料庫設計的視覺化與 DIFF：fankeel 該不該做、做成什麼樣

html: yes

## Question

The user asked (繁體中文, verbatim):

> 另一邊的任務在做 BOARD 功能 我現在在想 如果我們有天需要向 DBEAVER 一樣需要 資料庫設計功能 我們可以視覺化 還有 DIFF 差異嗎? 像是Trovara就很需要知道資料庫設計等等

"我們" is fankeel, this repository. Nothing is being built yet; the user says "如果有天". Answer:

1. **Can we?** On what fankeel already has (the board, `lib/diagram`, chartroom, the station, gate pages), can it draw a database design and show a difference between two designs? Say what exists, what is missing, and how big the gap is, from the code.
2. **Should we, and in what shape?** One `pick:`. It may be "not now", provided it names what would change that.
3. **What exactly is diffed against what?** The user said DIFF without saying between which two states. Work out which comparisons actually matter to someone working in Trovara, and pick the first one.

## Options to weigh (add or discard as the evidence says)

- **A. Nothing inside fankeel**: point the user at an existing tool (DBeaver itself, pgAdmin ERD, or a CLI that emits an ERD or a schema diff).
- **B. Read-only schema view as a board kind**: extract the schema, draw an ER diagram on the existing board or diagram layer.
- **C. B plus a schema diff at the gate**: a task that changes the schema shows before and after at design, plan or verify.
- **D. A DBeaver-like editor**: edit tables on the board and generate migrations.
- **E. Shell out, render ours**: an existing extractor or differ produces the data; fankeel only draws it.

## Open-ended: widen before converging

Swap the nouns for verbs before judging: not "a database design feature" but what the person is doing (seeing what is there, noticing what changed, deciding whether a change is safe, explaining the model to someone, keeping a document true). Then add one or two candidates borrowed from another field and name the practice borrowed (for example a practice from map revision, circuit or PCB design review, or legal redlining). It borrows a practice, not a role-play. The output still converges to a single `pick:`.

## Paths to read

Your brief carries `inflight:`; decide the reader grouping yourself.

**The real consumer (read-only; do not start services, do not connect to any database, do not read `.env` values or print any credential):** `F:\ymlab\SBIR\ProjectWorkspace\Trovara`

- `PRODUCT.md`, `README.md`, `docker-compose.yml` (which database, which version; service names only)
- `backend/`, `services/`, `src/`, `docker/`, `data/`, `scripts/`: what defines the schema (ORM models, migrations, raw SQL), how many tables, whether more than one schema or database exists, how migrations are run
- its `docs/` and `.fankeel/`: how database design is written down today, whether any page has drifted from the models, and any past task or retro where not seeing the schema cost something
- `git log` there for how often schema-defining files change. That frequency decides whether a diff earns its place

**What fankeel has to draw and compare with:**

- `lib/board.js`, `lib/board-look.js`, `assets/station/board-edit.js`, `tests/board-*.test.js`
- `docs/03-decisions/2026-11-08-gate-board.md`
- `lib/diagram/`, `lib/chartroom/` (especially `core/diff.js`, `core/ops.js`, `core/validate.js`, `geometry/layout.js`, `geometry/shapes.js`, `geometry/route.js`, `README.md`). Can a node hold a list of columns? Can an edge attach to one row? Does the layout hold up at Trovara's table count?
- `docs/90-agent/reference/station.md`, `docs/02-architecture/pipeline.md`, `CLAUDE.md`, `docs/README.md`, `.fankeel/map.md`
- `skills/fankeel-design/SKILL.md`: where a schema picture or diff would land in a stage
- `package.json` and the plugin's dependency stance: what would adding a Postgres driver or parser cost

**Prior judgements. Stay consistent, or say why not:**

- `docs/90-agent/judgements/2026-11-02-mcp-toolbox-db.md` (the sibling projects use local docker Postgres; agents already reach it with psql through Bash)
- `docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md` and `2026-11-08-dsh-superagent-vs-fankeel.md`, for how far fankeel has been willing to go beyond the task workflow
- The diagram-engine briefs `.fankeel/build/ask/59-own-diagram-engine-brief.md` and `60-own-diagram-syntax-brief.md`, and any judgement filed from them
- `docs/90-agent/todo/` and `docs/90-agent/reference/sources.md`, so a proposal does not duplicate an open entry

Another session is working on the board now, so the working tree may be ahead of what you read in git. Say so if it decides anything. Do not propose edits to files that task is touching as if they were stable.

You have no web access. Anything you say about DBeaver, pgAdmin or outside schema tools from memory is labelled **unverified**, and the pick must not rest on it alone.

## What counts as an answer

- A single `pick:` from the options above or one you add, with its first scope stated small enough that one task could land it.
- The "can we" part answered from read code with `path:line`: the specific thing the board or diagram layer cannot do today, if any.
- Trovara's numbers, read rather than guessed: database, schema source of truth, table count, how often schema files changed recently.
- Which two states the first diff compares, and how each state is obtained without a live credential where possible.
- The safety line: what the feature must never do to a real database, and where a connection string or production data could leak (station page, phone, records, judgements).
- What would change the pick.
- `ask human:` only for what the code cannot answer and the pick truly branches on. Likely candidates: whether the user wants to see the design or to edit it; who the picture is for.

## Answer shape

The seven fields, `ask human:` last, then `## 白話` in 繁體中文 of at most 600 characters (the pick and its main reason in words the user can repeat), then `## Summary` of any length, in 繁體中文, with:

- a table comparing the options on: what it answers for the user, cost to build, cost to keep, risk;
- a table of what exists and what is missing in fankeel;
- a ```chartroom fence drawing the chosen flow from schema source to what the user sees, if a picture helps.

## Answer

pick: E，縮成「先 diff、不先畫 ERD」——schema 紅線：專案自備生成器輸出一份 schema 快照（JSON Lines，一行一欄；Trovara 的 gen_data_dictionary.py 加一個 --jsonl 即可），fankeel 在 verify gate 把「任務 base commit 的快照」與「工作樹的快照」做 diff，只列、只畫這個任務碰到的表（加欄／刪欄／改型別／FK 增減），快照沒跟上新 migration 就標「文件落後」。完整 110 表 ER 圖不做，交給 Trovara 自己的 gen_erd.py + Mermaid。第一刀一個 fankeel 任務（解析＋diff＋gate 文字紅線＋小 .board），外加 Trovara 一個 30 行的輸出旗標。
why: 「看全圖」Trovara 已自己解了（docs/agent/design/data/erd-current.md:5-14 由 gen_erd.py 從 pg_constraint 生成、按 14 schema 拆；gen_erd.py:40 作者自述 >30 節點 Mermaid 不可讀），fankeel 重畫是倒退；Chartroom 節點只有單一 label（lib/chartroom/core/fields.js:37-58，scene.js:30 以 \n 切行）、無 table 形狀（fields.js:8-12）、邊只接節點邊中點（fields.js:59-70、route.js:233-248；port 在 J60:264 列 Phase 4），畫不出欄對欄的 ER。
「看改了什麼」才是缺口：Trovara alembic 月均 40 次 commit（6–10 月 6/24/32/44/41）、88/140 支 migration 是結構變更，而已 commit 的 data-dictionary.md 停在 alembic 2026_10_21_130000（110 表 1037 欄），工作樹未 commit 版已是 2026_11_08_100000（111 表 1049 欄），近 6 次 migration commit 都沒帶字典；erd-current.md 停在 2026_10_19，重生腳本壞掉（docs/agent/todo/backend-6.md:4-5 state ready）。
兩份快照都從 git 拿（git show <base>:<path> 與工作樹），fankeel 不連庫、不碰 .env，與 2026-11-02-mcp-toolbox-db.md:106「schema 在程式碼裡、psql 走 Bash」及零依賴（docs/02-architecture/users.md:13，package.json 無 dependencies）一致；Chartroom 的 diff.js:46-76 已有 id 對位的 set/del/add，紅線圖只有 2–5 個表，不踩 route.js:15,23 的 A* 退化。
fankeel-design/SKILL.md 全文無任何資料模型步驟（grep schema|資料表|migration 為零），verify 也從不碰資料庫（mcp-toolbox-db.md:107），這是 zed-delta 判決要求的「有路徑證據的缺口」。
would flip if: 使用者要在圖上改表、產 migration → 不在 fankeel（D 不做，用 DBeaver 類外部工具，未驗證）；圖是給外人看整體 → A：先修 Trovara backend-6 讓 gen_erd --scratch 跑通，fankeel 不加東西。
專案不肯產快照 → 退回只解析任務新增 alembic 檔的 op.create_table/add_column 紅線（沒有 before 狀態）；Chartroom 做出 row port（J60 Phase 4）→ 紅線圖升級為欄對欄 FK 線。
unread: tests/board-*.test.js（17 檔只列名未讀內容，問題已由 fields.js 決定）；fankeel 根目錄 CLAUDE.md（不存在，只有 .fankeel/build、.fankeel/tmp 下副本）；docs/90-agent/todo/ 約 480 筆只掃標題，40 餘筆內文命中未讀；Trovara .fankeel/build/ 各任務夾未逐一讀；lib/judgepage.js、lib/serve.js（判決 HTML 是否推到手機未查）。
delegated: Trovara PRODUCT.md、README.md、docker-compose.yml、backend/、services/、src/、docker/、data/、scripts/（opus）；Trovara git log 於 backend/alembic/versions、modules/**/models.py、*.sql（opus）；Trovara docs/agent/design/data/*、docs/judgements/、docs/agent/todo/、.fankeel/（sonnet）；lib/board.js、lib/board-look.js、assets/station/board-edit.js、docs/03-decisions/2026-11-08-gate-board.md、git status（sonnet）；lib/chartroom/README.md、core/{fields,validate,diff,ops,format}.js、geometry/{layout,shapes,route,scene,measure}.js、lib/diagram/（opus）；docs/90-agent/reference/station.md、docs/02-architecture/pipeline.md、docs/README.md、.fankeel/map.md、skills/fankeel-design/SKILL.md、README.md（sonnet）；package.json、docs/02-architecture/users.md、docs/03-decisions/*、docs/90-agent/todo/、reference/sources.md、.fankeel/docs.json（sonnet）；judgements 2026-11-02-mcp-toolbox-db、2026-11-08-zed-delta-vs-fankeel、2026-11-08-dsh-superagent-vs-fankeel（sonnet）；.fankeel/build/ask/59、60 brief 與 judgements 2026-11-05-own-diagram-engine、own-diagram-syntax、03-decisions 2026-11-06-diagram-guarantees（sonnet）。我自己另讀：gen_erd.py:1-58 檔頭、backend-6.md、data-dictionary.md 檔頭與 git 版本、chartroom README.md:24-39。
checklist: T1 Trovara 資料庫與版本 — 已答（PostgreSQL 18.4-alpine，docker-compose.yml:27）；T2 schema 真相來源／表數／多 schema／migration 執行／FK — 已答；T3 文件現況與漂移、過去代價 — 已答（erd-current 落後、backend-6）；T4 schema 檔變動頻率 — 已答（月均 ~40）；F1 board 節點能否放欄列、邊能否接欄 — 已答（都不能）；F2 gate-board 決策範圍 — 已答；F3 chartroom diff/shape/route/layout — 已答；F4 station/pipeline/scope/機密規則 — 已答（無機密禁令條文）；F5 design SKILL 掛點 — 已答（第 6 步 .board，無資料模型步驟）；F6 依賴立場 — 已答（零依賴，無 pg/SQL parser）；F7 三份前判決 — 已答；F8 brief 59/60 與判決 — 已答（ER 不轉、port Phase 4）；F9 todo/sources 重疊 — 已答（無重疊）；F10 工作樹是否領先 git — 已答（board 檔乾淨，僅 3 個 station 測試未追蹤，不影響判斷）。
ask human:
  - q: 你要的是「看得到設計與差異」，還是要「在圖上改表、由圖產出 migration」？
    option: 看＋差異 (assumed)
      pro: 只讀 git 裡的快照，fankeel 不連庫、不碰密碼，一個任務可落地。
      con: 真正改 schema 仍要手寫 alembic migration，圖只是看。
    option: 在圖上改、產 migration → pick 變為「不在 fankeel」：用 DBeaver／pgAdmin 類工具（未驗證），fankeel 只保留 gate 紅線
      pro: 一站式，拖欄位就有 migration。
      con: 等於重做一套 alembic 產生器，與 Trovara「migration 是真相」衝突，fankeel 零依賴也裝不下。
    option: 兩者都不急，先記 TODO → pick 變為「not now」，觸發條件是第一個碰 alembic/versions 的 fankeel 任務要在 gate 用文字解釋 schema 改了什麼
      pro: 另一邊 board 任務還在跑，避免同檔碰撞。
      con: Trovara 的字典與 ER 圖文件已落後兩三週，拖越久 before 狀態越難對。
    reason: 這是使用者對工具角色的偏好，Trovara 與 fankeel 的檔案都沒寫，reader 讀不出來。
  - q: 這張圖主要給誰看？
    option: 自己在 gate（電腦或手機）看這個任務改了哪幾張表 (assumed)
      pro: 紅線只有 2–5 個表，Chartroom 現有欄位就畫得出，手機也看得清。
      con: 看不到全系統 110 表的全貌。
    option: 給同事或 SBIR 審查者看整體設計 → pick 變為 A：先修 Trovara backend-6 讓 gen_erd --scratch 重生 erd-current.md，fankeel 不加東西
      pro: Trovara 已有按 schema 拆的 Mermaid ER 圖產生器，修好即可持續產出。
      con: 需要本機 Postgres 且 CREATEDB 權限，fankeel 幫不上。
    reason: 受眾是使用者的意圖，不在任何檔案裡。

## 白話

先做「這個任務改了資料庫哪裡」的紅線，不做整張資料庫地圖。
就像律師改合約不會整本重印，只把改動的條款畫線標紅：fankeel 只在 verify 關卡列出、畫出這個任務碰到的幾張表——加了哪些欄、刪了哪些、外鍵接到誰——並在文件沒跟上新 migration 時提醒「落後了」。
整張 110 張表的 ER 圖 Trovara 自己已有產生器會畫，fankeel 不重做。
比對的兩個狀態是「任務開始時」和「現在」的 schema 快照檔，兩份都從 git 拿，fankeel 自己絕不連資料庫、不碰密碼。
Trovara 每月約四十次 migration，而已提交的資料字典停在 10 月 21 日、ER 圖停在 10 月 19 日，所以「看到改了什麼、文件有沒有跟上」比「看全圖」更急。
若你其實想在圖上直接改表、產 migration，那不該由 fankeel 做，用 DBeaver 這類工具。

## Summary

### 一、把名詞換成動詞：Trovara 的人在做什麼

| 動詞 | Trovara 今天怎麼做 | 缺口 |
|---|---|---|
| 看現況 | `docs/agent/design/data/erd-current.md` 由 `backend/scripts/gen_erd.py` 從 `pg_constraint` 生成、按 14 schema 拆成 10 個 mermaid `erDiagram` 區塊（erd-current.md:5-14，區塊在 :32,:153,:191,…）；`data-dictionary.md` 逐欄生成（:10-15） | 已解；ER 圖卡在 alembic `2026_10_19`，重生腳本 `--scratch` 在 `role_permission` 外鍵壞掉（docs/agent/todo/backend-6.md:4-8，state ready） |
| 注意改了什麼 | 只有 `git diff` 看 Python migration 原始碼 | **無**任何工具列「哪些表、哪些欄變了」 |
| 判斷改動安全 | 無書面規則（reader：無 migration-first／備份規則；只有「註解寫在 migration COMMENT ON」） | 無 |
| 向人解釋模型 | 生成的 Mermaid ER 圖 | 已解（若重生腳本修好） |
| 讓文件保持真實 | gen_erd.py `--check` 退出碼 1（gen_erd.py:50-52）；原 check-docs-fresh.sh 已於 2026-10-10 移除 | 已 commit 的字典停在 `2026_10_21_130000`（110 表 1037 欄），工作樹未 commit 版 `2026_11_08_100000`（111 表 1049 欄）；近 6 次 migration commit（1efdcda5…a155ddca）都沒帶字典 |

結論：「看」已有人解，「注意改了什麼」與「文件有沒有跟上」沒人解。這兩個動詞合起來就是一個「紅線」。

### 二、借來的做法

1. **法律紅線（redlining／blackline）**：不重印整本，只把改動條款畫線。→ 只列、只畫被碰到的表，其餘 105 張不出現。
2. **海圖改正通告（Notices to Mariners）**：海圖不每週重印，改正以「第 N 版以後的增刪」小條列發布。→ gate 上一行「自 base 以來：+1 表、+12 欄、FK ±0；快照版本 2026_11_08_100000」，整張圖是 Trovara 自己的「海圖」。
3. **PCB 的 netlist compare／ECO**：比的是連線清單不是板圖；FK 就是 net。→ diff 在結構化快照上做，畫圖在後；Chartroom 的 `diff.js` 本來就是這種 id 對位的記錄 diff（diff.js:46-76）。

三者都指向同一個形狀：先 diff 結構化資料，再畫小圖。收斂成 pick。

### 三、選項比較

| 選項 | 替使用者回答什麼 | 建置成本 | 維護成本 | 風險 |
|---|---|---|---|---|
| A 不做，指向外部工具 | 看全圖（Trovara 已有 gen_erd；DBeaver／pgAdmin 有 ER 與 schema compare——**未驗證**，憑記憶） | 0 | 0 | 「改了什麼」仍無人答；Trovara 的 ER 重生壞掉中（backend-6） |
| B 唯讀 schema 視圖做成 board | 看全圖 | 高：要新 table 形狀（fields.js:8-12 無；shapes.js:72-128 要加 case）、欄列（節點只有 label，fields.js:37-58）、row port（J60:264 Phase 4 要 fork scene.js）、110 節點排版未量測（route.js:15,23 A* 超 5000 退成無視障礙的 L 形） | 高：14 schema 的圖每月變 | 與 Trovara 自己的 Mermaid 產生器重複；gen_erd.py:40 作者已判 >30 節點不可讀 |
| C B＋gate diff | 看全圖＋看差異 | B 的成本再加 diff | 高 | 同 B |
| D DBeaver 式編輯器 | 在圖上改表、產 migration | 極高：要寫 alembic 產生器；board-edit.js 只有 add/set/del（ops.js:140-142） | 極高 | 與「migration 是真相」衝突；零依賴裝不下 pg driver |
| **E（pick）先 diff 不畫 ERD** | 看這個任務改了哪些表、文件是否跟上 | 低：fankeel 約 300–400 行（JSONL 解析、diff、文字紅線、.board 輸出、verify SKILL 一步、profile 一鍵）＋測試；Trovara 約 30 行 `--jsonl` | 低：快照格式是 fankeel 自訂，專案生成器自己維護 | 快照沒重生時 diff 為空——以「落後」警告補；首刀用 `rect` 加 `\n` 標籤，FK 線接表不接欄 |
| F 只做「文件落後」警告（Notices 的文字版） | 文件是否跟上 | 極低 ~80 行 | 低 | 沒回答「改了什麼」，是 E 的子集，併入 E |
| not now | — | 0 | 0 | before 狀態越拖越難取 |

### 四、fankeel 有什麼、缺什麼（從程式碼讀）

| 需要 | 現況 | 證據 |
|---|---|---|
| 節點內放欄列 | **無**，只有單一 `label`，`\n` 切成多行文字，第一行標題其餘置中 | fields.js:37-58；scene.js:30 `label.split('\n')`；shapes.js:295-303 |
| table／record 形狀 | **無**，19 種形狀無 record／compartment | fields.js:8-12；shapes.js:72-128 |
| 邊接到某一欄 | **無**，`from`/`to` 只接 node id，錨點是框邊中點；`points` 只是折點 | fields.js:59-70；route.js:1「只吃框」、:233-248；J60:264 port 列 Phase 4 |
| 兩份 .board 資料層 diff | **有**：id 對位，發 `{op:'set',id,f}`／`del`／`add` | diff.js:46-76；summarize :110-116 |
| 視覺 diff（增刪上色） | **無** `ghost`／刪除線；可用 `fill`/`stroke`/`dash` 自行上色 | lib/ grep 無命中 |
| 自動排版 | **有**：去回邊→最長路徑分層→重心排序→4 輪掃描，確定性 | layout.js:277, :15 |
| 大圖極限 | 未量測；每邊障礙清單 O(E·N)，A* `maxExpand=5000` 退 L 形 | route.js:126-129, :15, :23 |
| 圖掛在哪個 stage | design 第 6 步的 `.board`；verify／land 無圖 | skills/fankeel-design/SKILL.md:238-247；pipeline.md:288-296 |
| 資料模型步驟 | **無**：design SKILL grep schema／資料表／migration 為零 | SKILL.md 全文 |
| 依賴 | 零 `dependencies`；無 pg、SQL parser、psql 呼叫；唯一 DB 是 `node:sqlite`（shelf.js:98） | package.json:1-15；users.md:13 |
| 機密不上 station／手機 | **無條文**；只有 commit 時 `lib/sensitive.js` 掃字與 record 遮罩 | station.md grep 無；pipeline.md:921 |
| 工作樹 vs git | board 檔乾淨；僅 tests/station-live-head、station-live-maybe、station-waiting 未追蹤 | git status |

### 五、Trovara 的數字（讀的，不是猜的）

- 資料庫：PostgreSQL `18.4-alpine`，單一服務 `trovara-postgres`（docker-compose.yml:27-28）；另有 redis、seaweedfs、llama.cpp。PRODUCT.md 無資料庫句；README.md:51 寫 PG 18 與 9 schema（後者過時）。
- 真相來源：SQLAlchemy 2 + Alembic（backend/alembic/env.py:45 `target_metadata = Base.metadata`、:223 `include_schemas=True`）；140 支 migration；15 個 `models.py`。ORM 65 個 `__tablename__`，migration `op.create_table` 淨 106 → 約 110 表；**models 漏約四成**（gen_erd.py:56 自述 `Base.metadata` 漏 view 與 cm／inventory／procurement）。
- schema：init SQL 9 個（docker/postgres/init/01-init-schemas.sql:19-27）+ alembic 建 4 → README 13；生成字典檔頭 14 schemas · 111 tables · 2 views · 1049 columns（data-dictionary.md:14，工作樹版）。tenant 是欄位不是 schema。另有 bom_extract 的臨時 SQLite（9 表，不在 alembic）。
- FK：migration 128 行、models 33 行 → ER 圖有邊。JSONB 約 30 行；原生 enum 已全部 DROP，改 CHECK。
- migration 執行：手動 `alembic upgrade head`（README.md:122,298；data/restore.py:91；devtools/trovara-reset.bat:106），容器啟動不跑。
- 變動頻率（分支 `feat/role-workbench`）：alembic/versions 月份 commit 6 月 6、7 月 24、8 月 32、9 月 44、10 月 41、11 月 3（至 11-09）；全 schema 路徑 214／全部 2914 = 7.3%；88/140 支含 DDL。典型一次：1 支 migration + 1 個 models.py 或 seed，40–150 行。
- 文件：erd-current.md 停在 alembic `2026_10_19`（erd-current.md:11），最後 commit 2026-10-19；data-dictionary.md 已 commit 版 `2026_10_21_130000`，工作樹 `M` 未 commit 版 `2026_11_08_100000`。
- 注意：最新 migration 檔名是 `f7a8b9c0d1e2_item_navy_classification_tier3_codes.py`，不是日期前綴，所以「最新 migration」要讀 `revision`／`down_revision` 鏈，不能靠檔名排序。

### 六、第一個 diff 比什麼、怎麼拿

- 狀態 A：任務 base commit 的快照 → `git show <base>:<path>`。
- 狀態 B：verify 時工作樹的快照（實作者按 Trovara 現行做法重生字典後）。
- 兩者都不需要憑證；fankeel 不連庫。若 B 的 alembic 版本低於任務新增 migration 的 `revision` → gate 標「schema 文件落後」，並把重生指令（專案自己的）印給人跑。
- 今天就能示範：Trovara HEAD 字典 110 表 1037 欄 vs 工作樹 111 表 1049 欄 = +1 表 +12 欄，零資料庫連線。
- 快照格式（fankeel 自訂、極小）：一行一欄 `{"schema","table","column","type","nullable","pk","fk":"schema.table.column"|null}`，加一行檔頭帶 `revision`。fankeel 只接受這幾個鍵，其他丟棄——所以 `.env` 值不可能夾帶。
- Trovara 側：`gen_data_dictionary.py` 今天沒有任何 JSON／argparse 輸出（grep 無），加 `--jsonl` 約 30 行，寫到 `docs/agent/design/data/schema.jsonl`，與現有字典同時重生。

### 七、安全線

- fankeel 的 lib 永不開資料庫連線、永不執行 psql／alembic／gen_erd；只讀 git 追蹤的快照檔。gen_erd.py `--scratch` 會 CREATE／DROP DATABASE（gen_erd.py:57），只能由人或專案自己對本機 compose 的 Postgres 跑。
- guard 不看 psql 指令內容（mcp-toolbox-db.md:134），所以不要讓任何 fankeel 代理「順手」去連庫拿快照。
- 快照只有名稱與型別，沒有資料列、沒有 DSN。
- 露出位置：gate 頁在 station 與手機（Tailscale `/m`，station.md:76）；任務 build 夾 `.fankeel/build/task-*/` 被 `.fankeel/.gitignore` 排除（zed-delta.md:71）。Trovara 的表名（含 `navy`、`nsn_catalog`）已在其 committed docs 裡，紅線不新增曝光。
- 判決檔會 commit 進 repo（docs/README.md:793-797；本 repo 的 `.fankeel/docs.json:50`），所以**不要**在 fankeel 自己的判決裡畫鄰居專案的真實表——本份只畫流程。
- station／手機今天沒有「機密不得顯示」的條文，只有 commit 掃字與 bundle 遮罩；這是既有缺口，本 pick 不擴大它，也不解它。

### 八、與前判決的一致性

- 2026-11-02-mcp-toolbox-db.md:103-106：fankeel 不出 DB 工具，schema 在程式碼裡，psql 走 Bash → 本 pick 連 psql 都不用，只讀 git。一致。
- 2026-11-05-own-diagram-engine（J59:71）與 own-diagram-syntax（J60:273「sequence／class／er／gantt／pie 不轉」、J60:264 port Phase 4）→ 不畫 ER、紅線用現有 `rect`+`\n`+`fill`，等 Phase 4 再升級欄對欄。一致。
- 2026-11-08-gate-board.md:8,:20：lib/chartroom 是現行來源、可直接改 → 若日後要加 `record` 形狀有門可走，但第一刀不需要。
- zed-delta.md:48,:69 與 dsh-superagent.md:56 的借用檢驗：「有路徑證據的缺口、不加每輪規則、不要伺服器」→ 缺口證據是 design SKILL 無資料模型步驟、verify 不碰 DB、Trovara 字典落後三週；紅線只在 verify gate 出現，無每輪注入。通過。
- todo／sources 無重疊：todo 標題無 database／schema／ERD 項；sources.md 無任何 DB 工具來源。chartroom-1「改動補回上游」blocked，與本案無衝突。

### 九、reader 發現與抽查

| reader（模型） | 關鍵發現 | 我抽查的行 | 結果 |
|---|---|---|---|
| Trovara DB（opus） | PG 18.4；SQLAlchemy+Alembic；65 ORM vs ~110；128 FK | docker-compose.yml:27 | 相符 |
| Trovara git（opus） | alembic 月 6/24/32/44/41/3；140 檔；88 結構性 | 重跑同一指令；`ls versions/*.py \| wc -l` | 數字完全相符；分支 feat/role-workbench |
| Trovara docs（sonnet） | erd-current／dictionary 皆生成；三表無漂移；backend-5/6 重生壞 | erd-current.md:1-22、data-dictionary.md:8-16、backend-6.md | 相符；我另發現 ER 圖卡 10_19、字典已 commit 版 10_21 vs 工作樹 11_08（reader 只讀工作樹，漏了「已 commit 版落後」這一層） |
| board（sonnet） | 節點 19 欄位無欄列；邊只接 node；.board JSONL 無歷史；工作樹乾淨 | gate-board.md:8；fields.js:37-70 | 相符 |
| chartroom（opus） | 無 record 形狀、無 port、diff.js 有 set/del/add、A* 退化 | diff.js:46-76、route.js:1-25、scene.js:30 | 相符 |
| station/pipeline（sonnet） | design 第 6 步 .board；無資料模型步驟；無機密條文；根目錄無 CLAUDE.md | SKILL.md:238-247 | 相符 |
| deps/todo（sonnet） | 零依賴；無 pg／SQL parser；todo 無 DB 項 | users.md:13 | 相符 |
| 前判決（sonnet） | MT pick 3、psql via Bash；ZD／DS 借用檢驗 | mcp-toolbox-db.md:103-110 | 相符 |
| brief 59/60（sonnet） | ER 不轉、port Phase 4、無 record | own-diagram-syntax.md:262-273 | 相符 |

另：DBeaver／pgAdmin 的功能描述全部**未驗證**（無網路），pick 不依賴它。context.md 未寫入：派工沒給 session id。另一邊 board 任務的工作樹與 git 一致，沒有改變任何判斷；本 pick 不碰 lib/board.js、board-edit.js，新碼放 lib/schema-redline.js（名稱暫定）與 verify SKILL 一段。

### 十、選定流程

```chartroom
{"chartroom":1,"title":"schema 紅線：從來源到 gate","root":"main"}
{"view":"main","title":"schema 紅線","dir":"LR"}
{"node":"pg","in":"main","label":"專案本機 Postgres\n(docker compose)","lane":"專案","icon":"fk:store","shape":"cylinder"}
{"node":"gen","in":"main","label":"專案自己的生成器\ngen_data_dictionary.py --jsonl","lane":"專案","icon":"fk:service","to":["snap"]}
{"node":"snap","in":"main","label":"schema 快照\nJSON Lines 一行一欄","lane":"專案","icon":"fk:store","to":["git"]}
{"node":"git","in":"main","label":"git\nbase commit 快照 vs 工作樹快照","lane":"git","icon":"fk:store","to":["diff","fresh"]}
{"node":"mig","in":"main","label":"任務新增的 alembic 檔\n(讀 revision)","lane":"git","icon":"fk:store","to":["fresh"]}
{"node":"diff","in":"main","label":"schema diff\n表／欄／FK 增刪改","lane":"fankeel","icon":"fk:step","to":["red","board"]}
{"node":"fresh","in":"main","label":"新鮮度檢查\n快照 revision < 新 migration → 落後","lane":"fankeel","icon":"fk:step","to":["red"]}
{"node":"red","in":"main","label":"gate 文字紅線\n只列被碰到的表","lane":"fankeel","icon":"fk:gate","to":["user"]}
{"node":"board","in":"main","label":"小 .board\n被碰到的表＋FK 線","lane":"fankeel","icon":"fk:step","to":["user"]}
{"node":"user","in":"main","label":"verify gate\nstation／手機","lane":"使用者","icon":"fk:ui"}
{"edge":"e-pg","in":"main","from":"pg","to":"gen","label":"專案自己連；fankeel 不碰","dash":true}
```

### 十一、第一刀的範圍（一個任務）

1. `.fankeel/profile` 新鍵 `schema.snapshot: <path>`（無則整個功能靜默不動）。
2. `lib/schema-redline.js`：讀 `git show <base>:<path>` 與工作樹，解析 JSONL，產出 `{tables:{added,removed,changed:{columns:{added,removed,typeChanged},fks:{added,removed}}},stale:boolean}`。
3. verify SKILL 一段：任務 diff 觸及 migration 目錄或 snapshot 時，把紅線文字放進 gate 報告，並用現有 `renderBoard` 畫被碰到的表（`rect`、label 第一行表名、其後每欄一行，新增欄前綴 `+`、刪除欄前綴 `−`，`fill` 區分），FK 以表對表邊。
4. 測試：兩份快照 fixture 的 diff、落後判定、.board 輸出通過 `board.js check`。
5. Trovara 側另開一筆：`gen_data_dictionary.py --jsonl`。

不在第一刀：欄對欄 FK 線（等 J60 Phase 4 的 port）、全系統 ER 圖、從 migration Python 推 schema、任何連庫動作。

## 人類的回答

answered: 2026-11-08T23:31:18.503Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你要的是「看得到設計與差異」，還是要「在圖上改表、由圖產出 migration」？ | 看＋差異 | 看＋差異 | 照 pick: |
| 這張圖主要給誰看？ | 自己在 gate（電腦或手機）看這個任務改了哪幾張表 | 自己在 gate（電腦或手機）看這個任務改了哪幾張表 | 照 pick: |
decision: 照 pick:

