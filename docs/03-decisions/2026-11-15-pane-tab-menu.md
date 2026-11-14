---
status: decision
last_verified: 2026-11-15
---

# Pane 改成 tab 選單（11-15）

一句話：Desktop 上的 fankeel Pane 頂端改成六個 tab（Overview、Agents、Tasks、Away、Notes、TODO），tab 用 `Svg` 自己畫。點擊由疊在上面的空白 `Client` 接住，再經 `ui.message` 換算成 tab。

來由：使用者想改 Pane 的設計，問 Pane 用什麼框架寫、能不能在網頁上預覽。survey 查到 Pane 是 mod 回傳的 `Box`／`Text`／`Button` 元件樹，由 Desktop 原生繪製，沒有網頁可開；mockup 用 SVG 畫，瀏覽器看到的就和 Desktop 一致。使用者看過三欄 mockup 後要求「像選單，按 Button 切換，預設 Overview，個別 tab 全部列出，按鈕要有 style」。

## 決定

- 六個 tab，預設 Overview：上方是要使用者出手的事（gate、away、clash），下方是進度，agents／shells／notes／todo 收成一列計數。其他 tab 各自列出完整清單（`hooks/pane-status.ts` 的 `Tab`、`tabAt`）。
- tab 外觀由 `hooks/pane-svg.ts` 的 `tabsSvg` 畫膠囊。點擊由 `hooks/pane-tabs.ts` 的空白 `Client` 用 `post` 把格座標送回，`hooks/pane.ts` 在 `ui.message` 換算後 `$.ui.invalidate`。
- tab 列只在 Desktop 畫，終端機照舊。

## 為什麼

- 型別寫明 `Svg` 在 Desktop 被當成圖片畫，自己收不到點擊（`isInteractive` 也不開 script），而 `Client` 裡又不能放 `Svg`。所以只能把兩者疊在一起。
- 原生 `Button` 在 Desktop 一律畫成原生按鈕，只能調 `variant`、`dimColor` 和 hover 文字，達不到使用者要的 style。
- 寫正式程式之前先做了丟棄式探針（Svg 加透明 Client），使用者在 Desktop 實測過，點得到，也切得對。

## 放棄了什麼

- 原生 `Button` 款：一定能點，但長相受限。
- 在 station 做 HTML 模擬預覽頁：和 Desktop 真實的長相會有落差。
- 已知沒驗過的地方：不同縮放下格寬是否對齊，長清單要不要捲動。另有四處註解與防呆的小瑕疵，記在 TODO。
