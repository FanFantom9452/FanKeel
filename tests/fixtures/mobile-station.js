#!/usr/bin/env node
'use strict';
// A real station (scripts/station.js serve) on fake data, for shooting the phone page /m:
//
//   node tests/fixtures/mobile-station.js [--port 28889] [--empty-ask] [--no-local] [--jussay=false|true|null|slow] [--idle 10]    then  node scripts/render.js --config
//
// --empty-ask: lab holds no gate, so 等你 is empty. render.json's m-ask-empty is served by a second
// copy of this fixture on its own port: node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local
// --no-local: this computer holds no local running session (a77ac400 is not seeded), so the 進度 panel's local
// list is empty and /m#/progress lists the peer rows, the handed-over ones (render.json m-away, m-away-long)
// among them. That copy is the one on port 28891, shared with m-ask-empty.
// --jussay: what phone.json and mobile.json say of JUSSAY (lib/jussay.js installed), whatever this machine has:
// false by default (render.json m-attach, the greyed mic), true (m-attach-jussay-on, port 28896), null, the check
// threw (m-attach-jussay-null, port 28895), or slow: false, every phone.json answered 3 s late, so the composer's
// skeleton mic is on screen first (m-attach-mic-wait, port 28892).
// --push on|subscribed: notify.push is on in this machine's profile, so /station/push/key answers on with a key and
// /m draws the lock-screen notice control (render.json m-push, m-push-305, port 28898). `on` is the phone not yet
// subscribed (headless Chrome's own getSubscription is null); `subscribed` (m-push-subscribed, port 28899) injects a
// getSubscription that answers a fake one into /m, because no push service answers a headless browser. `press`
// (m-push-press, port 28900) is design flow F1 walked headless: Notification.requestPermission answers granted and
// PushManager.subscribe answers a fake subscription (an allowlisted fcm.googleapis.com endpoint, key bytes of the
// right length, so the real /station/push/subscribe takes it); getSubscription is null until subscribe() ran. A phone is a
// paired device and posts with no nonce; this fixture is read from loopback, where the route wants one, so the fake adds the
// nonce station-data.js hands out to that one POST.
//
// It exits after --idle minutes with no request (10 by default; 0 never).
// Ctrl+C stops it and removes its scratch config dir. The default port is not 28888 so it never
// collides with the station already running on this machine. What /m draws, at the time of the
// request: this computer `office` (Desktop with RC, two CLI rows, one RC ended), `lab` paired
// and answering (a running task, a held gate for 等你, a CLI row, RC connected and ended), and
// `laptop` paired but offline, seen two hours ago (its rows as `was`, 最後看到). Tailscale and
// the other computers are fakes, as in tests/station-peers.test.js; nothing leaves the machine.
// Accounts (the phone's badge and chips): office signs in as ACCT_A, named in station.accounts with
// a name over 10 characters; lab and laptop run under ACCT_B, left unnamed; lab-run-1's account
// could not be read (accountId null, the 帳號不明 state).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const profile = require('../../lib/profile.js');
const { serve } = require('../../scripts/station.js');
const station = require('../../lib/station.js');
const mobile = require('../../lib/mobile.js');
const registry = require('../../lib/registry.js');
const phone = require('../../lib/phone.js');

const argPort = process.argv.indexOf('--port');
const EMPTY_ASK = process.argv.includes('--empty-ask');
const NO_LOCAL = process.argv.includes('--no-local');
const PORT = argPort > 0 ? Number(process.argv[argPort + 1]) : 28889;
const JUSSAY = (process.argv.find((a) => a.startsWith('--jussay=')) || '--jussay=false').slice(9);
const PUSH = (process.argv.find((a) => a.startsWith('--push=')) || (process.argv.includes('--push') ? '--push=' + process.argv[process.argv.indexOf('--push') + 1] : '--push=')).slice(7);
if (PUSH && PUSH !== 'on' && PUSH !== 'subscribed' && PUSH !== 'press') throw new Error('--push takes on, subscribed or press, not ' + PUSH);
const VOICE = { false: false, true: true, null: null, slow: false };
if (!(JUSSAY in VOICE)) throw new Error('--jussay takes false, true, null or slow, not ' + JUSSAY);
require('../../lib/jussay.js').installed = () => VOICE[JUSSAY];
// Minutes with no request before the fixture exits on its own; --idle 0 never
// does. One an agent started by hand and forgot held port 28893 into land's
// suite on 2026-11-11 (judgement 2026-11-10-land-close-agent-residue).
const IDLE_MIN = require('./idle-arg.js').idleMinutes(process.argv);
const SELF = 'office.fake.ts.net';
const LAB = 'lab.fake.ts.net';
const LAPTOP = 'laptop.fake.ts.net';
const min = (m) => Date.now() - m * 60e3;
const ACCT_A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const ACCT_B = '1e4feb89-d534-453c-933a-d6fdfabaec86';

