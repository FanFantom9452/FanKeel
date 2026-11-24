---
status: design-intent
task: task-20261124T130719
---

# ask 截圖留存（A1 ask-images）Implementation Plan

**Goal:** `/fankeel-ask` 帶截圖時，`judge.js images` 把使用者貼的圖從 transcript 抽成檔案、每張印出路徑與 station 網址、最後印出 `images: ask|local|git`，`judge.js record` 依 `judge.images` 與 `--git-images` 把要進 git 的圖複製到判決旁，並在判決 md 寫出 `## Images` 清單；`judge.js images --record <md> --git <k,...>` 事後補進 git。
**Architecture:** 新的 `lib/askimages.js` 放全部圖片邏輯：讀 transcript 的最後一則使用者親手送出的訊息、抽頂層 base64 image block、寫圖與一份 manifest（`<n>-<slug>-images.json`），以及 record 與補存共用的 `copyImage`、圖片行、`backfill`。`scripts/judge.js` 只加一個 `images` verb、`record` 的 `--git-images` 與 `## Images` 一段。`lib/profile.js` 在 `judge.model` 旁加 `judge.images`。build 的第一件事是第 0 步實測。
**Tech Stack:** Node >=22.13（`package.json:8`），只用 `node:fs`、`node:path`、`node:util` 的 `parseArgs`、`node:test`；不加依賴。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

這一組做 design §1 的第 0 步、`judge.images`、`images` 的兩種用法、`record --git-images` 和判決 md 的圖片清單。judgepage 的 `<img>`、gatepage 放行圖檔、`skills/fankeel-ask/SKILL.md` 第 1 步與 brief 寫法是 A2 組的事，A2 等這一組做完才開始。規格的原文是兩份判決：`docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md` 第二節（下面寫 `108:<行>`），以及 `docs/90-agent/judgements/2026-11-23-ask-image-retention.md` 的抽圖、文字描述、敏感資訊三段（`107:<行>`）。這份計畫和判決有出入時，以判決為準。ask-4 這條 TODO 由 A2 關，這一組的 task 都不跑 `todo.js done`。

## Global Constraints

- 不加任何依賴：根目錄 `package.json` 沒有 `dependencies`，`engines.node` 是 `>=22.13`（`package.json:7-9`）。
- `scripts/`、`lib/`、`tests/` 的檔案開頭寫 `'use strict';`，縮排 4 格（`scripts/judge.js:1-2`）。測試用 `node:test`、`node:assert/strict`，暫存目錄一律從 `tests/tmp.js` 的 `tmp(prefix)` 取（`tests/tmp.js:27-31`），不自己 `mkdtemp`。
- `scripts/judge.js` 的旗標表必須維持字面值的 `OPTIONS = { name: { type: 'string' }, ... }` 形狀（`scripts/judge.js:27-44`）：`lib/skills.js:47` 的 `OPTION` 正規式從原始碼讀這張表，旗標不在表裡，skill 裡點名它的那一行就會被 unknown-flag 閘門擋。新旗標 `out`、`git`、`'git-images'` 都加在這張表裡。
- `judge.js` 自己不跑 git，只印出 `tracked: <repo 相對路徑>`，由主對話 commit 判決時一起加（108:163）。
- 判決的 HTML 頁不內嵌 data URI（108:175、107:129）：這一組只寫 md 的連結，畫圖是 A2 的 `inline()`。
- 圖片不進 git 的那份留在 `.fankeel/build/ask/`，它被 `.fankeel/.gitignore:3` 的 `build/` 忽略。
- 新的 profile 鍵照判決原文寫，一字不改：`'judge.images': { values: ['ask', 'local', 'git'], builtin: 'ask', desc: '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）' }`（108:111）。
- `tests/profile-table.test.js:13-18` 要求 `docs/01-guide/profile.md` 和 `node scripts/profile-table.js` 重新產生的表一致；`tests/hook-reads-profile.test.js:43-48` 要求 `KEYS` 的每個鍵在 `docs/90-agent/reference/profile-keys.md` 有一列。這兩份文件不在這一組的 owns 裡，見 Risks 第一條。
- 共用介面（index `## 共用介面`）：
  - `judge.js images` 抽圖時每張圖印兩行：先 `<絕對路徑>`，再 `url: <那張圖的 station 網址>`（用既有的 `stationUrl`，`scripts/judge.js:183-189`；組不出網址時印 `url: none`），檔名 `<n>-<slug>-img-<k>.<ext>`；最後印一行 `images: ask|local|git`；沒有圖時什麼都不印，結束碼 0。網址是給 fankeel-ask 在每題上方印的（108:134）。
  - `record --git-images <k,...>` 與 `images --record <md> --git <k,...>` 把圖複製成 `<判決檔名去掉 .md>-img-<k>.<ext>`，每張印一行 `tracked: <repo 相對路徑>`。
  - 判決 md 的 `## Images` 在 `## Question` 之後、`## Answer` 之前；進 git 的一行是 `![圖 k](<判決檔名>-img-<k>.<ext>) — <描述> — <session>:<transcript 行號>`，只存本機的是 `[圖 k](<相對於判決資料夾的路徑>) — <描述> — <session>:<transcript 行號>`。
- `--out .fankeel/build/ask/<n>-<slug>` 是路徑前綴，不是資料夾：圖寫在它的上一層，也就是 `.fankeel/build/ask/` 底下，和 brief `<n>-<slug>-brief.md` 平鋪在一起（107:61、`skills/fankeel-ask/SKILL.md:49`）。
- 工作樹是共用的 checkout，裡面有別人還沒 commit 的改動（`.fankeel/profile.json`、evidence 檔）。commit 時只 `git add` 本 task 的 Files 列出的路徑，不用 `git add -A` 或 `-u`。
- 版本號由 land 去 bump，這一組不改 `package.json` 或 plugin manifest 的版本。
- dispatch 出去的 implementer 只跑自己 task 的測試檔，不跑全套；fast suite 由 parent 在 commit 一組之前跑。

## Risks

- 加了 `judge.images` 之後，`tests/profile-table.test.js` 和 `tests/hook-reads-profile.test.js` 會紅，直到 `docs/01-guide/profile.md` 重新產生、`docs/90-agent/reference/profile-keys.md` 多一列。index 已把 `docs/01-guide/profile.md` 給 A1、`profile-keys.md` 走 G→A1 的共用介面，所以 Task 1 自己改這兩份，並在 G 完成後才派（depends: G）。
- 第 0 步可能測不過：使用者訊息在主對話第一個指令執行時還沒寫進 transcript，或這個 session 沒有 transcript（107:67、108:76）。這會影響 Task 2 和 Task 3。測不過不停 build：design.md:19 的退路是「只寫文字描述加 session 與訊息位置，也不問存放那一題」，而這條退路在程式裡就是 `images` 抽不到圖時什麼都不印、結束碼 0（共用介面的形狀），A2 的 skill 看到空輸出就只寫文字描述。Task 1 把結果用 `task.js note` 記下來，Task 2、Task 3 照常派；Task 2 的測試釘住「這個 session 沒有 transcript」與「訊息沒有圖」兩種空輸出。
- 真實 transcript 的 image block 形狀可能不是 `{ type: 'image', source: { type: 'base64', media_type, data } }`，例如桌面版送來的訊息（107:100 說形狀相同，但那一行判官沒抽查）。這會影響 Task 2。Task 2 的第一步先用真的 transcript 印出 image block 的鍵，形狀不同就停下來回報。
- 「最後一則使用者親手送出的訊息」是這份計畫定的範圍，判決沒定：使用者先貼圖、下一則才打 `/fankeel-ask` 時，圖不會被抽到；模型在一個 turn 中途自己叫起 ask 時，抽到的可能是較早那則訊息的圖。這會影響 Task 2。Task 2 的測試釘住這個範圍；要改範圍是回頭改計畫的事，不在 build 裡臨時改。
- `judge.images` 有 `values`，所以會自動進 `WIZARD_KEYS`（`lib/profile.js:172`），station 的設定精靈會多一欄（108:116 說這點沒查證）。這會影響 Task 1。Task 1 跑 `tests/profile.test.js` 和 `tests/station.test.js` 確認沒有斷言列死精靈的鍵；station-ui 那邊有沒有把鍵列死，Task 1 用 `grep -n "judge.model" station-ui/src/lib/profile-setup.ts` 看標籤表，只回報，不改 station-ui。
- `main()` 現在無論回什麼都印一行（`scripts/judge.js:380`），回空字串會印出一個空行，違反「沒有圖時什麼都不印」。這會影響 Task 2。Task 2 改成回傳值是空的時候不寫 stdout；其他 verb 都回非空字串，行為不變，`tests/judge.test.js` 照常要綠。
- 圖的描述從 brief 讀，靠的是 A2 會在 SKILL.md 規定 brief 為每張圖寫一行以 `圖 k：` 開頭的描述；這個格式不在 index 的 `## 共用介面` 裡。這會影響 Task 3。寫在 notes 檔；Task 3 找不到描述時寫 `（brief 沒有寫這張圖的描述）`，不讓 record 失敗。
- 只存本機的圖，判決 md 的連結是 `[圖 k](../../../.fankeel/build/ask/...)`。這個 repo 的 `docs.json` 讓 judgements 資料夾的這種連結過得了 docs-check；沒有 docs 樹的專案裡，圖檔不在（換一台電腦、或被清掉）時 docs-check 會標成 `gone`（A2 實測過兩種設定）。這會影響 Task 3。Task 3 照這個 repo 的設定做，不另外處理；回報裡寫一行這個限制，留給 verify 決定要不要開 TODO。

