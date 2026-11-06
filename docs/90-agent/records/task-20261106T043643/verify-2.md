# Verify 第二輪 — await 那批

結論：build 退回修的四項都成立，可以進 land。快速 suite 在 HEAD 上只剩一個失敗，我已用 git archive 取出舊 commit 實測，證明它是鄰近 station session 的 lib/profile.js 改動造成，與本批無關。

```
$ FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node F:/ymlab/fankeel-dist/scripts/suite.js --session 98589126-41c1-4771-a662-b1652bb9f3fc --fast
suite: 6587 pass, 1 fail @ 7d83cffb — red at lib/profile.js:224 — owned by 38b2fdf8 (Station ...) @ build
```

```
$ git archive 1b4bffcc5~1 | tar -x（暫存目錄）; node --test tests/survey-affected.test.js
ℹ pass 7  ℹ fail 0
$ （同上，1b4bffcc5 = 鄰座「profile keys for station config dirs」）
ℹ pass 6  ℹ fail 1   — 預期 lib/profile.js:218，實際在 :224
```

```
$ node --test tests/guard-await.test.js   （mutator：拿掉 hooks/guard.js:40 的反斜線換行分支）
mutated: ℹ pass 5  ℹ fail 1   （還原前 pass 6 fail 0，git diff --stat 還原後為空）
$ node --test tests/await.test.js   （mutator：scripts/await.js:141 改成 handedBack(own, since)）
mutated: ℹ pass 41  ℹ fail 1 — 「await.js does not read an earlier turn's hand-back as this report's」（還原前 pass 42 fail 0）
```

- 快速 suite 在 HEAD（b8698cc68 之後）重跑 — held：6587 pass，唯一失敗為 survey-affected
- survey-affected 紅燈非本批造成 — held（實測）：1b4bffcc5 的父 commit 綠、1b4bffcc5 起紅；該 commit 在 station session 的 touched 清單內（lib/profile.js），本 session 的 touched 沒有 lib/profile.js。問題是測試寫死 `lib/profile.js:218`，行號被 station 的修改推到 224
- AWAIT_CMD 修正 — held：變異 2 次中 1 次（反斜線換行分支）被 guard-await.test.js 殺掉；`grep await.js --session` 被拒（adversary 以 14 種寫法實跑）
- since 修正 — held：變異被 await.test.js 的新測試殺掉
- 移除 `alive` 匯出 — held：adversary grep 全庫，僅 lib/suitelock.js 內部使用
- 未涵蓋的變異：AWAIT_CMD 的「含空白引號路徑」與「node -flag」兩個分支我沒有各自變異，只有 build 的 reviewer 與 adversary 以讀碼及實跑確認
- docs: 沒有因本批變假的頁面；docs-check 所列 subagents.md 的 lib/profile.js 行號全屬 station 的改動，另有 docs/90-agent/todo/test-1.md:38 指向 tests/await.test.js:563 已不含 `page:`（待辦頁的行號引用，非本批要修的參考頁）
- fixed here: 無
- adversary: fankeel-reviewer（agent aa56e3e3043b49b40，read-only）回傳 nothing defeated，另提出低風險觀察，不退回 build：`say node a/await.js --session x` 這類把 await 指令當引數的寫法會被誤判為 await（只在已有 live holder 時造成重複 await 被拒）；未加引號且含空白的路徑、以及 `await.js` 與 `--session` 之間無反斜線的裸換行不被認出。它沒讀 subagent 逐字稿，也沒重跑 archive 比對，這兩項由我自己實跑補上。

reads:
- lib/profile.js:224 — suite 紅燈來源，屬 station session
- tests/survey-affected.test.js — 寫死 profile.js 行號的測試，需由 station session 更新
- hooks/guard.js:40 — AWAIT_CMD 最終版本與上述低風險誤判

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : await 那批第二輪驗證，修正都成立，suite 僅剩鄰座造成的一個紅燈","options":[{"label":"Go to Land (Recommended)","description":"快速 suite 6587 pass、1 fail；該失敗已用舊 commit 實測證明由 station 的 lib/profile.js 改動造成。AWAIT_CMD 與 since 兩個變異都被測試殺掉，adversary 無退回項。land 會跑完整 suite，若鄰座尚未修好 survey-affected 會在那裡停下。"},{"label":"Stay in Verify","description":"等鄰近 station session 更新 survey-affected 的行號後再重跑快速 suite。"},{"label":"Back to Build","description":"處理 adversary 提的低風險誤判（把 await 指令當引數時被誤認為 await）。"},{"label":"暫停","description":"停在 verify，之後再決定是否進 land。"}],"multiSelect":false}],"next":"Land：完整 suite 若仍因 survey-affected 紅燈，通知 station 座修行號"}
```
