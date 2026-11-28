'use strict';

// One profile per project, committed beside docs.json, and one per machine
// under the config dir. Values merge per key — a project that sets only
// `land.push` still gets the machine's `guard`. Built-in defaults are the
// third layer, and `sources` says which layer each value came from.

const fs = require('node:fs');
const path = require('node:path');
const { git } = require('./blame.js');
const registryLib = require('./registry.js');
const agentfile = require('./agentfile.js');
const { posix } = require('./tracked.js');
const preanswerRules = require('./preanswer-rules.js');
const branchgap = require('./branchgap.js');

const PROJECT_FILE = ['.fankeel', 'profile.json'];
const MACHINE_FILE = ['fankeel', 'profile.json'];

// Every key, its allowed values, and the built-in default (null: ask).
const KEYS = {
    'land.integration': { values: ['merge', 'pr', 'keep'], builtin: null, desc: '收尾時怎麼整合：merge、pr 或 keep' },
    'land.push': { values: ['true', 'false'], builtin: null, desc: '收尾時要不要 push' },
    'land.archivePlan': { values: ['true', 'false', 'cited'], builtin: null, desc: '計畫落地後的處置：true 直接封存，false 收尾時先問再封存，cited 依誰還引用它刪或封存；預設未設（先問）' },
    // docs/99-archive/2026-11-16-branch-gap-design.md §2: how long a branch
    // may stay off its base, and the theme lines declared on purpose with the
    // day each comes back. Free text like `phone.hold`, so `values` is empty;
    // `parseBranchLimit` and `parseBranchTheme` are the checks, and every
    // reader (lib/branchgap.js `over`) parses the stored string with them.
    'branch.limit': { values: [], builtin: '3d,100', free: '`<天>d,<筆>`，例如 `3d,100`，先到先算', desc: '不在基底分支上的工作線，離開幾天或領先幾筆就算太久：land 時超過且有沒推的 commit 就問要不要推所有遠端；branch.theme 宣告過的主題線改看到期日' },
    'branch.theme': { values: [], builtin: null, free: '逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`', desc: '刻意開的主題線，與預計回基底分支的日子：起跑在這些分支上不問切回，land 只在過了到期日才問推送' },
    'class.default': { values: ['spike', 'bounded', 'architectural'], builtin: null, desc: '起任務沒指定類別時的預設（spike／bounded／architectural）' },
    guard: { values: ['ask', 'deny', 'off'], builtin: 'ask', desc: '別的 session 佔了檔案時：ask 問、deny 擋、off 只警告' },
    'dispatch.floor': { values: ['sonnet', 'opus', 'fable', 'haiku'], builtin: 'sonnet', desc: '派給實作者與 reader 的最低模型；architectural 類的任務自動抬到至少 `opus`、effort `high`' },
    // A slider in the station's wizard (`slider`), so `values` is empty and `parseInflight` is the check:
    // a whole number 1-20 or `unlimited` (20 is a decision; the key guards API spend, context and checkout collisions, not CPU).
    'dispatch.inflight': { values: [], slider: true, builtin: 8, free: '1 到 20 的整數，或 `unlimited`（平台上限減一，預設 19）', desc: '同一回應最多同時派幾個 Agent，超過就先問；擋的是 API 用量、主對話 context 與共用 checkout 的檔案衝突，不是 CPU' },
    // docs/99-archive/2026-11-16-dispatch-workflow-design.md §1: on, the
    // survey, verify and audit stage agents and the judge write their reader
    // fan-out as one Workflow script (scripts/fanout.js) for the main session
    // to run, batched by dispatch.inflight; off, every brief is as before.
    'dispatch.workflow': { values: ['true', 'false'], builtin: 'false', desc: '打開時，survey、verify、audit 的站 agent 與判官把 reader 扇出寫成一支 Workflow script 交主對話跑，同時數照 dispatch.inflight 分批；design 第一張之後的 mockup 由主對話自己寫、自己開；false 照舊用 Agent 一次派' },
    'judge.model': { values: ['sonnet', 'opus', 'fable', 'haiku'], builtin: 'fable', desc: '判官（/fankeel-ask）用哪個模型' },
    // 判決 108（docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108-117）：
    // /fankeel-ask 帶截圖時圖要不要進 git。ask 是明寫的值又是預設，前例是 guard；
    // scripts/judge.js 的 images 與 record 讀它，主對話不自己判斷。
    'judge.images': { values: ['ask', 'local', 'git'], builtin: 'ask', desc: '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）' },
    'design.mockup': { values: ['false', 'auto', 'sonnet', 'opus', 'fable'], builtin: false, desc: '有前端的專案，design 站先做頁面時用哪個模型；auto 一樣先問關卡 A，答完不再多問、畫完開頁面；false 不問也不畫' },
    'design.skill': { values: ['taste-skill:taste-skill', 'taste-skill:soft-skill', 'taste-skill:minimalist-skill', 'frontend-design:frontend-design', 'ui-ux-pro-max:ui-ux-pro-max', 'impeccable:impeccable'], builtin: null, desc: 'mockup 另外載入哪些 design skill，可多選（逗號分隔）；fankeel 指南一律載入' },
    'design.phone': { values: ['true', 'false'], builtin: null, desc: '只決定 design 關卡 A 題 2（手機版）哪一項當建議項：true 時「加畫手機版」，false 或未設時「只畫桌面」；手機題每件前端工作照樣問' },
    'station.hide': { values: ['true', 'false'], builtin: 'false', desc: '這個專案要不要從監控站隱藏' },
    // `values` is the few a station button offers; `parseGateStation` below
    // accepts any whole number of seconds in range, the way `stage.agents`
    // accepts any list.
    'gate.station': { values: ['off', '60', '120', '300'], builtin: 'off', desc: 'gate 發出後，等監控站作答幾秒；off 不等，逾時照常在 terminal 問' },
    'phone.hold': { values: [], builtin: '1800', free: '1 到 1800 的秒數', desc: '手機接上 session 時，每回合結束後 Stop hook 等手機下一句最多幾秒；逾時把 session 交還電腦' },
    // docs/90-agent/plans/2026-11-28-gate-report-design.md §1: the stages
    // whose controller prints only await.js's `gate page:` and `phone:` lines,
    // or its one station-down line; a stage off the list also prints the
    // report's text. A list like `stage.agents`, so `values` is empty and
    // `parseStationLink` is the check; off the wizard, which has no list
    // field. The builtin is all seven: audit has a gate page too.
    'station.link': { values: [], builtin: 'survey,design,plan,build,verify,audit,land', free: '`false`，或逗號分隔的站名清單', desc: '哪幾站的主控只印 station gate 頁連結（gate page:、phone:），station 沒開時只印一行啟動提示，不印交接路徑與報告全文；不在清單上的站另把報告全文印在 gate 上方' },
    // docs/90-agent/plans/2026-10-21-station-remote-design.md §1: whether the
    // station puts itself on this machine's tailnet through `tailscale serve`.
    // Read from the machine profile only (scripts/station.js), so `values` is
    // empty — the 手機遠端 card is its switch — and `parseFlag` is the check.
    'station.remote': { values: [], builtin: 'false', free: '`true` 或 `false`', desc: '監控站要不要經這台機器的 Tailscale（tailscale serve）讓手機連進來；只讀機器層 profile，預設關，關著時只有 127.0.0.1 連得到；這是進階功能，從 CLI 設成 true 要帶 `--confirm`' },
    // docs/90-agent/plans/2026-11-04-token-composition-design.md §7: the name
    // 花費's 總覽 shows for each account, keyed by lib/quota.js resetKey's
    // '<weekday> HH:MM'. Read from the machine profile only, like
    // station.remote, and the page writes it with scope=machine; free text,
    // checked by `parseAccountNames`.
    // station-accounts also keys it by an account uuid's first eight characters.
    'station.accounts': { values: [], builtin: null, free: '分號分隔的 `<星期> HH:MM=名稱` 或 `<帳號 uuid 前 8 碼>=名稱`，如 `4 12:00=工作;1e4feb89=研究室`', desc: '監控站每個帳號顯示的名稱：花費頁以帳號的 7d 重置時間為鍵，現在頁的帳號標記以帳號 uuid 前 8 碼為鍵（手機只顯示「帳號 N」）；只讀機器層 profile，頁面也寫在機器層' },
    // docs/90-agent/plans/2026-11-06-station-accounts.md: the config dirs the
    // station reads beside its own — one Claude account signs in per config
    // dir. Machine profile only (lib/station.js gather reads it there); free
    // text, checked by `parseConfigDirs`.
    'station.configDirs': { values: [], builtin: null, free: '分號分隔的絕對路徑，例如另一個帳號的 CLAUDE_CONFIG_DIR', desc: '監控站除了自己的 Claude 設定目錄，另外掃描哪些設定目錄裡的 session；只讀機器層 profile' },
    // docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3: where
    // lib/localdir.js keeps what belongs to this machine and no project.
    // Machine profile only, like ui.lang; free text, checked by parseLocalDir.
    'local.dir': { values: [], builtin: null, free: '一個絕對路徑，例如 D:/fankeel-local', desc: 'fankeel 放只屬於這台機器的資料（例如背景瀏覽器紀錄）的資料夾；不設時是 Claude 設定目錄下的 fankeel/；只讀機器層 profile' },
    // Acts only past lib/context.js AWAY (200k): hint puts a /compact line in the
    // gate's message, ask adds a question whose "leaving" answer lets the work go on
    // until a question is held, then compacts at that turn's end.
    'gate.away': { values: ['off', 'hint', 'ask'], builtin: 'hint', desc: 'context 超過 200k 時，gate 對要離開的人怎麼辦：off 不管、hint 提示先 /compact、ask 多問一題，答要離開就繼續做到下一個要你決定的地方，在那裡先壓縮再停；答「要離開，後面的站自己過」就把路線上每一站都預答（同 task.js away），硬停在人不在時被拒絕並排隊' },
    // Tokens of context at which hooks/compact.ts compacts, as strings like the
    // other enums; `off` never does.
    'compact.at': { values: ['350000', '450000', '600000', '1000000', 'off'], builtin: '350000', desc: '主對話累積多少 token 就自動壓縮；off 不壓縮。只對跑 fankeel 任務的 session 生效' },
    // `values` here is only the three fixed forms a station <select> lists —
    // `false`, `true`, `all`. The fourth form, a comma-separated stage list,
    // is validated and normalized by `parseStageAgents` below rather than by
    // this array, because it is not a small enumerable set.
    'stage.agents': { values: ['false', 'true', 'all'], builtin: 'false', desc: '哪幾站交給站 agent 在乾淨 context 裡跑，主控只轉路徑' },
    // model-7: the model the controller passes when it dispatches one
    // stage's fankeel-brain (lib/stages.js brainModel). Unset, survey,
    // design and plan pass opus and the others none, as before. Free text
    // checked by parseStageModel, so the wizard leaves them out; the names
    // are dispatch.floor's. The seven stages are FULL_ROUTE's, typed here
    // because lib/stages.js requires this file at its top level.
    ...Object.fromEntries(['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'].map((s) => ['stage.model.' + s, {
        values: [], builtin: null, free: '`sonnet`、`opus`、`fable` 或 `haiku`',
        desc: s + ' 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話',
    }])),
    // Free text like `prompt.*`, but one token: an ollama model name, which
    // `scripts/security-local.js` sends verify's security lens to first.
    // `values` is empty for the same reason; `parseModelName` below is the check.
    'security.local': { values: [], builtin: null, free: '一個 ollama 模型名稱', desc: 'verify 的 security lens 先交給哪個本地 ollama 模型篩候選；沒設照原流程' },
    // Free text, one line each: the user's own sentence, appended last to the
    // rules of every stage (`prompt.all`) or of one (`prompt.<stage>`). `values`
    // is empty because nothing enumerates a sentence; `parsePrompt` below is the
    // check. Not in the station's wizard — `WIZARD_KEYS` — which has no
    // free-text field; `task.js profile set` is where they are set.
    'prompt.all': { values: [], builtin: null, desc: '每個 stage 的規則最後附上的一句自訂 prompt，每輪注入' },
    'prompt.survey': { values: [], builtin: null, desc: 'survey 站的規則最後附上的一句自訂 prompt' },
    'prompt.design': { values: [], builtin: null, desc: 'design 站的規則最後附上的一句自訂 prompt' },
    'prompt.plan': { values: [], builtin: null, desc: 'plan 站的規則最後附上的一句自訂 prompt' },
    'prompt.build': { values: [], builtin: null, desc: 'build 站的規則最後附上的一句自訂 prompt' },
    'prompt.verify': { values: [], builtin: null, desc: 'verify 站的規則最後附上的一句自訂 prompt' },
    'prompt.audit': { values: [], builtin: null, desc: 'audit 站的規則最後附上的一句自訂 prompt' },
    'prompt.land': { values: [], builtin: null, desc: 'land 站的規則最後附上的一句自訂 prompt' },
    // TODO 〔stage〕: the language a stage agent writes its report and gate in.
    // Free text like `prompt.*`, one line, checked by `parsePrompt`; unset, the
    // brief says nothing and the agent writes the brief's English. Named
    // `language` until 2026-10-22: `read` still takes that name from a file
    // with no `model.lang`, and `parseValue` refuses it by name.
    'model.lang': { values: [], builtin: null, free: '一種語言的名稱，例如 繁體中文', desc: '站 agent 寫報告與 gate 用的語言；不設就照 brief 的英文（舊名 language）' },
    // The station page's, the Pane's and the band's words. The station's globe
    // menu writes it to the machine profile, and only the machine profile is
    // read: the page from `profiles.machine`, hooks/pane-lang.ts from
    // <configDir>/fankeel/profile.json. Unset, the page follows the browser
    // and the mod speaks Chinese, as before the key existed.
    'ui.lang': { values: ['zh', 'en'], builtin: null, desc: '監控站頁、面板與 band 的介面語言：zh 中文、en 英文；只讀機器層，在監控站偏好的「介面語言」選；不設時站頁照瀏覽器、面板照中文' },
    // The Desktop sidebar Pane's words only; hooks/pane-lang.ts reads it from
    // the machine file before ui.lang, and `both` is 「中文(English)」.
    'pane.lang': { values: ['zh', 'en', 'both'], builtin: null, desc: '桌面側欄面板的介面語言：zh 中文、en 英文、both 雙語（中文(English)）；只讀機器層；不設時照 ui.lang' },
    worktree: { values: ['true', 'false', 'bounded', 'architectural'], builtin: 'false', desc: '起任務時開自己的 git worktree（.fankeel/worktrees/<id 前 8 碼>，分支 fk/<id 前 8 碼>；session 已在 `.claude/worktrees/*` 的檢出裡就不開）：true 一律開，bounded 對 bounded 以上，architectural 只對 architectural' },
    // docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: past this many
    // idle worktrees orient and land say so. Free text like `branch.limit`,
    // so `values` is empty and `parseWorktreeLimit` is the check.
    'worktree.limit': { values: [], builtin: 10, free: '大於等於 1 的整數，例如 `10`', desc: '閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立' },
    // docs/90-agent/plans/2026-09-30-init-design.md §3: set by fankeel-init's
    // second skip gate; `task.js start` prints no `onboard:` line while true.
    'init.skip': { values: ['true', 'false'], builtin: 'false', desc: '跳過首次使用的 init 整理；true 時 task.js start 不再印 onboard: 行' },
    // §2c: what a `git commit` carrying a word from .fankeel/sensitive.txt gets.
    'sensitive.mode': { values: ['warn', 'block'], builtin: 'warn', desc: 'commit 帶到 .fankeel/sensitive.txt 的詞時：warn 只提醒、block 擋下' },
    'sensitive.review': { values: ['true', 'false'], builtin: 'false', desc: 'reviewer 審查時要不要多跑 ## Sensitive lens，確認敏感資料沒寫進去' },
    // verify.blast: scripts/lenses.js's threshold — how many files must
    // require or import a changed file before verify lists them as callers in
    // the adversary's brief. 10 because the 2026-11-02 count in this repo ran
    // lib/ledger.js 8, lib/stages.js 36, lib/docs.js 42, lib/profile.js 72:
    // a cohesive module's own callers stay under it, a hub is far over.
    // Free text like `phone.hold`, so `values` is empty; `parseBlast` is the check.
    'verify.blast': { values: [], builtin: '10', free: '`off`，或 1 到 1000 的整數', desc: 'verify 派對手審查員前，改到的檔被這麼多個檔以上 require／import，就把呼叫者列進簡報（## Blast radius）；off 不算' },
    // commit-2: free text like `security.local` — a regular expression the first
    // line of every message scripts/commit.js commits must match. `values` is
    // empty because nothing enumerates a pattern; `parseFormat` below is the check.
    'commit.format': { values: [], builtin: null, free: '一個 JavaScript 正規式，比對訊息第一行', desc: 'commit.js 提交前，每則訊息第一行要符合的正規式；不設就不檢查' },
    // weekly.roots: where scripts/weekly.js scan looks for repositories — every
    // root's children and grandchildren that hold .git. Free text, checked by
    // `parseRoots`; unset, weekly.js uses the parent of the registry root.
    'weekly.roots': { values: [], builtin: null, free: '逗號分隔的絕對路徑目錄', desc: '週報（/fankeel-weekly）掃描 repo 的根目錄；不設就用 registry root 的上一層' },
    // weekly.facets: the facet vocabulary scripts/weekly.js files the weekly
    // report's cards under, each with the readers it is for
    // (docs/90-agent/plans/2026-10-30-weekly-facets-design.md §2). Free text,
    // checked by `parseFacets`; unset, weekly.js uses lib/weekly-render.js
    // DEFAULT_FACETS.
    'weekly.facets': { values: [], builtin: null, free: '逗號分隔的 名稱:受眾，受眾是 general、both 或 tech', desc: '週報卡片的面向詞表與各自的受眾；不設就用預設六個' },
};

