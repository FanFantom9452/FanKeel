7edcb0474 docs: agent-4 waits upstream, so it sits under Blocked（本輪 land commit 2760a2c20）
要求: TODO 全表盤點 11-26：把 survey 挑出來的 23 條該做的 TODO 做完、關檔或改排程
做了什麼:
  - 整棵樹的搜尋指令沒加 timeout 會被 guard 擋下，孤兒搜尋程序會被 stall 看門狗收掉
  - 任務卡有一張格式表，task.js down 和沒有 land 紀錄的 land clean 也會寫卡並收掉自己開的程序
  - gate 開出時可以用 Web Push 把第一題送到鎖定的手機，預設關，用 notify.push 打開
  - 濃縮時會保留使用者的糾正，規則去重會跳過 import 區塊，slimmer 會比記憶和外掛
  - bench 可以接非 Claude 模型的 runner，tune done 一次收多個 id 且只回滾失敗的區塊
  - 禁用寫法表刪列要寫理由，retro 可以提一列新的，suite 有 task 層
  - 一批 /fankeel-ask 判決會產生一頁並排對照
為什麼這樣做: 23 條拆成 11 組 26 個 task 交棒自動跑；不裝 ollama 跑真模型，任務卡的架構圖與風險分級留到下一輪
驗過・沒驗過: 乾淨樹完整 suite 在 7edcb047 8269 過，4 條慢測試單獨重跑都過；手機鎖屏推播、Pane TODO 分頁、/m 大字版面還沒在真機看過
花費: 合計 $62.39，4 小時 30 分；主 session $19.68；subagent 121 個 $42.71
還剩什麼（收工清單）:
  1. 重開 Claude Code，打開 Pane 的 TODO 分頁，確認本輪清單有出來、每條點得開（關 pane-34、pane-35）
  2. iPhone 鎖屏推播實測：/m 打開鎖屏通知、鎖手機、等一個 gate 開出來
  3. 點頭確認 design skill 與 implementer 那段「不必新建、用現有的」是刻意重複（dedup-1 才能關）
  4. .fankeel/build/task-20261126T085711/queued.sh 有 14 條排隊指令，多半是刪留下的 agent-* worktree；另有 #1、#13 launch、#7 merge、#11 rules，看過再拿掉 # 執行
  5. land 時把鄰座剛 commit 的 agent-4 從 Watch 改成 Blocked，不改 land 過不了
  6. Pane SHELLS 在背景 shell 在跑時顯示 0，原因沒查證，還沒開 TODO
suite: suite: record stands @ 7edcb047
ci: 沒跑，profile 不 push，沒有遠端 CI
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-26-3d70308b

```json gate
{
  "plain": {
    "done": "做了什麼：我把 23 條 TODO 做完 14 條並關檔，4 條改到 Watch，另開 4 條新發現，外掛已更新到 0.258.2。",
    "result": "結果：乾淨樹上的完整 suite 在最後一個 commit 通過，紀錄已存進 2026-11 的月檔，沒有 push。",
    "decide": "要你決定：要不要收工。你也可以先確認一件事：兩份規則裡重複的那段，是刻意保留的。",
    "risk": "還沒驗過或有風險：iPhone 鎖屏推播和 Pane TODO 分頁要你在真機與重開後看過，因為只有真機才看得到。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : TODO 全表盤點 11-26，收工嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "接受這輪：14 條關、4 條進 Watch、4 條新開，外掛已更新到 0.258.2，不 push。task 結束，收工清單留給你做。"},
        {"label": "Stay in Land", "description": "還沒決定的一件：design skill 和 implementer 那段重複是不是刻意保留；你說是，我就標成刻意並關掉 dedup-1。"},
        {"label": "匯出並回顧", "description": "先用 record.js session 匯出這個 session，再派 retro agent 讀對話，提出 skill 或 CLAUDE.md 的修改 diff 給你核可。"},
        {"label": "暫停 Land", "description": "停在這裡，所有 commit 都在 main。next 設成：land 已完成，回來從收工 gate 接著問。"}
      ]
    }
  ],
  "next": "land 已完成，回來從收工 gate 接著問"
}
```
