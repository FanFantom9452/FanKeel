{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，28 項已建，I 與 E 組 render 判決未完，是否進 Verify？\n\n做了什麼：建好九組計畫共 28 項任務並 commit，又修了兩個 reviewer 找到的問題\n結果：程式與 TODO 改動都已進 main；H3、I1 沒做，E 組的 render 判決沒有拿到\n要你決定：要不要先清掉舊 fixture 與 219 個失敗再進 Verify，還是帶著這些進 Verify\n還沒驗過或有風險：完整套件 219 個失敗還沒分出是誰造成的；E 組畫面沒有 reviewer 看過；I 的三次連跑套件還沒做",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 前由 controller 先清舊 fixture、跑 I 的三次套件，Verify 再分那 219 個失敗；H 組的 strict 清理項照決定留開，到收工清單記一行"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 Build 不收：等 controller 殺掉 pid 46456、53908 並重啟兩個 fixture 後，派 render-reviewer 重拍 E 組，再處理失敗"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已 commit 的內容不受影響"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，28 項已建，I 與 E 組 render 判決未完，是否進 Verify？\n\n做了什麼：建好九組計畫共 28 項任務並 commit，又修了兩個 reviewer 找到的問題\n結果：程式與 TODO 改動都已進 main；H3、I1 沒做，E 組的 render 判決沒有拿到\n要你決定：要不要先清掉舊 fixture 與 219 個失敗再進 Verify，還是帶著這些進 Verify\n還沒驗過或有風險：完整套件 219 個失敗還沒分出是誰造成的；E 組畫面沒有 reviewer 看過；I 的三次連跑套件還沒做": "Go to Verify (Recommended)"
  }
}