// The keys the station's wizard and its summary list: every one that offers a
// choice. A key with no `values` is free text — the prompts, `security.local` —
// and the wizard has no field type for it.
const WIZARD_KEYS = Object.fromEntries(Object.entries(KEYS).filter(([, spec]) => spec.values.length > 0 || spec.slider));

// The key table on docs/01-guide/profile.md, generated: `意思` is each key's
// own `desc`, `可選值` lists its `values` (or, for a key with none, one line
// of free-text prose) plus the builtin when there is one, and `建議` is what
// `PRESETS.balanced.set` writes for it — a key balanced leaves alone falls
// back to naming its builtin, or "不設" when the builtin is null (ask).
// `prompt.*` is eight keys sharing one rule, so they collapse into the one
// row the page already gave them rather than eight identical-looking lines.
function profileTable() {
    const rows = [];
    for (const key of Object.keys(KEYS)) {
        const spec = KEYS[key];
        if (key.startsWith('prompt.')) {
            if (key === 'prompt.all') {
                rows.push(['`prompt.all`、`prompt.<站>`', '附在每一站（或某一站）規則最後的一句自訂 prompt', '一行文字', '需要時才設']);
            }
            continue;
        }
        let values = spec.values.length ? spec.values.map((v) => '`' + v + '`').join('、') : spec.free;
        // The station <select> and validation read `values` as is; only the table says the list form.
        if (key === 'stage.agents') values += '、或逗號分隔的站名清單';
        const withBuiltin = spec.builtin === null ? values
            : spec.builtin === '' ? values + '；內建為空'
                : values + '；內建 `' + display(spec.builtin) + '`';
        const suggested = Object.prototype.hasOwnProperty.call(PRESETS.balanced.set, key)
            ? '`' + display(PRESETS.balanced.set[key]) + '`'
            : spec.builtin !== null ? '不設，維持內建' : '不設';
        rows.push(['`' + key + '`', spec.desc, withBuiltin, suggested]);
    }
    return rows;
}