## Task 1: 第 0 步實測，加 `judge.images` 鍵

**Files:**
- Modify: `lib/profile.js` — `KEYS` 在 `'judge.model'`（`:43`）下一行加 `'judge.images'`
- Read: `lib/detail.js` — `transcriptOf(configDir, sessionId)`（`:842`），第 0 步用它找 transcript
- Read: `lib/live.js` — `liveConfigDir()`（`:28-30`），config 目錄怎麼取
- Read: `tests/profile-design-phone.test.js` — 同類鍵測試的寫法
- Read: `tests/tmp.js` — `tmp(prefix)`
- Modify: `docs/01-guide/profile.md` — 跑 `node scripts/profile-table.js` 重新產生
- Modify: `docs/90-agent/reference/profile-keys.md` — `judge.model` 那列下面加 `judge.images` 一列
- Read: `.fankeel/build/task-20261124T130719/scratch/a1-keyrow.js` — 這一步寫出的一次性腳本（第 5 步用 heredoc 寫出再執行），不 commit；這個格式沒有 Create:，而這個 task 的 Modify 已滿 3 個
- Read: `station-ui/src/lib/profile-setup.ts` — 精靈的標籤表，只看不改
- Test: `tests/profile-judge-images.test.js`

**Interfaces:**
- Consumes: none
- Produces: `profile.KEYS['judge.images']` = `{ values: ['ask', 'local', 'git'], builtin: 'ask', desc }`；`profile.read(projectRoot, configDir).values['judge.images']` 是 `'ask' | 'local' | 'git'`，沒設時是 `'ask'`、`sources` 是 `'builtin'`。第 0 步的結果是一筆 `task.js note`，開頭是 `step0: pass`、`step0: fail` 或 `step0: not measured`；不論哪一種，build 都往下做。

**Dispatch:** in-session — 第 0 步量的是「這個 session 收到使用者打字的訊息後，第一個指令跑時 transcript 裡已經有那則訊息」，只有握著那則訊息的主對話量得到，subagent 沒有使用者訊息。

1. 第 0 步（build 的第一件事，在寫任何程式之前）。等到一個由使用者「打字」開啟的 turn：gate 的回答是 tool_result，不算。那個 turn 的第一個指令就是下面這一行，`<session-id>` 換成這個 session 的 id：

```sh
node -e 'const d=require("F:/ymlab/fankeel/lib/detail.js"),fs=require("fs"),os=require("os"),p=require("path");const f=d.transcriptOf(process.env.CLAUDE_CONFIG_DIR||p.join(os.homedir(),".claude"),process.argv[1]);if(!f){console.log("step0: no transcript");process.exit(0)}let at=0,txt="";fs.readFileSync(f,"utf8").split("\n").forEach((l,i)=>{let e;try{e=JSON.parse(l)}catch{return}const c=e&&e.type==="user"&&e.isMeta!==true&&e.message&&e.message.content;if(typeof c==="string"||(Array.isArray(c)&&!c.some((b)=>b&&b.type==="tool_result"))){at=i+1;txt=typeof c==="string"?c:c.filter((b)=>b&&b.type==="text").map((b)=>b.text).join(" ")}});console.log("step0: "+f+":"+at+" "+txt.slice(0,80))' <session-id>
```

   印出來的文字開頭和使用者這則訊息的開頭相同，就是測過；印 `step0: no transcript`，或文字是更早的一則訊息，就是測不過。如果 build 開始後一直沒有使用者打字的訊息（例如使用者已離開），就不等，記成 `step0: not measured`，並記一筆 `later:` 讓它上收工清單。把結果記成一筆 note（`<session-id>` 換成這個 session 的 id）：

```sh
node F:/ymlab/fankeel/scripts/task.js note "step0: pass — 使用者訊息在第一個指令跑時已寫進 transcript（<transcript 路徑>:<行號>）" --session <session-id>
```

   測不過時，`pass` 改成 `fail` 並把印出的那一行原樣寫在破折號後面；沒量到時寫 `step0: not measured — 沒有使用者打字開啟的 turn`，再加一筆：

```sh
node F:/ymlab/fankeel/scripts/task.js note "later: A1 第 0 步沒量到 — 下次使用者打字開啟的 turn 第一個指令跑 step0 那一行" --session <session-id>
```

   不論結果是什麼，都不停 build，接著做第 2 步，Task 2、Task 3 照常派。測不過時走的是 design.md:19 的退路：只寫文字描述，加上 session 與訊息位置，不問存放那一題（107:67、108:76）。這條退路由 Task 2 的程式交付：`judge.js images` 找不到 transcript，或訊息裡沒有圖，就什麼都不印、結束碼 0，A2 的 skill 看到空輸出就只寫文字描述、不問那一題。

2. 寫會失敗的測試。新建 `tests/profile-judge-images.test.js`：

In `tests/profile-judge-images.test.js`, the whole file:

```js
'use strict';
// 判決 108（docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108-117）與
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §1：judge.images 是 ask／local／git，
// 內建 ask，放在 judge.model 旁邊；ask 是明寫的值，設過 local 之後改回 ask 不必 unset。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('judge.images is ask, local or git, and ask when nothing sets it', () => {
    assert.deepEqual(profile.KEYS['judge.images'].values, ['ask', 'local', 'git']);
    assert.equal(profile.KEYS['judge.images'].builtin, 'ask');
    assert.deepEqual(profile.parseValue('judge.images', 'LOCAL'), { value: 'local' });
    assert.equal(profile.parseValue('judge.images', 'yes').error, 'judge.images is one of: ask, local, git');
    const got = profile.read(tmp('fankeel-judge-images-'), null);
    assert.equal(got.values['judge.images'], 'ask');
    assert.equal(got.sources['judge.images'], 'builtin');
});

test('desc is the judgement\'s own words, warning that the sensitive-word check cannot read images', () => {
    const desc = profile.KEYS['judge.images'].desc;
    assert.equal(desc, '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）');
    assert.match(desc, /^[^\n|]+$/);
});

test('judge.images sits right after judge.model', () => {
    const keys = Object.keys(profile.KEYS);
    assert.equal(keys.indexOf('judge.images'), keys.indexOf('judge.model') + 1);
});

test('a project that set local goes back to ask by setting ask, with no unset', () => {
    const d = tmp('fankeel-judge-images-');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    assert.equal(profile.write(profile.projectFile(d), 'judge.images', 'local').ok, true);
    assert.equal(profile.read(d, null).values['judge.images'], 'local');
    assert.equal(profile.write(profile.projectFile(d), 'judge.images', 'ask').ok, true);
    const got = profile.read(d, null);
    assert.equal(got.values['judge.images'], 'ask');
    assert.equal(got.sources['judge.images'], 'project');
});
```

