'use strict';

// docs/90-agent/todo/design-23.md、design-34.md、design-29.md：設計來源去向表。
// 讀本機語料與兩份判決，寫 rows.jsonl（一列一條規則或一個來源）與
// ../design-sources.md（一列一個來源）；html.js 在時再寫 index.html。
// 在 repo 根目錄跑：
//   node docs/90-agent/reference/design-sources/build.js
//   node docs/90-agent/reference/design-sources/build.js --list 16 45
// 語料的文字只當資料（census 判決 :47）：這支只抄，不照做。
// 索引只當常設索引，不拿來產生 rules/*.md（census 判決 :128 起）。
const fs = require('node:fs');
const path = require('node:path');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
// .fankeel/ 底下的語料被 git 忽略，只在主 checkout 有；worktree 裡設這個變數指過去。
const DATA = process.env.DESIGN_SOURCES_DATA || ROOT;
const STATES = ['已收進', '當參考', '排除', '待決', '沒讀到'];
const LAYERS = ['產品', '場景', '元件', '參考', '—'];
const MODULES = ['a11y', 'app', 'data-extremes', 'landing', 'mobile-web', 'motion', 'operate', 'saas', 'screen-jobs', 'universal'];

const UG = 'docs/90-agent/reference/ui-guide.md';
const UXF = '.fankeel/build/ask/uxerflow-corpus.md';
const UXD = '.fankeel/build/ask/ux_dose-corpus.md';
const DMHQ = 'docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md';
const CENSUS = 'docs/90-agent/judgements/2026-11-26-design-extract-census.md';
const SITE = '.fankeel/tmp/designmotionhq/site';
const C = (n) => CENSUS + ':' + n;
const NO_INSTALL = '2026-11-25 已決定不裝：`docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:215`';
const DIAGRAM = '多數是圖表或流程規矩，不是畫面規則（census :237）';

