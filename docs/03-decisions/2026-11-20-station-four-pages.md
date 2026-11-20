---
status: decision
last_verified: 2026-11-20
---

# station 四頁外殼、手機 drill-in session 頁、檔案檢視（11-20）

一句話：station 的五項導覽收成四頁（現在、工作、檔案、回顧），導覽放進頂列。手機 /m 改成點進 session 頁，閘門釘在頁上。另外新增檔案檢視：桌面可看可改本機檔，手機只能看與下載。

設計在 [../90-agent/plans/2026-11-19-station-redesign-design.md](../90-agent/plans/2026-11-19-station-redesign-design.md)。四頁架構的判決在 [../90-agent/judgements/2026-11-19-station-desktop-ia.md](../90-agent/judgements/2026-11-19-station-desktop-ia.md)，偏好設定的判決在 [../90-agent/judgements/2026-11-19-station-profile-prefs.md](../90-agent/judgements/2026-11-19-station-profile-prefs.md)。

## 決定

- 外框採 V4：沒有側欄，四頁的導覽放在頂列，偏好收進齒輪（`#/prefs`）。
- 「現在」當首頁。「工作」是工作台，右側抽屜列出這次改過的檔；左側的 chat 退到次要。
- 「檔案」是新的子系統。桌面用 CodeMirror 看檔，也能改本機檔；手機與遠端只能看、只能下載。
- 「回顧」做成分析平台的樣子，花費占比放在這裡。週報和文件健康各自保留自己的期間。
- 手機 /m 的分頁是「現在」和「完成」。點一張卡會進那個 session 的頁面，閘門就在頁上回答，送出後有五秒可以撤回。其他電腦的 session 經 `/station/peer/<m>` 轉送。
- 編輯器與回顧拆成延遲載入的 bundle，app.js 另設大小上限，由測試守住。

## 為什麼

- 使用者同時跑好幾個任務，每次只抽空看幾十秒。四頁比五項好找，頂列導覽也讓出側欄的寬度給內容。
- 手機上最常做的事是回答閘門。改成點進 session 頁，閘門在哪個 session 就一目了然，不必靠一張共用的表單。
- 改檔有風險，所以只開放給本機；手機只給看和下載。

## 放棄了什麼

- 五項導覽（現在 · Sessions · 專案 · 花費 · 文件）與左側導覽：由這次的四頁取代（[2026-11-18-station-rework.md](2026-11-18-station-rework.md)）。
- 手機的 m-actions 動作列與共用的閘門表單。
- 偏好設定的完整編輯頁：這輪只做面板選單，詳細設定頁拿掉，改用指令設定。
- 靜態副本還沒帶上 editor 與 review bundle，記成 TODO station-114。
