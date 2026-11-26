# Design — design-31：流程表 scenes 欄、封閉詞表、design-traits --scene 與 5 條 lint

做法：詞表寫成 `lib/designtraits.js` 裡的常數，是唯一的來源。流程表最後加一欄 `scenes`，5 條檢查都讀這個常數。欄位說明放新檔 `skills/fankeel-design/scenes/README.md`；SKILL.md 只改表頭、design-traits 的旗標列，並加一個連結。

依據：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md 第四節（:311-358）、使用者四題的答案（:411-421）。

| file | change | dispatch |
|---|---|---|
| `lib/designtraits.js` | 只放資料：`SCENES`（14 詞加 `none`）、`KIND_SCENE`（onboarding→first-run、sign-in／sign-up→auth、integrations→search-filter、dashboard→browse-data）、`SCENE_WORDS`（刪除／delete／remove→destructive、付款／結帳／pay／checkout→checkout-billing、搜尋／篩選／search／filter→search-filter、上傳／upload→upload），並匯出既有的 `userMap`。`traits()` 收 `opts.scene`：只有 `scenes/<詞>.md` 存在的詞才輸出一行，路徑印 `scenes/<詞>.md`，不是 `rules/` | implementer, sonnet |
| `scripts/design-traits.js` | 加 `--scene a,b`。遇到未知詞印出那個詞，並以 1 結束 | 同上 |
| `lib/plantasks.js` | `flowRows`（:715-720）改成記住表頭各欄，找到 `scenes` 欄就讀進來。`sceneFindings` 放在這支。:946-958 加三條檢查：第 1 條，空格或未知詞算錯誤；第 2 條，步驟字眼碰到 `SCENE_WORDS` 卻沒填對應的詞，加「提醒：」前綴；第 3 條，有 `root` 且 users.md 的 `## Screens` 有和 entry 同名的畫面（`- <screen> — kind: <kind>`），而且那個 kind 在 `KIND_SCENE` 裡、格子卻沒填推出的詞，加「提醒：」。表頭沒有 `scenes` 欄時只回一條，以 `scenes:` 開頭，不以 `flow ` 開頭，所以不會撞到既有測試的 `flowLines` 和 `ours` 過濾 | 同上 |
| `skills/fankeel-design/scenes/README.md` | 新檔：詞表（:317-331）、和 `nature:`／`kind:`／`## Use` 並存的理由，以及卡片規則（Draw 12 行、Review 8 行、來源標籤） | 同上 |
| `skills/fankeel-design/SKILL.md` | :102 表頭加 `scenes |` 和 README 連結；:153-157 的旗標列加 `[--scene <list>]`（取自流程表的 scenes 欄）。改完要量位元組，總數不能超過 22200；超過就在同一檔縮寫字句，不調上限 | 同上 |
| `agents/fankeel-render-reviewer.md:41`、`tests/render-walk.test.js:139` | 表頭字串跟著改。:109 不用改，因為 `done when |` 還是子字串 | 同上 |
| `tests/design-scenes.test.js` | 新檔，5 條檢查各一條會失敗的測試。第 5 條這次只釘兩件事：`SCENES` 和 README 的詞表一致；`scenes/` 底下已有的卡，名字都在詞表裡、行數不超過上限、每行都有來源標籤。卡片清單本身要等 design-24 寫了卡才釘 | 同上 |

所有改動都共用 SKILL.md 和兩支 lib，所以交給一個 implementer 做，不拆開。

## README 與程式要照抄的上游內容

詞表（判決 :313-331）。14 個詞加 none 一次定下。沒有卡片的詞照樣可以填，只是不載入任何東西；填的次數拿來決定下一張寫哪張。
- first-run：第一次進來、清單是空的、要系統權限；由 kind: onboarding 推得。
- auth：登入、註冊、驗證碼、重設密碼；由 kind: sign-in、sign-up 推得。
- form-entry：填 3 個以上欄位、選日期或範圍、分步精靈。
- search-filter：在很多項目裡找一個；由 kind: integrations 推得。
- browse-data：掃描或比較多列資料、看圖表；由 kind: dashboard 推得。
- edit-save：就地改值、拖放、靠自動儲存。
- destructive：刪除、取消方案、批次處理、送出後收不回。
- wait-feedback：動作要等伺服器、流程以成功或失敗收尾。
- checkout-billing：收錢、顯示將扣多少、帳單。
- settings：改偏好、開關、主題、密度。
- upload：選檔或拖檔上傳。
- ai-stream：畫面有模型即時生成的文字。
- collab：兩人以上同時看或改同一份東西。
- overlay：要開第二層容器。它是唯一長得像元件的詞；第二題若選零件規則它才搬走，使用者沒選，所以留著。
- none：這條流程沒有以上任何時刻。

觸發條件照抄 2026-11-26-designmotionhq-extract 判決 :173-186。pricing 與 phone-home 不推任何場景，因為 screen-jobs 已經管它們（:333）。

和既有欄位的關係（:335-341）：三者並存，詞表不合併，因為三者的粒度與寫的時機不同。`nature:` 寫在 users.md、講整個產品、survey 時寫一次，不動。`kind:` 不動，只多一條單向推導。`## Use` 維持自由文字，不新增區塊，也不多問使用者；scenes 只是流程表的最後一欄。上游說加最後一欄不弄壞解析，這點仍然成立：舊表照樣解析。但 `flowRows` 要記住表頭才找得到 scenes 欄，所以還是要改。欄位說明放 scenes/README.md 這個步驟檔，因為 SKILL.md 只剩 96 位元組。