3. 跑一次，確認它失敗：第一個測試應該在 `KEYS['judge.images'].values` 那行紅，因為鍵還不存在。

```sh
node --test tests/profile-judge-images.test.js
```

4. 寫最小的實作。在 `lib/profile.js` 的 `'judge.model'` 那一行（`:43`）正下方加一行：

In `lib/profile.js`, directly below the `'judge.model'` entry of `KEYS`, add:

```js
    // 判決 108（docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108-117）：
    // /fankeel-ask 帶截圖時圖要不要進 git。ask 是明寫的值又是預設，前例是 guard（:33）；
    // scripts/judge.js 的 images 與 record 讀它，主對話不自己判斷。
    'judge.images': { values: ['ask', 'local', 'git'], builtin: 'ask', desc: '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）' },
```

5. 再跑一次，這次要全綠。接著更新兩份文件：`docs/01-guide/profile.md` 用 `node scripts/profile-table.js` 重新產生；`docs/90-agent/reference/profile-keys.md` 在 `judge.model` 那列正下方插入下面這列（`lib/profile.js:<行>` 填 `judge.images` 實際所在的行號）：


```sh
cd F:/ymlab/fankeel && node scripts/profile-table.js && cat > .fankeel/build/task-20261124T130719/scratch/a1-keyrow.js <<'JS'
const fs = require('fs');
const n = fs.readFileSync('lib/profile.js', 'utf8').split('\n').findIndex((l) => l.includes("'judge.images'")) + 1;
if (!n) throw new Error('judge.images not in lib/profile.js');
const B = '\x60';
const f = 'docs/90-agent/reference/profile-keys.md';
const L = fs.readFileSync(f, 'utf8').split('\n');
const k = L.findIndex((l) => l.startsWith('| ' + B + 'judge.model' + B));
if (k < 0) throw new Error('judge.model row missing');
L.splice(k + 1, 0, '| ' + B + 'judge.images' + B + ' | ' + B + 'lib/profile.js:' + n + B + ' | /fankeel-ask 抽圖印的 ' + B + 'images:' + B + ' 行，以及 record 複製哪幾張圖進 git | 一致：' + B + 'scripts/judge.js' + B + ' 的 images 與 record 讀 profile，主對話不自己判斷 |');
fs.writeFileSync(f, L.join('\n'));
console.log('judge.images row at profile-keys.md:' + (k + 2) + ', cites lib/profile.js:' + n);
JS
node .fankeel/build/task-20261124T130719/scratch/a1-keyrow.js
```


   然後跑既有的 profile 與 station 測試，加上那兩支文件測試，全綠：

```sh
node --test tests/profile-judge-images.test.js tests/profile.test.js tests/station.test.js
node --test tests/profile-table.test.js tests/hook-reads-profile.test.js
grep -n "judge.model" station-ui/src/lib/profile-setup.ts
```

6. Commit：

```sh
git add lib/profile.js tests/profile-judge-images.test.js docs/01-guide/profile.md docs/90-agent/reference/profile-keys.md
git commit -m "profile: judge.images — ask, local or git for pasted screenshots" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: `judge.js images` 抽圖，寫 `lib/askimages.js`

**Files:**
- Modify: `lib/askimages.js` — 新檔：`lastPrompt`、`imagesOf`、`extract`
- Modify: `scripts/judge.js` — `OPTIONS` 加 `out`；新 `images` verb 的抽圖用法與 `imagesMode`；`main()` 的路由、用法說明，以及回空字串時不印
- Read: `lib/detail.js` — `transcriptOf(configDir, sessionId)`（`:842`）
- Read: `lib/live.js` — `liveConfigDir()`（`:28-30`）
- Read: `lib/profile.js` — `profileFor(root, mine)`（`:697-700`）、`read`、`configDirOf`，以及 Task 1 加的 `judge.images`
- Read: `lib/registry.js` — `rootFor`、`readSession`、`ensureLayout`、`writeSession`
- Read: `tests/judge-station.test.js` — 帶 `configDir` 的 session 怎麼 seed
- Read: `lib/gatepage.js` — `pagePath(id, rel)`、`routeOf(root, file)`，`stationUrl` 用它們組網址
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/judge-images.test.js`

**Interfaces:**
- Consumes: `profile.KEYS['judge.images']`（Task 1）；`stationUrl(root, session, configDir, file) → string`（`scripts/judge.js:183-189`，沒有 serve.json 時只回路由，檔案在 root 外時回 `''`）；`transcriptOf(configDir, sessionId) → string | null`（`lib/detail.js:842`）
- Produces:
  - `askimages.lastPrompt(text: string) → { entry: object, line: number } | null` — transcript 裡最後一則使用者親手送出的訊息（`type: 'user'`、不是 `isMeta`、content 裡沒有 `tool_result`），`line` 從 1 算。
  - `askimages.imagesOf(prompt) → Array<{ k: number, ext: string, data: string }>` — 那則訊息頂層的 base64 圖，`k` 從 1 依序，型別認不得的跳過。
  - `askimages.extract(transcriptFile: string, out: string, session: string) → Array<{ k: number, file: string, line: number }>` — 圖寫成 `<dirname(out)>/<basename(out)>-img-<k>.<ext>`，另寫 manifest `<dirname(out)>/<basename(out)>-images.json`，內容 `{ session, transcript, images: [{ k, file, line }] }`，`file` 是絕對路徑。沒有圖時什麼都不寫，回 `[]`。
  - `askimages.EXT` — `{ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }`。
  - `imagesMode(root, mine) → 'ask' | 'local' | 'git'`（`scripts/judge.js` 內部）。
  - CLI：`judge.js images --session <id> --out <dir>/<n>-<slug> [--transcript <jsonl>] [--root <dir>]`，輸出照共用介面：每張圖兩行 `<絕對路徑>`、`url: <stationUrl(root, session, configDir, file)>`（空字串時 `url: none`），最後 `images: <值>`。

**Dispatch:** implementer, sonnet — 計畫裡已經寫好全部程式碼，照抄再加測試。

1. 先確認真實 transcript 的 image block 形狀。找一個這台電腦上含 `"type":"image"` 的 parent transcript（判決 107 用的是 `C:/Users/user/.claude/projects/F--ymlab-fankeel/398cc390-8239-42f0-8311-1f7f73c7bb88.jsonl:277`，可能已經被清掉），印出第一個使用者訊息頂層 image block 的鍵：

```sh
node -e 'const fs=require("fs");for(const l of fs.readFileSync(process.argv[1],"utf8").split("\n")){let e;try{e=JSON.parse(l)}catch{continue}const c=e&&e.type==="user"&&e.message&&e.message.content;const b=Array.isArray(c)&&c.find((x)=>x&&x.type==="image");if(b){console.log(JSON.stringify({isMeta:e.isMeta,sourceType:b.source&&b.source.type,media:b.source&&b.source.media_type,keys:Object.keys(b.source||{})}));break}}' <transcript.jsonl>
```

   要看到 `"sourceType":"base64"`、`media` 以 image/ 開頭、`keys` 含 `data`。形狀不同就停下來，把印出的那一行寫進回報，不要往下寫。

2. 寫會失敗的測試。新建 `tests/judge-images.test.js`：

