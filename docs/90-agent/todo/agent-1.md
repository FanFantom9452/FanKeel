---
label: agent
title: 專門做網路研究的 agent
description: 新增 fankeel-researcher：有來源分級與分析結論的網路研究 agent
state: done
link: agents/fankeel-reader.md
done:
  at: 2026-11-04
  sha: 1ad97e82
  disposition: done
  session: 57c8d90b-d851-471a-a16a-8f7f0eecfa58
---

來源：2026-11-03 設計階段「前端設計：角色分畫面少點擊」，使用者問是否需要專門做網路搜尋、且統整要有用的 agent，決定記成 TODO 之後另做。現況：fankeel-reader 與 fankeel-judge 都沒有 WebSearch/WebFetch，survey 的研究與 judge 的 20 個 skill 搜尋只能交給 general-purpose agent，沒有回傳契約、沒有來源分級、沒有統整。應成為：fankeel-researcher agent（WebSearch、WebFetch、Read、Write），(1) 搜尋前先寫問題與逐來源評分表，(2) 只計實際開啟過的頁面，只看到摘要的標為 未開，(3) 每個來源分級（官方文件/設計系統、主要 repo、二手文章），(4) 一律以分析收尾：重複出現的模式、衝突、可借用處、缺口，而非只列清單，(5) 長表寫入檔案，只回傳結論與路徑。再接進 survey 階段的研究、judge 的 readers、design 的研究。完成標準：agent 檔存在且含此契約；survey/judge/design 在原本退回 general-purpose 之處改指名它；並以一次真實研究產出符合五點的檔案。

## 完成紀錄

新增 fankeel-researcher，survey、design 與判官都能派它查網路，只採信實際打開的網頁。實際查一次要等發版後再跑。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-03-57c8d90b)

- commit e4045785
- commit 093d67e8
- commit 35187b94
- commit db224eb5
- commit 1ad97e82