// Handed-over rows (render.json m-away, m-away-long, on the --no-local copy) built the way a station builds them: registry
// data through lib/station.js awayFieldsOf (the clip to 120 chars) then lib/mobile.js rowOf/awayOf.
function handedRows() {
    const at = new Date(min(30)).toISOString();
    const reg = [
        { sessionId: 'lab-away-1', task: '交棒後跑完 WER 評估', stuck: [{ at, why: 'pip install 要網路，lab 的 proxy 沒回應', run: 'pip install jiwer' }] },
        { sessionId: 'lab-away-long', task: '交棒後重訓 Whisper small 的 LoRA',
            stuck: [{ at, why: '找不到評估集的路徑 D:\\lab\\Jussay-ASR\\data\\common_voice_19_zh_tw\\validated_sentences_with_speaker_metadata_and_license_notes.tsv，資料夾在上次整理時被移走，後面的步驟都等這個檔案', run: 'python scripts/evaluate.py --manifest D:\\lab\\Jussay-ASR\\data\\common_voice_19_zh_tw\\validated_sentences_with_speaker_metadata_and_license_notes.tsv --model checkpoints/whisper-small-lora-epoch-12 --batch-size 16 --beam 5' }] },
    ].map((d) => Object.assign({ state: 'live', project: 'Jussay-ASR', stage: 'build', route: ['survey', 'design', 'plan', 'build'], updated: min(6), account: ACCT_B, handoverAt: new Date(min(42)).toISOString() }, d));
    const sessions = reg.map((d) => Object.assign({}, d, station.awayFieldsOf(d)));
    return mobile.mobileModel({ registries: [{ root: 'D:\\lab\\Jussay-ASR', sessions }] }, Date.now(), 'lab').tasks;
}

const task = (id, o) => Object.assign({ id, root: 'D:\\lab\\proj', task: 'task ' + id, project: 'proj', stage: 'build', route: ['survey', 'build', 'verify'], gate: false, updated: min(3), state: 'running', attached: false, background: [], last: null, holdUntil: null }, o);
const unreg = (id, o) => Object.assign({ id, cwd: 'D:\\work\\' + id, entrypoint: 'cli', name: '', status: 'idle', bridge: false, started: min(40) }, o);

function labBody() {
    const gate = { id: 'lab-gate-1', root: 'D:\\lab\\Jussay-ASR', task: '仿 Breeze ASR 25 的 Whisper 繁中聽寫模型微調', project: 'Jussay-ASR', stage: 'design', route: ['survey', 'design', 'plan', 'build'], accountId: ACCT_B };
    return {
        host: 'lab', at: Date.now(), device: null, others: [],
        gates: EMPTY_ASK ? [] : [Object.assign({}, gate, { questions: [{ question: '評估集要用 Common Voice 19 的 zh-TW 還是自己錄的 200 句？', options: [{ label: 'Common Voice 19', description: '用公開語料，不必自己錄音。Common Voice 19 的 zh-TW 有現成的講者資料與授權說明，評估結果可以和其他論文直接比較；缺點是口音和錄音環境跟實際使用者差得比較遠，模型在真實場景的表現可能被高估，所以看到好數字也要保留一點懷疑。' }, { label: '自己錄的 200 句' }] }], since: min(4), until: Date.now() + 22 * 60e3 })],
        tasks: [
            task('lab-gate-1', Object.assign({}, gate, { gate: !EMPTY_ASK, state: EMPTY_ASK ? 'running' : 'gate', updated: min(4) })),
            task('lab-run-1', { root: 'F:\\ymlab\\SBIR\\ProjectWorkspace', task: '期中報告的實驗數據表重跑', project: 'Trovara', updated: min(2), accountId: null }),
        ].concat(handedRows()),
        stopped: [], done: [],
        unregistered: [unreg('lab-cli-1', { cwd: 'D:\\lab\\notebooks', name: '整理 WER 圖表', status: 'busy', bridge: true, started: min(25), accountId: ACCT_B })],
        rc: {
            live: [{ id: 'lab-cli-1', kind: 'unreg', task: '', name: '整理 WER 圖表', cwd: 'D:\\lab\\notebooks', entrypoint: 'cli', status: 'busy', started: min(25), accountId: ACCT_B }],
            ended: [{ id: 'lab-rc-old', kind: 'unreg', task: '', name: '下載資料集', cwd: 'D:\\lab\\data', entrypoint: 'claude-desktop', at: min(300), accountId: ACCT_B }],
        },
    };
}