lint 細節（:343-349）：第 1 條的格子是逗號分隔的詞表詞，或 `none`。第 4 條放在 `scripts/design-traits.js:15-19` 旁，不學 `lib/designtraits.js:15` 那樣把 `nature:` 的未知詞靜默丟掉（那一半歸 design-22）。第 5 條判決要釘卡片清單、每張的行數上限和行尾來源標籤；這次 `scenes/` 底下一張卡都沒有，所以卡片清單延到 design-24 寫卡時再釘。

卡片規則（:351-357），寫進 README：
- 每張 Draw 最多 12 行、Review 最多 8 行，沿用 2026-11-26-designmotionhq-extract 判決 :163。一條流程碰 4 個場景最多多 80 行；SaaS 專案現在載 433 行。
- 超過上限的留在索引，標「參考：超出上限」。
- 挑選順序：兩個以上來源都講的、可驗證的、現有模組沒有的。
- 禁止句保留否定。
- Review 行只收可驗證的。
- 畫完後，所有載入的場景卡合派一位 reviewer，不是一張派一位。
- 卡片內容由使用者在來源去向表上逐類選定，再由第 5 條的測試釘住。

使用者的答案（:417-420），寫進 README：
- 規則依「什麼時候用得到」分四類：場景卡，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有規則檔（畫設計稿時自動讀到的那 10 份）；留參考檔；排除，只用在不是設計規則的和已決定不收的。
- 這批規則主要是幫忙畫設計稿；只講單一零件的規則留在參考檔。
- 先寫 4 張卡：搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。由 design-24 寫，不在這次範圍。
- 和現有規則相反的 9 條，先照現有規則做，在來源去向表標「待決」，之後逐條定（design-26）。

## Design review

一位 fankeel-reviewer 回了 8 條，8 條都改進上表了：
1. SKILL.md:153-157 的旗標列沒帶 `--scene`，所以補上並要求量位元組；direction.md:137 只是草圖的佔位，不改。
2. `--scene` 原本會印成 `rules/` 路徑，改成印 `scenes/<詞>.md`。
3. 第 3 條原本沒說 entry 怎麼對到 `kind:`，改成用 users.md `## Screens` 的同名畫面來對。
4. `flowRows` 原本丟掉表頭，改成記住各欄。
5. 缺欄的提醒原本可能撞到舊測試的過濾，改成以 `scenes:` 開頭。
6. render-walk.test.js:109 不用改，刪掉。
7. `sceneFindings` 移到 plantasks.js，designtraits.js 只放資料。
8. 卡片清單延到 design-24，並寫明。

- design-review: 8 items, 8 fixed
第 2 輪冷讀的 4 條 MISSING 已補（:335 理由、:417 兩條定義、:420 之後逐條定）。2 條 CHANGED 是刻意的：flowRows 要記住表頭才找得到 scenes 欄；卡片清單延到 design-24。
upstream: cold read: 4 MISSING, 2 CHANGED, 3 bad cite — .fankeel/build/task-20261126T170645/coldread-2-reply.md

proves it done: `tests/design-scenes.test.js` 現在會失敗，因為 `SCENES` 和 `--scene` 都不存在；改完要通過。plan-flows、plantasks-flow-budget、render-walk、skill-size 原有的測試照常通過。
against the map: `.fankeel/map.md:74` 的 `lib/plantasks.js`（a plan's tasks）只多加檢查，不衝突。
unverified: 流程表的檢查只在 plan lint 裡跑，bounded 路線沒有 plan，所以 bounded 的 design 碰不到第 1 到 3 條，只有 `--scene` 會擋未知詞。
spec: in chat（這份 handoff）

```json gate
{
  "plain": {
    "done": "做了什麼：我把 scenes 欄和 5 條檢查分配到 8 個檔；一位 reviewer 看了做法，回的 8 條都已改進去。",
    "result": "結果：詞表只寫一次，放在 lib/designtraits.js；第 3 條改用 users.md 的同名畫面對 kind:；舊的 design.md 只會收到一條 scenes: 提醒。",
    "decide": "要你決定：照這個做法進 build，由一個 sonnet implementer 做完全部的檔。",
    "risk": "還沒驗過或有風險：流程表的檢查只在 plan lint 裡跑，所以 bounded 路線的 design 不會被第 1 到 3 條擋到；SKILL.md 只剩 96 位元組。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 流程表 scenes 欄，照這個做法進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "照這個做法進 build：一個 sonnet implementer 改 8 個檔，詞表放 lib/designtraits.js；之後每站自動走 Recommended；不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣照這個做法進 build，但之後的每一站關卡都照常問你。"
        },
        {
          "label": "Stay in Design",
          "description": "還沒定的一件事：要不要讓 bounded 路線的 design 也跑流程表檢查。要的話，design-traits.js 再加 --design <design.md>，範圍會變大。"
        },
        {
          "label": "暫停 Design",
          "description": "先停在這裡，什麼都不改；next 設成「design-31 停在 design，等核准做法」。"
        }
      ]
    }
  ],
  "next": "design-31 停在 design：核准後交 sonnet implementer 做 8 個檔，先寫 tests/design-scenes.test.js。"
}
```