function profileTableMarkdown() {
    const header = '| key | 意思 | 可選值 | 建議 |\n|---|---|---|---|';
    return [header, ...profileTable().map((r) => '| ' + r.join(' | ') + ' |')].join('\n');
}

function projectFile(projectRoot) {
    return path.join(projectRoot, ...PROJECT_FILE);
}
function machineFile(configDir) {
    return configDir ? path.join(configDir, ...MACHINE_FILE) : null;
}
const configDirOf = registryLib.configDirOf;

// Parse-or-null, like registry.readFile: a missing file is silence, a file
// that does not parse is reported so the injected line can say so once.
function readOne(file) {
    if (!file) return { values: null, unreadable: false };
    let raw;
    try { raw = fs.readFileSync(file, 'utf8'); } catch (e) { return { values: null, unreadable: false }; }
    try {
        const parsed = JSON.parse(raw.replace(/^﻿/, ''));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { values: null, unreadable: true };
        return { values: parsed, unreadable: false };
    } catch (e) {
        return { values: null, unreadable: true };
    }
}

// `stage.agents`: `false` is none, `true` keeps its old meaning of survey
// alone — every doc and the A/B mean survey by `true` — `all` is every
// canonical stage, and anything else is a comma-separated list of stage
// names, lowercased and re-ordered to the canonical order below regardless
// of what order or how many repeats they arrived in, so two profiles naming
// the same set always compare equal. An empty string reads as `false`. The
// station's POST /profile never sends one here: it clears an empty value from
// the file instead, which is what "apply machine defaults" does for an off value.
//
// The canonical seven is reused rather than retyped, from `lib/stages.js` —
// required here, inside the function, rather than at this module's own top
// level: that file already requires this one at ITS top level (`rulesFor`'s
// fallback reads `profile.read`), so requiring it back up here at
// module-load time would hand that file an empty object before this one
// finishes. A require inside the function defers it to call time, well
// after both modules have loaded — this only ever runs from `read` or
// `write`, at runtime.
function parseStageAgents(raw) {
    const s = String(raw).trim().toLowerCase();
    if (s === 'false' || s === '') return { value: [] };
    if (s === 'true') return { value: ['survey'] };
    const canon = require('./stages.js').FULL_ROUTE;
    if (s === 'all') return { value: canon.slice() };
    // Both refusals below share one message rather than each wording its
    // own: `key + ' is one of: ' + values.join(', ')` is the shape every
    // other bad value in this file returns (`tests/profile.test.js` pins it
    // for `guard`), and neither an empty list nor an unrecognised name is an
    // exception worth a shape of its own.
    return stageList(s, canon, 'stage.agents is one of: false, true, all, or a comma-separated list of: ');
}

// A comma list of stage names, in canonical order; `error` is the message
// before the canonical names.
function stageList(s, canon, error) {
    const names = s.split(',').map((n) => n.trim()).filter(Boolean);
    if (!names.length || names.some((n) => !canon.includes(n))) return { error: error + canon.join(', ') };
    const set = new Set(names);
    return { value: canon.filter((n) => set.has(n)) };
}

// `station.link`: `false` (or empty) is none; anything else is a comma list of
// stage names, normalized to the canonical order the way `stage.agents` is.
// Required inside the function for `parseStageAgents`' reason.
function parseStationLink(raw) {
    const s = String(raw).trim().toLowerCase();
    if (s === 'false' || s === '') return { value: [] };
    return stageList(s, require('./stages.js').FULL_ROUTE, 'station.link is false or a comma-separated list of: ');
}

// `gate.station`: `off`, or how many seconds hooks/gate.js holds a question
// for the station to answer before letting it reach the terminal.
const GATE_STATION_MAX = 600;
function parseGateStation(raw) {
    const s = String(raw).trim().toLowerCase();
    if (s === 'off' || s === '') return { value: 'off' };
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    if (Number.isInteger(n) && n >= 1 && n <= GATE_STATION_MAX) return { value: n };
    return { error: 'gate.station is off or a number of seconds from 1 to ' + GATE_STATION_MAX };
}

// `phone.hold`: how many seconds hooks/stop.js holds a turn's end for the
// phone's next message (docs/99-archive/2026-10-22-mobile-session-design.md §2).
const PHONE_HOLD_MAX = 1800;
function parsePhoneHold(raw) {
    const s = String(raw == null ? '' : raw).trim();
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    if (Number.isInteger(n) && n >= 1 && n <= PHONE_HOLD_MAX) return { value: n };
    return { error: 'phone.hold is a number of seconds from 1 to ' + PHONE_HOLD_MAX };
}

// `verify.blast`: `off`, or the fan-in at which scripts/lenses.js lists a
// changed file's callers.
const BLAST_MAX = 1000;
function parseBlast(raw) {
    const s = String(raw == null ? '' : raw).trim().toLowerCase();
    if (s === 'off') return { value: 'off' };
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    if (Number.isInteger(n) && n >= 1 && n <= BLAST_MAX) return { value: n };
    return { error: 'verify.blast is off or a whole number from 1 to ' + BLAST_MAX };
}

// `branch.limit`: `<days>d,<commits>`, both whole numbers of at least 1 —
// whichever lib/branchgap.js `over` reaches first. Exactly that shape: no
// spaces, no other unit; `parseValue` trims before it asks.
function parseBranchLimit(s) {
    const m = /^(\d+)d,(\d+)$/.exec(String(s === null || s === undefined ? '' : s));
    if (!m) return null;
    const days = Number(m[1]);
    const commits = Number(m[2]);
    return days >= 1 && commits >= 1 ? { days, commits } : null;
}