In `tests/judge-images.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §1，ask-4 A1、A3（docs/90-agent/todo/ask-4.md）：
// judge.js images 從 transcript 最後一則使用者親手送出的訊息抽圖，跳過 tool_result 與 isMeta，
// 每張印兩行：絕對路徑、url: <station 網址>（108:134），最後印 images: <judge.images>；沒有圖時什麼都不印。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const askimages = require('../lib/askimages.js');
const gatepage = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 5, 6, 7]);
const TOOL = Buffer.from([0x89, 0x50, 0x4e, 0x47, 8, 8]);
const META = Buffer.from([0x89, 0x50, 0x4e, 0x47, 9, 9]);

const img = (buf, type) => ({ type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } });

// 第 2 行是使用者親手貼圖的那則訊息。它後面那則帶 tool_result 的、和 isMeta 的，
// 頂層也都帶 image block：沒有跳過它們，抽到的就會是它們的位元組。
function transcript(prompt) {
    return [
        { type: 'user', message: { role: 'user', content: 'earlier question' } },
        { type: 'user', message: { role: 'user', content: prompt } },
        { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: {} }] } },
        { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: [img(TOOL, 'image/png')] }, img(TOOL, 'image/png')] } },
        { type: 'user', isMeta: true, message: { role: 'user', content: [img(META, 'image/png'), { type: 'text', text: 'skill body' }] } },
    ].map((e) => JSON.stringify(e)).join('\n') + '\n';
}

// transcript 放在 <cfg>/projects/<dir>/<session>.jsonl，judge.js 經 transcriptOf 自己找到它。
function seed(prompt, mode) {
    const root = tmp('fankeel-judge-images-');
    const cfg = path.join(root, 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: '', stage: 'ask', active: true, claims: [], configDir: cfg,
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(cfg, 'projects', 'F--p'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'projects', 'F--p', A + '.jsonl'), transcript(prompt));
    if (mode) {
        fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'judge.images': mode }));
    }
    return root;
}

function run(root, args) {
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

const ask = (root) => path.join(root, '.fankeel', 'build', 'ask');
// seed 的 cfg 沒有 serve.json，所以 stationUrl 只回路由，沒有 origin。
const url = (name) => 'url: ' + gatepage.pagePath(A, '.fankeel/build/ask/' + name);

test('only the png the user pasted is written, byte for byte, and its path and url are printed before images: ask', () => {
    const root = seed([img(PNG, 'image/png'), { type: 'text', text: '這個錯誤是什麼？' }]);
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(fs.readdirSync(ask(root)).filter((f) => f.includes('-img-')), ['1-s-img-1.png']);
    const file = path.join(ask(root), '1-s-img-1.png');
    assert.deepEqual(fs.readFileSync(file), PNG);
    assert.deepEqual(out.out.trimEnd().split('\n'), [file, url('1-s-img-1.png'), 'images: ask']);
});

test('a message with no image prints nothing, writes nothing and exits 0', () => {
    const root = seed([{ type: 'text', text: 'plain question' }]);
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0);
    assert.equal(out.out, '');
    assert.equal(fs.existsSync(ask(root)), false);
});

test('images: follows judge.images — ask when unset, local and git as set', () => {
    for (const [mode, want] of [[null, 'ask'], ['local', 'local'], ['git', 'git']]) {
        const root = seed([img(PNG, 'image/png'), img(JPG, 'image/jpeg')], mode);
        const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '2-t')]);
        assert.equal(out.code, 0, out.out);
        assert.deepEqual(out.out.trimEnd().split('\n'),
            [path.join(ask(root), '2-t-img-1.png'), url('2-t-img-1.png'), path.join(ask(root), '2-t-img-2.jpg'), url('2-t-img-2.jpg'), 'images: ' + want], String(mode));
    }
});

test('the manifest beside the images names the session and the transcript line of the message', () => {
    const root = seed([img(PNG, 'image/png')]);
    run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    const m = JSON.parse(fs.readFileSync(path.join(ask(root), '1-s-images.json'), 'utf8'));
    assert.equal(m.session, A);
    assert.deepEqual(m.images.map((i) => [i.k, path.basename(i.file), i.line]), [[1, '1-s-img-1.png', 2]]);
});

test('lastPrompt skips tool_result and isMeta entries', () => {
    const p = askimages.lastPrompt(transcript('q'));
    assert.equal(p.line, 2);
    assert.deepEqual(askimages.imagesOf(p), []);
});

// design.md:19 的退路：這個 session 沒有 transcript 時不抽圖、不問存放，只寫文字描述。
// 交付方式是 images 什麼都不印、結束碼 0、什麼檔都不寫，skill 看到空輸出就走退路。
test('no transcript for this session prints nothing, writes nothing and exits 0', () => {
    const root = seed([img(PNG, 'image/png')]);
    fs.rmSync(path.join(root, 'cfg', 'projects', 'F--p', A + '.jsonl'));
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0, out.out);
    assert.equal(out.out, '');
    assert.equal(fs.existsSync(ask(root)), false);
});

test('--transcript names the file directly, and a session with no transcript prints nothing', () => {
    const root = seed([img(PNG, 'image/png')]);
    const file = path.join(root, 'cfg', 'projects', 'F--p', A + '.jsonl');
    const moved = path.join(root, 'elsewhere.jsonl');
    fs.renameSync(file, moved);
    const none = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(none.code, 0);
    assert.equal(none.out, '');
    const named = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s'), '--transcript', moved]);
    assert.equal(named.code, 0, named.out);
    assert.deepEqual(named.out.trimEnd().split('\n'), [path.join(ask(root), '1-s-img-1.png'), url('1-s-img-1.png'), 'images: ask']);
});

test('with a station recorded, url: carries its origin', () => {
    const root = seed([img(PNG, 'image/png')]);
    fs.mkdirSync(path.join(root, 'cfg', 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, 'cfg', 'fankeel', 'serve.json'), JSON.stringify({ pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', started: 'x' }));
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0, out.out);
    assert.equal(out.out.split('\n')[1], 'url: http://127.0.0.1:28888' + gatepage.pagePath(A, '.fankeel/build/ask/1-s-img-1.png'));
});
```

3. 跑一次，確認它失敗：`require('../lib/askimages.js')` 找不到模組，整個檔案紅；補上模組之後，`images` 是未知的 verb，`judge.js` 印用法並結束碼 1。

```sh
node --test tests/judge-images.test.js
```

4. 新建 `lib/askimages.js`：

In `lib/askimages.js`, the whole file:

```js
'use strict';

// ask-4（docs/90-agent/todo/ask-4.md）與判決 108
// （docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md 第二節）：
// /fankeel-ask 帶截圖時，圖只以 base64 存在 transcript 的使用者訊息裡（107:100），
// 判官與 reader 看不到。這裡把最後一則使用者親手送出的訊息裡的圖寫成檔案，
// 旁邊寫一份 manifest，讓 judge.js record 寫出 `## Images` 並複製要進 git 的圖。

const fs = require('node:fs');
const path = require('node:path');

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

// 使用者親手送出的訊息：type user、不是 isMeta（skill 內文、系統注入），
// content 裡沒有 tool_result（工具回傳的截圖）。判決 107:137。
function isPrompt(entry) {
    if (!entry || entry.type !== 'user' || entry.isMeta === true || !entry.message) return false;
    const c = entry.message.content;
    if (typeof c === 'string') return true;
    return Array.isArray(c) && !c.some((b) => b && b.type === 'tool_result');
}

// 最後一則使用者親手送出的訊息，與它在 jsonl 裡從 1 算的行號；沒有就是 null。
function lastPrompt(text) {
    const lines = String(text).split('\n');
    let found = null;
    for (let i = 0; i < lines.length; i++) {
        let entry;
        try { entry = JSON.parse(lines[i]); } catch { continue; }
        if (isPrompt(entry)) found = { entry, line: i + 1 };
    }
    return found;
}

// 那則訊息頂層的 base64 圖，依出現順序 k = 1, 2, …；認不得的型別跳過，不佔號。
function imagesOf(prompt) {
    const c = prompt && prompt.entry.message.content;
    if (!Array.isArray(c)) return [];
    const out = [];
    for (const b of c) {
        const src = b && b.type === 'image' && b.source;
        if (!src || src.type !== 'base64' || typeof src.data !== 'string') continue;
        const ext = EXT[String(src.media_type).toLowerCase()];
        if (!ext) continue;
        out.push({ k: out.length + 1, ext, data: src.data });
    }
    return out;
}

