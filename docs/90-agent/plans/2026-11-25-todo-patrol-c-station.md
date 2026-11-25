---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 C：station 頁首、/m gate 響鈴與重拍 Implementation Plan

**Goal:** 頁首在 2.5 倍字下換行不溢出（station-117），/m 頁在等你多出新 gate 時響一聲、震一下（notify-3，只走 Tailscale），然後在 A、B 落地、28888 換上新版本之後一次重建、重拍盤點五頁與 station-ui-12 的格，派 render reviewer 判到 ship（station-ui-12、station-ui-24）。
**Architecture:** Task 1 只改 `Shell.tsx` 頂列的 flex（`h-14` → `min-h-14 flex-wrap`，nav 加 `min-w-0`），以 render `--stress` 對 focus fixture 的 f-gate-survey 前後各拍一次證明 `overflow shell-header x` 消失，並 build、commit bundle。Task 2 在 `Mobile.tsx` 加 `useGateChime`：吃 `/station/mobile.json` 的 model（session 頁時另開一條 5 秒的讀），第一次讀只記下已有的 gate，之後多出沒見過的 `gate && !was` 列就用 Web Audio 響 0.6 秒、`navigator.vibrate`、分頁標題換成第一題 question；聲音要一次點擊解鎖，解鎖前等你頂上一行字說明。Task 3 在 session 內：重建 bundle、等 land 的 release 把 28888 換新、拍 scratch 設定的格（含 `--stress`）、派 `fankeel:fankeel-render-reviewer`、記四份第五輪 plan 的 ledger，最後用一個真 gate 請使用者在手機上確認響了。
**Tech Stack:** Node >= 22.13（`package.json` engines）；station-ui 的 `vite` 8.3.8、`react` 19.3.1、`tailwindcss` 4.3.5、`typescript` 7.0.2、`vitest` 5.1.0（`station-ui/package.json`，版本釘死）；Web Audio `AudioContext` 與 `navigator.vibrate`，瀏覽器內建，不加套件；`scripts/render.js` 走本機 Chrome。
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

index 的 build order：C 在 A、B 落地之後才開始（重拍要拍 A 的 GatePage 與 B 的 Pane 改動之後的頁）。upstream binds：每個 task 的 brief 讀它的 TODO 條目到最後一筆紀錄，條目的 完成條件 比本 plan 多說的，以條目為準。

## Global Constraints

- `assets/station-v2/` 只由 `npm --prefix station-ui run build` 產生，不手改（`CONTRIBUTING.md:26` 的同一原則；index：C 是唯一 owns 它的組）。
- `assets/station-v2/app.js` 至多 841,854 bytes（`tests/station-bundle-size.test.js:23`-`:29`）；aceb1ea65 是 800,047 bytes。bundle 夾的檔名與檔數由 `tests/station-v2-bundle.test.js` 鎖住。
- `.fankeel/render.json` 每格的 `ready`／`act` 名字都要在出貨的 bundle 裡（`tests/station-v2-render-json.test.js`）；這組不改 render.json（B owns 它），重拍用 scratch 裡自己的設定檔。
- station-ui 的 devDependencies 全部釘死；不加、不升任何套件。根目錄 `package.json` 沒有 `"dependencies"`。
- Shell 的點擊區：每個可點的盒子至少 44x44、相鄰隔 8px；左右只用邏輯屬性（`ms-`、`inset-x`），上下照實體寫（`Shell.tsx:3`）。
- notify-3：不經第三方伺服器，不用 Web Push（`PushManager`、`showNotification`）、不加 service worker 的推播；`lib/`、`scripts/`、`hooks/` 仍不得出現 `lib/notify.js` 或 `ntfy`（`tests/notify-gone-lib.test.js:16`-`:26`），`scripts/station.js` 與 `lib/mobile.js` 不得出現 `notify.`（`tests/notify-gone-station.test.js:12`-`:16`）。`tests/notify-gone-*.test.js` 依新設計更新，不刪（notify-3.md:17）。
- `FANKEEL_BROWSER` 給 Chrome 完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`；給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG。`render.js` 接受並忽略 `--session`。
- 不要 `find`／`grep` 進 `station-ui/.fankeel/`。共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 前跑 `git diff --cached --name-only`，只能出現這個 task 的 Files 路徑，多了別人的檔就停下回報。
- commit 訊息符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- TODO 條目不在 task 裡改：關檔與附記都在 land 由 `record.js write` 印的 `todo.js done` 行與 `todo.js amend --append` 做（index：「Each task closes its TODO entries through `record.js write` at land」）。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/`（先 `mkdir -p`）；shell 狀態不跨呼叫，每個用到 `$R` 的 block 自己重設。
- 派出去的 implementer 只跑自己的測試指令；`suite.js --fast` 由 build session 在 commit 一組前跑。版本號與 plugin update 是 land 的 release 做的事，build 不 bump。

## Risks

