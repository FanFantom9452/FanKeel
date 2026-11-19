{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 補派工量測，驗收完成，進 audit？\n\n做了什麼：我重跑完整 fast suite（7257 過、0 紅）和六個相關測試檔（131 過），並派一位 adversary 讀證據與程式；它找到一句不準確的文件，我已派 fixer 修掉。\n結果：沒有項目需要退回 build；adopt 的 tier 來源差異我裁決保留，因為只影響舊紀錄且不改派工。\n要你決定：是否進 audit，順便讓 audit 判斷 guard 要不要拒絕 `model: \"\"`。\n還沒驗過或有風險：沒有做 mutation 或 red-green，新測試會不會在還原程式後變紅只靠 adversary 讀碼；`model: \"\"` 能否通過 guard 未實測。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；verify 的 commit 檔會先提交 registry.md 的一句修正，`model: \"\"` 的邊界與 adopt 差異帶過去給 audit 看。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，先做 mutation 或實測 `model: \"\"`，再決定要不要退回 build。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進 audit，之後再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 補派工量測，驗收完成，進 audit？\n\n做了什麼：我重跑完整 fast suite（7257 過、0 紅）和六個相關測試檔（131 過），並派一位 adversary 讀證據與程式；它找到一句不準確的文件，我已派 fixer 修掉。\n結果：沒有項目需要退回 build；adopt 的 tier 來源差異我裁決保留，因為只影響舊紀錄且不改派工。\n要你決定：是否進 audit，順便讓 audit 判斷 guard 要不要拒絕 `model: \"\"`。\n還沒驗過或有風險：沒有做 mutation 或 red-green，新測試會不會在還原程式後變紅只靠 adversary 讀碼；`model: \"\"` 能否通過 guard 未實測。": "Go to Audit (Recommended)"
  }
}