// `out` 是路徑前綴 `<dir>/<n>-<slug>`：圖寫成 `<dir>/<n>-<slug>-img-<k>.<ext>`，和 brief
// `<n>-<slug>-brief.md` 平鋪在 `.fankeel/build/ask/`（107:61）。manifest 是
// `<dir>/<n>-<slug>-images.json`。沒有圖時什麼都不寫，回 []。
function extract(transcriptFile, out, session) {
    const prompt = lastPrompt(fs.readFileSync(transcriptFile, 'utf8'));
    const images = imagesOf(prompt);
    if (!images.length) return [];
    const dir = path.dirname(path.resolve(out));
    const base = path.basename(out);
    fs.mkdirSync(dir, { recursive: true });
    const written = images.map((img) => {
        const file = path.join(dir, base + '-img-' + img.k + '.' + img.ext);
        fs.writeFileSync(file, Buffer.from(img.data, 'base64'));
        return { k: img.k, file, line: prompt.line };
    });
    const manifest = { session, transcript: path.resolve(transcriptFile), images: written };
    fs.writeFileSync(path.join(dir, base + '-images.json'), JSON.stringify(manifest, null, 2) + '\n');
    return written;
}

module.exports = { EXT, lastPrompt, imagesOf, extract };
```

5. 改 `scripts/judge.js`。先在 require 區（`:12-23`）加一行：

In `scripts/judge.js`, below `const { ASK } = require('../lib/stages.js');`, add:

```js
const askimages = require('../lib/askimages.js');
```

   在 `OPTIONS`（`:32-44`）的 `supersedes` 那一行下面加 `out`：

In `scripts/judge.js`, inside `OPTIONS`, below `supersedes: { type: 'string' },`, add:

```js
    out: { type: 'string' },
```

   在 `stationUrl`（`:183-189`）之後加 `imagesMode` 與 `images`：

In `scripts/judge.js`, after the closing brace of `function stationUrl`, add:

```js
// ask-4 A3：抽圖那一步印的 `images:` 值由 script 讀 profile 的 judge.images，主對話不自己判斷
// （108:119-123）。session 有 entry 時讀它的專案與機器層，沒有就讀 registry root 與這台機器。
function imagesMode(root, mine) {
    const got = mine ? profile.profileFor(root, mine) : profile.read(root, profile.configDirOf());
    return got.values['judge.images'] || 'ask';
}

// ask-4 A1：`images --session <id> --out <dir>/<n>-<slug>`。從 transcript 抽出使用者貼的圖，
// 每張印兩行：絕對路徑，再 `url: <station 網址>`，讓 fankeel-ask 在每題上方印網址（108:134）；
// 組不出網址（圖在 registry root 外）時印 `url: none`。最後印 `images: <judge.images>`。沒有圖，或這個 session 沒有
// transcript（107:67），什麼都不印。不掛在 `open` 上：`open` 跑時還沒定 `<n>-<slug>`，
// 任務進行中它也會提早結束（:295）。
function images(opts) {
    if (!opts.session || !opts.out) fail('judge.js images --session <id> --out .fankeel/build/ask/<n>-<slug> [--transcript <jsonl>] [--root <dir>]');
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd(), session: opts.session });
    const mine = registry.readSession(root, opts.session);
    const configDir = (mine && mine.configDir) || live.liveConfigDir();
    const file = opts.transcript ? path.resolve(opts.transcript) : require('../lib/detail.js').transcriptOf(configDir, opts.session);
    if (!file || !fs.existsSync(file)) return '';
    const written = askimages.extract(file, opts.out, opts.session);
    if (!written.length) return '';
    const lines = [];
    for (const w of written) lines.push(w.file, 'url: ' + (stationUrl(root, opts.session, configDir, w.file) || 'none'));
    return lines.concat('images: ' + imagesMode(root, mine)).join('\n');
}
```

   在 `main()` 裡，`if (verb === 'open') return open(opts);`（`:375`）下面加一行，並把用法說明（`:376`）最後補上 images 那一行：

In `scripts/judge.js`, in `main()`, replace the lines from `if (verb === 'open') return open(opts);` through `return record(opts);` with:

```js
    if (verb === 'open') return open(opts);
    if (verb === 'images') return images(opts);
    if (verb !== 'record') fail('judge.js record --session <id> --brief <path> (--answer <path|-> | --transcript <jsonl>) --slug <slug> [--model <m>] [--root <dir>] [--project <dir>] [--supersedes <old judgement.md>]\njudge.js answered --session <id> --record <judgement.md> --answers <path|->\njudge.js followup --session <id> --record <judgement.md> --answers <path|->\njudge.js html <judgement.md>\njudge.js open --session <id> [--root <dir>]\njudge.js images --session <id> --out .fankeel/build/ask/<n>-<slug> [--transcript <jsonl>] [--root <dir>]');
    return record(opts);
```

   把最後的 runner（`:380`）換成回空字串時不印：

In `scripts/judge.js`, replace the `if (require.main === module) …` line with:

```js
// `images` 沒有圖時回 ''，而共用介面說那時什麼都不印，連空行也不印。
if (require.main === module) Promise.resolve(main(process.argv.slice(2))).then((out) => { if (out) process.stdout.write(out + '\n'); });
```

6. 再跑一次，這次要全綠；也跑既有的 judge 測試，確認 runner 的改動沒弄壞別的 verb：

```sh
node --test tests/judge-images.test.js tests/judge.test.js tests/judge-station.test.js tests/judge-ask-entry.test.js
```

7. Commit：

```sh
git add lib/askimages.js scripts/judge.js tests/judge-images.test.js
git commit -m "judge: images verb pulls pasted screenshots out of the transcript" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: `record --git-images`、`## Images` 清單、`images --record --git` 補存

**Files:**
- Modify: `lib/askimages.js` — 加 `manifestFor`、`descriptionsOf`、`parseList`、`trackedName`、`copyImage`、`imageLine`、`section`、`repoRootOf`、`backfill`
- Modify: `scripts/judge.js` — `OPTIONS` 加 `git`、`'git-images'`；`record` 加 `imagePlan`、`## Images` 一段與複製；`images` 的 `--record --git` 用法 `imagesBackfill`
- Read: `lib/tracked.js` — `posix(p)`
- Read: `lib/judgepage.js` — `pageOf`，`writePage` 重畫頁面時用它；這一組不改它
- Read: `lib/profile.js` — `judge.images`（Task 1）
- Read: `tests/judge.test.js` — 判決檔名 `<date>-<slug>.md` 與 `-2` 的斷言寫法
- Test: `tests/judge-images.test.js`

**Interfaces:**
- Consumes: `askimages.extract` 寫的 manifest `{ session, transcript, images: [{ k, file, line }] }`（Task 2）；`imagesMode(root, mine)`（Task 2）；`freePath(dir, base)`（`scripts/judge.js:96-100`）
- Produces:
  - `askimages.manifestFor(briefFile: string) → { session: string, images: Array<{ k, file, line }> } | null` — brief 是 `<dir>/<n>-<slug>-brief.md` 時讀 `<dir>/<n>-<slug>-images.json`，只留檔案還在的圖。
  - `askimages.descriptionsOf(brief: string) → Map<number, string>` — brief 裡以 `圖 k：`（或 `圖 k:`，前面可有 `- `、`# `、`**`）開頭那一行的其餘文字，超過 200 字截斷。
  - `askimages.parseList(spec: string) → number[] | null` — `'1,3'` → `[1, 3]`，排序去重；不是正整數的逗號清單回 null。
  - `askimages.copyImage(src: string, recordFile: string, k: number) → string` — record 與補存共用的複製函式，複製到 `<recordFile 去掉 .md>-img-<k>.<src 的副檔名>`，回目的地路徑。
  - `askimages.imageLine({ k, src, tracked, recordFile, desc, session, line }) → string` — 共用介面的那兩種行。
  - `askimages.section(lines: string[]) → string[]` — `['## Images', '', LEAD, '', ...lines, '']`，沒有行時回 `[]`。
  - `askimages.backfill(recordFile: string, ks: number[]) → { tracked: string[], already: number[] } | { error: string }` — 先全部檢查再複製，有任何一張找不到就一張都不複製。
  - `askimages.repoRootOf(file: string) → string | null` — 往上找第一個含 `.git` 的資料夾。
  - CLI：`judge.js record … [--git-images <k,...>]`；`judge.js images --record <judgement.md> --git <k,...> [--project <dir>]`。

