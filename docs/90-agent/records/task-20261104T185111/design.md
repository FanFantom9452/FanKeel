# design — tune 雜湊 class、拼接 data-block、proxy 同主機提醒

做法：在 `rankSources` 把雜湊 class 還原成原始碼裡的名字再比對；data-block 逐字找不到時，剝掉結尾的 id 改找樣板字串；proxy 啟動時在 stderr 提醒主機名稱與登入的事。

| file | change | dispatch |
|---|---|---|
| lib/tune.js | 新增 `localOf(c)`：`_tlcaList_1x2y3`（Vite CSS Modules）→ `tlcaList`；`Page__tlcaList___1x2y3`（webpack）→ `tlcaList`；`Button-sc-1x2y3`（styled-components）→ `Button`。`classHit` 另認 `styles.tlcaList`、`styles['tlcaList']`、`const Button = styled`。`sourcesOf` 逐字沒有找到時，把 `row-42`（數字、uuid、hex 結尾）剝成 `row-`，找同一行有 `data-block` 且接著 `${` 或 `' +` 的樣板 | implementer, sonnet |
| scripts/tune.js | proxy 模式啟動時在 stderr 印一行：cookie 只看主機不看 port，請用與 `--proxy` 相同的主機名稱開頁面；存在 localStorage 的登入要重登。stdout 第一行網址不變（測試與 station 讀它） | 同上 |
| tests/tune.test.js | 上面四條規則各一個測試，外加一個 Emotion 純雜湊（`css-1x2y3`）仍找不到的反例 | 同上 |

proves it done: `rankSources` 對 `_tlcaList_1x2y3` 回傳 `styles.tlcaList` 那一行、對 `row-42` 回傳 `` data-block={`row-${id}`} `` 那一行、對 `Button-sc-ab12` 回傳 `const Button = styled.button` 那一行；proxy 的 stderr 含主機名稱提醒——這四條現在都是紅的。
against the map: .fankeel/map.md 只把 assets/tune/overlay.js 列為 tune 的 overlay，沒有描述比對規則的頁面——no conflict。
unverified: Trovara 實際的 class 格式與 Docker 裡 dev server 的 Host 檢查；build 後由使用者用 Trovara 實測。
spec: in chat（bounded，本檔即 build 的 handoff）。mockup：這次沒有畫面改動，不畫。

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : tune 雜湊 class、拼接 data-block、proxy 同主機提醒","options":[{"label":"Go to Build (Recommended)","description":"照這個做法建：lib/tune.js 加 localOf 與樣板前綴比對，scripts/tune.js 加 stderr 提醒，tests/tune.test.js 加五個測試，派 1 個 sonnet implementer。"},{"label":"Stay in Design","description":"沒有待決的設計問題；若想改成讓 proxy 直接用 upstream 的主機名稱監聽，而不只是提醒，選這個。"},{"label":"暫停","description":"先停在這裡，next 設為「從 design 的 gate 繼續」。"}],"multiSelect":false}]}
```