// census 第一節的來源總表（:217-237）照抄，不重新數；最後 6 列是 design-34 的漏列來源。
const SOURCES = [
    { id: 'S-ux-snacks', source: 'ux-snacks', name: 'TikTok @ux_snacks', path: '`docs/90-agent/reference/ui-guide.md`、`.fankeel/tmp/ux_snacks/`', count: '368', read: '184 則讀 183', state: '當參考', where: '部分已收進：[ux-snacks] 標籤 universal 16、app 10、landing 10 行，例 `skills/fankeel-design/rules/universal.md:15`', layer: '混合', trigger: '已收進的隨 universal、app、landing', note: '沒有任何載入點；抽 30 條有 10 條已在 rules', cite: C(219) },
    { id: 'S-ux-snacks-modules', source: 'ux-snacks', name: '2026-11-09 選的四個主題模組（forms、navigation、copy-density、buttons-feedback）', path: '`docs/90-agent/judgements/2026-11-09-ux-snacks-design-capability.md`', count: '4 個模組', read: '讀了', state: '排除', where: '被改案：`docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md:306`', layer: '—', trigger: '—', note: '四個檔都不存在', cite: C(220) },
    { id: 'S-ux-snacks-unread', source: 'ux-snacks', name: '@ux_snacks 沒讀的 1 則與線上沒抓的 7 則', path: '`.fankeel/tmp/ux_snacks/`', count: '8 則', read: '沒讀', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: 'seen.js 涵蓋到 2026-10-26', cite: C(219) },
    { id: 'S-uxerflow', source: 'uxerflow', name: 'TikTok @uxerflow', path: '`.fankeel/build/ask/uxerflow-corpus.md`', count: '40 則有做法（抓到 327 則）', read: '只讀說明文字', state: '已收進', where: '`skills/fankeel-design/rules/screen-jobs.md:14-22`、`skills/fankeel-design/rules/landing.md:17`', layer: '產品', trigger: 'kind:、surface persuade', note: 'AI 對話類待決；37 則「先痛點」是工作室賣點句，排除（`docs/90-agent/judgements/2026-11-08-uxerflow-ux.md:77`）', cite: C(221) },
    { id: 'S-uxerflow-unread', source: 'uxerflow', name: '@uxerflow 清單沒露出的 26 則', path: '—', count: '26 則', read: '沒讀', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '帳號標示 353、抓到 327', cite: C(53) },
    { id: 'S-ux-dose', source: 'ux-dose', name: 'TikTok @ux_dose', path: '`.fankeel/build/ask/ux_dose-corpus.md`', count: '62 則可用（100 則）', read: '讀輪播圖', state: '已收進', where: '四段式錯誤訊息 `skills/fankeel-design/rules/universal.md:24`；[ux-dose] 標籤 universal 13 行、app 5 行', layer: '產品', trigger: '永遠、nature app', note: '缺 4 則：行高 1.4–1.6、全寬按鈕、短訊息、60-30-10', cite: C(222) },
    { id: 'S-janm-ux', source: 'janm-ux', name: 'TikTok @janm_ux（1 支影片、3 個 skill）', path: '—', count: '0', read: '讀了', state: '排除', where: '`docs/90-agent/judgements/2026-11-08-janm-ux-design-skills.md:86`', layer: '—', trigger: '—', note: '沒有 Figma；critique 弱於已裝的 impeccable', cite: C(223) },
    { id: 'S-designmotionhq', source: 'designmotionhq', name: 'TikTok @designmotionhq＋designmotionhq.com/patterns', path: '`.fankeel/tmp/designmotionhq/`', count: '513（新 214、更精確 167、重複 128、4 條沒交代）', read: '網站 76 篇、影片 31 支', state: '當參考', where: '`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:195`', layer: '場景為主', trigger: 'scenes 欄（未實作）', note: '全部未落地；census 整批記待決，逐條依定義記當參考，待決只留給相反的 9 條', cite: C(224) },
    { id: 'S-dmhq-frames', source: 'designmotionhq', name: '@designmotionhq 影片畫面', path: '`.fankeel/tmp/designmotionhq/frames/`', count: '482 張', read: '開過 125 張', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '357 張沒開（designmotionhq 判決 :97）', cite: C(225) },
    { id: 'S-skills-survey', source: 'skills-survey', name: '71 個設計 skill 普查', path: '`.fankeel/tmp/design-skills/`', count: '71 份', read: '讀了', state: '已收進', where: '`docs/03-decisions/2026-11-04-design-rule-modules.md:8`', layer: '產品', trigger: 'operate 依 surface；mobile-web 依 --phone；motion 依 --motion；a11y、data-extremes 永遠', note: '5 個模組已收進，其餘 66 個不裝（`docs/90-agent/judgements/2026-11-04-design-skills-survey.md:73`）', cite: C(226) },
    { id: 'S-skills-unjudged', source: 'skills-survey', name: '沒判過的三個候選：tw93/waza/design、create-design-md、onboarding-ux', path: '—', count: '3', read: '沒讀', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: 'census 第六節第 12 條', cite: C(397) },
    { id: 'S-od-checks', source: 'open-design', name: 'Open Design 檢查', path: '`skills/fankeel-design/catalog/include.json`', count: '3', read: '讀了', state: '已收進', where: '`skills/fankeel-design/catalog/include.json`、`skills/fankeel-design/catalog/exclude.json` 各 3 筆', layer: '參考', trigger: 'mockup 依 kind 取', note: '`docs/90-agent/judgements/2026-11-04-od-design-checks.md:72`', cite: C(227) },
    { id: 'S-skeletons', source: 'skeletons', name: '內部系統骨架截圖', path: '`docs/90-agent/reference/design-sources/skeletons.md`、`docs/90-agent/reference/design-sources/skeletons.jsonl`', count: '74 張保留（共 249 列）', read: '讀了', state: '已收進', where: '`docs/90-agent/reference/design-sources/skeletons.jsonl`；縮圖在 `skeletons/`', layer: '參考', trigger: '畫版型時依頁面骨架取', note: '逐張審過，排除 175 列只留 jsonl 的原因；只有非 closed 授權且保留的 41 張縮圖進 git，其餘 33 張保留圖只留列與說明', cite: C(227) },
    { id: 'S-catalog', source: 'catalog', name: '風格 catalog（taste-skill、impeccable、designer-skills）', path: '`skills/fankeel-design/catalog/`', count: 'include 96、exclude 72', read: '讀了', state: '已收進', where: '`skills/fankeel-design/catalog/include.json`', layer: '參考', trigger: 'include 依 kind；exclude 當自審清單', note: '出自 2026-10-27-design-catalog 決策', cite: C(228) },
    { id: 'S-saas-1103', source: 'taste', name: '2026-11-03 SaaS 兩份判決（41 個網頁設計 skill）', path: '`docs/90-agent/judgements/2026-11-03-saas-design-workflow.md`', count: '4 條', read: '讀了', state: '已收進', where: '`skills/fankeel-design/rules/operate.md:26`', layer: '產品', trigger: 'surface operate', note: '排除：另起一份 SaaS 指南（`docs/90-agent/judgements/2026-11-03-saas-design-workflow.md:76`）', cite: C(229) },
    { id: 'S-saas-rules', source: 'saas-rules', name: '2026-11-09 SaaS 網頁規則（OWASP、NIST、WCAG、GOV.UK、NN/g、Baymard 等）', path: '`docs/03-decisions/2026-11-09-saas-webapp-design-rules.md`', count: 'Draw 84、Review 84', read: '讀了', state: '已收進', where: '`skills/fankeel-design/rules/saas.md:12-120`', layer: '產品', trigger: '--saas，或 nature saas 且 surface operate', note: '排除：併進 operate、mockup 範本', cite: C(230) },
    { id: 'S-by-nature', source: 'by-nature', name: '2026-11-10 依專案性質', path: '`docs/03-decisions/2026-11-10-design-rules-by-nature.md`', count: '3 個檔', read: '讀了', state: '已收進', where: '`lib/designtraits.js:12`', layer: '產品', trigger: 'nature、surface', note: '排除：read 類、結帳類、UX 定律、陰影配方、Bento', cite: C(231) },
    { id: 'S-anthropics', source: 'anthropics-skills', name: '2026-11-10 anthropics/skills 借用', path: '`docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md`', count: '4 件做法', read: '讀了', state: '待決', where: 'cold read 已在 `skills/fankeel-ask/SKILL.md:215`', layer: '參考', trigger: '—', note: '不是畫面規則；其餘 3 件落地沒查', cite: C(232) },
    { id: 'S-flow', source: 'flow-judgements', name: '2026-11-12、11-24、11-25 三份流程判決', path: '`docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md`', count: '—', read: '讀了', state: '已收進', where: '部分：`skills/fankeel-design/SKILL.md:89-90`', layer: '參考', trigger: '—', note: '11-25 定下不裝 astryx、modern-web-guidance（:215），不再加提問關卡（:216）', cite: C(233) },
    { id: 'S-impeccable', source: 'impeccable', name: 'impeccable（本機 4.11.1）', path: '`~/.claude/plugins/cache/impeccable/`', count: '—', read: '只看結構', state: '當參考', where: '依 surface 選 mode：`skills/fankeel-design/design-guide.md:29`', layer: '產品', trigger: '手動 /impeccable critique', note: '排除：預設安裝、比稿、生圖、偵測器', cite: C(234) },
    { id: 'S-taste', source: 'taste', name: 'taste-skill 2.5.1', path: '`~/.claude/plugins/cache/taste-skill/`', count: 'catalog 51 筆', read: '只看結構', state: '當參考', where: '[taste] 標籤 mobile-web 7、operate 6 行', layer: '參考', trigger: '只給 landing 頁選用', note: '不裝、不做風格配方（`docs/03-decisions/2026-11-09-screen-jobs.md:8`）', cite: C(235) },
    { id: 'S-ux-engine', source: 'ux-engine', name: 'UX Engine（9 個 skill、4 個指令）', path: '—', count: '—', read: '本機沒有原始檔', state: '沒讀到', where: '只有描述：`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:546`', layer: '—', trigger: '—', note: '不採它的九分法（:563）；可逆動作用復原，不用確認框（:556）', cite: C(236) },
    { id: 'S-mwg', source: 'modern-web-guidance', name: 'GoogleChrome/modern-web-guidance', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: NO_INSTALL, cite: C(237) },
    { id: 'S-astryx', source: 'astryx', name: 'meta/astryx', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: NO_INSTALL, cite: C(237) },
    { id: 'S-diagram-design', source: 'diagram-design', name: 'cathrynlavery/diagram-design', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: DIAGRAM, cite: C(237) },
    { id: 'S-dts', source: 'designed-to-scale', name: 'designed-to-scale.vercel.app', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: DIAGRAM, cite: C(237) },
    { id: 'S-shadcn', source: 'shadcn-improve', name: 'shadcn/improve', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '要不要讀另外決定（design-34）', cite: C(237) },
    { id: 'S-homelab', source: 'homelab-diagram', name: 'Goblinmine/homelab-diagram', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: DIAGRAM, cite: C(237) },
];