**Dispatch:** implementer, sonnet — 計畫裡已經寫好全部程式碼，照抄再加測試。

1. 寫會失敗的測試。把下面這段接在 `tests/judge-images.test.js` 的最後面（沿用檔案前面的 `seed`、`run`、`img`、`ask`、`A`、`PNG`、`JPG`）：

In `tests/judge-images.test.js`, append at the end of the file:

```js
// ---- record --git-images、判決 md 的 ## Images、images --record --git（ask-4 A8-A10、A13）----

// 兩張圖的 ask：先跑 images 寫出圖與 manifest，再寫 brief，brief 用 `圖 k：` 寫每張圖的描述。
function filed(mode) {
    const root = seed([img(PNG, 'image/png'), img(JPG, 'image/jpeg'), { type: 'text', text: 'q' }], mode);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    assert.equal(run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]).code, 0);
    const brief = path.join(ask(root), '1-s-brief.md');
    fs.writeFileSync(brief, '# Which dialog?\n\n圖 1：錯誤對話框，寫著 ENOENT\n- 圖 2：設定頁的 Save 鈕\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return { root, brief };
}

function record(root, brief, extra) {
    return run(root, ['record', '--session', A, '--brief', brief, '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', ...(extra || [])]);
}

const judged = (root) => path.join(root, 'docs', 'judgements');
const mdOf = (root, re) => fs.readdirSync(judged(root)).find((f) => (re || /-ramp\.md$/).test(f));
const LOCAL1 = '[圖 1](../../.fankeel/build/ask/1-s-img-1.png) — 錯誤對話框，寫著 ENOENT — ' + A + ':2';

test('record --git-images 2 copies image 2 beside the judgement and lists both between Question and Answer', () => {
    const { root, brief } = filed(null);
    const out = record(root, brief, ['--git-images', '2']);
    assert.equal(out.code, 0, out.out);
    const md = mdOf(root);
    const stem = md.replace(/\.md$/, '');
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-2.jpg')), JPG);
    assert.equal(fs.existsSync(path.join(judged(root), stem + '-img-1.png')), false);
    assert.ok(out.out.split('\n').includes('tracked: docs/judgements/' + stem + '-img-2.jpg'), out.out);
    const text = fs.readFileSync(path.join(judged(root), md), 'utf8');
    const q = text.indexOf('## Question');
    const i = text.indexOf('## Images');
    const a = text.indexOf('## Answer');
    assert.ok(q >= 0 && q < i && i < a, 'Images sits between Question and Answer');
    const lines = text.split('\n');
    assert.ok(lines.includes(LOCAL1), text);
    assert.ok(lines.includes('![圖 2](' + stem + '-img-2.jpg) — 設定頁的 Save 鈕 — ' + A + ':2'), text);
    assert.ok(text.includes('# Which dialog?\n\n圖 1：錯誤對話框'), 'the brief is copied as it was');
    assert.doesNotMatch(text, /data:image/);
});

test('judge.images ask with no --git-images puts no image in git', () => {
    const { root, brief } = filed(null);
    const out = record(root, brief);
    assert.equal(out.code, 0, out.out);
    assert.equal(fs.readdirSync(judged(root)).some((f) => f.includes('-img-')), false);
    assert.doesNotMatch(out.out, /^tracked: /m);
    const lines = fs.readFileSync(path.join(judged(root), mdOf(root)), 'utf8').split('\n');
    assert.ok(lines.includes(LOCAL1));
    assert.ok(lines.some((l) => l.startsWith('[圖 2](../../.fankeel/build/ask/1-s-img-2.jpg) — ')));
});

test('judge.images git copies every image, under the name freePath gave the judgement', () => {
    const { root, brief } = filed('git');
    assert.equal(record(root, brief).code, 0);
    const out = record(root, brief);
    assert.equal(out.code, 0, out.out);
    const stem = mdOf(root, /-ramp-2\.md$/).replace(/\.md$/, '');
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-1.png')), PNG);
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-2.jpg')), JPG);
    assert.deepEqual(out.out.split('\n').filter((l) => l.startsWith('tracked: ')),
        ['tracked: docs/judgements/' + stem + '-img-1.png', 'tracked: docs/judgements/' + stem + '-img-2.jpg']);
});

test('judge.images local copies none, even with --git-images, and says how to add them later', () => {
    const { root, brief } = filed('local');
    const out = record(root, brief, ['--git-images', '1']);
    assert.equal(out.code, 0, out.out);
    assert.equal(fs.readdirSync(judged(root)).some((f) => f.includes('-img-')), false);
    assert.match(out.out, /^images: local — --git-images ignored/m);
});

test('--git-images naming an image the brief does not have files nothing', () => {
    const { root, brief } = filed(null);
    const out = record(root, brief, ['--git-images', '3']);
    assert.equal(out.code, 1);
    assert.match(out.out, /no image 3/);
    assert.equal(fs.existsSync(judged(root)) && fs.readdirSync(judged(root)).some((f) => f.endsWith('.md')), false);
});

test('a brief with no images beside it gets no ## Images section', () => {
    const { root } = filed(null);
    const plain = path.join(root, 'plain-brief.md');
    fs.writeFileSync(plain, '# Which ramp?\n');
    const out = record(root, plain);
    assert.equal(out.code, 0, out.out);
    assert.doesNotMatch(fs.readFileSync(path.join(judged(root), mdOf(root)), 'utf8'), /## Images/);
});

test('images --record --git 1 adds a local image to git later, rewrites its line and redraws the page', () => {
    const { root, brief } = filed(null);
    assert.equal(record(root, brief).code, 0);
    const md = path.join(judged(root), mdOf(root));
    const stem = path.basename(md, '.md');
    const out = run(root, ['images', '--record', md, '--git', '1', '--project', root]);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-1.png')), PNG);
    assert.ok(out.out.split('\n').includes('tracked: docs/judgements/' + stem + '-img-1.png'), out.out);
    const lines = fs.readFileSync(md, 'utf8').split('\n');
    assert.ok(lines.includes('![圖 1](' + stem + '-img-1.png) — 錯誤對話框，寫著 ENOENT — ' + A + ':2'));
    assert.ok(lines.some((l) => l.startsWith('[圖 2](../../.fankeel/build/ask/1-s-img-2.jpg) — ')), 'image 2 stays local');
    assert.ok(fs.readFileSync(md.replace(/\.md$/, '.html'), 'utf8').includes(stem + '-img-1.png'));
    const again = run(root, ['images', '--record', md, '--git', '1', '--project', root]);
    assert.equal(again.code, 0, again.out);
    assert.match(again.out, /^already: 圖 1/m);
});

test('images --record --git with an image that is gone copies nothing', () => {
    const { root, brief } = filed(null);
    assert.equal(record(root, brief).code, 0);
    const md = path.join(judged(root), mdOf(root));
    fs.rmSync(path.join(ask(root), '1-s-img-2.jpg'));
    const out = run(root, ['images', '--record', md, '--git', '1,2', '--project', root]);
    assert.equal(out.code, 1);
    assert.match(out.out, /圖 2 is gone/);
    assert.equal(fs.readdirSync(judged(root)).some((f) => f.includes('-img-')), false);
});

test('parseList and descriptionsOf read what the brief and the flag say', () => {
    assert.deepEqual(askimages.parseList('3,1,3'), [1, 3]);
    assert.equal(askimages.parseList('1,x'), null);
    assert.equal(askimages.parseList(''), null);
    const d = askimages.descriptionsOf('# t\n\n圖 1：錯誤對話框\n- **圖 2**: 設定頁\n圖 3（不是描述）\n');
    assert.deepEqual([...d], [[1, '錯誤對話框'], [2, '設定頁']]);
});
```

