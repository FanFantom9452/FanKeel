# F1 work-shell — notes for the plan session

1. （已解決）`ui.*` 三個鍵、機器層限定與 `docs/01-guide/profile.md` 重產已拆到 F0（`2026-11-19-station-redesign-f0-profile-ui.md`）；F1 只讀 `lib/profile.js`。

2. 共用介面需要補的名字（都由 F1 的 `station-ui/src/lib/layout.ts` 產出）：
   - `useLayoutSync(data: StationData | null): void`。用到 `usePanel` 的頁（G 的 Files）每次 render 都要呼叫一次：它記下 `data.nonce` 給 POST 用，並且只在第一次收到時採用 `ui.panels`。沒呼叫的頁，位置只從 localStorage 鏡像讀，而且在 Work 頁開過之前，送出時 nonce 是空的。
   - `machineUi(data) → { panels, filesMode, landing }`（照 index 的形狀），讀 `profiles.machine.values`，不認得的值退回內建。寫入用同檔的 `saveUi(key: 'ui.files.mode'|'ui.landing', value, nonce) → Promise<Got<string>>`，G 與 J1 不必自己 POST。
   - `PanelMenu` 在 `layout.ts`（用 `createElement` 寫，所以不用 `.tsx`），它的 `pm-*` 樣式在 `Work.css`。D 的 `App.tsx` 會 eager 載入 `Work.tsx`，所以這份 CSS 在每一頁都已經載入；G 不必再 import `Work.css`。

3. 我對 C 的 `station-ui/src/lib/files.ts` 的假設（index 沒寫回傳型別）：`fetchTree({ project, mode, scope?, path? }): Promise<Got<{ entries }>>`、`fetchDiff({ project, path, scope? }): Promise<Got<{ path, hunks }>>`，`Got` 用 `lib/fetch.ts` 的那個。如果 C 的寫法不同，請把精確簽名補進 `## 共用介面`。

4. 路由：F1 用的是 `hrefOf('work', id, tab)`，後面接 `?path=<rel>&left=todo&todo=<id>`。往檔案頁的連結照 index `## 共用介面` 的「檔案頁 hash」列：抽屜「到檔案頁」是 `hrefOf('files') + '?project=<pkey>&scope=session:<id>&mode=diff'`，diff 分頁的「在檔案頁看全文」是 `?project=<pkey>&path=<rel>`。（已解決：index 已收。）

5. F2 的分頁：照 F2 notes，`Work.tsx` 有 `import '@/components/Session';`；`workTabs()` 先排 `diff`，其餘照註冊先後。分頁列上，diff 只有在 `?path=` 有值時才出現，標籤是檔名。

6. 「在 Desktop 開對話」：repo 裡沒有任何 Desktop 深連結或路由。F1 先做成一顆按鈕，複製 `claude --resume <id>`，標籤沿用 mockup 的字。要真的打開 Desktop，得有人提供連結的格式。

7. 左欄 Sessions／TODO 的切換放在 URL（`?left=todo`），不會被記住：共用介面沒有 `ui.work.view` 這個鍵（判決表裡有，index 沒收）。