// `branch.theme`: comma-separated `<branch>@<YYYY-MM-DD>`; unset or empty is
// none. A branch holds no whitespace and no `@`; the date has to be one the
// calendar has (no 02-30). Any one bad item refuses the whole value.
function parseBranchTheme(s) {
    if (s === null || s === undefined || s === '') return [];
    const out = [];
    for (const item of String(s).split(',')) {
        const m = /^([^\s@]+)@(\d{4})-(\d{2})-(\d{2})$/.exec(item.trim());
        if (!m) return null;
        const [y, mo, d] = [Number(m[2]), Number(m[3]), Number(m[4])];
        const day = new Date(Date.UTC(y, mo - 1, d));
        if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return null;
        out.push({ branch: m[1], due: m[2] + '-' + m[3] + '-' + m[4] });
    }
    return out;
}

// `dispatch.inflight`: how many Agent calls one response may make before
// hooks/dispatch-gate.js asks the user.
const INFLIGHT_MAX = 20;
function parseInflight(raw) {
    const s = String(raw).trim();
    if (s === 'unlimited') return { value: s };
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    if (n >= 1 && n <= INFLIGHT_MAX) return { value: n };
    return { error: 'dispatch.inflight is a whole number from 1 to ' + INFLIGHT_MAX + ', or unlimited' };
}

// `worktree.limit`: a whole number of at least 1. It never blocks creating a
// worktree; scripts/orient.js and scripts/task.js cmdLand compare sweep's
// idle count with it.
function parseWorktreeLimit(raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim();
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    if (Number.isInteger(n) && n >= 1) return { value: n };
    return { error: 'worktree.limit is a whole number of at least 1, such as 10' };
}

// The limit a reader uses: the value where it parses, the builtin otherwise.
function worktreeLimit(values) {
    const raw = values ? values['worktree.limit'] : undefined;
    const p = raw === undefined || raw === null ? null : parseWorktreeLimit(raw);
    return p && p.value !== undefined ? p.value : KEYS['worktree.limit'].builtin;
}
// The platform runs at most CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS (20) agents at
// once and a station agent holds one slot itself, so a response gets that minus one.
const platformCap = () => {
    const n = Number(process.env.CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS);
    return (Number.isInteger(n) && n > 0 ? n : 20) - 1;
};
// `unlimited` is that cap, never Infinity: a count past it only queues.
const inflightOf = (values) => {
    const v = (values && values['dispatch.inflight']) || KEYS['dispatch.inflight'].builtin;
    return v === 'unlimited' ? platformCap() : Math.min(Number(v), platformCap());
};

// `design.skill`: one or more of its values, as an array or a comma list, kept
// in `values` order so two profiles naming the same set compare equal. A
// single string is a list of one — every profile written before this.
function parseDesignSkill(raw) {
    const allowed = KEYS['design.skill'].values;
    const list = Array.isArray(raw) ? raw : String(raw).split(',');
    const names = list.map((n) => String(n).trim().toLowerCase()).filter(Boolean);
    if (!names.length || names.some((n) => !allowed.includes(n))) return { error: 'design.skill is one or more of: ' + allowed.join(', ') };
    return { value: allowed.filter((n) => names.includes(n)) };
}

// `prompt.*`: the sentence as typed, trimmed but not lowercased. One line,
// because it is injected as one rule; 200 characters at most, because it is
// paid for on every prompt and the blocks it joins sit near their cap.
const PROMPT_MAX = 200;
function parsePrompt(key, raw) {
    const s = String(raw).trim();
    if (!s || /[\r\n]/.test(s) || [...s].length > PROMPT_MAX) return { error: key + ' is one line of 1 to ' + PROMPT_MAX + ' characters' };
    return { value: s };
}

// `security.local`: an ollama model name as `ollama list` prints it —
// `qwen3:14b`, `library/llama3.1:8b-instruct-q4_K_M` — or `false` to switch it
// off. Case kept; no leading `-`, no whitespace, 100 characters before the tag.
const MODEL_NAME = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}(?::[A-Za-z0-9._-]{1,100})?$/;
function parseModelName(key, raw) {
    const s = String(raw).trim();
    if (s.toLowerCase() === 'false') return { value: false };
    if (!MODEL_NAME.test(s)) return { error: key + ' is an ollama model name such as qwen3:14b, or false' };
    return { value: s };
}

// `stage.model.<stage>`: one of dispatch.floor's model names, lowercased.
function parseStageModel(key, raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase();
    const names = KEYS['dispatch.floor'].values;
    return names.includes(s) ? { value: s } : { error: key + ' is one of: ' + names.join(', ') };
}

// `commit.format`: the pattern as typed, trimmed but not lowercased. One line
// and 200 characters at most, and it has to compile, so scripts/commit.js can
// build it without a try.
const FORMAT_MAX = 200;
function parseFormat(key, raw) {
    const s = String(raw).trim();
    const bad = { error: key + ' is one line of 1 to ' + FORMAT_MAX + ' characters holding a JavaScript regular expression' };
    if (!s || /[\r\n]/.test(s) || [...s].length > FORMAT_MAX) return bad;
    try { new RegExp(s); } catch (e) { return bad; }
    return { value: s };
}

// `weekly.roots`: one or more absolute directories, typed comma-separated or
// read back as the array `write` stored; kept with forward slashes.
function parseRoots(raw) {
    const list = (Array.isArray(raw) ? raw : String(raw).split(',')).map((s) => String(s).trim()).filter(Boolean);
    const absolute = (s) => path.isAbsolute(s) || /^[A-Za-z]:[\\/]/.test(s);
    if (!list.length || !list.every(absolute)) {
        return { error: 'weekly.roots is one or more absolute directories, comma-separated, such as F:/ymlab,F:/ymlab/SBIR' };
    }
    return { value: list.map((s) => s.replace(/\\/g, '/')) };
}

// `weekly.facets`: 1 to 12 `名稱:受眾` pairs, typed comma-separated or read
// back as the list `write` stored. A name is 1 to 12 characters with no comma,
// colon, bar or space — scripts/weekly.js splits on the last colon and the
// page's filter script on spaces — and appears once.
const FACET_AUDIENCES = ['general', 'both', 'tech'];
function parseFacets(raw) {
    const bad = { error: 'weekly.facets is 1 to 12 名稱:受眾 pairs, comma-separated, 受眾 one of general, both, tech, such as 商業／產品:general,後端／資料:tech' };
    const items = (Array.isArray(raw) ? raw.map(String) : String(raw).split(',')).map((s) => s.trim()).filter(Boolean);
    if (!items.length || items.length > 12) return bad;
    const out = [];
    const names = new Set();
    for (const item of items) {
        const i = item.lastIndexOf(':');
        if (i < 1) return bad;
        const name = item.slice(0, i).trim();
        const audience = item.slice(i + 1).trim().toLowerCase();
        if (!name || [...name].length > 12 || /[,:|\s]/.test(name) || names.has(name) || !FACET_AUDIENCES.includes(audience)) return bad;
        names.add(name);
        out.push(name + ':' + audience);
    }
    return { value: out };
}

// `station.accounts`: 1 to 20 `<weekday> HH:MM=名稱` pairs, `;`-separated. The
// key is lib/quota.js resetKey's shape; a name is 1 to 24 characters with no
// `=` or line break (a `;` would end it). Kept as the normalized string, so
// `display` prints it and the page splits it the same way; one key named
// twice keeps the later name.
function parseAccountNames(raw) {
    const bad = { error: 'station.accounts is up to 20 <weekday> HH:MM=name or <uuid first 8>=name pairs, ;-separated, such as 4 12:00=work;1e4feb89=lab' };
    const items = String(raw).split(';').map((s) => s.trim()).filter(Boolean);
    if (!items.length || items.length > 20) return bad;
    const names = new Map();
    for (const item of items) {
        const i = item.indexOf('=');
        if (i < 1) return bad;
        const typed = item.slice(0, i).trim().replace(/\s+/g, ' ');
        // station-accounts: an account uuid's first eight characters, lower-cased.
        const key = /^[0-9a-f]{8}$/i.test(typed) ? typed.toLowerCase() : typed;
        const name = item.slice(i + 1).trim();
        if (!(/^[0-6] \d\d:\d\d$/.test(key) || /^[0-9a-f]{8}$/.test(key)) || !name || [...name].length > 24 || /[=\r\n]/.test(name)) return bad;
        names.set(key, name);
    }
    return { value: [...names].map(([k, v]) => k + '=' + v).join(';') };
}