2. 跑一次，確認它失敗：新測試在 `'--git-images'` 與 `## Images` 那幾行紅，`askimages.parseList` 不是函式。

```sh
node --test tests/judge-images.test.js
```

3. 在 `lib/askimages.js` 補上 record 與補存共用的函式。把檔案最後的 `module.exports = { EXT, lastPrompt, imagesOf, extract };` 那一行換成下面這段：

In `lib/askimages.js`, replace the `module.exports` line at the end with:

```js
// ---- record 與 `images --record` 共用（ask-4 A8-A10、A13）----

const NO_DESC = '（brief 沒有寫這張圖的描述）';
const LEAD = '`![圖 k]` 那幾張跟判決一起進 git；`[圖 k]` 那幾張只存這台電腦，換一台電腦只剩描述。';
const DESC = /^\s*(?:[-*]\s+|#+\s*)?(?:\*\*)?圖\s*(\d+)(?:\*\*)?\s*[：:]\s*(.+?)\s*$/;
const LOCAL = /^\[圖 (\d+)\]\(([^)\s]+)\)(.*)$/;
const TRACKED = /^!\[圖 (\d+)\]\(([^)\s]+)\)/;

// brief 是 `<dir>/<n>-<slug>-brief.md`（skills/fankeel-ask/SKILL.md:49）時，旁邊
// `<n>-<slug>-images.json` 就是 extract 寫的 manifest；只留檔案還在的圖。
function manifestFor(briefFile) {
    const m = /^(.*)-brief\.md$/.exec(path.resolve(briefFile));
    if (!m) return null;
    let data;
    try { data = JSON.parse(fs.readFileSync(m[1] + '-images.json', 'utf8')); } catch { return null; }
    const images = Array.isArray(data && data.images)
        ? data.images.filter((i) => i && Number.isInteger(i.k) && typeof i.file === 'string' && fs.existsSync(i.file))
        : [];
    return images.length ? { session: String(data.session || ''), images } : null;
}

// brief 為每張圖寫的描述：以 `圖 k：` 開頭的那一行（107:141）。同一張圖只取第一行。
function descriptionsOf(brief) {
    const out = new Map();
    for (const line of String(brief).split(/\r?\n/)) {
        const m = DESC.exec(line);
        if (!m || out.has(Number(m[1]))) continue;
        out.set(Number(m[1]), m[2].length > 200 ? m[2].slice(0, 199) + '…' : m[2]);
    }
    return out;
}

// `--git-images 1,3` 與 `--git 1,3`：正整數的逗號清單，排序去重；其他寫法回 null。
function parseList(spec) {
    const parts = String(spec === undefined || spec === null ? '' : spec).split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length || parts.some((p) => !/^[1-9]\d*$/.test(p))) return null;
    return [...new Set(parts.map(Number))].sort((a, b) => a - b);
}

// 進 git 的圖平鋪在判決旁，名字跟著 freePath 實際寫出的判決檔名，可能帶 -2（108:163）。
function trackedName(recordFile, k, ext) {
    return path.basename(recordFile).replace(/\.md$/, '') + '-img-' + k + '.' + ext;
}

// record 與 `images --record --git` 共用的複製函式（108:161）。
function copyImage(src, recordFile, k) {
    const dest = path.join(path.dirname(recordFile), trackedName(recordFile, k, path.extname(src).slice(1).toLowerCase()));
    fs.copyFileSync(src, dest);
    return dest;
}

// 判決 md 的一行：進 git 的 `![圖 k](<判決檔名>-img-<k>.<ext>)`，只存本機的
// `[圖 k](<相對於判決資料夾的路徑>)`，後面接描述與來源位置（108:174、107:126）。
function imageLine({ k, src, tracked, recordFile, desc, session, line }) {
    const target = tracked
        ? trackedName(recordFile, k, path.extname(src).slice(1).toLowerCase())
        : path.relative(path.dirname(recordFile), src).split(path.sep).join('/');
    return (tracked ? '!' : '') + '[圖 ' + k + '](' + target + ') — ' + desc + ' — ' + session + ':' + line;
}

// `## Question` 之後、`## Answer` 之前那一段；沒有圖就沒有這一段。
function section(lines) {
    return lines.length ? ['## Images', '', LEAD, '', ...lines, ''] : [];
}

function repoRootOf(file) {
    for (let dir = path.dirname(path.resolve(file)); ; dir = path.dirname(dir)) {
        if (fs.existsSync(path.join(dir, '.git'))) return dir;
        if (path.dirname(dir) === dir) return null;
    }
}

const numberOf = (l) => {
    const m = LOCAL.exec(l) || TRACKED.exec(l);
    return m ? Number(m[1]) : null;
};

