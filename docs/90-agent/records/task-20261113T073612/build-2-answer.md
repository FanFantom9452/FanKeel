{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : land 只測自己的 commit 已建好，進 verify 嗎？\n\n做了什麼：做了什麼：land 的完整 suite 改在 HEAD 的乾淨臨時 checkout 跑，並加了 --baseline mine，兩個程式檔、一個新測試和 land 技能頁都改完並已提交。\n結果：結果：新測試 6 案全綠，fast suite 8217 過、3 失敗；失敗的是埠號與 file:// 頁面測試，與本次改動的檔案無關，但我沒有在改動前的版本確認它們原本就紅。\n要你決定：要你決定：是否進 verify，並接受我為了壓進位元組上限而縮短 land 技能頁其他幾句措辭。\n還沒驗過或有風險：還沒驗過或有風險：Fankeel-Session trailer 只對完整 session id 比對，沒經 commit.js 的手動 commit 撤不掉，那時只是少放行；那三個失敗測試是否本來就紅未驗。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 驗證 clean run 與 --baseline mine；三個失敗測試請 verify 在改動前的版本確認是否本來就紅。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如先處理短 session id 的比對或還原 land 技能頁的措辭縮減。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，之後從 build 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : land 只測自己的 commit 已建好，進 verify 嗎？\n\n做了什麼：做了什麼：land 的完整 suite 改在 HEAD 的乾淨臨時 checkout 跑，並加了 --baseline mine，兩個程式檔、一個新測試和 land 技能頁都改完並已提交。\n結果：結果：新測試 6 案全綠，fast suite 8217 過、3 失敗；失敗的是埠號與 file:// 頁面測試，與本次改動的檔案無關，但我沒有在改動前的版本確認它們原本就紅。\n要你決定：要你決定：是否進 verify，並接受我為了壓進位元組上限而縮短 land 技能頁其他幾句措辭。\n還沒驗過或有風險：還沒驗過或有風險：Fankeel-Session trailer 只對完整 session id 比對，沒經 commit.js 的手動 commit 撤不掉，那時只是少放行；那三個失敗測試是否本來就紅未驗。": "Go to Verify (Recommended)"
  }
}