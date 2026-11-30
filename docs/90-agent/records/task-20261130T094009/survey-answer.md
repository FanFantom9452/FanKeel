{
  "questions": [
    {
      "header": "→Design",
      "options": [
        {
          "description": "接受 bounded，兩處都是改既有判斷。design 決定說過話後算人在還是仍交棒中；中途提問讓 build.md 被判已問過的錯另開 TODO。",
          "label": "Go to Design (Recommended)"
        },
        {
          "description": "要我把中途提問那個錯也併進本任務，或改分類，就選這個並說明。",
          "label": "Stay in Survey"
        },
        {
          "description": "先停在 survey，報告留著，之後回來接著問這個關卡。",
          "label": "暫停"
        }
      ],
      "question": "Survey -> Design | fankeel : 交棒時 stop 與 gate 判斷一致＋worktree 裡 suite.js 找 session，照 bounded 進 design？\n\n做了什麼：我讀了 Stop hook、gate hook 和 suite.js，找出兩個問題各自的原因。\n結果：Stop hook 把說過話的使用者當人在，gate 仍當交棒中，所以暫停後又被催一次；suite.js 沒給 --root 時只看目前目錄，所以在 worktree 找不到 session。\n要你決定：要不要照 bounded 進 design，並決定說過話之後算人在還是仍交棒中；中途提問讓 build.md 被判已問過的錯，建議另開 TODO。\n還沒驗過或有風險：rejected.js 有同樣寫法但我沒實跑；resume.js 是否對每題都寫答案檔是從程式推的，沒實測。"
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 交棒時 stop 與 gate 判斷一致＋worktree 裡 suite.js 找 session，照 bounded 進 design？\n\n做了什麼：我讀了 Stop hook、gate hook 和 suite.js，找出兩個問題各自的原因。\n結果：Stop hook 把說過話的使用者當人在，gate 仍當交棒中，所以暫停後又被催一次；suite.js 沒給 --root 時只看目前目錄，所以在 worktree 找不到 session。\n要你決定：要不要照 bounded 進 design，並決定說過話之後算人在還是仍交棒中；中途提問讓 build.md 被判已問過的錯，建議另開 TODO。\n還沒驗過或有風險：rejected.js 有同樣寫法但我沒實跑；resume.js 是否對每題都寫答案檔是從程式推的，沒實測。": "Go to Design (Recommended)"
  }
}