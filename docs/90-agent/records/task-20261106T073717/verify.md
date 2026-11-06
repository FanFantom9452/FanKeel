# Verify — 併回 suite --wait 修正

結論：設計表四列都做到了，`--wait` 的四種 exit code 都用行程驗過，兩個變異都被測試殺掉，fast suite 綠。對抗者找到一個比 build 階段接受的窗口更寬的情況（鎖被別的 session 持有、本 session 的 suite 在排隊時），範圍窄、有 land 當後盾，列為待你裁決的項目，不是阻擋項。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 98589126-41c1-4771-a662-b1652bb9f3fc --fast   （背景）
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 98589126-41c1-4771-a662-b1652bb9f3fc --wait f9b8b438a   （前景）
suite: 6764 pass, 0 fail @ f9b8b438
exit 0
```

```
$ node /tmp/vchk/chk.js   （臨時腳本，spawn 真正的 CLI，綠與紅各一筆紀錄）
green exit 0 suite: 1 pass, 0 fail @ 9bb61047
red exit 1 suite: 1 pass, 1 fail @ 9bb61047 — failed: x
```

- 設計表 scripts/suite.js：`--wait`/`--max`、`shaIn`、`waitForRun`（8.5 分上限，exit 3；無鎖且 60 秒無紀錄 exit 1）、結尾 `r.code != null ? r.code : …`、檔頭用法 — held（scripts/suite.js:100-143、231）
- 設計表 lib/suitelock.js 重新匯出 `alive` — held（diff 一行）
- 設計表 SKILL.md close 段 — held（背景 fast suite、review、docs-check，之後前景 `--wait <sha>`，`still running` 再跑）
- 設計表 tests/suite-wait.test.js — held（7 個測試，含 CLI 的 exit 3 與 exit 1）
- exit 0 綠、exit 1 紅 — held（上面行程輸出）；exit 3、exit 1（無紀錄）— held（測試 `the CLI exits 3…`、`the CLI exits 1…` 以 spawn 行程驗過）
- 變異 exit 3 路徑（`code: 3` 改 `code: 2`，suite.js:138）：測試 7 pass → 5 pass 2 fail，已還原、diff 為空 — 被殺掉
- 變異 `r.code` 結尾行（改成 `r.ok ? 0 : 1`，suite.js:231）：7 pass → 6 pass 1 fail，已還原、diff 為空 — 被殺掉
- 前景 dogfood：`--wait` 在前景擋住，等到鄰座持有的鎖放開、本 session 的 suite 跑完後回 exit 0。注意 Bash 在 180 秒後把這次呼叫自動轉到背景（因為排在鄰座 suite 後面），完成通知喚醒了我；所以「前景」在被鎖排隊超過 3 分鐘時，仍會被工具轉背景。
- docs: none（docs-check 輸出有既有問題，本次檔案無 finding；未逐筆在 BASE 驗證）
- fixed here: none
- adversary: agent a6c7bd5c93b39c902（fankeel:fankeel-reviewer，read-only），回傳：build 階段接受的窗口（record 已在同 sha、鎖尚未取走）在文件的 close 流程中不會誤導，因為 `--wait` 在 review 與 docs-check 的數分鐘之後才跑，且 close 的 sha 通常是新的 HEAD。但它推翻兩件事：(1) suite.js:129 `atSha && !(held && h.session === values.session)`：鎖被「別的 session」持有時（包含本 session 的背景 suite 還在排隊的 9-13 分鐘），只要同 sha 已有舊紀錄就立刻回傳舊結果，例如在同一 HEAD 重跑 close，會拿到舊的紅，違反 SKILL.md:546「suite 跑時不改頁面」；land 讀紀錄會擋住，所以後果有限。→ build（可選）。(2) suite.js:86 放鎖與 :220 寫紀錄之間的極小空隙，等超過 60 秒的 `--wait` 會誤報 `no run`（偏紅、不偏綠）→ 可接受。它沒有開子代理 transcript，也沒有跑完整 suite 或真的競態；我自己核對了 suite.js:121-135 與 :214-221，證實 (1) 的條件式如它所述。

未查：沒有做真實的「背景啟動與 `--wait` 競態」實驗；沒有檢查 docs-check 那 9 個既有問題是否早於本次。

reads:
- scripts/suite.js — `waitForRun`（約 100-143 行）與結尾 exit 行（231 行），對抗者的 (1) 在 129 行
- skills/fankeel-build/SKILL.md — 541-546 行的 close 段，確認用法與「suite 跑時不改頁面」的規則

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 併回 suite --wait 修正","options":[{"label":"Go to Land (Recommended)","description":"fast suite 6764 pass 0 fail，四種 exit code 用行程驗過，兩個變異都被殺掉；對抗者的 (1) 窄且 land 會擋，接受為已知限制。"},{"label":"Back to Build","description":"要補洞就回 build：讓 waitForRun 只認本 session 取鎖之後的紀錄，或在鎖被別人持有時不回傳舊紀錄，並補一個測試。"},{"label":"暫停","description":"先停在這裡，不進 land，之後用 /fankeel 接回。"}],"multiSelect":false}],"next":"Land：接受鎖排隊時回舊紀錄的窄窗口，land 讀紀錄當後盾"}
```
