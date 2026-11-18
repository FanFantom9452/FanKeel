# D UI 小修 — notes for the plan session

1. **C 不能刪 `Weekly.tsx`。** 派題說「group C 先刪 Weekly.tsx」，但 `station-ui/src/components/Docs.tsx:11` import `WeeklyPane, rangeText, useWeekly, weeklyHref, weeklyUntil`，週報分頁（Docs.tsx:487-490）在用。刪了它 Docs.tsx 就要改，而 Docs.tsx 歸 D。survey 第 30 行給 C 的死程式碼只有 `live.ts` groupsOf/acctNames、`route.ts` OldKey、`model.js` spendToday，沒有 Weekly。D 計畫假設 Weekly.tsx 還在；Task 3 第 1 步會檢查，不在就停。C 如果真要刪 Weekly.tsx，Docs.tsx 改歸誰要在 index 定，D 的 Weekly.css 屆時要整檔 Delete，Docs.css:27-31 的 `#panel-weekly` 規則也會變成死的。
2. **css-dead 的數目。** 在 13ff4537a 跑 `node scripts/css-dead.js station-ui/src` 得到 13 dead（Docs.css 2、Settings.css 8、Weekly.css 2、index.css 1），跟條目標題一致，不是 survey 寫的 4。全部都在 D 的檔案裡；計畫照 13 個寫，兩個 task 在 build 時都會重跑。
3. **`assets/station-v2/` 要重新 build。** D 改了 Button、Docs.css、Settings.css、index.css、Spend.tsx；committed bundle（`.fankeel/map.md:88`）不在任何一組的 owns 裡。誰來跑 `npm --prefix station-ui run build` 並提交那三個檔，要在 index 裡寫明（看起來是 F 或落地的那一方）。
4. **Task 3 的測試放在 `ui/` 底下**（`station-ui/src/components/ui/css-dead.test.ts`）。原因是 D 的 owns 裡只有 `ui/` 能放新測試檔，而 Settings、Weekly 的測試檔都不歸 D。