- 「overflow shell-header x」是 verify-2 在 stress 下看到、沒拍基準圖的舊問題（verify-2.md:15），修之前可能已不重現 — Task 1 — Step 1 先在改之前拍一次 stress；`f-gate-survey.stress.json` 沒有 `shell-header` 就停下回報兩張 stress.json，不改 Shell.tsx。
- 頂列在一般字下也被換成兩行，改變了現在的樣子 — Task 1 — Step 4 同時拍不加 stress 的 1280 與 640 寬，`shell-header` 的高要仍是 56px（`.layout.json` 的 rect 第四個數），否則停下回報。
- Task 1 的 build 把工作樹裡別人的半成品包進 bundle — Task 1 — Step 3 build 前 `git status --porcelain station-ui/src` 只能列 `Shell.tsx`；Task 2 的 Interfaces Consumes Task 1 的 bundle，所以排在 Task 1 之後，不會同時改 `station-ui/src`。
- 瀏覽器不讓沒被點過的頁出聲（autoplay 政策），iPhone Safari 沒有 `navigator.vibrate` — Task 2 — 聲音在第一次 `pointerdown`／`keydown` 才建 `AudioContext` 並 `resume()`；`vibrate` 用 `?.` 呼叫；解鎖前等你頂上的 `m-chime` 一行照實說，不假裝會響。
- 手機鎖著或 /m 在背景時頁面被凍住，輪詢停了，不會響 — Task 2、Task 3 — 這是使用者在 survey gate 選的取捨（design §1 notify-3）：`m-chime` 那行寫明；land 把取捨附記進 notify-3，鎖屏那半的 完成條件 留著開，notify-3 不關。
- session 頁時 `list` 停讀（`Mobile.tsx:467`），那段時間開出的 gate 不會響 — Task 2 — `side` 在 session 頁另讀 `/station/mobile.json`（5 秒），兩條讀只有一條在跑；`seen` 只加不減，切回時舊資料不會把已見過的 gate 再響一次。
- 這組沒有 own 任何 vitest 檔（`Mobile.test.tsx`、`Shell.test.tsx` 不在 owns），gate 響鈴的邏輯只能用 node 讀原始碼的測試守 — Task 2 — `tests/notify-gone-station.test.js` 鎖住名字與禁用的推播 API；行為的 vitest 案寫在 notes 檔，等握 plan 的 session 決定是否把 `Mobile.test.tsx` 加進 C 的 owns。
- 28888 送的是已安裝的 fankeel-dist bundle，plugin update 要等 land 的 release（station-ui-12 上一輪就卡在這）— Task 3 — Step 2 比 28888 送的 app.js 與 checkout 的位元組數；不同就把 Step 3 起列進收工清單，等 land 跑完 `claude plugin update fankeel@fankeel` 再做，Task 3 在那之前不標 complete。
- station-ui-24 點名的 `m-gate-sheet`、`m-session` 不是 render.json 的格名 — Task 3 — Step 5 的設定檔對應：`m-gate-sheet` 用 `m-ask`（它的 act 打開 m-gate-sheet），`m-session` 是 `m-ask` 去掉 act、只等 `m-gate-peek`；對應寫進 land 的紀錄。
- station-ui-24 的 完成條件 最後一步（archive 第五輪 plan）要先等「Pane｜Desktop 實機沒點過」（pane-21）等五條關掉，pane-21 不在這一輪 — Task 3 — 不跑 archive；land 只關 station-ui-12、station-117，station-ui-24 以 `todo.js amend --append` 記下 ship 與 ledger 已完成、archive 在等哪幾條。
- station-ui-24 也要「手機 /m 離開列｜305 寬破版」（station-ui-10）關掉，design 把它放在「重拍之後」— Task 3 — Step 5 一併拍 `m-away-305`、`m-away-412`；reviewer 回 ship 才在 land 關它。
- 重啟 28888 停掉的是使用者正在用的 station — Task 3 — Step 3 先等 station 自己的 stale 重啟（`scripts/station.js` 的 `restart`），拿 `pid-before.txt` 比，pid 沒換才停舊的、從新 cache 起新的。

## Task 1: 頁首在大字下換行，不橫向溢出（station-117）

**Files:**
- Modify: `station-ui/src/components/Shell.tsx` — `:131` 頂列 `h-14` 改 `min-h-14 flex-wrap`，`:141` nav 加 `min-w-0`，檔頭第 3 行補一句
- Modify: `assets/station-v2/app.js` — `npm --prefix station-ui run build` 重建
- Modify: `assets/station-v2/app.css` — 同一次 build
- Read: `lib/probes/stress.js` — 字放大 2.5 倍、根字 20px，只報新增的 `overflow <block> <axis>`（`:42`、`:60`）
- Read: `lib/layout.js` — `classify` 在 `overflow: visible` 的 block 寬過 client 時記 `<block> x`（`:56`-`:64`）
- Read: `.fankeel/render.json` — `:39` 的 f-gate-survey 格、`:60` 的 28890 起法
- Read: `tests/fixtures/focus-station.js` — 28890 fixture
- Read: `docs/90-agent/todo/station-117.md` — 完成條件：render stress 下 f-gate-survey 不再出現 overflow shell-header x
- Read: `docs/90-agent/records/task-20261124T130719/verify-2.md` — `:15` 的出處

**Interfaces:**
- Consumes: none
- Produces: `assets/station-v2/app.js`、`assets/station-v2/app.css`，帶 Shell 的 `min-h-14 flex-wrap`；Task 2 排在它之後（Consumes 這份 bundle），Task 3 再重建

**Flows:** none
**Dispatch:** implementer, opus — architectural floor

1. 改之前先拍一次，證明 stress 下 `shell-header x` 真的在（fail first）。起 28890 fixture、寫只含 f-gate-survey 兩個寬度的設定：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/t1
mkdir -p "$R"
cd F:/ymlab/fankeel
node tests/fixtures/focus-station.js &
node -e "const c=require('./.fankeel/render.json');const p=c.pages.find(x=>x.name==='f-gate-survey');const w=(n,v)=>Object.assign({},p,{name:n,viewport:v});require('fs').writeFileSync(process.argv[1],JSON.stringify({pages:[w('fgs-1280','1280,900'),w('fgs-640','640,900')],roles:[{name:'guest'}]},null,1))" "$R/cfg.json"
node scripts/render.js preflight "$R/cfg.json" --wait 30
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/cfg.json" --layout --stress --out "$R/before"
grep -o '"overflow [^"]*"' "$R/before/guest/fgs-1280.stress.json" "$R/before/guest/fgs-640.stress.json"
```

至少一張要印出 `"overflow shell-header x"`。兩張都沒有就停下，把兩張 stress.json 的 `findings` 回報，不改 Shell.tsx。

2. 改 `Shell.tsx`。頂列允許換行、高度從定死 56 改為至少 56；nav 可以縮到比內容窄（分頁本身 `min-w-11` 守住 44px，字 `truncate` 且 `a` 帶 `title`，不會變成 cutNoTitle）。

In `station-ui/src/components/Shell.tsx`, line 3 of the header comment, append to the end of that line:

```tsx
// 頂列 min-h-14 flex-wrap、nav min-w-0：字放大（render --stress，約 2.5 倍）時分頁與工具鈕換到下一行、分頁字縮成刪節號，不撐出橫向捲動（station-117）。
```

In `station-ui/src/components/Shell.tsx`, replace line 131:

```tsx
        <div className="flex min-h-14 flex-wrap items-center gap-2 px-2 md:px-4">
