# Design — agent 殘留程序：render.js 收尾與殘留清理工具

依判官 `docs/90-agent/judgements/2026-11-10-agent-shell-residue.md`（pick：A 先、B 後，C 不做，D 只當一次性清理）。

做法：render.js 的瀏覽器改以「profile 目錄」為收尾對象而不是 pid（Edge 在 Claude 桌面版環境會帶 `--edge-skip-compat-layer-relaunch` 自己重開一份，`child.kill()` 只殺到舊 pid，`scripts/render.js:481`）；再加一支預設只列、依 `fankeel-render-` 簽名＋年齡收的清理工具，掛在 render 開頭與 SessionEnd；tune serve 補閒置結束與同目錄防重複。

| file | change | dispatch |
|---|---|---|
| `scripts/render.js` | spawn msedge 時從子環境拿掉 `__COMPAT_LAYER`、自帶 `--edge-skip-compat-layer-relaunch`（:397-398）；收尾先 CDP `Browser.close` 限時等，再殺指令列含該 profileDir 的程序，最後 `rmSync` 加重試（:478-489、:541）；`spawnSync`／`cdp.send`／`fetch` 補時限（:164、:167）；`runConfig` 補 `.catch`（:511）；`exit`／SIGINT／SIGTERM 同步收尾 | implementer, opus（Windows 程序行為，一個數字決定成敗） |
| `lib/reap.js`、`scripts/reap.js`（或併入 `scripts/tmp-clean.js`） | 列出指令列含 `fankeel-render-XXXXXX` 且開了超過 N 分鐘的 msedge／chrome，`--kill` 才殺；再刪沒人用的 6 碼 profile 目錄；`tmp-clean.js` 改成不刪仍被程序使用的目錄（:28-31） | implementer, sonnet |
| `hooks/leave.js` | SessionEnd 時跑一次 reap（只殺本工具簽名＋超齡） | implementer, sonnet |
| `scripts/tune.js` | serve 加閒置自結束；同目錄已有活的 serve 就沿用不重開（:317 的 `serve.json` 覆寫） | implementer, sonnet |
| `lib/browser.js`、`agents/fankeel-render-reviewer.md` | 不改選擇順序；agent 檔拿掉外包 `timeout 500` 的寫法（render 自己有整體時限後） | in-session |
| `tests/render-reap.test.js` 等 | 帶 `__COMPAT_LAYER` 環境用 Edge 跑一次 render，結束後沒有任何程序帶該 profile；reap 只列不殺、`--kill` 只殺超齡簽名 | 同 render.js 那位 |

proves it done: 新測試「`__COMPAT_LAYER=DetectorsAppHealth` 下以 Edge 跑 `render.js --act` 後，`Get-CimInstance` 找不到帶該 profileDir 的程序」——今天必失敗（現場 73 個根程序都是這樣留下的）。
against the map: `.fankeel/map.md` 的 render／tmp-clean 列職責不變，land 時加 reap 一列；no conflict。
unverified: 拿掉 `__COMPAT_LAYER` 或自帶旗標能否真的擋住 Edge 重開——判官是推論，build 第一步實測；擋不住就只靠「依 profile 簽名殺」。
mockup: 不畫 — 沒有畫面。
spec: docs/90-agent/judgements/2026-11-10-agent-shell-residue.md（§5、§6）
release: A 是 patch、B＋tune 是 minor，一起出就是一次 minor。

現場殘留（583 個 msedge、約 23 GB，全部 `fankeel-render-`、全部超過 15 分鐘；`%TEMP%` 220 個 profile 目錄）不等 build：第二題問要不要現在就用判決 §6 的條件清掉。

```json gate
{"plain":{"done":"判官讀了 render.js、tune.js、hooks 跟最近 50 個 session，答案已歸檔：583 個 Edge 全是 fankeel 截圖工具沒關掉的瀏覽器","result":"先修截圖工具，讓它照 profile 把 Edge 收乾淨，再補一支只列、確認才殺的清理工具，掛在 SessionEnd；tune serve 補閒置結束","decide":"要不要照這個做法進 plan，以及現在要不要先把 583 個殘留 Edge 清掉","risk":"拿掉 __COMPAT_LAYER 能否擋住 Edge 重開還沒實測；清理時若 TODO 盤點 session 剛好在跑 render，只殺超過 15 分鐘的那些"},"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : render.js 照 profile 收尾＋殘留清理工具，核准做法？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"拆成 plan 任務：render.js 收尾、reap 工具＋SessionEnd、tune serve 閒置結束（判決 2026-11-10-agent-shell-residue.md）"},{"label":"Stay in Design","description":"想改清理條件（15 分鐘年齡門檻）或改成併入 tmp-clean.js 時選這個"},{"label":"暫停","description":"停在 design，next 設為「核准 render 收尾＋reap 做法後進 plan」"}]},{"header":"清殘留","question":"現在就清掉 583 個 fankeel-render 殘留 Edge（約 23 GB）與沒人用的暫存 profile？","multiSelect":false,"options":[{"label":"現在清 (Recommended)","description":"只殺指令列含 fankeel-render- 且開了超過 15 分鐘的 msedge／chrome，再刪 15 分鐘沒動的 6 碼 profile 目錄；先列數字再殺"},{"label":"先不清","description":"留著，等 reap 工具做好再清；工作管理員會繼續卡"}]}],"next":"核准 render 收尾＋reap 做法後進 plan"}
```