// design-34：census brief 沒列的 13 份判決。前 5 份是 census :237 點名的；後 8 份是
// judgements 目錄裡 census 之前、和設計或圖表有關、census brief（:76-85）沒列的。
const JUDGEMENTS34 = [
    '2026-11-13-factory-v2-design-review',
    '2026-11-19-design-diverge-first',
    '2026-11-19-design-entry-gate',
    '2026-11-03-mockup-framework-lockin',
    '2026-11-10-self-drawn-brand-icons',
    '2026-11-25-diagram-design-reference',
    '2026-11-25-astryx-mwg-dts-architecture-diagrams',
    '2026-11-13-video-five-repos',
    '2026-11-10-homelab-diagram-polish',
    '2026-11-10-homelab-diagram-polish-rejudge',
    '2026-11-11-design-stage-agent-redesign',
    '2026-11-19-design-gate-wording',
    '2026-11-08-db-design-visual-diff',
];

// census :365-373 的 9 條相反；使用者逐條定之前先照現有規則（census :420 第 4 題）。
const CONTRARY = [
    [['p-05#4'], '送出後按鈕要變成不能按，還是保持可按但顯示忙碌、重複按不重送？'],
    [['p-04#4'], '表格勾選後換頁，勾選要留著還是清掉？'],
    [['p-28#2'], '等待回饋用哪一組秒數？'],
    [['p-03#5', 'p-14#3'], '滑過與按下的反應要不要比現在短？'],
    [['p-43#1'], '畫面上最大的數字或標題，要內文的 2 倍還是 1.3 倍？'],
    [['p-03#3'], '狀態標示用彩色膠囊還是灰圖示？'],
    [['p-62#3'], 'FAQ 一次只開一題，還是可以同時開多題？'],
    [['p-52#1', 'p-18#2', 'p-28#5', 'V-31#1', 'V-21#5'], '可逆的小動作要不要先改畫面再等伺服器？'],
    [['p-14#4'], '通知類動效可以例外拉長嗎？'],
];