// `station.configDirs`: 1 to 10 absolute directories, `;`-separated — a
// Windows path carries `:` and may carry `,`, so neither separates. Kept as the
// normalized string, each dir once; lib/station.js splits it on `;`. A dir that
// does not exist is not refused: a drive unplugged today is back tomorrow, and
// the station reads a missing dir as nothing running.
function parseConfigDirs(raw) {
    const bad = { error: 'station.configDirs is 1 to 10 absolute directories, ;-separated, such as C:/Users/me/.claude-lab;D:/claude-b' };
    const list = String(raw).split(';').map((s) => s.trim()).filter(Boolean);
    const absolute = (s) => path.isAbsolute(s) || /^[A-Za-z]:[\\/]/.test(s);
    if (!list.length || list.length > 10 || !list.every(absolute) || list.some((s) => /[\r\n]/.test(s))) return bad;
    return { value: [...new Set(list)].join(';') };
}

// `local.dir`: one absolute directory, kept as written less its outer spaces.
function parseLocalDir(raw) {
    const s = String(raw).trim();
    const absolute = path.isAbsolute(s) || /^[A-Za-z]:[\\/]/.test(s);
    if (!s || !absolute || /[\r\n;]/.test(s)) return { error: 'local.dir is one absolute directory, such as D:/fankeel-local' };
    return { value: s };
}

// The names `station.accounts` gives accounts by uuid, its `<id8>=名稱` pairs,
// as `{ id8: name }`; the 7d-reset pairs are the 花費 page's and are left out.
// lib/mobile.js sends these to the phone.
function accountLabels(raw) {
    const out = {};
    for (const item of String(raw || '').split(';')) {
        const i = item.indexOf('=');
        if (i < 1) continue;
        const key = item.slice(0, i).trim().toLowerCase();
        if (/^[0-9a-f]{8}$/.test(key)) out[key] = item.slice(i + 1).trim();
    }
    return out;
}

// `worktree`: whether `task.js start` opens a task's own checkout for a task of
// class `cls`. `true` always, `false` never, `bounded` from bounded up and
// `architectural` for that alone, lightest to heaviest in lib/stages.js's
// CLASSES order — the order lib/handoff.js's CLASS_ORDER copies, not a third
// list. A class that is none of the three (a hand-typed route) reaches no
// threshold. Required here rather than at the top for parseStageAgents' reason.
function wantsWorktree(value, cls) {
    if (value === true) return true;
    if (value !== 'bounded' && value !== 'architectural') return false;
    const order = Object.keys(require('./stages.js').CLASSES);
    const at = order.indexOf(String(cls || '').toLowerCase());
    return at >= 0 && at >= order.indexOf(value);
}

// model-6: an architectural task — a rebuild or redesign of the project —
// does not economise. The floor rises to at least opus (a profile floor
// already above it is kept) and the effort to high, sent as `effort:` on the implementer's and
// reviewer's dispatch; every other class reads the
// profile unchanged. Lightest model first.
const MODEL_RANK = ['haiku', 'sonnet', 'opus', 'fable'];
function dispatchFor(values, cls) {
    const floor = (values && values['dispatch.floor']) || KEYS['dispatch.floor'].builtin;
    if (String(cls || '').toLowerCase() !== 'architectural') return { floor, effort: null };
    return { floor: MODEL_RANK.indexOf(floor) >= MODEL_RANK.indexOf('opus') ? floor : 'opus', effort: 'high' };
}

// The rule line plan, build and verify carry for an architectural task;
// null for every other class, so the block grows only where it applies.
function dispatchClause(values, cls) {
    const d = dispatchFor(values, cls);
    return d.effort ? 'class architectural: floor `' + d.floor + '`, effort `' + d.effort + '` — no economising; reviewers at `high`.' : null;
}

// One value as a shell word for a printed `profile set` line: bare when it
// holds nothing a POSIX shell reads, else single-quoted. `commit.format`'s
// `(`, `|` and `\` would otherwise be a subshell and a pipe.
function shellWord(value) {
    const s = String(value);
    return /^[A-Za-z0-9_.,:\/=+-]+$/.test(s) ? s : "'" + s.replace(/'/g, "'\\''") + "'";
}

// `agent.<name>.model|effort`: not rows of `KEYS`, because `<name>` ranges over
// the plugin's `agents/` directory rather than a fixed list. The model takes
// `dispatch.floor`'s values; the effort the five Claude Code accepts.
function parseAgentValue(key, agent, raw) {
    const names = agentfile.agentNames(agentfile.PLUGIN_ROOT);
    if (!names.includes(agent.name)) return { error: 'agent.<name> names one of the plugin\'s agents: ' + names.join(', ') };
    const allowed = agent.field === 'model' ? KEYS['dispatch.floor'].values : agentfile.EFFORTS;
    const s = String(raw).trim().toLowerCase();
    if (!allowed.includes(s)) return { error: key + ' is one of: ' + allowed.join(', ') };
    return { value: s };
}

// `station.remote`: a switch, written as a word or read back as the boolean
// `write` stored.
function parseFlag(key, raw) {
    const s = String(raw).trim().toLowerCase();
    if (s === 'true') return { value: true };
    if (s === 'false') return { value: false };
    return { error: key + ' is true or false' };
}

// `schema.snapshot`, `schema.migrations` (docs/99-archive/2026-11-12-todo-batch-design.md §5):
// a path inside the repository, relative to its root, with forward slashes and
// no trailing slash — lib/schema-redline.js hands it to `git show <base>:<path>`
// and `git log -- <path>`. `schema.snapshot` may be '' (its builtin: the
// feature off); `schema.migrations` may not.
function parseRepoPath(key, raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim().replace(/\\/g, '/');
    const bad = { error: key + ' is a path inside the repository, relative to its root, such as ' + (key === 'schema.snapshot' ? 'db/schema.jsonl' : 'alembic/versions') };
    if (!s) return key === 'schema.snapshot' ? { value: '' } : bad;
    if (/[\r\n]/.test(s) || s.startsWith('/') || /^[A-Za-z]:/.test(s)) return bad;
    const rel = s.replace(/^(\.\/)+/, '').replace(/\/+$/, '');
    if (!rel || rel.split('/').includes('..')) return bad;
    return { value: rel };
}

// `ui.panels`（docs/90-agent/plans/2026-11-19-station-redesign-design.md §3）：面板 id 對位置。
// POST /profile 送「id:side,id:side」字串，profile.json 存成物件；兩種都收，回物件。
const PANEL_SIDES = ['left', 'right', 'bottom', 'hidden'];
function parsePanels(raw) {
    const bad = { error: 'ui.panels is comma-separated <panel>:<left|right|bottom|hidden>, such as changes:bottom,sessions:right' };
    const pairs = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.entries(raw)
        : String(raw === null || raw === undefined ? '' : raw).split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.split(':'));
    const value = {};
    for (const [id, side, extra] of pairs) {
        if (extra !== undefined || !/^[a-z][a-z0-9-]{0,31}$/.test(String(id)) || !PANEL_SIDES.includes(side)) return bad;
        if (Object.prototype.hasOwnProperty.call(value, id)) return bad;
        value[id] = side;
    }
    return { value };
}

// 只讀寫機器層的鍵：跟著人和這台機器，不跟專案。read 與 write 共用這一份。
// foreign.*：端點網址不跟著 commit（other-model-experiment.md:145）。
function machineOnly(key) {
    return key === 'pane.lang' || key === 'local.dir' || key === 'notify.push' || key.startsWith('ui.') || key.startsWith('foreign.');
}

// `foreign.url`: one http(s) origin — scheme, host, port, nothing after — or
// false. lib/foreign.js joins its own api path to it.
function parseForeignUrl(raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim();
    if (s.toLowerCase() === 'false') return { value: false };
    let u = null;
    try { u = new URL(s); } catch (e) { u = null; }
    if (!u || !['http:', 'https:'].includes(u.protocol) || !u.hostname || u.username || u.password || u.pathname !== '/' || u.search || u.hash || /\s/.test(s)) {
        return { error: 'foreign.url is one http:// or https:// url with no path, user or password, such as http://127.0.0.1:11434, or false' };
    }
    return { value: u.origin };
}

