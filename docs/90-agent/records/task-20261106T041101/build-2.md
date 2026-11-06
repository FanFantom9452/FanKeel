# build-2：verify 退回後的補修

這一輪補了 verify 找到的兩個缺口，已在 9a11e3f41..c0c1f5f5e 提交，reviewer 審查為 clean。詳見 build-2-g1.md。

- tests/station-phone.test.js +18 — 新增 configDir 紅綠測試，還原 scripts/station.js:1084 的修正時轉紅。
- lib/rcseen.js +2/-1 — `note()` 更新時保留已知 accountId，不被讀取失敗的 null 蓋掉。
- tests/station-mobile-accounts.test.js +9 — 「已知後變 null」測試。
- docs/90-agent/todo/station-76.md +1/-1 — 補混合版本 peer 的說明。

done: 1 of 1 — 兩個缺口與 TODO 補充皆完成
docs-check: 9 筆發現，0 fixed、9 left；都不在本輪改過的頁面上（docs/README.md、決策頁、brain-2、test-1、judge-6、notify-2 等舊引用與句長），不是這一輪造成的，留給使用者知道。

suite --fast 結果是 6613 pass、3 fail。三個失敗都在 tests/suite-wait.test.js:78 與 :84，屬於另一個並行 session（98589126，「併回 suite --wait 修正」）正在 main 上改的檔案，與本 task 的 phone.json、rcseen 無關。Ruling: 這三個紅燈不歸本輪，不在這裡修，以免和鄰居的修改相撞；成本是若鄰居沒修完，land 前 suite 仍紅。

沒有做的事：整枝分支的第二次 review 沒另派（本輪只有一個 group，已有 reviewer 審過，改動僅約 30 行）；真實雙帳號 28888 畫面需重啟 station（啟動程式），留給 verify。

reads:
- .fankeel/build/task-20261106T041101/build-2-g1.md — 本輪修了什麼、怎麼驗
- scripts/station.js:1082 — phone.json 修正位置
- lib/rcseen.js:31 — accountId 保留位置
- docs/90-agent/todo/station-76.md — 舊資料與混合版本

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : Station 能否偵測 mobile/desktop/CLI 與跨帳號 session","options":[{"label":"Go to Verify (Recommended)","description":"兩個缺口已補並審過；fast suite 6613 pass，只有鄰居 session 的 suite-wait 測試 3 個紅燈。接著用重啟後的 28888 看真實雙帳號畫面。"},{"label":"Stay in Build","description":"留在 build，等鄰居修完 suite-wait 測試後再跑一次 fast suite，確認全綠才離開。"},{"label":"暫停","description":"先停在這裡，不進 verify；之後再決定是否重跑 suite 或重啟 station。"}]}],"next":"進 verify：重啟 28888 station，用真實雙帳號畫面驗 phone.json 與 rc-seen 修正"}
```