const LAPTOP_SEEN = min(120);
const laptopLast = {
    host: 'laptop', at: LAPTOP_SEEN, device: null, others: [], gates: [], stopped: [], done: [],
    tasks: [task('laptop-run-1', { root: 'C:\\Users\\me\\thesis', task: '論文第三章圖表改版', project: 'thesis', stage: 'verify', updated: LAPTOP_SEEN - 5 * 60e3, accountId: ACCT_B })],
    unregistered: [unreg('laptop-desk-1', { entrypoint: 'claude-desktop', cwd: 'C:\\Users\\me\\notes', name: '讀書會筆記', started: LAPTOP_SEEN - 30 * 60e3, accountId: ACCT_B })],
    rc: { live: [], ended: [] },
};

// tailscale CLI as tests/station-peers.test.js fakes it: this machine, lab and laptop on the tailnet.
function tailscaleRun() {
    let proxy = null;
    const status = { BackendState: 'Running', Self: { DNSName: SELF + '.' }, Peer: { a: { DNSName: LAB + '.', Online: true }, b: { DNSName: LAPTOP + '.', Online: false } } };
    return (args) => {
        const a = args.join(' ');
        if (a === 'status --json') return { status: 0, stdout: JSON.stringify(status), stderr: '' };
        if (a === 'serve status --json') return { status: 0, stdout: proxy ? JSON.stringify({ Web: { [SELF + ':443']: { Handlers: { '/': { Proxy: proxy } } } } }) : '{}', stderr: '' };
        const bg = /^serve --bg (\d+)$/.exec(a);
        if (bg) { proxy = 'http://127.0.0.1:' + bg[1]; return { status: 0, stdout: '', stderr: '' }; }
        if (a === 'serve --https=443 off' || /^serve .*off$/.test(a)) { proxy = null; return { status: 0, stdout: '', stderr: '' }; }
        return { status: 1, stdout: '', stderr: 'unexpected: ' + a };
    };
}

async function peerSend(o) {
    if (o.url.startsWith('https://' + LAB + '/')) return { status: 200, headers: { 'content-type': 'application/json' }, body: Buffer.from(JSON.stringify(labBody())) };
    throw new Error('connect ETIMEDOUT');
}

function seed(cfg) {
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    // One local project with one running session the phone has not attached (render.json m-attach): the last
    // chat line is the desktop's, so lib/phone.js stateOf reads it as running, and /station/phone.json answers 200.
    const ws = path.join(path.dirname(cfg), 'ws');
    registry.ensureLayout(ws);
    if (!NO_LOCAL) registry.writeSession(ws, 'a77ac400', { active: true, task: '本機任務：手機尚未接手', stage: 'build', route: ['survey', 'build', 'verify'], claims: [], started: new Date(min(20)).toISOString(), updated: new Date().toISOString(), configDir: cfg });
    if (!NO_LOCAL) phone.append(ws, 'a77ac400', { role: 'desktop', text: '跑一次測試', at: min(1) });
    // roots.json lists only that project: no first-run drive scan, and no real registry on the page.
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: new Date().toISOString() }) + '\n');
    if (!profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok) throw new Error('station.remote not written');
    if (!profile.write(profile.machineFile(cfg), 'station.accounts', ACCT_A.slice(0, 8) + '=研究室共用帳號-第一組').ok) throw new Error('station.accounts not written');
    if (PUSH && !profile.write(profile.machineFile(cfg), 'notify.push', 'on').ok) throw new Error('notify.push not written');
    // This config dir's signed-in account, the one every office row runs under.
    fs.writeFileSync(path.join(cfg, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: ACCT_A } }));
    // lib/live.js reads Claude Code's sessions/<pid>.json and keeps only running pids: this one.
    // Each cwd is walked up for a registry (lib/station.js discover), so none sits on a real drive's tree.
    const live = [
        { sessionId: 'office-desk-1', cwd: 'Z:\\fake\\VoiceLedger', entrypoint: 'claude-desktop', name: '記帳語音輸入的錯字', status: 'busy', bridgeSessionId: 'bridge-1', startedAt: min(15) },
        { sessionId: 'office-cli-1', cwd: 'Z:\\fake\\scratch', entrypoint: 'cli', name: '', status: 'idle', startedAt: min(90) },
        { sessionId: 'office-cli-2', cwd: 'Z:\\fake\\site', entrypoint: 'cli', name: '部落格 RSS 修正', status: 'busy', startedAt: min(8) },
        { sessionId: 'a77ac400', cwd: ws, entrypoint: 'cli', name: '', status: 'busy', startedAt: min(20) },
    ].filter((s) => !(NO_LOCAL && s.sessionId === 'a77ac400'));
    live.forEach((s, i) => fs.writeFileSync(path.join(cfg, 'sessions', (process.pid + i) + '.json'), JSON.stringify(Object.assign({ pid: process.pid }, s))));
    fs.writeFileSync(path.join(cfg, 'fankeel', 'rc-seen.json'), JSON.stringify({ sessions: [{ id: 'office-rc-old', kind: 'unreg', name: '整理照片', cwd: 'Z:\\fake\\photos', entrypoint: 'claude-desktop', task: '', last: min(180), accountId: ACCT_A }] }));
    fs.writeFileSync(path.join(cfg, 'fankeel', 'peers.json'), JSON.stringify({ peers: [
        { dnsName: LAB, name: 'lab', token: 'L'.repeat(43), paired: min(7 * 1440), seen: null, last: null },
        { dnsName: LAPTOP, name: 'laptop', token: 'P'.repeat(43), paired: min(7 * 1440), seen: LAPTOP_SEEN, last: laptopLast },
    ] }));
}