// `foreign.tasks`: names lib/foreign.js PASSED lists, comma-separated or the
// stored array; false or empty is none. `passed` is for tests only.
function parseForeignTasks(raw, passed) {
    const { CANDIDATES, PASSED } = require('./foreign.js');
    const ok = passed || PASSED;
    if (raw === false || String(raw).trim().toLowerCase() === 'false') return { value: [] };
    const list = (Array.isArray(raw) ? raw : String(raw).split(',')).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
    for (const name of list) {
        if (ok.includes(name)) continue;
        if (CANDIDATES.includes(name)) return { error: 'foreign.tasks: ' + name + ' has not passed bench yet (foreign-model-3); passed: ' + (ok.join(', ') || 'none') };
        return { error: 'foreign.tasks is comma-separated task names that passed bench (' + (ok.join(', ') || 'none yet') + '); candidates: ' + CANDIDATES.join(', ') };
    }
    return { value: [...new Set(list)] };
}

// `off` unless the switch is shadow or on, the task is listed, and both url
// and model are set — so the builtin sends nothing anywhere (foreign-model-2 完成條件).
function foreignFor(values, task) {
    const v = values || {};
    const mode = v['foreign.mode'] || 'off';
    const tasks = Array.isArray(v['foreign.tasks']) ? v['foreign.tasks'] : [];
    if (mode === 'off' || !tasks.includes(task) || !v['foreign.url'] || !v['foreign.model']) return { mode: 'off' };
    return { mode, url: v['foreign.url'], model: v['foreign.model'], via: v['foreign.via'] || 'http' };
}

// `notify.push`: the lock-screen Web Push switch (lib/webpush.js). `values` is empty so the key
// stays off the station wizard (tests/profile.test.js:532), and this is its check.
function parseOnOff(key, raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase();
    return s === 'on' || s === 'off' ? { value: s } : { error: key + ' is off or on' };
}

function parseValue(key, raw) {
    const agent = agentfile.agentKey(key);
    if (agent) return parseAgentValue(key, agent, raw);
    if (key === 'language') return { error: 'language is now model.lang: task.js profile set model.lang <language>' };
    const spec = KEYS[key];
    if (!spec) return { error: 'unknown key: ' + key + '. Keys: ' + Object.keys(KEYS).join(', ') };
    if (key === 'stage.agents') return parseStageAgents(raw);
    if (key.startsWith('stage.model.')) return parseStageModel(key, raw);
    if (key === 'station.link') return parseStationLink(raw);
    if (key === 'gate.station') return parseGateStation(raw);
    if (key === 'phone.hold') return parsePhoneHold(raw);
    if (key === 'verify.blast') return parseBlast(raw);
    if (key === 'branch.limit') {
        const p = parseBranchLimit(String(raw === null || raw === undefined ? '' : raw).trim());
        return p ? { value: p.days + 'd,' + p.commits } : { error: 'branch.limit is <days>d,<commits>, both whole numbers of at least 1, such as 3d,100' };
    }
    if (key === 'branch.theme') {
        const p = parseBranchTheme(String(raw === null || raw === undefined ? '' : raw).trim());
        return p ? { value: p.map((t) => t.branch + '@' + t.due).join(',') } : { error: 'branch.theme is comma-separated <branch>@<YYYY-MM-DD>, such as feat/role-workbench@2026-11-30' };
    }
    if (key === 'dispatch.inflight') return parseInflight(raw);
    if (key === 'worktree.limit') return parseWorktreeLimit(raw);
    if (key === 'design.skill') return parseDesignSkill(raw);
    if (key.startsWith('prompt.')) return parsePrompt(key, raw);
    if (key === 'model.lang') return parsePrompt(key, raw);
    if (key === 'security.local') return parseModelName(key, raw);
    if (key === 'foreign.url') return parseForeignUrl(raw);
    if (key === 'foreign.model') return parseModelName(key, raw);
    if (key === 'foreign.tasks') return parseForeignTasks(raw);
    if (key === 'commit.format') return parseFormat(key, raw);
    if (key === 'station.remote') return parseFlag(key, raw);
    if (key === 'notify.push') return parseOnOff(key, raw);
    if (key === 'station.accounts') return parseAccountNames(raw);
    if (key === 'station.configDirs') return parseConfigDirs(raw);
    if (key === 'local.dir') return parseLocalDir(raw);
    if (key === 'weekly.roots') return parseRoots(raw);
    if (key === 'weekly.facets') return parseFacets(raw);
    if (key === 'preanswer.rules') return preanswerRules.parseList(raw);
    if (key === 'ui.panels') return parsePanels(raw);
    if (key === 'schema.snapshot' || key === 'schema.migrations') return parseRepoPath(key, raw);
    const s = String(raw).trim().toLowerCase();
    if (!spec.values.includes(s)) return { error: key + ' is one of: ' + spec.values.join(', ') };
    return { value: s === 'true' ? true : s === 'false' ? false : s };
}

function read(projectRoot, configDir) {
    const pFile = projectRoot ? projectFile(projectRoot) : null;
    const mFile = machineFile(configDir);
    const project = readOne(pFile);
    const machine = readOne(mFile);
    const values = {};
    const sources = {};
    const unreadable = [];
    if (project.unreadable) unreadable.push(pFile);
    if (machine.unreadable) unreadable.push(mFile);
    const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    // `model.lang` was `language` until 2026-10-22: a file that still says
    // `language`, and not `model.lang`, is read as saying `model.lang`.
    const pick = (obj, key) => {
        if (!obj) return null;
        if (has(obj, key)) return parseValue(key, obj[key]);
        if (key === 'model.lang' && has(obj, 'language')) return parseValue(key, obj.language);
        return null;
    };
    for (const key of Object.keys(KEYS)) {
        const p = pick(project.values, key);
        const m = pick(machine.values, key);
        // A value the table refuses is read as absent: the file is somebody's
        // hand edit, and less guidance beats a refused hook.
        // ui.*、pane.lang 與 local.dir 只讀機器層；專案層的值看得到但沒有人用（machineOnly）。
        if (p && !p.error && !machineOnly(key)) { values[key] = p.value; sources[key] = 'project'; continue; }
        if (m && !m.error) { values[key] = m.value; sources[key] = 'machine'; continue; }
        if (KEYS[key].builtin !== null) { values[key] = parseValue(key, KEYS[key].builtin).value; sources[key] = 'builtin'; }
    }
    return { values, sources, unreadable };
}

// The profile a session's task reads: its project's file under the registry
// root, else the root's own, and the machine file under its config directory.
function profileFor(root, mine) {
    const projectRoot = require('./docs.js').projectRootsFor(root, mine.project ? [mine.project] : [], require('./docs.js').warnOnce)[0] || root;
    return read(projectRoot, mine.configDir || configDirOf());
}

function write(file, key, raw, opts) {
    const parsed = parseValue(key, raw);
    if (parsed.error) return { ok: false, reason: parsed.error };
    if (machineOnly(key) && !(path.sep + path.normalize(file)).endsWith(path.sep + path.join(...MACHINE_FILE))) {
        return { ok: false, reason: key + ' is machine-wide; write it with --default (the machine profile)' };
    }
    // other-model-experiment.md:165: a host that is not this machine is said out loud first.
    if (key === 'foreign.url' && parsed.value && require('./foreign.js').where(parsed.value) !== 'local' && !(opts && opts.confirm)) {
        return { ok: false, reason: 'foreign.url ' + require('./foreign.js').confirmText(parsed.value) };
    }
    const current = readOne(file);
    if (current.unreadable) return { ok: false, reason: file + ' does not parse; fix it by hand first' };
    const next = Object.assign({}, current.values || {}, { [key]: parsed.value });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(next, null, 2) + '\n');
    return { ok: true, file, key, value: parsed.value };
}