// ui-guide.md 的小節 → 層與觸發。逐條沒判過，層照小節推定（census :245 只有總數）。
const UG_SECTIONS = {
    '層級與版面': ['產品', '永遠'],
    '色彩與對比': ['產品', '永遠'],
    '按鈕與操作': ['元件', '—'],
    '表單': ['場景', 'form-entry'],
    '資訊密度與文案': ['產品', '永遠'],
    '狀態回饋': ['場景', 'wait-feedback'],
    '導覽': ['產品', 'surface operate'],
    '排版與字體': ['產品', '永遠'],
    '數字與資料呈現': ['場景', 'browse-data'],
    '空狀態與其他': ['場景', 'first-run'],
    '其他': ['參考', '—'],
};

// census :221：AI 對話類做法待決；「先痛點」的開場是工作室賣點句，排除。
// 先痛點是第一句講痛（often、too many…），第二句才用 This is / The / Here 介紹作品。
const PAIN = /^[^.]*\b(often|still means|struggl\w*|overwhelm\w*|juggl\w*|too many|never connect|hard to)\b[^.]*\.\s+(This|The|Here)\b/i;
const AI = /\b(AI|agents?|LLM|chatbot|copilot|assistant)\b/;

function lines(rel) {
    const base = rel.startsWith('.fankeel/') ? DATA : ROOT;
    return fs.readFileSync(path.join(base, rel), 'utf8').split(/\r?\n/);
}

// 每列同一組欄位、同一個順序，rows.jsonl 才好 diff。
function rule(f) {
    return {
        id: f.id, source: f.source, kind: f.kind || 'rule', text: f.text || '', state: f.state,
        where: f.where || '', layer: f.layer || '—', trigger: f.trigger || '—', note: f.note || '',
    };
}