```

In `station-ui/src/components/Shell.tsx`, replace line 141:

```tsx
          <nav aria-label="主導覽" data-block="top-tabs" className="flex min-w-0 self-stretch gap-2">
```

3. build 前確認 `station-ui/src` 只有這個改動，再 build：

```bash
cd F:/ymlab/fankeel
git status --porcelain station-ui/src   # 只能列 station-ui/src/components/Shell.tsx
npm --prefix station-ui run check
npm --prefix station-ui run build
git status --porcelain assets/station-v2   # 只能列 app.js 與 app.css；列出別的就停下回報
grep -c 'min-h-14 flex-wrap' assets/station-v2/app.js
```

最後一行要至少 1。

4. 再拍一次（stress 與不加 stress 都要看），驗修好且一般字下頂列仍是一行 56px：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/t1
cd F:/ymlab/fankeel
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/cfg.json" --layout --stress --out "$R/after"
grep -c 'shell-header' "$R/after/guest/fgs-1280.stress.json" "$R/after/guest/fgs-640.stress.json"
node -e "for(const f of process.argv.slice(1)){const l=require(f);const b=(l.blocks||[]).find(x=>x.block==='shell-header');console.log(f.split('/').pop(),'overflow',JSON.stringify(l.overflow),'h',b?b.rect[3]:'?')}" "$R/after/guest/fgs-1280.layout.json" "$R/after/guest/fgs-640.layout.json"
node --test tests/station-v2-bundle.test.js tests/station-bundle-size.test.js tests/station-v2-render-json.test.js
```

`grep -c` 兩張都要 `:0`；layout 兩行的 `overflow` 不得含 `shell-header`。`h` 印 `?`（layout.json 沒有 `blocks`）時改開 `fgs-1280.png` 目視頂列是一行；印數字時要是 56 到 57。三個測試要綠。

5. Commit：

```bash
cd F:/ymlab/fankeel
git add station-ui/src/components/Shell.tsx assets/station-v2/app.js assets/station-v2/app.css
git diff --cached --name-only   # 只能印出這三個檔
git commit -F - <<'MSG'
fix: station 頂列在大字下換行，不再橫向溢出

render --stress 下 f-gate-survey 的 overflow shell-header x（station-117）：頂列 min-h-14 flex-wrap，nav min-w-0。重建 station-v2 bundle。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

## Task 2: /m 頁在新 gate 開出時響一聲、震一下（notify-3）

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — `gateKey`、`freshGates`、`chimeTitle`、`ring`、`useGateChime`；`Mobile()` 裡 session 頁另讀一條、等你頂上的 `m-chime` 一行；檔頭第 2 行改寫
- Modify: `station-ui/src/components/Mobile.css` — `.m-chime` 一條規則
- Test: `tests/notify-gone-station.test.js` — 依新設計更新：station 仍不推播，/m 自己響
- Read: `station-ui/src/components/MobileInbox.tsx` — `:19`-`:20` 的 `MRow`（`gate`、`was`、`ask.questions[0].question`）
- Read: `scripts/station.js` — `:1264` 的 `/station/mobile.json`：每 5 秒讀的 model，已帶 gate 列與 ask，所以 station 不用改
- Read: `tests/notify-gone-lib.test.js` — `:16`-`:26`，lib／scripts／hooks 不得名 ntfy；這個 task 不碰那三個目錄
- Read: `docs/90-agent/todo/notify-3.md` — 讀到 `:17`；標題放第一題的 question，沒有 question 時退回「<stage> gate 在等你」（`:11`）
- Read: `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md` — `:121`、`:172`、`:212`，使用者要「有題目在等你回答」的通知

**Interfaces:**
- Consumes: Task 1 的 `assets/station-v2/app.js`、`assets/station-v2/app.css`（帶 Shell 的 `min-h-14 flex-wrap`）——這個 task 不 build，排在 Task 1 之後，Task 1 的 build 才不會包進這裡改到一半的 Mobile.tsx；`MRow` from `station-ui/src/components/MobileInbox.tsx`（`{ id: string; stage: string; gate: boolean; was?: boolean; ask?: Ask | null; … }`）
- Produces: `gateKey(r: MRow): string`、`freshGates(seen: Set<string> | null, rows: MRow[]): MRow[]`、`chimeTitle(r: MRow): string`，皆 export 自 `station-ui/src/components/Mobile.tsx`；`data-block="m-chime"`（Task 3 的拍攝裡看得到）

**Flows:** none
**Dispatch:** implementer, opus — architectural floor

1. 先寫會紅的測試。In `tests/notify-gone-station.test.js`, replace the whole file:

```js
'use strict';
// notify-1: the station server reads no notify.* key and writes no topic, and
// the phone page's model carries no subscribe button.
// notify-3 (2026-11-25, the user's pick over Web Push): the /m page itself
// polls mobile.json and, on a gate it has not seen, rings, vibrates and puts
// the first question in the tab title — over Tailscale to this station, with
// no push server, so a locked phone does not ring.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mobile = require('../lib/mobile.js');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('scripts/station.js and lib/mobile.js hold no notify', () => {
    for (const rel of ['scripts/station.js', 'lib/mobile.js']) {
        assert.doesNotMatch(read(rel), /lib\/notify\.js|notify\.|subscribeOf|ntfy/i, rel);
    }
});