const getJson = (port, p) => new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path: p }, (res) => {
        let t = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { t += c; });
        res.on('end', () => { try { resolve(JSON.parse(t)); } catch (e) { reject(e); } });
    }).on('error', reject);
});

async function main() {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-mobile-fixture-'));
    const cfg = path.join(base, 'cfg');
    seed(cfg);
    // gather() takes the cwd as a lead; the scratch dir has no registry in it.
    process.chdir(base);
    if (JUSSAY === 'slow') {
        // scripts/station.js keeps its server to itself; its handler is wrapped where it is made.
        const create = http.createServer;
        http.createServer = (h) => create((req, res) => (req.url.startsWith('/station/phone.json') ? void setTimeout(() => h(req, res), 3000) : h(req, res)));
    }
    if (PUSH === 'subscribed' || PUSH === 'press') {
        const create = http.createServer;
        const FAKE = PUSH === 'subscribed'
            ? '<script>PushManager.prototype.getSubscription = () => Promise.resolve({ endpoint: "https://fcm.googleapis.com/fake", unsubscribe: () => Promise.resolve(true) });</script>'
            : '<script>(() => { let sub = null; const buf = (n) => Uint8Array.from({ length: n }, (_, i) => i + 1).buffer;'
                + ' Notification.requestPermission = () => Promise.resolve("granted");'
                + ' PushManager.prototype.getSubscription = () => Promise.resolve(sub);'
                + ' const f0 = window.fetch; window.fetch = async (u, i) => { if (String(u).includes("/station/push/subscribe") && i && i.body instanceof URLSearchParams) { const m = /"nonce":\s*"([0-9a-f]+)"/.exec(await (await f0("/station/station-data.js")).text()); if (m) i.body.set("nonce", m[1]); } return f0(u, i); };'
                + ' PushManager.prototype.subscribe = () => Promise.resolve(sub = { endpoint: "https://fcm.googleapis.com/fake", getKey: (k) => buf(k === "p256dh" ? 65 : 16), unsubscribe: () => { sub = null; return Promise.resolve(true); } }); })();</script>';
        http.createServer = (h) => create((req, res) => {
            if (req.url === '/m' || req.url.startsWith('/m?')) {
                const end = res.end.bind(res);
                res.end = (b, ...r) => end(typeof b === 'string' ? b.replace('<head>', () => '<head>' + FAKE) : b, ...r);
            }
            h(req, res);
        });
    }
    const s = await serve({ configDir: cfg, port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false, tailscaleRun: tailscaleRun(), probeGet: async () => ({ status: 401 }), peerSend });
    // exit, not stop: the idle timer calls process.exit itself.
    process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (e) { /* a held file; tmp-clean gets it */ } });
    const stop = () => { s.close(); process.exit(0); };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    const port = Number(new URL(s.url).port);
    // lab's first read is in flight after the first request; wait for it so the first shot has it.
    for (let i = 0; i < 100; i++) {
        const j = await getJson(port, '/station/mobile.json');
        if (j.machines.some((x) => x.name === 'lab' && x.state === 'on')) break;
        await new Promise((r) => setTimeout(r, 100));
    }
    process.stdout.write('http://127.0.0.1:' + port + '/m\n');
}

main().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });
