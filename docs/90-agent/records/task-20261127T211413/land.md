4614ce324 chore: 0.267.0
要求: 每個關卡不再印 md 報告路徑，改成只印 station gate 連結，報告在網頁上排好版看；Pane 補回 build 進度條，用 SVG 畫。
做了什麼:
  - 每一站停在關卡時，終端只看到 gate page 與 phone 兩行連結，station 沒開時看到一行啟動提示
  - 在 gate 頁直接讀排好版的報告，有目錄、檔案行號可點進檔案分頁，也能切回原稿
  - judgement 頁與 gate 頁共用同一個 md 轉 HTML 的渲染器，連結只放行 http(s)、相對路徑與錨點
  - 在 Pane 總覽與 tasks 分頁看到 SVG 畫的 build 進度列，survey 之後只要有計畫就列出步驟
為什麼這樣做: 照兩份判決做底層：連結注入、共用渲染器、Pane 進度列；gate 頁版面重設交給 PM 視角那個 task，手機 gate 報告沒接 html。
驗過・沒驗過: 完整測試除兩個 base 就紅的文件測試外全綠，verify 打回的控制字元繞過與 2400 字上限已修並加測試；v3 gate 卡與手機頁沒在瀏覽器親眼看過。
花費: 合計 $119.87，18 小時 7 分；主 session（opus-5-5）$31.73；subagent 131 個（sonnet-5-5、opus-5-5、fable-5-2）$88.14。
還剩什麼:
  - land.js clean 被交棒擋下，worktree dcd8776b 還在，等你跑：node F:/ymlab/fankeel-dist/scripts/land.js clean --session dcd8776b-55b5-4194-9ffb-5c9a7a807f21
  - 收工清單 .fankeel/build/task-20261127T211413/queued.sh：11 條交棒時擋下的刪除與清理指令，全部註解掉，要你看過再跑
  - 埠 28905、28906 的 fixture server 還開著
  - 圖片 alt 可注入屬性的舊洞，TODO「圖片 alt｜可注入屬性」
  - 手機 lib/mobile.js 的 gate 報告仍讀原稿
  - main 上六個 evidence summary 檔有別人沒 commit 的改動，這次沒碰
suite: suite: red at abee465f as at base abee465f — no frontmatter key nothing reads carries a repository path; every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
ci: 沒有 CI（profile：land merge，不 push）
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-28-dcd8776b
整合: 已合併進 main（land merge，沒 push）；0.267.0 已裝進本地 plugin。

```json gate
{
  "plain": {
    "done": "做了什麼：把分支合併進 main，版號升到 0.267.0，寫了任務紀錄，更新本地 plugin。",
    "result": "結果：main 上有這次的連結注入、渲染器與 Pane 進度列；完整測試只剩兩個 base 就紅的文件測試。",
    "decide": "要你決定：要收工嗎？",
    "risk": "還沒驗過或有風險：worktree 清理被擋下，要你自己跑；收工清單 11 條指令沒跑；手機頁沒接新報告。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : gate 只印連結＋報告渲染器、Pane SVG 進度條，收工嗎？",
      "options": [
        {
          "label": "Wrap up — 收工 (Recommended)",
          "description": "結束這個 task；紀錄在 2026-11.md#r-2026-11-28-dcd8776b；0.267.0 已裝好，重開 Claude Code 生效。"
        },
        {
          "label": "Stay in Land",
          "description": "沒有懸而未決的 land 問題；選這個代表你想先處理收工清單裡的某一項，請在備註寫。"
        },
        {
          "label": "匯出並回顧",
          "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段走一個 opus，長對話要幾萬 token，包含這裡說過的一切。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，next 設成「land gate：收工」。"
        }
      ]
    }
  ],
  "next": "收工"
}
```
