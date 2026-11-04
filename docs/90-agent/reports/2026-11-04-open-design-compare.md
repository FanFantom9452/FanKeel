---
status: decision
last_verified: 2026-11-04
---

# FanKeel × Open Design Agent Kit：網頁設計比對與建議（11-04）

一句話：不導入整個 Open Design，只補五塊它有、FanKeel 缺的檢查與規則，外加監控站小字的處置；六條都在 `docs/90-agent/todo/` 等裁決。

- 比對對象：
  - FanKeel：`skills/fankeel-design/`、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`scripts/design-lint.js`、`assets/station/`
  - Open Design Agent Kit：<https://github.com/feimacode/open-design-agent-kit>（`packages/content/assets/open-design/craft/`、`design-systems/`、`skills/`、`docs/reference/tools.md`）
- 整理日期：2026-11-04（使用者提供的比對；下方「本機核對」由主 session 補）

## 本機核對（2026-11-04）

| 報告的說法 | 核對結果 |
|---|---|
| `design-lint.js` 不讀 link 進來的 CSS | 屬實，`scripts/design-lint.js:4-5` |
| guide 只寫 line-height 近 1.5、無 CJK 規則 | 屬實，`skills/fankeel-design/design-guide.md:58`，全檔無 CJK／中文 |
| 點擊目標 44×44、間距 8 | 屬實，`design-guide.md:95` |
| 狀態要畫但沒檢查 | 屬實，`design-guide.md:96`；lint 與 render-reviewer 都沒有對應檢查 |
| catalog 收錄 93、排除 69、其中 `check: review` 57 | 屬實，`catalog/include.json`、`catalog/exclude.json` 的 `items` |
| 監控站 96 處 font-size 小於 12px、station.css 占 82 | 屬實（同樣是文字搜尋 `px`）：station.css 82、settings-detail 6、settings-page 3、project-page 2、其餘三檔各 1 |
| render.js 沒有執行期檢查 | 部分不準：`--layout` 已經走 DevTools 寫 `overflow`／`clipped`／`overlap`（`lib/layout.js`），`--viewport` 可小於 500px。建議 1、2 能接在這條路上，不是從零做 |

---

## 結論

FanKeel 的網頁設計流程已經比 Open Design Agent Kit 更成熟、更有紀律。**不需要導入整個 Open Design**，只要補上它有、而 FanKeel 缺的那幾塊：

1. 用瀏覽器實際渲染的無障礙檢查（最大缺口）
2. 資料密集畫面的壓力測試
3. 中文排版規則
4. gate 前加一次「品質」審查（不只是比對有沒有照 mockup 做）
5. 把 loading／empty／error 等狀態逐一畫出來並檢查

## 一、兩個專案的定位不一樣

| | **FanKeel**（`fankeel-design` 和監控站） | **Open Design Agent Kit** |
|---|---|---|
| 做什麼 | 改**既有專案**的畫面：先畫 mockup，在 gate 核准，然後實作，最後比對 | 從零生成**獨立的設計檔**：landing、簡報、海報 |
| 起點 | 專案自己的 CSS（用 `<link>` 引入）和 `render.js` 抓到的真實 DOM | 198 套「仿某品牌」的 DESIGN.md 加上模板 |
| 規則 | `design-guide.md` 和 catalog：93 個收錄、69 個排除 | 13 份 craft 文件，總共約 2000 行 |
| 自動檢查 | `design-lint.js`：只讀 mockup 自己的 `<style>`，靜態比對 | 用瀏覽器實際渲染，再加上強制 hover／focus 狀態的檢查 |
| 審查 | `fankeel-render-reviewer`：把實作和 mockup 逐個 block 比對（**是否忠於 mockup**） | `design-critic`：在全新的 context 裡，從 7 個面向給 ship／polish／rework（**品質好不好**） |

## 二、FanKeel 已經做得更好、不要退回去的地方

- **從專案自己的 CSS 和 DOM 畫 mockup**，再用 `data-block` 和 tune 工具列逐塊調整。Open Design 產出的是獨立檔案，最後還要另外「promote」進專案，會產生落差。
- **反 AI 感的清單更新。** `design-guide.md` 的 Never 段落禁止三種新的生成套路：米色底配襯線字配赤陶色、近黑底配一個螢光色、報紙細線配零圓角。Open Design 自己的 `kami`、`terracotta`、`warm-editorial` 剛好就是第一種；它的 `craft/anti-ai-slop.md` 還停在「禁止靛紫色」那一代。
- **規則有出處、有授權記錄、有使用者裁決。** catalog 每一條都記了來源行號、授權，以及衝突時選了哪個。Open Design 的 skill 之間有矛盾（`redesign-skill` 推薦 picsum、`anti-ai-slop` 禁止外部佔位圖），沒有裁決機制。
- **主色規定更嚴格**：每個畫面只給一個元素用（Open Design 允許 2 次）。另外禁止從 CDN 載字型。
- **gate 核准的是 mockup 頁面本身**，render-reviewer 逐 block、逐角色比對實作和 mockup。Open Design 沒有這種核准後的忠實度驗證。

## 三、建議補進 FanKeel 的項目（依價值排序）

### 建議 1：執行期的無障礙檢查（高）

現況：`design-lint.js` 不讀 link 進來的專案 CSS；「可見 focus」「任何寬度不橫捲」只靠 agent 自查。

參考 Open Design `docs/reference/tools.md`「Taste and accessibility checks」：

