# Verify：TODO 全表盤點 11-06

結論：不能進 land，要回 build。fast suite 在 HEAD 是紅的，而且 build 說的「24 條只是環境造成的 ECONNRESET」不成立：其中 1 條是測試本身寫錯，另外 23 條是這次新加的任務卡（`lib/taskcard.js`）讓 station 第一次回應變得極慢造成的，不是環境。渲染審查也只拿到 `quality: polish`，依這次 build 自己新加的規則不算過。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 00d40354-f7b3-434a-bc0c-f9983af9ce01 --fast
suite: 6804 pass, 24 fail @ e0988477 — TAP: .fankeel/build/task-20261106T132155/suite.tap
```

```
$ node --test … <那 24 個測試檔>   （同指令、同預設併行度，各跑一次）
HEAD：ℹ tests 184 / pass 160 / fail 24，177844 ms
BASE 6abd1a72d（git archive 解出的樹）：ℹ tests 181 / pass 181 / fail 0，6061 ms
```

```
$ node --test tests/station-task-card.test.js   （單獨跑）
TypeError: Cannot read properties of null (reading 'task')   at tests/station-task-card.test.js:38
```

```
$ node --cpu-prof /tmp/p/probe.js   （cwd 為本 repo，起 station 後送一次 station-data.js）
spawnSync 約 12 秒：lib/taskcard.js:12 git ← mergeOf(18) 7.2 s、leftoverOf(39) 4.9 s ← cardOf(46) ← cardFor(98) ← lib/station.js:692 gather
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
7 references that no longer resolve   （同樣 7 條在 BASE 也在，見下）
```

- 專案宣告的指令 — `package.json` 有 `test` 與 `test:fast`，沒有 `build`、`lint`，沒有 Makefile；test 列即上面的 suite 行。
- fast suite 全綠 — did not hold：24 條紅。
- 那 24 條是環境造成 — did not hold。其中 `station-task-card.test.js:35` 是確定性的真失敗：`lib/taskcard.js:100` 的 `cardFor` 對 `active === true` 的 session 回 null，而測試的 `rows()` 把 session 寫成 `active: true`，測試與規則二者必有一個要改。另 23 條（每個測試檔各一條，第一個要起 station 的測試）各卡約 99 秒後 ECONNRESET；在 BASE 同樣 24 個檔全過。我定位的原因是 `cardFor` 在 `gather` 內同步呼叫 `git log --grep` 與 `git branch --list`，對 registry 裡每一份「14 天內有紀錄、不是 active」的 session 各跑兩次；這個 repo 的 `.fankeel/sessions` 有 517 份，其中 92 份符合。上線的 station 第一次 `gather` 同樣會凍結事件迴圈十幾秒。限制：BASE 的樹沒有 `.fankeel/sessions`，所以 HEAD 與 BASE 的對照也混了資料不同；我拿到的直接證據是剖析的那 12 秒，從 12 秒到測試的 99 秒是推論，沒有拿失敗中的測試本身做剖析。單檔 `station-answer.test.js` 的 32 秒對 0.46 秒是我在 session 中看到的輸出，沒有存成檔，adversary 也指出引用的 `alone*.out` 不含它。
- `serve.test.js:80`（獨立 station 要比啟動它的行程活得久）— 單獨跑也紅，12 秒後 `the station died with the process that started it`；是否也由上面的慢造成、還是這個 shell 環境殺掉子行程，我沒能分辨。
- Station 任務卡、手機 QR 頁已重拍 — held，但帶缺口。渲染審查者在 28895 起新站台（不碰 28888／28889／28891），回傳 `disposition: ship`、`quality: polish`。任務卡七列（路線、最後 gate、停住、合併、suite、judgements、留下的東西）中英都畫出，QR 頁的取景框與手動輸入備援在 412x900 沒有溢出或重疊。缺口一：任務卡只出現在舊的 session 頁（`#/s/<id>/events`、`/plan`、`/gate`），預設的時間軸分頁走 `assets/station/session-page.js`，不呼叫 `recordPageHtml`，所以預設頁看不到紀錄和任務卡。缺口二：1600x1000 下任務卡約從 y=800 開始，下半在摺線下。缺口三：英文手機 QR 頁沒拍成實頁（headless 不能設語言），只比對了 `STR.zh`／`STR.en` 鍵一致並印出英文字串。缺口四：手動輸入狀態沒拍。審查者沒有 Write 工具，所以這份回傳沒有存成檔；shot 在 `.fankeel/build/render/rv-*`。
- 手機頁三個狀態 `quality: polish` — did not hold：依 `lib/ledger.js` 的 `renderShips`（要 `quality: ship`），Task 13 和這次重拍都只是 polish，不過。
- 真機 iPhone 掃 QR — 沒做，依使用者決定移到 TODO 條目 `phone-qr-2`；`phone-qr-1` 保持開著。
- docs: `docs/README.md:419`（`scripts/tour-record.js` 不存在）、兩頁決策頁的 `skills/fankeel/SKILL.md` past-end、兩條 long-sentence、`judge-6`／`notify-2` 的 bare-code，共 7 條，全部在 BASE 就已出現，不是這次造成；本次改動沒有讓任何頁新壞。
- fixed here: none（沒有只錯在 docs 的頁，沒派 fixer，沒有 commit 檔）。
- adversary: 1 位 reviewer（fankeel-reviewer，agent 檔指定的 sonnet）讀證據表，沒有再派 opus 確認者，因為它駁倒的是我證據的寫法而不是 build 的內容。它駁倒三處：「24 條都是環境」只剩 23 條（已改）；HEAD 對 BASE 的對照混了 BASE 缺 `.fankeel/sessions`（已在上面註明，倍率不再宣稱 60 倍）；第 3 列引用的檔不含該數字（已註明沒存檔）。它確認 `lib/taskcard.js` 的呼叫鏈成立、`git diff` 裡沒有別的 60 倍嫌疑，security lens 對 `lib/guard.js`、`hooks/guard.js`、`scripts/commit.js`、`scripts/eval.js` 回 none。→ build：任務卡的 git 呼叫與測試。
- 沒派的：九組逐任務 verifier 沒派；理由是 suite 已紅、有一個明確的回 build 原因，逐任務驗證放到修好之後更值得。因此「54 of 55 個 task 逐項對 plan」這個分母我沒有驗，只驗了 suite、docs-check、任務卡與 QR 頁。