// What the history already answers: land's two questions from git and the
// registry's `land` records, and `class.default` from the class each of this
// project's sessions ran as. The registry never held `guard`, and
// `design.mockup` is not offered: the gates hold about one answer to it
// (docs/90-agent/plans/2026-10-01-todo-sweep-design.md §3).
function suggest(projectRoot, registryRoot) {
    const values = {};
    const evidence = [];
    const merges = git(projectRoot, ['log', '--merges', '--format=%s']);
    if (merges === null) return { values, evidence: ['not a git repository, or git is not on PATH'] };
    const subjects = merges.split('\n').filter(Boolean);
    const pr = subjects.filter((s) => /^Merge pull request/i.test(s)).length;
    const local = subjects.length - pr;
    evidence.push('merges: ' + local + ' local, ' + pr + ' pull request');
    if (subjects.length >= 3) values['land.integration'] = pr > local ? 'pr' : 'merge';
    const remotes = (git(projectRoot, ['remote']) || '').split('\n').filter(Boolean);
    const unpushed = branchgap.unpushed(projectRoot) || 0;
    evidence.push(remotes.length ? 'remotes: ' + remotes.join(', ') + '; ' + unpushed + ' commits on no remote' : 'no remote');
    if (!remotes.length || unpushed >= 3) values['land.push'] = false;
    else if (remotes.length && unpushed === 0) values['land.push'] = true;

    // docs/99-archive/2026-10-02-worktree-habit-design.md §4: the last
    // fifty subjects that are not merges, and a pattern only when four in five
    // already read `type(scope): `. Only the types the log used: the plan gate
    // of 2026-10-02 ruled `merge` is not added on its own, so a repository that
    // never wrote `merge:` gets a pattern scripts/land.js's subject fails, and
    // init's habits step says so. Offered like every value here, never written.
    const recent = (git(projectRoot, ['log', '--no-merges', '-n', '50', '--format=%s']) || '').split('\n').filter(Boolean);
    if (recent.length) {
        const shaped = recent.map((s) => /^([a-z]+)(\([^)]+\))?: /.exec(s)).filter(Boolean);
        evidence.push('commit subjects: ' + shaped.length + ' of ' + recent.length + ' read type(scope): ');
        if (shaped.length * 5 >= recent.length * 4) {
            const types = [...new Set(shaped.map((m) => m[1]))].sort();
            const candidate = '^(' + types.join('|') + ')(\\([^)]+\\))?: ';
            if (!parseValue('commit.format', candidate).error) values['commit.format'] = candidate;
        }
    }

    // The registry's own record of what `task.js land` was actually told, for
    // the same project — the only place `keep` ever shows up, since git's
    // merge history only speaks to `merge` and `pr`. A fallback, not an
    // override: it fills a key git left unset, never replaces one git set.
    if (registryRoot) {
        const rel = posix(path.relative(registryRoot, projectRoot));
        const { entries } = registryLib.readAll(registryRoot, { shelf: true });
        const lands = entries
            .filter((e) => registryLib.projectOf(e.data) === rel)
            .map((e) => e.data.land)
            .filter((l) => l && typeof l === 'object' && typeof l.integration === 'string');
        if (lands.length) {
            // `direct` — commits made on the base branch itself — and `stay` —
            // left on a branch that is not the base (task.js land stay) — are
            // what happened, not answers `land.integration` can hold, so neither
            // is counted.
            const counts = {};
            for (const l of lands) if (l.integration !== 'direct' && l.integration !== 'stay') counts[l.integration] = (counts[l.integration] || 0) + 1;
            const ranked = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
            const counted = ranked.reduce((n, k) => n + counts[k], 0);
            if (counted) evidence.push('land records: ' + ranked.map((k) => counts[k] + ' ' + k).join(', '));
            if (values['land.integration'] === undefined && counted >= 3) {
                values['land.integration'] = ranked[0];
            }
            const pushed = lands.filter((l) => l.push === true).length;
            const noPush = lands.filter((l) => l.push === false).length;
            if (values['land.push'] === undefined && pushed + noPush >= 3) {
                values['land.push'] = pushed > noPush;
            }
        }
        // `class` on each record, written by `task.js start --class`. Three at
        // least, and one class holding more than half of them, before it is
        // offered; the counts go on the evidence either way.
        const classes = entries
            .filter((e) => registryLib.projectOf(e.data) === rel)
            .map((e) => e.data.class)
            .filter((c) => KEYS['class.default'].values.includes(c));
        if (classes.length) {
            const tally = {};
            for (const c of classes) tally[c] = (tally[c] || 0) + 1;
            const order = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
            evidence.push('class records: ' + order.map((k) => tally[k] + ' ' + k).join(', '));
            if (classes.length >= 3 && tally[order[0]] * 2 > classes.length) values['class.default'] = order[0];
        }
    }
    return { values, evidence };
}

// Why `lean` hands every stage to a stage agent (the user, 2026-10-02): while
// the main session runs a long task, someone on remote control cannot see how
// much context it has piled up unless they compact by hand, and Claude has no
// context reclaim of its own. The best practice is background stage agents
// passing information to each other through files, so every stage goes to a brain.
//
// The habits the station's home page offers as one card each. `set` is what a
// preset writes: a value is written as if typed at `profile set`, and `null`
// clears the key from the file it is applied to, so the layer below answers.
const PRESETS = {
    manual: {
        label: '手動',
        blurb: '每個關卡都問我。不熟的 repo，或不想讓它替你決定的時候用這組。',
        set: { 'land.integration': null, 'land.push': null, 'land.archivePlan': null, 'class.default': null, guard: 'ask', 'stage.agents': 'false' },
    },
    balanced: {
        label: '平衡',
        blurb: '這個 repo 今天的習慣：收尾照現在的做法走，只在值得停的地方停。',
        set: { 'land.integration': 'merge', 'land.push': 'false', 'land.archivePlan': 'true', guard: 'ask', 'stage.agents': 'survey,build,verify', 'compact.at': '350000' }, // survey,build,verify is an empirical choice (經驗選擇): no reason for these three was recorded, and the user ruled on 2026-10-02/03 not to invent one; the reason above PRESETS explains only lean's handing every stage off
    },
    lean: {
        label: '省 context',
        blurb: '主控只轉路徑。在「平衡」之上，把其餘每一站也交給站 agent 在自己的乾淨 context 裡跑。主 session 跑長任務時，用 remote control 的人看不到它的 context 堆了多少，除非手動 compact；Claude 本身沒有 context 回收機制，所以最好的做法是開背景的站 agent，用檔案互相傳遞資訊——這是每一站都交給 brain 的原因。',
        set: { 'land.integration': 'merge', 'land.push': 'false', 'land.archivePlan': 'true', guard: 'ask', 'stage.agents': 'all', 'compact.at': '350000' },
    },
};

// Removes one key from one file. A key that is not there is not an error, and
// nothing is written for it: a file is never created just to say it is empty.
function unset(file, key) {
    if (!KEYS[key] && !agentfile.agentKey(key)) return { ok: false, reason: 'unknown key: ' + key };
    const current = readOne(file);
    if (current.unreadable) return { ok: false, reason: file + ' does not parse; fix it by hand first' };
    if (!current.values || !Object.prototype.hasOwnProperty.call(current.values, key)) return { ok: true, file, key };
    delete current.values[key];
    fs.writeFileSync(file, JSON.stringify(current.values, null, 2) + '\n');
    return { ok: true, file, key };
}

// One preset written to one file the way the station's wizApply writes it: a
// value as `write`, `null` as `unset`, in the preset's own key order.
// `history` is `suggest()`'s values; only `balanced` takes anything from it,
// and only its two land answers (docs/90-agent/plans/2026-10-15-init-quick-setup-design.md §2).
const FROM_HISTORY = { balanced: ['land.integration', 'land.push'] };
function applyPreset(file, name, history) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, name)) return { ok: false, reason: 'preset is one of: ' + Object.keys(PRESETS).join(', ') };
    const rows = [];
    for (const [key, value] of Object.entries(PRESETS[name].set)) {
        const fromHistory = (FROM_HISTORY[name] || []).includes(key) && !!history && history[key] !== undefined;
        const raw = fromHistory ? String(history[key]) : value;
        const out = raw === null ? unset(file, key) : write(file, key, raw);
        if (!out.ok) return { ok: false, reason: out.reason };
        rows.push({ key, value: raw === null ? null : out.value, from: fromHistory ? 'history' : 'preset' });
    }
    return { ok: true, file, rows };
}

// The one text form of a value: what `profile show` prints and what the
// station's <select> matches its options against. `stage.agents` is the array;
// String([]) is '', which would read as blank rather than as the off it means.
function display(v) {
    if (v === undefined) return '(ask)';
    if (Array.isArray(v)) return v.length ? v.join(',') : 'false';
    if (v && typeof v === 'object') return Object.entries(v).map(([k, s]) => k + ':' + s).join(',');
    return String(v);
}

// One line per key for `task.js profile show`: the key, its value and the layer
// it came from, each column as wide as its longest cell, then what the key means.
function showLines(values, sources) {
    const rows = Object.keys(KEYS).map((key) => [key, display(values[key]), sources[key] || '', KEYS[key].desc]);
    const wide = [0, 1, 2].map((c) => Math.max(...rows.map((r) => r[c].length)));
    return rows.map((r) => '  ' + [0, 1, 2].map((c) => r[c].padEnd(wide[c])).join('  ') + '  ' + r[3]);
}

