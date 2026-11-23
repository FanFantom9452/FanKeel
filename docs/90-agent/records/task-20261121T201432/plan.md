# plan — 重新設計 station 手機版 /m

docs/90-agent/plans/2026-11-23-mobile-station-index.md — 6 groups, 15 tasks

build order: A, B, E at once; D after A, B, E; C after D; F last.

1. A backend (3) — lib/phone.js（回一句先接上）, lib/mobile.js（mobile.json `ask`、phone.json `gate.report`）, lib/remote.js（`gate.station` 進 PHONE_KEYS）, scripts/station.js:1360-1400, 4 existing tests
2. B ask (2) — station-ui/src/components/MobileAsk.tsx, station-ui/src/lib/mreport.ts
3. C shell (3) — station-ui/src/components/Mobile.tsx, MobileInbox.tsx
4. D session (3) — station-ui/src/components/MobileSession.tsx, MobileFiles.tsx
5. E todos (2) — lib/phonetodos.js, lib/peers.js, scripts/station.js:1220-1230, station-ui/src/components/MobileTodos.tsx
6. F styles (2) — station-ui/src/components/Mobile.css

constraints: from map.md per group plan (Global Constraints in each)
lint: fankeel ledger — lint: clean (index); each group's own findings are other groups' promises only
reviewer: 6 reviewers, B clean; A 1, C 4, D 3, E 6, F 6 gaps — all fixed
intends: 31 paths, no neighbour conflict

Dispatch: every task implementer, opus, high (architectural floor).

Known limits, written in the group notes: /m opened unpaired on the station computer gets 403 on writes (no nonce without station-data.js); App.tsx still downloads station-data.js until the patrol session lands; F2 per-stage summary cards have no data (進度 and 對話 tabs cover it); a peer's file opened from Diff still reads this station.

```json gate
{
  "plain": {
    "done": "做了什麼：我把手機版 /m 拆成 6 組 15 個任務，每組各派一個 reviewer 檢查，找到的 20 處都改好了。",
    "result": "結果：A、B、E 三組先同時做，D 接著做，C 再接著做，F 樣式最後做；每個任務都派 opus、high。",
    "decide": "要你決定：要不要照這份計畫進 build，以及要不要交棒。",
    "risk": "還沒驗過或有風險：計畫裡的程式碼和測試都還沒跑過；沒配對時在 station 電腦上直接開 /m 會被拒絕寫入；App.tsx 要等盤點 session 收工才能停掉 11 MB 的下載。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 手機版 /m 重新設計，照這份 6 組 15 任務的計畫進 build 嗎？",
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核可計畫並交棒，build 照組別順序跑完 15 個任務。不刪任何檔。push、合併與手機實點會記到收工清單。"},
        {"label": "Go to Build — 每站照問", "description": "核可同一份計畫，build 照跑；之後每一站照常問你。"},
        {"label": "Stay in Plan", "description": "沒有待決的計畫問題；只有你想改組別、順序或範圍時才選。"},
        {"label": "暫停 Plan", "description": "停在 plan。next 設成：/m 計畫已寫好（6 組 15 任務），等你核可進 build。"}
      ],
      "multiSelect": false
    }
  ]
}
```
