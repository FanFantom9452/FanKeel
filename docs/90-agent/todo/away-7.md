---
label: away
title: 全部預答效果分析
description: 實測其他 session 選全部預答後，硬停攔下的指令約一半是誤判，全部被核准，且有兩次等了將近十小時
state: done
link: lib/guard.js
done:
  at: 2026-11-10
  sha: 332ed2303
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：2026-11-10 掃 ProjectWorkspace 底下所有 session 與 subagent 的 transcript，找 fankeel 預答硬停回 ask 的紀錄。六個 session 共 31 次：delete 24 次左右、launch 6、merge 4、push 1；被拒 0 次，全部由人核准。等待時間多數在 2 分鐘內，但有 4 次很久：35,951 秒與 35,694 秒（約十小時，人不在）、2,984 秒、1,279 秒，等於預答原本想省的無人值守時間在這幾處整段卡住。誤判約占一半：docker run --rm 的 --rm 被當 rm（5 次）、ruff.exe 被當啟動程式（3 次）、git merge-base 被當 merge（2 次以上）、ledger.js 的說明文字含「push」被當 git push、cat 寫暫存檔與 context.js add 也被攔。真的該停的是 git reset --hard、git branch -D、rm -rf 整個目錄、git merge --no-ff、Start-Process 背景跑批次、docker rm。要決定：是先修誤判樣式（--rm、merge-base、引號內文字、命令列 .exe），還是直接做「自訂預答攔截規則」那筆讓使用者自己放行；以及人不在時硬停要不要改成排隊後繼續做別的、或推手機通知。完成的判準：同一批 31 條指令重跑規則，誤判降到 0、真停的仍全部 ask。

## 完成紀錄

全部預答的誤判已修：docker --rm、主控台 .exe 工具、merge-base、加引號的 push 字樣不再被當成硬停。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit 563a0809c
- commit 332ed2303