// `images --record <判決.md> --git <k,...>`：把只存本機的圖補進 git。先全部檢查，
// 有一張找不到就一張都不複製；已經進 git 的列在 already，不重複複製。
function backfill(recordFile, ks) {
    const text = fs.readFileSync(recordFile, 'utf8');
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text.split(/\r?\n/);
    const start = lines.indexOf('## Images');
    if (start < 0) return { error: 'no ## Images section in ' + recordFile + '.' };
    const after = lines.slice(start + 1).findIndex((l) => /^## /.test(l));
    const end = after < 0 ? lines.length : start + 1 + after;
    const todo = [];
    const already = [];
    const problems = [];
    for (const k of ks) {
        let at = -1;
        for (let i = start + 1; i < end; i++) if (numberOf(lines[i]) === k) { at = i; break; }
        if (at < 0) { problems.push('圖 ' + k + ' is not in ## Images'); continue; }
        if (TRACKED.test(lines[at])) { already.push(k); continue; }
        const m = LOCAL.exec(lines[at]);
        const src = path.resolve(path.dirname(recordFile), m[2]);
        if (!fs.existsSync(src)) { problems.push('圖 ' + k + ' is gone from ' + src); continue; }
        todo.push({ at, k, src, rest: m[3] });
    }
    if (problems.length) return { error: problems.join('; ') + '.' };
    const tracked = todo.map((t) => {
        const dest = copyImage(t.src, recordFile, t.k);
        lines[t.at] = '![圖 ' + t.k + '](' + path.basename(dest) + ')' + t.rest;
        return dest;
    });
    if (tracked.length) fs.writeFileSync(recordFile, lines.join(eol));
    return { tracked, already };
}

module.exports = {
    EXT, NO_DESC, lastPrompt, imagesOf, extract,
    manifestFor, descriptionsOf, parseList, trackedName, copyImage, imageLine, section, repoRootOf, backfill,
};
```

4. 改 `scripts/judge.js`。`OPTIONS` 在 Task 2 加的 `out` 下面再加兩個旗標：

In `scripts/judge.js`, inside `OPTIONS`, below `out: { type: 'string' },`, add:

```js
    git: { type: 'string' },
    'git-images': { type: 'string' },
```

   在 Task 2 加的 `function images(opts)` 之前加 `imagePlan` 與 `imagesBackfill`：

In `scripts/judge.js`, directly above `function images(opts)`, add:

```js
// ask-4 A9、A10：brief 旁有 manifest 時，決定哪幾張進 git，並寫出 `## Images` 那一段。
// git 全部複製，local 一張都不複製，ask 只複製 --git-images 點名的（108:163）。
// 檢查都在寫判決之前，失敗時什麼都沒寫。
function imagePlan(root, mine, opts, file, brief) {
    const manifest = askimages.manifestFor(opts.brief);
    if (!manifest) {
        if (opts['git-images']) fail('--git-images: no images beside ' + opts.brief + ' (judge.js images writes <n>-<slug>-images.json there). Nothing was filed.');
        return { section: [], copies: [], notes: [] };
    }
    const mode = imagesMode(root, mine);
    const all = manifest.images.map((i) => i.k);
    const notes = [];
    let wanted = [];
    if (mode === 'git') wanted = all;
    else if (opts['git-images']) {
        const ks = askimages.parseList(opts['git-images']);
        if (!ks) fail('--git-images is a comma list of image numbers, such as 1,3. Nothing was filed.');
        const unknown = ks.filter((k) => !all.includes(k));
        if (unknown.length) fail('--git-images: no image ' + unknown.join(', ') + '; this brief has ' + all.join(', ') + '. Nothing was filed.');
        if (mode === 'local') notes.push('images: local — --git-images ignored; judge.js images --record <judgement.md> --git <k,...> adds them later');
        else wanted = ks;
    }
    const desc = askimages.descriptionsOf(brief);
    const lines = manifest.images.map((i) => askimages.imageLine({
        k: i.k, src: i.file, tracked: wanted.includes(i.k), recordFile: file,
        desc: desc.get(i.k) || askimages.NO_DESC, session: manifest.session || opts.session, line: i.line,
    }));
    return { section: askimages.section(lines), copies: manifest.images.filter((i) => wanted.includes(i.k)), notes };
}

// ask-4 A8：`images --record <判決.md> --git <k,...>`，離開時只存本機的圖事後補進 git。
// 主對話在受控階段自己 cp 會被 hooks/guard.js:265 擋，所以由這裡複製、補圖片行、重畫頁面。
function imagesBackfill(opts) {
    if (!opts.git) fail('judge.js images --record <judgement.md> --git <k,...>: name the images to add to git, such as --git 1,3.');
    const file = path.resolve(opts.record);
    if (!fs.existsSync(file)) fail('images: no record at ' + file);
    const ks = askimages.parseList(opts.git);
    if (!ks) fail('--git is a comma list of image numbers, such as 1,3.');
    const done = askimages.backfill(file, ks);
    if (done.error) fail('images: ' + done.error + ' Nothing was copied.');
    const base = opts.project ? path.resolve(opts.project) : (askimages.repoRootOf(file) || path.dirname(file));
    const lines = done.tracked.map((t) => 'tracked: ' + posix(path.relative(base, t)))
        .concat(done.already.map((k) => 'already: 圖 ' + k + ' is in git'));
    if (!done.tracked.length) return lines.join('\n');
    return writePage(file).then((out) => lines.concat('html: ' + out).join('\n'));
}
```

   `images(opts)` 的第一行之前加補存的分流：

In `scripts/judge.js`, in `function images(opts)`, insert as its first line:

```js
    if (opts.record) return imagesBackfill(opts);
```

   在 `record()` 裡，`const file = freePath(dir, judged.slice(0, 10) + '-' + opts.slug);`（`:232`）下一行加：

In `scripts/judge.js`, in `record()`, directly below the `const file = freePath(...)` line, add:

```js
    const pics = imagePlan(root, mine, opts, file, brief);
```

   把 body 裡 brief 到 `## Answer` 那幾行（`:249-251`）換成：

In `scripts/judge.js`, in `record()`'s `body` array, replace `brief.trimEnd(),` `'',` `'## Answer',` with:

```js
        brief.trimEnd(),
        '',
        ...pics.section,
        '## Answer',
```

   在 `fs.writeFileSync(file, body);`（`:256`）下一行加複製：

In `scripts/judge.js`, in `record()`, directly below `fs.writeFileSync(file, body);`, add:

```js
    const tracked = pics.copies.map((i) => askimages.copyImage(i.file, file, i.k));
```

   把 `lines` 開頭的 `'fankeel — judgement filed: ' + file,`（`:265`）換成下面三行，讓 `tracked:` 緊接在 filed 那一行之後：

In `scripts/judge.js`, in `record()`'s `warned.concat(` call, replace `'fankeel — judgement filed: ' + file,` with:

```js
        'fankeel — judgement filed: ' + file,
        pics.notes,
        tracked.map((t) => 'tracked: ' + posix(path.relative(projectRoot, t))),
```

   最後把用法說明的 images 那一段補上補存的形式與 `record` 的新旗標。用法字串是 Task 2 寫的那一行，換成：

In `scripts/judge.js`, in `main()`, replace the `if (verb !== 'record') fail(...)` line with:

```js
    if (verb !== 'record') fail('judge.js record --session <id> --brief <path> (--answer <path|-> | --transcript <jsonl>) --slug <slug> [--model <m>] [--root <dir>] [--project <dir>] [--supersedes <old judgement.md>] [--git-images <k,...>]\njudge.js answered --session <id> --record <judgement.md> --answers <path|->\njudge.js followup --session <id> --record <judgement.md> --answers <path|->\njudge.js html <judgement.md>\njudge.js open --session <id> [--root <dir>]\njudge.js images --session <id> --out .fankeel/build/ask/<n>-<slug> [--transcript <jsonl>] [--root <dir>]\njudge.js images --record <judgement.md> --git <k,...> [--project <dir>]');
```

5. 再跑一次，這次要全綠；也跑既有的 judge 測試，確認沒有圖的 record 照舊：

```sh
node --test tests/judge-images.test.js tests/judge.test.js tests/judge-station.test.js tests/judge-reply.test.js tests/judge-page.test.js tests/judge-followup.test.js
```

6. Commit：

```sh
git add lib/askimages.js scripts/judge.js tests/judge-images.test.js
git commit -m "judge: record --git-images, the ## Images list, and images --record --git" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| 第 0 步（build 第一件事）：先實測使用者訊息在 controller 跑第一個指令時，是否已經寫進 transcript。 | Task 1 |
| 測不過，或那個 session 沒有 transcript，就退回只寫文字描述，加上 session 與訊息位置，也不問存放的那一題。 | Task 1（結果記成 `task.js note`，不停 build）、Task 2（`images` 沒有 transcript 或沒有圖時什麼都不印、結束碼 0，測試 `no transcript for this session`）；skill 看到空輸出只寫文字描述是 A2 組 |
| `lib/profile.js:43` 的 `judge.model` 旁邊加 `judge.images` 鍵，值是 `ask`、`local`、`git`，預設 `ask` | Task 1 |
| `scripts/judge.js` 加 `images` verb，有兩種用法：抽圖、事後補進 git | Task 2（抽圖）、Task 3（`images --record --git`） |
| 抽圖的程式放在新的 `lib/askimages.js`；transcript 用 `lib/detail.js:842` 的 `transcriptOf` 讀。 | Task 2 |
| `record --git-images <k,...>`：沒給這個旗標時一張都不進 git；profile 是 `git` 時 `record` 自己全部複製 | Task 3 |
| 判決 md 的圖片清單：放在 `## Question` 之後、`## Answer` 之前，不放在 brief 第一行 | Task 3（md 的清單與連結）；「HTML 頁不把圖內嵌成 data URI」由 A2 的 `inline()` 負責，Task 3 的測試斷言 md 裡沒有 `data:image` |
| `lib/judgepage.js` 的 `inline()`：只有檔名、不含斜線的 `![..](..)` 畫成 `<img>`。`lib/gatepage.js:58` 的 `judged` 放行 | A2 組（`2026-11-24-todo-patrol-5-a2-ask-pages.md`） |
| `skills/fankeel-ask/SKILL.md` 第 1 步：照 profile 決定問不問 | A2 組 |
| brief 的寫法：每張圖寫一段文字描述，包含畫面是什麼、和問題有關的字照抄、使用者指的是哪裡；Paths to read 列出圖檔，讓 reader 打開來比對 | A2 組；Task 3 的 `descriptionsOf` 讀它寫的 `圖 k：` 那一行 |
| `.fankeel/build/ask/` 如果日後被清理流程清掉，圖要改存到另一個 git 忽略的資料夾；這是判決寫明的翻案條件，build 要記在 skill 裡 | A2 組（寫進 skill） |
| 驗收：新的 `tests/judge-images.test.js` 用一份 fixture transcript，內含使用者的 png、一張 tool_result 圖片和一張 isMeta 圖片，斷言只寫出 `1-s-img-1.png` | Task 2（fixture 與三種 profile 值）、Task 3（`--record --git` 補存）；ask-4 A1 到 A14 的逐條對照在 verify |
