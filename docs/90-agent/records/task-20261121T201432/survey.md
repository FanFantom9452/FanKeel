# survey — 重新設計 station 手機版 /m

結論：手機要的三件事（讀對話、打字回覆、回答 gate）程式裡大多已經有了，卡住使用者的是 session 頁進不去，不是功能不存在。

> fankeel map — 3228 markdown files, 29 planned, not built, 822 retired, 1049 undeclared（HEAD 0052474a8）

> fankeel survey — 4297 files, matching: mobilesession, transcript, sendmessage, answergate, remotecontrol
> source: git
> skipped: 3 over the size cap, 1576 with no pattern for their extension
> files whose name matches: station-ui/src/components/MobileSession.tsx（另有 docs 證據 jsonl）

- station-ui/src/components/MobileSession.tsx:236 — 手機 session 頁已經畫對話、送訊息（`/phone/say`）、接上／交還電腦、置頂 gate 作答、變更檔。
- station-ui/src/components/Mobile.tsx:434 — session 頁只在 `data`（桌面版的 station-data）讀到後才畫；沒讀到就一直顯示「讀取中…」。
- scripts/station.js:758 — `/station/station-data.js` 約 11 MB、沒壓縮。TODO 全表盤點那個 session（c0bc1ec9）查出這就是「讀取中」的根因，它正在做止血：壓縮這個檔、`useStation`（station-ui/src/App.tsx:63）加防重疊、`readOnce`（station-ui/src/lib/poll.js:30）加逾時。這三處設計要避開，或等它落地。根治（/m 不再讀 station-data）留給本任務。
- scripts/station.js:1291 — `/station/phone.json` 是單一 session 的對話，每 2 秒讀；`/station/mobile.json` 是小清單，每 5 秒讀。
- lib/phone.js:68 — 手機訊息寫進 inbox，要先「接上」，一次只能等一則；hooks/stop.js 在回合結束時最多等 `phone.hold` 秒，把它當下一則輸入。對話來自 fankeel 自己的 chat.jsonl，不是 Claude 的 transcript。
- scripts/station.js:1490 — `POST /answer` 只在 hooks/gate.js 握著 gate 時能答；gate 以外的 AskUserQuestion 沒有手機作答路徑。
- scripts/station.js:622 — 經 Tailscale 時 `remote.policy` 決定：/m 與配對公開，其餘要配對過的手機 cookie，每個 POST 還要 tailnet Origin。
- docs/90-agent/todo/notify-3.md:4 — 手機推播自拔掉 ntfy 後就沒有了。
- 沒找到 ccd `send_message` 或 Remote Control 的寫入端點；Remote Control 只在 `/answer` 的 `handoff=terminal` 被提到。

- modules: docs/01-guide/tailscale-setup.md — not touched — 只講配對
- modules: scripts/station.js — touched
- modules: hooks/budget.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/stop.js — touched
- modules: lib/talkacts.js — not checked
- modules: scripts/phone.js — not touched — 終端那頭的 attach 指令
- modules: skills/fankeel-phone/SKILL.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: skills/fankeel-station/SKILL.md — not checked
- modules: lib/mobile.js — touched

planned, not built: docs/90-agent/plans/2026-11-19-station-redesign-design.md 與其 k、l 兩組
not found: sendMessage、answerGate、remoteControl
unknown: 不用「接上」就能直接對 session 說話，是否可行（Stop hook 只在接上時等）
skipped: 1576 個沒有宣告樣式的檔（多為 json、圖、docs 證據），這次問題不在其中
users: docs/02-architecture/users.md（/m 四個畫面、guest 角色，本次沒改）
considerations: stops=architectural; away=n; neighbours=docs/02-architecture/users.md
branch: claude/mobile-station-redesign-8329ec，與 main 同一個 commit
class: architectural — 要讓手機像 Claude mobile 一樣能讀、回、答，再疊上 fankeel 的關卡、TODO 與 skill；要新增手機專用資料端點，也動 Stop hook 的接手流程。
route: unchanged

reads:
station-ui/src/components/MobileSession.tsx — 現有手機 session 頁
station-ui/src/components/Mobile.tsx — /m 路由與卡住的地方
lib/mobile.js — mobile.json、phone.json 的模型
lib/phone.js — 手機訊息與接手機制
scripts/station.js — /m、/phone/*、/answer 路由與授權
hooks/stop.js — 手機訊息怎麼變成下一回合
docs/02-architecture/users.md — /m 畫面與角色

```json gate
{
  "plain": {
    "done": "我讀了手機頁、station 路由和手機接手的 hook，也收進盤點 session 查到的「讀取中」根因。",
    "result": "讀對話、回覆、答 gate 的程式大多已經有，因為 session 頁等一個 11 MB 的檔，所以手機進不去。",
    "decide": "你要決定是否照 architectural 七個階段進設計，設計會先畫手機稿再問你。",
    "risk": "盤點 session 正在改同幾個檔，所以設計要避開那幾處；免接上直接對話能否做到，還沒有驗證。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 重新設計手機版 /m，照 architectural 進設計？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "設計會先畫手機稿：手機不再讀 11 MB 的檔，改走小的端點，並補齊讀對話、回覆、答題，再疊上關卡、TODO 與 skill。" },
        { "label": "Stay in Survey", "description": "留在調查，先查清楚不用按「接上」就直接對 session 說話做不做得到，再進設計。" },
        { "label": "暫停", "description": "先停在這裡，等盤點 session 的止血修正落地後再回來。" }
      ]
    }
  ],
  "next": "回來後從設計開始：先畫手機稿，避開盤點 session 正在改的 station.js、App.tsx、poll.js。"
}
```