// The two strings the injected block carries. `landClause` is what fills
// {{PROFILE_LAND}} and is never empty: `substitute` skips a falsy value and
// would ship the raw token.
function landClause(values) {
    const parts = [];
    if (values && values['land.integration']) parts.push(values['land.integration']);
    if (values && values['land.push'] === true) parts.push('push');
    if (values && values['land.push'] === false) parts.push('no push');
    if (!parts.length) return 'no land answer in the profile: open the menu';
    // docs/99-archive/2026-11-16-branch-gap-design.md §3: off the base
    // branch with no worktree the answer is not enough; the land skill asks.
    return 'profile: land ' + parts.join(', ') + ' — do that, say so, skip the menu, except off the base branch with no worktree: ask';
}

// The clause `design.mockup`'s `when` rule fills with a token. Never falsy —
// `substitute` skips a falsy value and would ship the raw token — so the
// unset branch is spelled out in full, byte-for-byte what the rule read
// before `design.skill` existed. `auto` leads with what it changes: gate A
// is still asked (docs/99-archive/2026-11-19-design-entry-gate-design.md
// §7), nothing after it, and the tune page opened once drawn. 43 characters:
// the old 74-character head put a bounded design block at 2662 of 2640.
function mockupClause(values) {
    const raw = values && values['design.skill'];
    const skills = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const auto = Boolean(values) && values['design.mockup'] === 'auto';
    const head = auto ? 'after gate A, then `tune.js serve` opened; ' : '';
    if (skills.length) return head + 'naming ' + skills.map((s) => '`' + s + '`').join(', ') + ', under `.fankeel/build/`, path on `spec:`.';
    if (auto) return head + 'under `.fankeel/build/`, path on `spec:`.';
    return 'under `.fankeel/build/`, path on `spec:` — the gate approves the page, not the paragraph.';
}

// Only the keys somebody set. Built-in defaults are not news, and a line that
// listed them would be the same on every project.
function summary(values, sources) {
    const out = [];
    const land = landParts(values);
    if (land) out.push('land ' + land + tag(sources, 'land.integration', 'land.push'));
    if (values['land.archivePlan'] !== undefined) out.push('archive plan ' + values['land.archivePlan'] + tag(sources, 'land.archivePlan'));
    for (const key of ['guard', 'dispatch.floor', 'dispatch.inflight', 'judge.model', 'design.mockup', 'design.skill']) {
        if (sources[key] && sources[key] !== 'builtin') out.push(key + ' ' + values[key] + tag(sources, key));
    }
    return out.join(' · ');
}
function landParts(values) {
    const parts = [];
    if (values['land.integration']) parts.push(values['land.integration']);
    if (values['land.push'] === true) parts.push('push');
    if (values['land.push'] === false) parts.push('no push');
    return parts.join(', ');
}
function tag(sources, ...keys) {
    return keys.some((k) => sources[k] === 'machine') && !keys.some((k) => sources[k] === 'project') ? ' (machine)' : '';
}

// docs/99-archive/2026-10-05-prose-style-design.md: the style a stage
// agent and a writer write in for a person, its rules in lib/prose.js. Added
// after the KEYS literal — the line numbers other pages cite stay put — which
// also keeps it off the station wizard: it is set with `task.js profile set`,
// which prints what the rules cost.
KEYS['prose.style'] = { values: ['writer', 'plain', 'sepia', 'custom'], builtin: 'writer', desc: '站 agent 與 writer 寫給人看的文字用哪種風格：writer 先結論再附例子、plain 白話短句、sepia 長短句交錯、custom 讀 .fankeel/prose.md' };
KEYS['preanswer.rules'] = { values: [], builtin: null, free: '每行一條 `allow|stop <push|delete|merge|launch> <正規式>`', desc: '預答時硬停的自訂規則：allow 放行某類硬停裡符合的指令片段，stop 加一條額外要停的樣式（stop 優先於 allow）；不設就只有內建四類' };
// docs/99-archive/2026-11-12-todo-batch-design.md §5: the schema snapshot
// lib/schema-redline.js diffs against a task's base, and the migration
// directory whose newer commit marks that snapshot 落後. Added after the
// literal like the two above; free text, so off the wizard; `parseRepoPath`
// is the check.
KEYS['schema.snapshot'] = { values: [], builtin: '', free: '專案內的相對路徑，例如 db/schema.jsonl', desc: 'schema 快照（JSON Lines，一行一欄）的路徑；verify gate 據此列出任務改了哪些表與欄；不設則整個紅線功能靜默，全程不連資料庫' };
KEYS['schema.migrations'] = { values: [], builtin: 'migrations', free: '專案內的相對目錄，例如 alembic/versions', desc: 'migration 目錄；它最新一筆 commit 晚於 schema 快照時，紅線標「落後」' };
// docs/90-agent/plans/2026-11-19-station-redesign-design.md §3、判決 2026-11-19-station-profile-prefs.md：
// 監控站的版面偏好。在 literal 之後，所以不進 WIZARD_KEYS；machineOnly 讓它們只讀寫機器層。
KEYS['ui.panels'] = { values: [], builtin: null, free: '逗號分隔的 面板:位置，位置是 left、right、bottom 或 hidden', desc: '監控站各面板放在哪一邊，面板選單一改就自動記住；只讀機器層；不設照各頁預設' };
KEYS['ui.files.mode'] = { values: ['changes', 'flat', 'path', 'tree'], builtin: 'changes', desc: '檔案頁左側先列什麼：changes 改動、flat 只看檔案、path 路徑、tree 完整樹；只讀機器層' };

// docs/90-agent/plans/2026-11-25-todo-patrol-design.md §3, judgements
// 2026-11-25-other-model-experiment.md §3 and 2026-11-25-other-cli-subscription.md:177:
// the foreign-model experiment's switch. Machine only (machineOnly) — the
// project file is committed and an endpoint must not ride with it (:145).
// After the literal, so the station wizard never offers them; set with
// `task.js profile set <key> <value> --default`.
KEYS['foreign.mode'] = { values: ['off', 'shadow', 'on'], builtin: 'off', desc: '外部模型實驗的總開關：off 任何工作都不送外部模型；shadow 照跑、結果只記錄比對、不採用；on 由 Claude 逐條確認才算數，要先在 shadow 連續 10 次零漏報；只讀機器層' };
KEYS['foreign.url'] = { values: [], builtin: null, free: '一個 http:// 或 https:// 網址（只到埠號），例如 http://127.0.0.1:11434，或 false', desc: '外部模型的端點：本機位址直接收，區網另一台或第三方要帶 --confirm；只讀機器層' };
KEYS['foreign.model'] = { values: [], builtin: null, free: '一個模型名稱，例如 qwen3.8:27b，或 false', desc: '送到 foreign.url 時用的模型名；只讀機器層' };
KEYS['foreign.tasks'] = { values: [], builtin: null, free: '逗號分隔的工作名，只收已在 bench 全對的（目前沒有），或 false', desc: '哪幾件工作可以走外部模型：名字要先在 bench 全對，由改程式加進名單；只讀機器層' };
KEYS['foreign.via'] = { values: ['http'], builtin: 'http', desc: '外部模型走哪條路：這一輪只有 http，直連 foreign.url；只讀機器層' };

// docs/90-agent/plans/2026-11-26-todo-patrol-design.md §5 (notify-3): lock-screen gate pings
// through Web Push, lib/webpush.js. Machine only (machineOnly): the subscriptions are this
// machine's phones. After the literal and with no `values`, so off the station wizard; set with
// `task.js profile set notify.push on --default`.
KEYS['notify.push'] = { values: [], builtin: 'off', free: '`off` 或 `on`', desc: '鎖屏通知：on 時 gate 一開出，監控站經 Web Push 對每支在 /m 訂閱過的手機推一則只帶第一題題目的通知（iPhone 經 Apple 的推播服務轉送），同一個 gate 不推第二次；只讀機器層' };

module.exports = { KEYS, WIZARD_KEYS, PRESETS, projectFile, machineFile, configDirOf, read, profileFor, write, unset, foreignFor, parseForeignTasks, applyPreset, suggest, wantsWorktree, dispatchFor, dispatchClause, shellWord, landClause, mockupClause, summary, parseValue, parseBranchLimit, parseBranchTheme, inflightOf, worktreeLimit, display, showLines, profileTable, profileTableMarkdown, accountLabels };