test('lib/mobile.js exports no subscribeOf', () => {
    assert.equal('subscribeOf' in mobile, false);
});

test('lib/render.js no longer points at lib/notify.js', () => {
    assert.doesNotMatch(read('lib/render.js'), /lib\/notify\.js|remoteBase/);
});

test('/m rings for a gate it has not seen, from its own poll', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.match(src, /export const gateKey = \(r: MRow\)/);
    assert.match(src, /export function freshGates\(seen: Set<string> \| null, rows: MRow\[\]\): MRow\[\]/);
    assert.match(src, /if \(seen === null\) return \[\];/, 'the first read only seeds');
    assert.match(src, /r\.gate && !r\.was && !seen\.has\(gateKey\(r\)\)/);
    assert.match(src, /function useGateChime\(/);
    assert.match(src, /createOscillator\(\)/);
    assert.match(src, /navigator\.vibrate\?\.\(/);
    assert.match(src, /document\.title = chimeTitle\(/);
    assert.match(src, /' gate 在等你'/, 'falls back to "<stage> gate 在等你"');
    assert.match(src, /usePoll<MobileModel>\(tab === 'session' \? '\/station\/mobile\.json' : null, 5000\)/, 'keeps reading on the session page');
    assert.match(src, /data-block="m-chime"/);
});

test('/m sends nothing to a push server', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.doesNotMatch(src, /PushManager|pushManager|showNotification|new Notification\(|ntfy/);
});
```

2. 跑它，看新加的那條紅：

```bash
cd F:/ymlab/fankeel
node --test tests/notify-gone-station.test.js
```

`/m rings for a gate it has not seen` 要紅（`gateKey` 不存在），其餘四條綠。

3. 寫響鈴。In `station-ui/src/components/Mobile.tsx`, replace line 2 of the header comment:

```tsx
// 首頁是 MobileInbox 收件匣；session 頁是推進去的一層（MobileSession）；☰ 與 #/set/… 子頁放次要的。只讀 /station/mobile.json（每 5 秒；session 頁時由 useGateChime 的那條接著讀），
```

In `station-ui/src/components/Mobile.tsx`, after `whereOf` (ends at line 122), add:

```tsx
/** notify-3（使用者 2026-11-25 選的，不走 Web Push）：等你裡多出一個沒見過的 gate 就響一聲、震一下、分頁標題換成它第一題的 question。
 *  只經 Tailscale 讀這台 station 的 mobile.json，不經推播伺服器；所以手機鎖著、這頁在背景被凍住時不會響。 */
export const gateKey = (r: MRow) => r.id + '\n' + (r.ask?.questions[0]?.question ?? r.stage);
/** seen 是 null：第一次讀，只記下已經開著的，不響。 */
export function freshGates(seen: Set<string> | null, rows: MRow[]): MRow[] {
  if (seen === null) return [];
  return rows.filter((r) => r.gate && !r.was && !seen.has(gateKey(r)));
}
export const chimeTitle = (r: MRow) => r.ask?.questions[0]?.question || (r.stage || '—') + ' gate 在等你';
function ring(ac: AudioContext | null) {
  if (!ac || ac.state !== 'running') return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime;
  o.frequency.value = 880;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + 0.6);
}
/** 瀏覽器要一次點擊才讓頁面出聲：第一次 pointerdown／keydown 建 AudioContext；回傳是否已解鎖，沒解鎖時等你頂上寫一行。
 *  seen 只加不減：session 頁與列表兩條讀輪流換手時，舊資料裡已見過的 gate 不會再響。 */
function useGateChime(m: MobileModel | null): boolean {
  const seen = useRef<Set<string> | null>(null);
  const ac = useRef<AudioContext | null>(null);
  const title = useRef(document.title);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const arm = () => {
      document.title = title.current;
      try {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC && !ac.current) ac.current = new AC();
        void ac.current?.resume();
      } catch {
        // No audio here: the vibration and the title still go.
      }
      setArmed(true);
    };
    window.addEventListener('pointerdown', arm);
    window.addEventListener('keydown', arm);
    return () => { window.removeEventListener('pointerdown', arm); window.removeEventListener('keydown', arm); };
  }, []);
  useEffect(() => {
    if (!m) return;
    const open = [...m.stopped, ...m.tasks].filter((r) => r.gate && !r.was);
    const fresh = freshGates(seen.current, open);
    seen.current = new Set([...(seen.current ?? []), ...open.map(gateKey)]);
    if (fresh.length === 0) return;
    ring(ac.current);
    navigator.vibrate?.([200, 100, 200]);
    document.title = chimeTitle(fresh[0]);
  }, [m]);
  return armed;
}
```

In `station-ui/src/components/Mobile.tsx`, in `Mobile()`, replace line 467 (`const list = usePoll…`) with:

```tsx
  const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);
  // 列表停讀時（session 頁）響鈴照樣要知道新 gate：同一份 mobile.json 另讀一條，兩條只有一條在跑。
  const side = usePoll<MobileModel>(tab === 'session' ? '/station/mobile.json' : null, 5000);
  const armed = useGateChime(tab === 'session' ? side.data : list.data);