要 build 做的事：一、`cardFor` 不能在 `gather` 內同步跑 git：改成非同步、限制每次最多算幾張、或只在開那張卡時才算；二、`station-task-card.test.js` 與 `cardFor` 的 active 規則對齊；三、把任務卡也放進預設的時間軸分頁（`session-page.js`），並處理摺線下的位置；四、把 `quality: polish` 的那幾項（toast 被截斷、送出鍵偏淡、選項卡下方留白）做完，重拍到 `quality: ship`；五、重新跑 fast suite，確認 24 條歸零，再看 `serve.test.js:80` 是否仍紅。

仍在跑、我沒有停的：28888 的真站台（pid 74640）、28889（pid 41736）、28891（pid 28144）；它們沒有擋住這一站，但 28888 是舊程式，要重啟才看得到新頁。留在暫存的還有 `git archive` 解出的 BASE 樹（路徑在 `based.txt`）與渲染審查者留下的 scratch 目錄，我沒有刪。

reads:
lib/taskcard.js — `cardFor`／`cardOf` 的同步 git 呼叫與 active 規則（第 12、18、39、98-108 行）
tests/station-task-card.test.js — 與 `cardFor` 的 active 規則對不上的測試（第 18-45 行）
assets/station/session-page.js — 預設時間軸分頁沒有畫紀錄與任務卡
.fankeel/build/task-20261106T132155/cmp-head.out — 24 個檔在 HEAD 的失敗與耗時
.fankeel/build/task-20261106T132155/verify-evidence.md — adversary 讀的證據表

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點","options":[{"label":"Go to Land","description":"直接收尾。不建議：fast suite 是 6804 pass、24 fail。任務卡測試是確定性失敗。其餘 23 條在新加的 lib/taskcard.js 同步呼叫 git 之下，各等約 99 秒才 ECONNRESET，在 BASE 同樣的檔全過。land 會擋下紅的 suite。"},{"label":"Back to Build (Recommended)","description":"回 build 修四件事。一、cardFor 不在 gather 內同步跑 git。二、任務卡測試與 active 規則對齊。三、任務卡放進預設時間軸分頁。四、手機頁 quality: polish 做到 ship 並重跑 fast suite。代價是再一輪 build。"},{"label":"暫停","description":"停在這裡。紀錄、commit、這份報告與三個還在跑的 station 行程都保留，之後從 verify 或 build 接著做。"}]}],"next":"回 build：任務卡的 git 呼叫移出 gather、修任務卡測試、卡放進預設分頁、手機頁做到 quality: ship，再重跑 fast suite"}
```