function uiGuide() {
    const out = [];
    let section = null;
    lines(UG).forEach((line, i) => {
        const h = line.match(/^## (.+)$/);
        if (h) { section = h[1].trim(); return; }
        const m = line.match(/^- \[ \] (.+)$/);
        if (!m) return;
        if (!UG_SECTIONS[section]) throw new Error(UG + ':' + (i + 1) + ': section ' + section + ' has no layer in UG_SECTIONS');
        const [layer, trigger] = UG_SECTIONS[section];
        out.push(rule({
            id: 'UG:' + (i + 1), source: 'ux-snacks', text: m[1].split('（count=')[0].trim(), state: '當參考',
            where: UG + ':' + (i + 1), layer, trigger, note: '層依小節「' + section + '」推定，沒有逐條判',
        }));
    });
    return out;
}

function uxerflow() {
    const out = [];
    let posts = false;
    lines(UXF).forEach((line, i) => {
        if (line.startsWith('## ')) { posts = line.startsWith('## every post'); return; }
        const cells = line.split('|').map((c) => c.trim());
        if (!posts || !/^\d+$/.test(cells[1] || '')) return;
        const caption = cells.slice(6, -1).join('|');
        const base = { id: 'UXF-' + cells[1], source: 'uxerflow', text: cells[4] + '：' + caption, where: UXF + ':' + (i + 1), layer: '參考' };
        if (PAIN.test(caption.trim())) out.push(rule({ ...base, state: '排除', layer: '—', note: '先痛點的開場是工作室賣點句（`docs/90-agent/judgements/2026-11-08-uxerflow-ux.md:77`）' }));
        else if (AI.test(caption)) out.push(rule({ ...base, state: '待決', note: 'AI 對話類做法待決（census :221）' }));
        else out.push(rule({ ...base, state: '當參考', note: '逐則沒判；census reader 判全帳號 40 則有可用做法（census :221）' }));
    });
    return out;
}

function uxDose() {
    const out = [];
    lines(UXD).forEach((line, i) => {
        const cells = line.split('|').map((c) => c.trim());
        if (!/^\d+$/.test(cells[1] || '')) return;
        const tag = cells[5];
        const kept = tag === 'RULE' || tag === 'PRIN';
        out.push(rule({
            id: 'UXD-' + cells[1], source: 'ux-dose', text: cells[4] + '：' + cells.slice(6, -1).join('|'),
            state: kept ? '當參考' : '排除', where: UXD + ':' + (i + 1), layer: kept ? '參考' : '—',
            note: kept ? '逐則沒對 rules；[ux-dose] 標籤已收進 universal 13 行、app 5 行（census :222）' : '不是畫面規則（' + tag + '：風格展示或 Figma 操作）',
        }));
    });
    return out;
}

// "p-52#1、p-18#2"、"V-14#1、#5"、"p-35#2～#4"、"p-45#3-4" → 一個編號一項。
function ids(spec) {
    const out = [];
    let page = null;
    const re = /([pV]-\d+)?#(\d+)(?:\s*[-～~]\s*#?(\d+))?/g;
    let m;
    while ((m = re.exec(spec)) !== null) {
        if (m[1]) page = m[1];
        if (!page) continue;
        for (let k = Number(m[2]); k <= Number(m[3] || m[2]); k++) out.push(page + '#' + k);
    }
    return out;
}

function expand(key, n) {
    if (key === 'G') return 'skills/fankeel-design/design-guide.md:' + n;
    if (key === 'UG') return UG + ':' + n;
    if (MODULES.includes(key)) return 'skills/fankeel-design/rules/' + key + '.md:' + n;
    return null;
}

// 判決的簡寫（G:112、UG:307、saas:38、app.md）→ repo 路徑；認不出就是 null。
function target(text) {
    const m = text.match(/(?<![A-Za-z-])(G|UG|[a-z][a-z-]*)(?:\.md)?:(\d+)/);
    const hit = m && expand(m[1], m[2]);
    if (hit) return hit;
    const f = text.match(/(?<![A-Za-z-])([a-z][a-z-]*)\.md/);
    return f && MODULES.includes(f[1]) ? 'skills/fankeel-design/rules/' + f[1] + '.md' : null;
}

function put(map, r, line) {
    const old = map.get(r.id);
    if (!old) { map.set(r.id, r); return; }
    old.note += (old.note ? '；' : '') + '也見 :' + line;
}

// 第五節：新與更精確，依場景卡、放回現有模組、純元件、只有編號分段。
function section5(all, from, to, map) {
    let mode = null;
    let layer = '—';
    let trigger = '—';
    for (let i = from; i < to; i++) {
        const line = all[i];
        const head = line.match(/^\*\*(.+)\*\*$/);
        if (head) {
            const t = head[1];
            if (t.startsWith('放回現有模組')) [mode, layer, trigger] = ['module', '產品', '—'];
            else if (t.startsWith('純元件做法')) [mode, layer, trigger] = ['component', '元件', '—'];
            else if (t.startsWith('只有編號')) [mode, layer, trigger] = ['bare', '—', '—'];
            else [mode, layer, trigger] = ['scene', '場景', t.split('｜')[0].trim()];
            continue;
        }
        if (mode === 'module' && !line.startsWith('- ') && line.trim().endsWith('：')) { trigger = line.trim().slice(0, -1); continue; }
        if (!mode || !line.startsWith('- ')) continue;
        const where = DMHQ + ':' + (i + 1);
        if (mode === 'bare') {
            const kind = line.startsWith('- 新') ? '新' : '更精確';
            for (const id of ids(line)) put(map, rule({ id, source: 'designmotionhq', state: '沒讀到', where, note: '判決只有編號（' + kind + '），內文要補讀 site/（design-29）' }), i + 1);
            continue;
        }
        const m = line.match(/^- (.+)〔([^〔]+)〕\s*$/);
        if (!m) throw new Error(where + ': no 〔編號｜狀態〕');
        for (const seg of m[2].split('；')) {
            const bar = seg.indexOf('｜');
            if (bar < 0) continue;
            const status = seg.slice(bar + 1).trim();
            const note = (mode === 'component' ? '純元件規格，不注入設計站（判決 :190）；' : '未落地；') + status;
            for (const id of ids(seg.slice(0, bar))) put(map, rule({ id, source: 'designmotionhq', text: m[1].trim(), state: '當參考', where, layer, trigger, note }), i + 1);
        }
    }
}

// 第六節：和現有規則相反的表。已在第五節的編號只補一句，不改狀態。
function section6(all, from, to, map) {
    for (let i = from; i < to; i++) {
        const cells = all[i].split('|').map((c) => c.trim());
        if (cells.length < 6 || !/^[pV]-\d+#/.test(cells[1])) continue;
        const [, who, says, current, verdict] = cells;
        for (const id of ids(who)) {
            const old = map.get(id);
            if (old) { old.note += '；相反的一部分（:' + (i + 1) + '）：' + says + '，處置 ' + verdict; continue; }
            map.set(id, rule({
                id, source: 'designmotionhq', text: says, state: verdict.startsWith('待決') ? '待決' : '排除',
                where: DMHQ + ':' + (i + 1), note: '和現有規則相反：' + current + '；處置 ' + verdict,
            }));
        }
    }
}

// 第七節：重複對照表。沒有編號的（V-22（4 條））用 #d1… 佔位。
function section7(all, from, to, map) {
    for (let i = from; i < to; i++) {
        if (!all[i].startsWith('- ')) continue;
        const body = all[i].replace(/^- [^：]+：/, '');
        for (const part of body.split('；')) {
            for (const piece of part.split(/、(?=[pV]-\d)/)) {
                const arrow = piece.indexOf('→');
                const lhs = arrow < 0 ? piece : piece.slice(0, arrow);
                const rhs = arrow < 0 ? piece : piece.slice(arrow + 1);
                let got = ids(lhs);
                if (!got.length) {
                    const p = lhs.match(/([pV]-\d+)(?:（(\d+) 條）)?/);
                    if (!p) continue;
                    got = Array.from({ length: p[2] ? Number(p[2]) : 1 }, (_, k) => p[1] + '#d' + (k + 1));
                }
                const hit = target(rhs);
                for (const id of got) {
                    const r = hit && /:\d+$/.test(hit)
                        ? rule({ id, source: 'designmotionhq', text: '（重複，判決只給編號）', state: hit.startsWith(UG) ? '當參考' : '已收進', where: hit, note: '重複（:' + (i + 1) + '）' })
                        : rule({ id, source: 'designmotionhq', text: '（重複，判決只給編號）', state: '已收進', where: DMHQ + ':' + (i + 1), note: '重複；判決' + (hit ? '對到 ' + hit + '，沒給行號' : '沒給對到哪一行') });
                    put(map, r, i + 1);
                }
            }
        }
    }
}

// design-29：Task 2 補讀 site/ 後寫的內文，蓋過只有編號的列，或補上判決沒交代的列。
function applyFill(map) {
    const file = path.join(HERE, 'dmhq-fill.json');
    if (!fs.existsSync(file)) return;
    for (const f of JSON.parse(fs.readFileSync(file, 'utf8'))) {
        const why = f.why === 'unaccounted' ? '判決沒交代狀態（census :382）' : '判決原本只有編號（designmotionhq 判決 :508-509）';
        map.set(f.id, rule({ id: f.id, source: 'designmotionhq', text: f.text, state: f.state, where: f.where, layer: f.layer, trigger: f.trigger, note: [why, f.status, f.note].filter(Boolean).join('；') }));
    }
}

function contrary(map) {
    for (const [list, ask] of CONTRARY) {
        for (const id of list) {
            const r = map.get(id);
            if (!r) throw new Error('contrary ' + id + ' is not in ' + DMHQ);
            r.state = '待決';
            r.note = '相反，先照現有規則（census :420）；要問：' + ask + (r.note ? '；' + r.note : '');
        }
    }
}

function designmotionhq() {
    const all = lines(DMHQ);
    const at = (p) => {
        const i = all.findIndex((l) => l.startsWith(p));
        if (i < 0) throw new Error(DMHQ + ': no ' + p);
        return i;
    };
    const [s5, s6, s7, s8] = ['### 五、', '### 六、', '### 七、', '### 八、'].map(at);
    const map = new Map();
    section5(all, s5, s6, map);
    section6(all, s6, s7, map);
    section7(all, s7, s8, map);
    applyFill(map);
    contrary(map);
    return [...map.values()];
}

// design-29：判決的 reader 把每篇 Key insights 由 #1 編起，Do / Don't 接著續編。
// 這是推定，Task 2 拿已有內文的編號核對。
function numbered(file) {
    const all = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    const from = all.findIndex((l) => l.trim() === 'Key insights');
    const out = [];
    // A page without Key insights would otherwise drop out of --list unseen; name it instead.
    if (from < 0) throw new Error(file + ': no Key insights section');
    let dos = false;
    for (let i = from + 1; i < all.length; i++) {
        const t = all[i].trim();
        if (t === 'Do / Don\'t') { dos = true; continue; }
        if (dos ? !/^(Do|Don't):/.test(t) : !t) break;
        out.push({ line: i + 1, text: t });
    }
    return out;
}

function list(from, to) {
    const known = new Map(designmotionhq().map((r) => [r.id, r]));
    const site = path.join(DATA, SITE);
    for (const f of fs.readdirSync(site).filter((n) => /^p-\d\d-.+\.md$/.test(n)).sort()) {
        const page = Number(f.slice(2, 4));
        if (page < from || page > to) continue;
        numbered(path.join(site, f)).forEach((x, k) => {
            const id = 'p-' + f.slice(2, 4) + '#' + (k + 1);
            const r = known.get(id);
            const mark = !r ? '—' : r.state === '沒讀到' ? 'bare' : r.state;
            console.log([id, mark, SITE + '/' + f + ':' + x.line, x.text.slice(0, 120), r ? r.text : ''].join('\t'));
        });
    }
}

function collect() {
    const judged = JUDGEMENTS34.map((name) => ({
        id: 'J-' + name, source: 'judgement', name: '判決 ' + name, path: '`docs/90-agent/judgements/' + name + '.md`',
        count: '—', read: '只看到檔名', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '要不要讀另外決定（design-34）', cite: C(237),
    }));
    return { sources: [...SOURCES, ...judged], rules: [...uiGuide(), ...uxerflow(), ...uxDose(), ...designmotionhq()] };
}

function sourceRow(s) {
    return rule({ id: s.id, source: s.source, kind: 'source', text: s.name, state: s.state, where: s.where, layer: s.layer, trigger: s.trigger, note: [s.note, '出處 ' + s.cite].join('；') });
}

function sourcesMd(sources, rules) {
    const cell = (s) => String(s === undefined || s === '' ? '—' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const out = [
        '---',
        'status: generated',
        'source_of_truth: generated-by docs/90-agent/reference/design-sources/build.js',
        '---',
        '',
        '# 設計來源去向表',
        '',
        '程式生成，不要手改：改 `docs/90-agent/reference/design-sources/build.js` 的來源表或 `docs/90-agent/reference/design-sources/dmhq-fill.json`，再跑 `node docs/90-agent/reference/design-sources/build.js`。',
        '逐條的索引是 `docs/90-agent/reference/design-sources/rows.jsonl`，一列一條規則或一個來源。',
        '欄位是 id、source、kind、text、state、where、layer、trigger、note。',
    ];
    if (fs.existsSync(path.join(HERE, 'html.js'))) out.push('依來源、層、狀態篩選的頁：[design-sources/index.html](design-sources/index.html)。');
    out.push(
        '',
        '狀態五種：已收進（寫 path:line）、當參考（有檔案但沒有 agent 載入）、排除（附原因）、待決、沒讀到。',
        '條數照 census 判決第一節原表抄（`' + CENSUS + ':213`），不重新數。',
        '來源欄方括號裡是標籤，rows.jsonl 的 source 欄用同一個字。',
        '',
        '| 來源 | 本機路徑 | 條數 | 讀了沒 | 寫進哪裡 |',
        '|---|---|---|---|---|',
    );
    for (const s of sources) {
        out.push('| ' + [s.name + ' [' + s.source + ']', s.path, s.count, s.read, s.state + '：' + s.where + (s.note ? '；' + s.note : '')].map(cell).join(' | ') + ' |');
    }
    const counted = [...new Set(rules.map((r) => r.source))].join('、');
    out.push(
        '',
        '逐條索引涵蓋 ' + counted + '；各狀態的條數看 rows.jsonl 或篩選頁，這頁不重抄，補讀內文時這頁不必跟著變。',
    );
    out.push(
        '',
        '## 推定與落差',
        '',
        '- ui-guide 的層依小節推定，沒有逐條判；census 的逐條分類只有總數（`' + CENSUS + ':245`）。',
        '- uxerflow 逐則的狀態用說明文字比對：第一句講痛點、第二句才介紹作品的記排除，講 AI 的記待決，其餘當參考。',
        '- census reader 數的是 40 則可用、37 則先痛點（`' + CENSUS + ':221`），和上表不同時以 census 為準。',
        '- ux_dose 逐則依語料的標籤：RULE、PRIN 當參考，STYLE、TOOL 排除。',
        '- designmotionhq 的列數不會等於 513：判決自己寫 p-31～45 編號對不起來、V-21～31 壓縮版無法重數（`' + DMHQ + ':127`、`' + DMHQ + ':132`）。',
        '- 同一條合併多個編號時，每個編號一列；重複表裡沒有編號的用 #d1 起的佔位。',
        '- 和現有規則相反的 9 條標待決，畫面先照現有規則（`' + CENSUS + ':420`）。',
        '',
    );
    return out.join('\n');
}

function main(argv) {
    if (argv[0] === '--list') return list(Number(argv[1]), Number(argv[2]));
    const { sources, rules } = collect();
    const all = [...sources.map(sourceRow), ...rules];
    fs.writeFileSync(path.join(HERE, 'rows.jsonl'), all.map((r) => JSON.stringify(r)).join('\n') + '\n');
    fs.writeFileSync(path.join(HERE, '..', 'design-sources.md'), sourcesMd(sources, rules));
    const html = path.join(HERE, 'html.js');
    if (fs.existsSync(html)) fs.writeFileSync(path.join(HERE, 'index.html'), require(html).page(all));
    const tally = {};
    for (const r of rules) tally[r.source] = (tally[r.source] || 0) + 1;
    console.log('rows.jsonl: ' + all.length + ' rows — ' + Object.entries(tally).map(([k, n]) => k + ' ' + n).join(', '));
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { STATES, LAYERS, JUDGEMENTS34, ids, target, numbered };