| 檢查 | 內容 |
|---|---|
| `reflow` | 320px 寬時不能左右捲動，文字不能被裁掉（WCAG 1.4.10） |
| `focus-visible` | CDP 強制 focus 後，元素一定要有可見變化 |
| `state-contrast` | 強制 hover／focus／focus-visible 下，文字對比 ≥ 4.5:1（大字 3:1） |
| `tap-target` | 手機寬度下，可點擊元素的大小和間距 |
| `reduced-motion` | `prefers-reduced-motion: reduce` 下，超過 200ms 的動畫不能還在跑 |

做法：`scripts/render.js` 加這五項，輸出寫進 `index.json` 每一格；`agents/fankeel-render-reviewer.md` Evidence 段加「任何一格有 error 不能 ship」；點擊目標門檻用 44×44、間距 8。

驗收：fixture 頁放 `outline: none` 無替代樣式的按鈕和 400px 固定寬區塊；檢查前沒抓到、檢查後抓到。

### 建議 2：資料密集畫面的壓力測試（高）

參考 Open Design `stress-overflow`、`stress-truncation`、`large-text-overflow`：名稱換成 60 字、數字換成 9,999,999、文字拉長 2.5 倍、根字級調到 20px；找出擠出框、重疊、被省略號截斷卻沒有 `title` 的文字，只回報壓力後才出現的問題。

監控站（`assets/station/`）是資料密集畫面，三項都對症。做法：`render.js` 加 `--stress`，對 `.fankeel/render.json` 的頁面各跑一次，併入 render-reviewer 矩陣。

### 建議 3：中文排版規則（中，成本最低）

`design-guide.md` 只寫 line-height 近 1.5，沒有 CJK 規則。參考 Open Design `craft/typography.md`「CJK overrides」，在 Type 段加三條（標 `[open-design]`，catalog `notice.sources` 補授權）：

- 中文標題 line-height 1.3–1.4，不用英文的 1.0–1.2。
- 中文內文 line-height 1.7–1.8。
- 中文不加負字距；中英混排時，緊字距只設在英文元素上。

可考慮 `design-lint.js` 加一條：含中文的標題 line-height < 1.3 就報錯。

### 建議 4：gate 前加一次「品質」審查（中）

render-reviewer 只管忠實度；mockup 本身好不好，gate 前只有畫的 agent 自己看過。參考 Open Design 的 critique（`docs/guides/generate-a-design.md`「Second opinion」）：審查者只拿截圖、檢查結果、需求和規則；7 面向；結論 ship／polish（最多 5 個修正，套一次再查一次）／rework（先問使用者）；需求指定的外觀審查者不能反對。

做法：mockup 回傳後、AskUserQuestion 前，派唯讀 agent 以 `design-guide.md` 和 `exclude.json` 中 `check: review` 的 57 條評分，結論寫進 design.md 的 gate 區塊。

### 建議 5：把狀態逐一畫出來並檢查（中）

guide 寫了「Each state is drawn」，沒有檢查。參考 Open Design `data-od-state` 與 `state-missing`、`dead-control`、`sample-data-thin`（少於 12 筆或沒有 30 字以上的值）；`craft/state-coverage.md` 的 Loading、Empty、Error、Populated、Edge。

做法：mockup 有資料的 `data-block` 加 `data-state="empty|loading|error"` 變體；render-reviewer 逐一截圖，缺狀態列為 `missing`。

## 四、不建議導入的

| 項目 | 原因 |
|---|---|
| 198 套品牌設計系統、從零生成整頁 | 違反「Refinement keeps the incumbent」；也有仿冒品牌疑慮 |
| variety history | 和「沿用現有樣式」直接衝突 |
| 它推薦的字型和 webfont | 違反「不從 CDN 載字型」 |
| `kami`、`terracotta`、`warm-editorial` | 正是 Never 清單裡的米色、襯線、赤陶色套路 |
| 整個 MCP server 或 plugin | 和既有 mockup、tune、render 流程疊出兩套互相打架的規則 |

數字標準不一致時沿用 FanKeel：點擊目標 44×44／間距 8（OD 24px）、禁止全大寫小標（OD 允許加字距）、內文 16px／密集 13px（OD 15–18px）、主色每畫面一個元素（OD 最多 2 次）。

## 五、順手發現的問題

`assets/station/*.css` 有 96 處 `font-size` 小於 12px（`station.css` 占 82），guide 寫「no text under 12px」。`design-lint.js` 只檢查 mockup，監控站本身的 CSS 從沒被檢查過。二選一：讓 lint 也跑在 `assets/station/*.css` 上逐步修，或在 guide 把監控站列為例外並寫理由。

## 六、建議的執行順序

| 順序 | 項目 | 主要改動檔案 | 成本 |
|---|---|---|---|
| 1 | 中文排版規則（建議 3） | `design-guide.md`、`catalog/include.json` | 低 |
| 2 | 無障礙檢查（建議 1） | `scripts/render.js`、`lib/shots.js`、`agents/fankeel-render-reviewer.md` | 中 |
| 3 | 壓力測試（建議 2） | `scripts/render.js` | 中 |
| 4 | 監控站小字（第五節） | `scripts/design-lint.js` 或 `design-guide.md` | 低～中 |
| 5 | 品質審查（建議 4） | `skills/fankeel-design/SKILL.md`、新審查 agent | 中 |
| 6 | 狀態檢查（建議 5） | `agents/fankeel-mockup.md`、`scripts/render.js` | 中～高 |

## 七、授權備註

- Open Design Agent Kit 程式碼 MIT；設計內容（skill、設計系統、craft 文件）來自 open-design，Apache-2.0。
- `craft/typography.md`、`color.md`、`anti-ai-slop.md` 又改寫自 refero_skill（MIT）。
- 引用規則時照 catalog 現有做法，在 `notice.sources` 記來源、版本和授權。
