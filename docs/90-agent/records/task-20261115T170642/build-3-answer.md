{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 邊界測試與引用行號已補修，進 verify 重驗嗎？\n\n做了什麼：我補了距離上限剛好等於上限的測試，並把這條分支造成失準的文件與 skill 引用改到新行號。\n結果：兩個 `>=` 改成 `>` 的變異各讓測試紅一個；docs-check 裡本分支造成的 moved 已清，快速套件仍是同樣六個鄰座造成的紅燈。\n要你決定：是否進 Verify 重驗。\n還沒驗過或有風險：skills 兩頁的引文是改成現行措辭而非行號移動；沒在乾淨樹上重跑套件。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：重驗兩個邊界變異與引用行號；快速套件 8762 過、6 敗，同 verify 時那六個鄰座造成的。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：再檢查 docs-check 剩下的 moved 是否真的與本分支無關。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；改動在工作樹未提交，commit 檔已備好。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 邊界測試與引用行號已補修，進 verify 重驗嗎？\n\n做了什麼：我補了距離上限剛好等於上限的測試，並把這條分支造成失準的文件與 skill 引用改到新行號。\n結果：兩個 `>=` 改成 `>` 的變異各讓測試紅一個；docs-check 裡本分支造成的 moved 已清，快速套件仍是同樣六個鄰座造成的紅燈。\n要你決定：是否進 Verify 重驗。\n還沒驗過或有風險：skills 兩頁的引文是改成現行措辭而非行號移動；沒在乾淨樹上重跑套件。": "Go to Verify (Recommended)"
  }
}