結論：兩條新 lint 規則與站 CSS 下限測試的內容檢查，在它們寫明的範圍內都成立，相反變異也被擋下；但對抗審查找到三個真實漏洞，其中站 CSS 的 `attr()` 漏洞我親自重現了，所以這一輪應回 build 補洞，而不是直接 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 7ca77e38-e401-4085-a3b7-3572227720fb --fast
suite: 6343 pass, 2 fail @ adf46d36
$ FANKEEL_BROWSER=<chrome.exe> node --test tests/render-cli.test.js
ℹ pass 11 / ℹ fail 0
$ 相反變異：tests/station-css-floor.test.js:13 改成 return false，跑 node --test 該檔
before: pass 2 fail 0 → mutated: pass 1 fail 1 → 還原後 git diff 為空
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
無指向 design-lint、station-css、cjk- 的新問題（只列既有的 bare-code 事實）
```

- 兩條新規則在中文頁上對行高低於 1.7、負字距會報，近似值（1.7、1.8、0、normal、英文頁、`h1`）不報 — held（design-lint.test.js 的負例都走到規則）。
- 站 CSS 測試對 content 含字母數字的 `::before/::after` 會失敗，且檢查被強制為假時測試轉紅 — held（變異 1 個、殺死 1 個、存活 0）。
- 整套 suite 零失敗 — 部分成立：快速套件有 2 個失敗，都是 render-cli 的截圖測試，原因是這個 shell 沒設 `FANKEEL_BROWSER`；設好後該檔 11 通過 0 失敗。build 報告的「6491 通過」是整套含 slow 的數字，這次是 `--fast`，兩者不能直接比。
- docs: none。docs-check 在最後一輪後重跑，沒有新增與這次改動有關的條目。
- fixed here: 無，沒有 commit 檔。
- adversary（已定位，未再派 opus 確認者；三項我自己讀過程式或重現）：
  1. `scripts/design-lint.js:96` — `line-height:1.5 !important` 因為錨定的正規式不符而回傳 null，規則靜默略過 → build。
  2. `scripts/design-lint.js:90-93` — `ratio()` 取第一個宣告，不看後者覆蓋：`p{line-height:1.8;font:14px/1.4 x}` 會誤報，`body` 後接 `p` 的覆蓋也會誤報；`rem`、`calc()`、`font:1rem/1.4` 則漏報 → build。
  3. `tests/station-css-floor.test.js:9-13` — `content:attr(data-x)` 與 `counter()` 不是引號字串，`pseudoText` 回傳 false，規則仍被豁免。我用該正規式重現：`exec` 回 null。這正是新檢查要擋的洞 → build。
  次要：負字距漏掉 `calc(-0.02em)` 與 `var()`；`<p-card style>` 會被當成 `<p>`；內容與字級分在兩條規則時仍豁免。這些屬已知近似，可記入 TODO 而不必擋 land。

未檢查：adversary 回報的 `exclude.json` 範例是否渲染中文頁，只靠「每個排除條目對自己的樣本都會失敗」那條測試間接成立；沒有再派 opus 做二次確認。

reads:
scripts/design-lint.js — `ratio()` 與兩條規則，補 `!important`、覆蓋順序、rem
tests/station-css-floor.test.js — `pseudoText`，補 `attr()`、`counter()`

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : Open Design 比對：六條設計檢查怎麼設計進 FanKeel","options":[{"label":"Go to Land (Recommended)","description":"主張都成立、相反變異已殺死；三個漏洞（!important、覆蓋順序、attr() 豁免）以 TODO 記下，之後再補。"},{"label":"Back to Build","description":"先補三個漏洞：ratio() 認 !important 並照覆蓋順序取值，站 CSS 的 pseudoText 對 attr()、counter() 不再豁免，並各加一個負例。"},{"label":"暫停","description":"不進下一階段；快速套件 2 個失敗只是沒設 FANKEEL_BROWSER，設好後通過。"}],"multiSelect":false}],"next":"決定三個 lint 與站 CSS 漏洞是回 build 補，還是記 TODO 後 land"}
```