```

In `station-ui/src/components/Mobile.tsx`, in `Mobile()`'s inbox block, replace line 525 (`{(unpaired || pairOk) && <Pair …/>}`) with:

```tsx
          {(unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
          {m && !armed && <p data-block="m-chime" className="m-chime">點一下這頁，之後有新的 gate 開出時這頁會響一聲、震一下（iPhone 不會震）。手機鎖著或這頁不在前面時不會響。</p>}
```

In `station-ui/src/components/Mobile.css`, after line 30 (`:is(.m-phone, .m-sheet) .sd-p …`), add:

```css
/* notify-3：響鈴還沒解鎖時等你頂上的一行（Mobile.tsx useGateChime）。 */
.m-chime { margin: 0; font-size: 12px; line-height: 1.5; color: var(--muted-foreground); overflow-wrap: anywhere; }
```

4. 跑測試與型別檢查，要綠：

```bash
cd F:/ymlab/fankeel
node --test tests/notify-gone-station.test.js tests/notify-gone-lib.test.js
npm --prefix station-ui run check
npm --prefix station-ui test -- src/components/Mobile.test.tsx
```

`Mobile.test.tsx` 有案因為多了 `m-chime` 一行或多了一條讀而紅：停下回報那一案的名字與斷言，不改那個檔（它不在這組的 owns）。

5. Commit（不 build；bundle 由 Task 3 重建）：

```bash
cd F:/ymlab/fankeel
git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css tests/notify-gone-station.test.js
git diff --cached --name-only   # 只能印出這三個檔
git commit -F - <<'MSG'
feat: /m 在新 gate 開出時響一聲、震一下，標題放第一題

notify-3，使用者選的送法：/m 每 5 秒讀本機 station 的 mobile.json（經 Tailscale），多出沒見過的 gate 就用 Web Audio 響、navigator.vibrate、分頁標題換成第一題 question，沒有 question 時寫「<stage> gate 在等你」。不經推播伺服器，所以手機鎖著不會響。tests/notify-gone-station.test.js 依新設計更新。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

## Task 3: 重建 bundle、28888 換新後重拍到 ship（station-ui-12、station-ui-24），手機實測響鈴

station-ui-24 的完成條件：render reviewer 對 f-gate-survey、m-gate-sheet、m-ask、m-ask-multi、m-session 回 `disposition: ship`，四份第五輪 plan 的 ledger 全部記完成。station-ui-12：每一列在新 bundle 上回 ship 或 finding 另立 TODO。對應：

| 條目列 | 拍什麼 |
|---|---|
| station-ui-24 f-gate-survey | render.json `f-gate-survey`（28890），1280 與 640 寬，加 `--stress`（也是 station-117 的完成條件） |
| station-ui-24 m-gate-sheet | render.json `m-ask`（它的 act 打開 m-gate-sheet） |
| station-ui-24 m-ask、m-ask-multi | render.json 同名兩格 |
| station-ui-24 m-session | `m-ask` 去掉 act，`ready` 等 `[data-block="m-gate-peek"]` |
| station-ui-12 44px 點擊區 | 28888 `#/` 的 `shell-header` nav 與工具鈕，640 與 1280 寬 |
| station-ui-12 Docs 搜尋 | 28888 檔案頁 `#df-q` 打進 `render` |
| station-ui-12 header Fankeel | 頂列不帶這個字；拍 `#/prefs/about` 640 與 1280 寬，看分頁標題 `fankeel station` |
| station-ui-12 stale 卡時長 | 28888 與 28890 現在頁的 `now-stale`（沒有就照實寫沒有） |
| station-ui-10（station-ui-24 要它關） | 28891 `/m#/sessions` 的 `.m-away-sum`，305 與 412 寬 |

**Files:**
- Modify: `assets/station-v2/app.js` — 在 Task 1、Task 2 與 A、B 都 commit 之後重建
- Modify: `assets/station-v2/app.css` — 同一次 build
- Read: `station-ui/src/components/Shell.tsx` — Step 6 的 finding 落在這檔時，回 Task 1／Task 2 改（那兩個 task 的 Modify），本 task 只重建重拍；只在 Step 6 reviewer 的 finding 落在頂列或關於頁時（Task 1 的 `min-h-14 flex-wrap`；`:85` 關於頁 h2「Fankeel」）
- Read: `station-ui/src/components/Mobile.tsx` — Step 6 的 finding 落在這檔時，回 Task 1／Task 2 改（那兩個 task 的 Modify），本 task 只重建重拍；只在 Step 6 的 finding 落在 `m-chime`、`useGateChime` 或 /m 的格時
- Read: `station-ui/src/components/Mobile.css` — Step 6 的 finding 落在這檔時，回 Task 1／Task 2 改（那兩個 task 的 Modify），本 task 只重建重拍；只在 Step 6 的 finding 落在 `.m-chime`、`.m-away-sum` 等 /m 樣式時
- Written through todo.js/ledger.js at land (index: closings go through scripts): `.fankeel/build/2026-11-24-todo-patrol-5-h-mobile/progress.md`、`-h2-mobile-states/progress.md`、`-j-gate-todos/progress.md`、`-l-bundle-shoot/progress.md` — Step 7 的 `ledger.js complete`（路徑來自 `lib/ledger.js:53`）
- Written through todo.js/ledger.js at land (index: closings go through scripts): `docs/90-agent/todo/<新 id>.md` — Step 6 的 `todo.js new`，只給不是這組檔的 finding
- Written through todo.js/ledger.js at land (index: closings go through scripts): `docs/90-agent/todo/station-ui-12.md` — Step 9 的 `todo.js amend --append`（reviewer 每列的結果），Step 10 的 `todo.js done`
- Written through todo.js/ledger.js at land (index: closings go through scripts): `docs/90-agent/todo/notify-3.md`、`docs/90-agent/todo/station-ui-24.md` — Step 10 的 `todo.js amend --append`
- Written through todo.js/ledger.js at land (index: closings go through scripts): `docs/90-agent/todo/station-117.md`、`docs/90-agent/todo/station-ui-10.md` — Step 10 由 `record.js write` 印的 `todo.js done`
- Read: `.fankeel/render.json` — `:26` m-away、`:39` f-gate-survey、`:50` m-ask、`:51` m-ask-multi、`:57`-`:66` origins
- Read: `scripts/station.js` — `serve --detach`、`restart` 的 stale 重啟、`/station/health` 回 `pid`
- Read: `scripts/render.js` — `--config`、`--layout`、`--stress`、`preflight`（`:7`-`:45`）
- Read: `scripts/ledger.js` — `complete <n> "<what landed>"`（`:950`）
- Read: `agents/fankeel-render-reviewer.md` — brief 要給 ask、mockup、render 設定、design
- Read: `docs/90-agent/todo/station-ui-12.md` — 完成條件
- Read: `docs/90-agent/todo/station-ui-24.md` — 完成條件與 verify 第三輪的缺口
- Read: `docs/90-agent/todo/station-117.md` — 完成條件
- Read: `docs/90-agent/todo/station-ui-10.md` — 完成條件（Step 6 的 brief 引它）
- Read: `docs/90-agent/todo/notify-3.md` — Step 8 的手機實測與 Step 10 的附記
- Read: `tests/fixtures/focus-station.js` — 28890
- Read: `tests/fixtures/mobile-station.js` — `:7`-`:8` 的 28891 起法

**Interfaces:**
- Consumes: Task 1 的 Shell 改動與 bundle；Task 2 的 `data-block="m-chime"`、`useGateChime`
- Produces: none

**Flows:** none
**Dispatch:** in-session — 要重啟使用者在 28888 的 station、派 `fankeel:fankeel-render-reviewer`、開一個真 gate 請使用者看手機，派出去的 implementer 三件都做不到；28888 的新版本又只在 land 的 release 之後才拿得到。
**Blocked:** station — land

1. 確認 A、B、Task 1、Task 2 都已 commit，重建並驗改動都進了 bundle：

```bash
cd F:/ymlab/fankeel
git status --porcelain station-ui/src   # 要沒有輸出
npm --prefix station-ui run build
git status --porcelain assets/station-v2   # 只能列 app.js 與 app.css
for s in min-h-14 m-chime gate-todos; do printf '%s ' "$s"; grep -c -- "$s" assets/station-v2/app.js; done
node --test tests/station-v2-bundle.test.js tests/station-bundle-size.test.js tests/station-v2-render-json.test.js
git add assets/station-v2/app.js assets/station-v2/app.css
git diff --cached --name-only   # 只能印出這兩個檔
git commit -m "chore: 重建 station-v2 bundle，帶進 TODO patrol 的 A、C 改動" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

三個字串都要至少 1，三個測試要綠。記下 commit 為 `<bundle>`。

2. 比 28888 送的 app.js 與 checkout 的位元組數，存 pid：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/t3
mkdir -p "$R"
cd F:/ymlab/fankeel
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
wc -c < assets/station-v2/app.js
curl -s http://127.0.0.1:28888/station/health | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(String(JSON.parse(s).pid)))" > "$R/pid-before.txt"
echo "pid-before $(cat "$R/pid-before.txt")"
```

一樣就到 Step 4。不一樣：Step 3 起寫進收工清單「C Task 3：land release 的 `claude plugin update fankeel@fankeel` 之後重拍」，等 land 跑完 release 再做；在那之前 Task 3 不標 complete。

3. （land 的 release 之後）載一次 28888 讓它自己 stale 重啟；pid 沒換就停舊的、從新 cache 起：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/t3
V=$(node -p "require('F:/ymlab/fankeel/.claude-plugin/plugin.json').version")
ls "$HOME/.claude/plugins/cache/fankeel/fankeel/$V/assets/station-v2/"
curl -s http://127.0.0.1:28888/ > /dev/null
node -e "const fs=require('fs');const before=fs.readFileSync(process.argv[1]+'/pid-before.txt','utf8').trim();const t=Date.now();(function p(){fetch('http://127.0.0.1:28888/station/health').then(r=>r.json()).then(b=>{const now=String(b.pid);if(now!==before){console.log('pid changed',before,'->',now);process.exit(0)}if(Date.now()-t<30000)setTimeout(p,500);else{console.log('pid same',now);process.exit(2)}},()=>Date.now()-t<30000?setTimeout(p,500):process.exit(1))})()" "$R"
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
```

印 `pid changed` 且位元組數等於 checkout 的 app.js 就到 Step 4。否則：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/t3
OLD=$(cat "$R/pid-before.txt")
powershell -NoProfile -Command "Stop-Process -Id $OLD"
V=$(node -p "require('F:/ymlab/fankeel/.claude-plugin/plugin.json').version")
node "$HOME/.claude/plugins/cache/fankeel/fankeel/$V/scripts/station.js" serve --detach --port 28888
curl -s http://127.0.0.1:28888/station/health
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
```

pid 要不等於 `$OLD`、位元組數要等於 checkout 的；還是不同就停下，把數字寫進 build 報告的 `found:`，不拍。

4. 起 fixture：

```bash
cd F:/ymlab/fankeel
node tests/fixtures/focus-station.js &
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local &
```

5. 寫設定（從 render.json 取格，加上 station-ui-12 與 station-ui-10 的格），拍，加 `--stress`：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261125T124742/scratch/c-station/t3
cd F:/ymlab/fankeel
node -e "
const c=require('./.fankeel/render.json');const g=(n)=>c.pages.find(x=>x.name===n);const as=(p,o)=>Object.assign({},p,o);
const S=['assets/station-v2/**'];const L='http://127.0.0.1:28888';
const sess=as(g('m-ask'),{name:'m-session',ready:'[data-block=\"m-gate-peek\"]'});delete sess.act;
const pages=[as(g('f-gate-survey'),{name:'f-gate-survey-1280',viewport:'1280,900'}),as(g('f-gate-survey'),{name:'f-gate-survey-640',viewport:'640,900'}),
 as(g('m-ask'),{name:'m-gate-sheet'}),g('m-ask'),g('m-ask-multi'),sess,
 {name:'header-640',url:L+'/#/',src:S,viewport:'640,900',ready:'[data-block=\"shell-header\"]'},
 {name:'header-1280',url:L+'/#/',src:S,viewport:'1280,900',ready:'[data-block=\"shell-header\"]'},
 {name:'about-640',url:L+'/#/prefs/about',src:S,viewport:'640,900',ready:'#about-h'},
 {name:'about-1280',url:L+'/#/prefs/about',src:S,viewport:'1280,900',ready:'#about-h'},
 {name:'files-search',url:L+'/#/files?path=package.json&mode=content',src:S,ready:'#df-q',act:[{type:'#df-q',text:'render'},{wait:800}]},
 {name:'now-fixture',url:'http://127.0.0.1:28890/#/',src:S,viewport:'1280,900',ready:'[data-block=\"now-page\"]'},
 as(g('m-away'),{name:'m-away-305',viewport:'305,900'}),as(g('m-away'),{name:'m-away-412',viewport:'412,900'})];
require('fs').writeFileSync(process.argv[1],JSON.stringify({pages,roles:[{name:'guest'}]},null,1));" "$R/live.json"
node scripts/render.js preflight "$R/live.json" --wait 30
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/live.json" --layout --stress --out "$R/live"
grep -c 'shell-header' "$R/live/guest/f-gate-survey-1280.stress.json" "$R/live/guest/f-gate-survey-640.stress.json"
grep -c 'data-block="now-stale"' "$R/live/guest/header-1280.html" "$R/live/guest/now-fixture.html"
grep -o '<title>[^<]*</title>' "$R/live/guest/about-640.html" "$R/live/guest/about-1280.html"
grep -c 'data-block="m-chime"' "$R/live/guest/m-away-412.html"
```

preflight 對 28888、28890、28891 都要 `up:`；`down:` 就照它印的 `start:` 起，不繞過 `allow:`。`index.json` 十四格都要 `ok: true`，失敗的照 `error` 重拍一次。f-gate-survey 兩張的 `shell-header` 要 `:0`（station-117）。`now-stale` 兩張都是 `:0` 就寫「沒有 stale session 可拍」。`<title>` 要是 `fankeel station`。`m-chime` 要至少 1（render 不點頁，所以那行一定在）。

6. 派一個 `fankeel:fankeel-render-reviewer`，brief（`<R>` 換成 Step 5 的 `$R`）：

```text
ask: docs/90-agent/todo/station-ui-24.md、station-ui-12.md、station-117.md、station-ui-10.md 的完成條件——五頁 ship；station 新 bundle 每一列 ship 或 finding；stress 下 f-gate-survey 沒有 overflow shell-header x；/m 在 305 與 412 寬沒有 overflow page。
mockup: none；這些是已出貨的頁。等你頂上的 m-chime 一行是 notify-3 新加的說明字，一併判。
render: <R>/live.json，shots 在 <R>/live/（index.json、guest/*.png、*.html、*.layout.json、*.stress.json）。
design: docs/90-agent/plans/2026-11-25-todo-patrol-design.md（這些格不在 F1，Walkthrough 寫 none）。
問，每列一行 ship 或 finding：
1. f-gate-survey-1280、-640：gate 頁與 TODO 清單完整；stress.json 沒有 shell-header；頂列一般字下是一行。
2. m-gate-sheet、m-ask、m-ask-multi、m-session：sheet、三格狀態、題目與選項沒有被截；stress 下 m-phone 溢出照實寫（沒有基準圖就說沒有）。
3. header-640、header-1280：四分頁與工具鈕每個點擊區至少 44×44px（layout 的 firstScreen）。
4. about-640、about-1280：h2「Fankeel」與 glyph 完整；分頁標題 fankeel station；頂列本來就不帶 Fankeel，不算 finding。
5. files-search：#df-q 打進 render 後列出結果。
6. header-1280、now-fixture：有 now-stale 的那張寫出停了多久。
7. m-away-305、m-away-412：.m-away-sum 換行不撐寬，沒有 overflow page；m-chime 一行換行不撐寬。
8. 每格的 overflow、clipped、overlap、cutNoTitle。
```

把 reviewer 每一列的回答（ship 或 finding 原話）存進 `$R/review.md`，Step 9 要用。

finding 依 reviewer 的話修（Shell.tsx、Mobile.tsx、Mobile.css 是這組的；別組的檔另開 TODO）。修完先 commit 原始碼，Step 1 的 `git status --porcelain station-ui/src` 才會是空的，再回 Step 1 重建重拍：

```bash
cd F:/ymlab/fankeel
git status --porcelain station-ui/src   # 只能列 Shell.tsx、Mobile.tsx、Mobile.css 之中改過的
npm --prefix station-ui run check
node --test tests/notify-gone-station.test.js
git add -- $(git status --porcelain station-ui/src/components/Shell.tsx station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css | cut -c4-)
git diff --cached --name-only   # 只能印出這三個檔之中改過的
git commit -F - <<'MSG'
fix: station 重拍的 render reviewer finding

task-20261125T124742 C 組 Task 3：<reviewer 的 finding 一句>。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

不是這組的 finding 用 `todo.js new` 另開，印出的新 id 也記進 `$R/review.md` 那一列：

```bash
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js new --root F:/ymlab/fankeel --label station-ui --title "<頁>｜<壞在哪>" --state ready --description "現在：<reviewer 看到的>。缺什麼：<哪個檔哪一處>。不補會怎樣：<使用者碰到什麼>。" --body "來源：task-20261125T124742 C 組 Task 3 重拍，.fankeel/build/task-20261125T124742/scratch/c-station/t3/live/guest/<格>.png"
```

7. reviewer 對五頁都回 ship 後，記第五輪四份 plan 的 ledger（station-ui-24 點名的 task；每個 note 寫 reviewer 的 ship 與 `<bundle>`）：

```bash
cd F:/ymlab/fankeel
P=docs/90-agent/plans/2026-11-24-todo-patrol-5
node scripts/ledger.js --plan $P-h-mobile.md complete 3 "render ship on <bundle> (task-20261125T124742 C Task 3)"
node scripts/ledger.js --plan $P-h2-mobile-states.md complete 1 "render ship on <bundle> (task-20261125T124742 C Task 3)"
node scripts/ledger.js --plan $P-j-gate-todos.md complete 2 "render ship on <bundle> (task-20261125T124742 C Task 3)"
node scripts/ledger.js --plan $P-j-gate-todos.md complete 3 "render ship on <bundle> (task-20261125T124742 C Task 3)"
node scripts/ledger.js --plan $P-l-bundle-shoot.md complete 1 "superseded by <bundle> (task-20261125T124742 C Task 3)"
node scripts/ledger.js --plan $P-l-bundle-shoot.md complete 2 "render ship on <bundle> (task-20261125T124742 C Task 3)"
for p in h-mobile h2-mobile-states j-gate-todos l-bundle-shoot; do node scripts/ledger.js --plan $P-$p.md show | grep done; done
```

四行都要是 `done <n> of <n>`。不跑 `archive.js`：station-ui-24 要先等 pane-21 等五條關掉，pane-21 不在這一輪。

8. 手機實測響鈴（notify-3）。請使用者用 Tailscale 在手機開 /m、點一下頁面讓 `m-chime` 那行消失、螢幕保持亮著，然後開這個 AskUserQuestion——它本身就是一個新 gate：

```text
問題：手機上的 /m 剛才有響一聲、震一下，分頁標題變成這一題嗎？
選項：都有（Recommended）／只有響或只有震／完全沒反應
```

答案寫進 land 的紀錄與 Step 10 notify-3 的附記；「完全沒反應」就停下，查 `side`／`list` 哪一條在讀、`AudioContext.state`，修 Task 2 的程式再回 Step 1。

9. 關 station-ui-12 之前，把 reviewer 在最後一輪（新 bundle `<bundle>`）每一列的結果附記進 station-ui-12——它的完成條件要「結果記在本條」。每個 `<…>` 換成 `$R/review.md` 那一列的 ship，或 finding 的一句加 Step 6 另開的 TODO id：

```bash
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js amend station-ui-12 --root F:/ymlab/fankeel --append "2026-11-25 task-20261125T124742 C 組在 <bundle> 上重拍（28888 已換新版），render reviewer 每列：44px 點擊區（header-640、header-1280 的 shell-header nav 與工具鈕）<ship|finding：…，另立 <id>>；Docs 搜尋（files-search，#df-q 打進 render）<ship|finding：…，另立 <id>>；header Fankeel（頂列本來不帶這個字，about-640、about-1280 的 h2 與分頁標題 fankeel station）<ship|finding：…，另立 <id>>；stale 卡時長（header-1280、now-fixture 的 now-stale）<ship|沒有 stale session 可拍|finding：…，另立 <id>>。shots：.fankeel/build/task-20261125T124742/scratch/c-station/t3/live/。"
grep -c '<bundle>|<ship' docs/90-agent/todo/station-ui-12.md
```

要印 `amended: docs/90-agent/todo/station-ui-12.md`，最後一行要 `0`（沒有留下沒換掉的 `<…>`）。有列是 finding 卻沒有另立的 TODO id，就不到 Step 10 關它。

10. land 時（不在 build 裡）：`record.js write` 印的 `todo.js done` 行關 station-117、station-ui-12（Step 9 附記之後），m-away 兩格 ship 才關 station-ui-10；notify-3 與 station-ui-24 不關，各附記一筆：

```bash
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js amend notify-3 --root F:/ymlab/fankeel --append "2026-11-25 task-20261125T124742 C 組：使用者在 survey gate 選了 /m 頁輪詢加聲音，不走 Web Push。/m 每 5 秒經 Tailscale 讀本機 station 的 mobile.json，等你多出沒見過的 gate 就用 Web Audio 響一聲、navigator.vibrate 震一下、分頁標題換成第一題 question（沒有時寫「<stage> gate 在等你」），不經第三方伺服器；tests/notify-gone-station.test.js 依此更新。取捨：手機鎖著或 /m 不在前景時頁面被凍住，不會響；iPhone 不會震。手機實測：<Step 8 的答案>。完成條件的鎖屏那一半仍開著。"
node F:/ymlab/fankeel/scripts/todo.js amend station-ui-24 --root F:/ymlab/fankeel --append "2026-11-25 task-20261125T124742 C 組在 <bundle> 上重拍，五頁 render reviewer 回 ship（m-gate-sheet 拍 m-ask 打開的 sheet，m-session 拍 m-ask 去掉 act）；第五輪四份 plan 的 ledger 已記完成。archive 還在等：ask 截圖、Pane Desktop 實機（pane-21）、Pane 遠端 chip、k-ready 第三項、station 版面重新設計。"
```

兩行都要印 `amended: docs/90-agent/todo/<id>.md`。

## Coverage

| promise | task |
|---|---|
| station-117 「Shell.tsx 大字溢出」: the shell header wraps instead of overflowing at large text (station-ui/src/components/Shell.tsx:130). | Task 1（Task 3 Step 5 在新 bundle 上再驗一次） |
| notify-3 「gate 開出時手機收不到」: the /m page polls for a new gate and plays a sound and vibrates; Tailscale only, no push server. | Task 2（Task 3 Step 8 手機實測、Step 10 附記取捨到 notify-3） |
| station-ui-12 + station-ui-24: one rebuild and one reshoot of the five inventory pages, to ship, recorded. | Task 3（Step 9 把每列結果記進 station-ui-12，Step 10 附記 station-ui-24） |
