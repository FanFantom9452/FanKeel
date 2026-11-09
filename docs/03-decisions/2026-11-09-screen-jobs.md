---
status: decision
last_verified: 2026-11-09
---

# 畫面任務配方 screen-jobs（11-09）

一句話：mockup 的每個畫面先宣告種類 `kind`，再用 `data-job` 標出這個畫面第一眼要完成的任務，由規則模組 `screen-jobs` 指導、由 `render --layout` 與 `design-lint` 機器檢查；不裝 taste-skill，也不做視覺風格配方。

計畫見 [plan](../99-archive/2026-11-09-screen-jobs.md)，判決見 [uxerflow-frontend](../90-agent/judgements/2026-11-09-uxerflow-frontend.md)。

## 決定

- `skills/fankeel-design/rules/screen-jobs.md` 定義六種任務：`first`、`spot`、`compare`、`decide`、`act`、`find`，並列出七種畫面 `kind` 各對應哪些任務。
- `users.md` 含 `kind:` 行時，`design-traits` 才載入這個模組；沒有宣告的專案，輸出與以前相同。
- mockup 的畫面外框帶 `data-kind`，任務區塊帶 `data-job`；`compare` 區塊標 `data-switch` 與 `data-compared`，`decide` 區塊恰好一個 `data-recommended`。
- `render --layout` 回報不在第一屏的 `first`、`find` 區塊（`jobBelow`），render reviewer 看到就判 `fix`。
- `design-lint` 新增 `job-compare-order` 與 `job-decide-one`，區段從 `data-job` 元素的開標籤讀到它自己的閉標籤，單雙引號都認。

## 為什麼

使用者要強化 fankeel 的前端設計能力，下一個專案是桌面 SaaS。判決認為缺的不是更多外觀規則，而是畫面第一眼要做什麼沒有被說清楚、也沒有被檢查。把任務標在 DOM 上，規則才能由機器驗證，不必靠 reviewer 主觀判斷。

## 放棄了什麼

- 安裝或綁定 taste-skill：使用者未定，也不需要靠它才能標任務。
- 檢查 `first` 是不是最大的區塊：目前 `jobBelow` 只看位置。
- 同種任務互相巢狀（`decide` 包 `decide`）：會誤報 `job-decide-one`，規則已寫明不支援。
- @uxerflow 語料只有圖說，沒有影片畫面與逐字稿，所以 `phone-home` 的規則借自 `rules/mobile-web.md`。
