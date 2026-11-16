# task-20261116T014749 design — 每個 fankeel session 記下帳號，5h/7d 讀數也標帳號

## Use

- 花費頁 總覽（#/days）：When 使用者看到幾個帳號的花費和額度並排、分不清哪個是自己的, guest wants to 對著重置時間和 uuid 認出帳號並取一個暱稱, so that 之後全站（花費、進行中、手機）都用這個名字.
- 進行中頁（#/live）帳號標記：When 一個 session 在跑, guest wants to 看到它的帳號用的是花費頁取的那個名字, so that 不必在 profile 裡為同一個帳號再取一次名.

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 認出帳號並取暱稱 | 花費 → 總覽 → 帳號那一行的鉛筆（`data-action="rename-account"`）→ 打名字 → Enter | 花費 總覽 | 花費 總覽（改：帳號行多一個 uuid 前 8 碼） | ov-split 帳號行 | 帳號行顯示「暱稱 $金額」，下面小字「週五 12:00 重置 · 904971ae」，提示列寫已記住 |
| F2 | guest | 看 session 是哪個帳號 | 進行中 → 看 session 列的帳號標記 | 進行中 | 進行中（不改畫面，只改資料：標記用 F1 取的名字） | live-account-badge | 標記顯示 F1 取的暱稱，滑過顯示 uuid |

花費 總覽帳號行：

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 暱稱 | 我的 Max | 24 字元（上限）：研究室共用帳號（週四重置那個） | 未命名時是「12:00 帳號」 |
| 金額 | $603 | $12,345.67 | 0 元的帳號不列 |
| 重置 · uuid | 週五 12:00 重置 · 904971ae | 週四 23:55 重置 · 兩個 uuid：904971ae / 1e4feb89 | 讀不到 uuid：只寫「週五 12:00 重置」 |
| 帳號數 | 2 | 4 | 1 個帳號也照樣列；0 個時整行不畫 |

範圍：refine（花費頁 總覽裡的帳號行），不新增、不合併畫面。寬度：桌面加手機框（render.json 宣告了手機）。

## 1. 帳號從哪裡讀

- 「當前帳號」先讀環境變數 `CLAUDE_CODE_ACCOUNT_UUID`（Desktop 會設，這個 session 實測是 904971ae），沒有才走現在的路：Desktop 分頁查 `desktop.accountOfHost`，CLI 讀設定目錄的 `.claude.json`（`lib/live.js` sightOf、`hooks/pane.ts` accountFor 共用同一順序）。
- 另外讀 `.claude.json` 的 `oauthAccount.accountUuid` 當「CLI 登入帳號」；跟當前帳號不同時才記成 `login`，相同或讀不到就不寫。
- 任何一個讀不到就留空，照常寫其他欄位（使用者說抓不到沒關係）。

## 2. 記在哪裡

- 5h/7d 每一筆讀數（`.fankeel/build/limits/<session>.jsonl`）：`account` 改成第 1 節的當前帳號，不同時多一個 `login`。只有開著 fankeel 任務的 session 會寫（現狀不變）。
- registry：`account` 照舊是首見帳號、不覆寫（`registry.md` 契約不變）；新增 `accounts: [[時間, uuid], …]`，每次 touch 讀到的當前帳號跟最後一筆不同才追加，最多 10 筆。
- 不另開檔、不加 profile 鍵。

## 3. 分帳與花費頁

- `lib/quota.js` accountsOf 每個帳號（以 7d 重置為鍵）多回傳 `uuids`：帶 `sevenResets` 的讀數裡和這個鍵一起出現的 uuid，依次數排序。
- 花費頁 總覽帳號行在名字下加一行小字「週五 12:00 重置 · 904971ae」；兩個 uuid 都列，沒有就只寫重置時間。
- 取暱稱時同時寫兩種鍵：重置時間鍵和每個 uuid 前 8 碼，所以進行中頁和手機的帳號標記（已用 uuid 前 8 碼查名字）不改程式就顯示同一個名字。清空名字時兩種鍵一起清。

## 4. 測試

