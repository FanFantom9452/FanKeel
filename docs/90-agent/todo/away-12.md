---
label: away
title: 交棒後停點全走推薦
description: 交棒或 away 後仍被 hook 要求先問排隊指令、gate 與 AskUserQuestion 停下；應全走 Recommended，特定指令與任務卡等人回來再處理
state: done
done:
  at: 2026-11-13
  sha: c69f97920
  disposition: done
---

來源：2026-11-12 task-20261111T232250 build。plan 關卡已答「交棒，之後全部走 Recommended」，hook 仍反覆要求先以 AskUserQuestion 問排隊的硬停指令（第 9、12、13 條等），controller 的 wrap_up 也被要求改用 AskUserQuestion；使用者：「我就已經 AWAY 了 全部走推薦就好了」。build 中已修 hooks/inject.js 的排隊提示（f6e7078b9），但其他停點未盤點。
目標：分析近期 session 被 hook、gate、ask 停下的每一處，交棒後一律自動走推薦；push、刪除、merge、啟動程式與任務卡確認留到人回來時一次列出執行。
完成條件：盤點表列出近期 session 每個停點（來源 hook/gate/ask、次數、處置），交棒後的模擬 build→land 跑完無任何等人的停點，收工清單列出全部延後指令。
