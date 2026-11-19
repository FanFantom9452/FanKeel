{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 補派工量測，進 verify 驗收？\n\n做了什麼：五個 task 都完成並 commit；我另外跑了整枝審查，找到 6 條，修了 5 條，1 條留作裁決。\n結果：派工量測已寫入 task.js、gates 與 guard，registry.md 與 subagents.md 已對齊；相關測試 21 過 0 紅。\n要你決定：是否進 verify 驗收。\n還沒驗過或有風險：修完測試與文件後沒有重跑整個 fast suite；adopt 對舊 entry 的 tier 來源與 start 不同，只影響 measure 出現前的舊紀錄。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify，由 verify 再跑一次完整測試與對照程式碼；adopt 的舊 entry 差異會帶過去讓它看。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先重跑整個 fast suite，或把 adopt 的 tier 來源改成與 start 一致再往下走。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進 verify，之後再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 補派工量測，進 verify 驗收？\n\n做了什麼：五個 task 都完成並 commit；我另外跑了整枝審查，找到 6 條，修了 5 條，1 條留作裁決。\n結果：派工量測已寫入 task.js、gates 與 guard，registry.md 與 subagents.md 已對齊；相關測試 21 過 0 紅。\n要你決定：是否進 verify 驗收。\n還沒驗過或有風險：修完測試與文件後沒有重跑整個 fast suite；adopt 對舊 entry 的 tier 來源與 start 不同，只影響 measure 出現前的舊紀錄。": "Go to Verify (Recommended)"
  }
}