- `sightOf` 在 env=X、`.claude.json`=Y 時回傳 account X、login Y（現在回 Y，會紅）。
- `touch` 兩次、帳號不同：`account` 是第一個，`accounts` 兩筆（現在沒有這個欄位，會紅）。
- `accountsOf` 回傳每個鍵的 `uuids`（會紅）。
- 成品檢查：同一個 `station.accounts` 值，花費頁帳號行和進行中頁標記顯示同一個名字。

## 5. 這個 design 的關卡

- mockup：`.fankeel/build/2026-11-16-account-record/mockup.html`。審查記錄在 `mockup-review.md`：渲染審查結論是 polish，F1 走得通（walk F1: ok）。五份規則審查的問題已退回 mockup 代理修過一輪，例如 4/8 間距、復原按鈕 24px、標籤移到輸入框上方、RTL 邊距、極端資料配對。
- 鉛筆按鈕維持只有圖示，加上 aria-label 和 title。這是 station 現有的做法，所以不改。
- 「未知」帳號不能改名，因為它沒有重置時間，也沒有 uuid。
- 路線加了 plan，因為 A 組（`lib/live.js`、`lib/registry.js`、`hooks/pane.ts`）和 B 組（`lib/quota.js`、`lib/station.js`、`assets/station/days-page.js`）互不共用檔案。
- 鄰座的「鄰座等待」任務也改了 `lib/registry.js` 和 `lib/station.js`，所以 build 前要先把 main 併進來。

當前帳號先讀 `CLAUDE_CODE_ACCOUNT_UUID` 再讀 `.claude.json`；5h/7d 讀數與 registry 都記下帳號；帳號不同時另記 `login`；花費頁在重置時間旁顯示 uuid；暱稱一次寫進兩種鍵，所以全站通用。

| file | change | dispatch |
|---|---|---|
| lib/live.js | sightOf：環境變數優先，加 `login` | implementer, sonnet（A） |
| lib/registry.js | touch：加 `accounts` 歷史，最多 10 筆 | implementer, sonnet（A） |
| hooks/pane.ts | accountFor：環境變數優先，讀數加 `login` | implementer, sonnet（A） |
| lib/quota.js、lib/station.js | accountsOf 回傳 `uuids`，傳到頁面 | implementer, sonnet（B） |
| assets/station/days-page.js、days-page.css | uuid 小字、改名寫兩種鍵，照 mockup | implementer, sonnet（B） |
| docs/90-agent/reference/registry.md | `accounts`、`login` 契約 | implementer, sonnet（A） |

proves it done: 第 4 節三個會紅的測試，加上花費頁和進行中頁顯示同一個名字的成品檢查
against the map: no conflict（registry.md 的 `account` 契約不變，只多欄位）
unverified: CLI 在 `/logout` + `/login` 後，同一個 process 的 hook 是否立刻讀到新帳號
spec: .fankeel/build/task-20261116T014749/design.md，mockup .fankeel/build/2026-11-16-account-record/mockup.html

```json gate
{
  "plain": {
    "done": "做了什麼：我寫了 design，請 mockup 代理畫花費頁帳號行，六位審查員審過，退回修一輪。",
    "result": "結果：帳號先讀環境變數再讀 .claude.json，讀數與 registry 都記帳號，花費頁顯示 uuid，暱稱全站共用；因為兩組檔案不重疊，所以路線加了 plan。",
    "decide": "要你決定：照這個做法和 mockup 進 plan，以及之後各站要不要自動走 Recommended。",
    "risk": "還沒驗過或有風險：我沒驗 CLI 換帳號後 hook 會不會馬上讀到新帳號；鄰座任務也改 registry.js，build 前要先併 main。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 記錄帳號，照這個做法和 mockup 進 plan？",
      "options": [
        {
          "label": "Go to Plan — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准做法與 mockup：環境變數優先、讀數與 registry 記帳號和 login、花費頁顯示 uuid、暱稱寫兩種鍵；之後各站自動走 Recommended；不刪任何檔。"
        },
        {
          "label": "Go to Plan — 每站照問",
          "description": "核准同一個做法與 mockup，但 plan、build、verify、land 每站停下來問你。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有未決的取捨；留下只為再調 mockup 的帳號行或改名框。"
        },
        {
          "label": "暫停 Design",
          "description": "停在 design，next 設為「design 待核准後進 plan」。"
        }
      ]
    }
  ],
  "next": "design 待核准後進 plan"
}
```
