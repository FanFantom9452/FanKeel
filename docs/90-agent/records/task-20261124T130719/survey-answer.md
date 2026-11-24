{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 全表盤點，照這 13 條 do now 進 design 嗎？\n\n做了什麼：我逐條查了 TODO 的 56 條，每條都開過它指到的程式或紀錄。\n結果：13 條可以馬上做，其中「手機 /m 離開列」已經修好，只要關檔；8 條要你出手或決定，7 條還在等條件。\n要你決定：你要決定是否照這 13 條進 design，並回答三條待決定的條目。\n還沒驗過或有風險：Desktop 與手機實機的三條沒人點過；快取重量只找到一個沒確認跑過扇出的 session，所以還不能關。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural：在 design 定截圖抽圖入口，再 plan 13 條。guest：哪個 session 在等我 / 等你的 session、任務站點、倒數浮窗 / 在浮窗點選項"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改清單或改使用者頁，例如把某條從 do now 拿掉，或改 guest 那一列。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，清單留在報告檔，下次接著從 design 開始。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "「survey｜漏看多台機器」要採哪幾項改法？",
      "header": "規模檢查",
      "options": [
        {
          "label": "survey 加規模與 export 兩項 (Recommended)",
          "description": "survey 對畫面任務加一行規模，並列出被動模組的 export；多機事實與先問規模交給「工作流從使用者出發」那條做。"
        },
        {
          "label": "四項全做",
          "description": "四項都在本輪做：規模檢查、補多機事實、列 export、design 先問規模；會和「工作流從使用者出發」那條重疊。"
        },
        {
          "label": "只靠另一條",
          "description": "不改 survey skill，全交給「工作流從使用者出發」那條的 ## Scale 與 volume:，下一次 UI 任務再看有沒有漏。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "「land claude/*｜刪不乾淨」要怎麼改？",
      "header": "claude 清理",
      "options": [
        {
          "label": "residue.js 加 --remove (Recommended)",
          "description": "含 junction 的樹也刪得掉：--remove <path> 走已有的 removeWorktree，land skill 改叫它，並等量刪字守住上限。"
        },
        {
          "label": "只改 land skill 措辭",
          "description": "不加旗標，land skill 改叫 agent 跑 residue.js --sweep；比較省事，但要先確認 sweep 會收這類樹。"
        },
        {
          "label": "先不改",
          "description": "維持手動 git worktree remove，殘留目錄繼續留著，等下次盤點再看。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "手機 /m 的麥克風鈕要怎麼接 JUSSAY？",
      "header": "語音 JUSSAY",
      "options": [
        {
          "label": "偵測，沒裝就灰掉 (Recommended)",
          "description": "使用者知道有語音，也不會點了沒反應：station 偵測有沒有裝 JUSSAY，沒裝時鈕灰掉，點了提示怎麼安裝。"
        },
        {
          "label": "偵測，沒裝就隱藏",
          "description": "沒裝 JUSSAY 時不畫麥克風鈕；畫面比較乾淨，但使用者不知道有語音可用。"
        },
        {
          "label": "內建 JUSSAY",
          "description": "fankeel 自己帶 JUSSAY，不用另外裝；安裝包變大，要先查 JUSSAY 的授權與打包方式。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 全表盤點，照這 13 條 do now 進 design 嗎？\n\n做了什麼：我逐條查了 TODO 的 56 條，每條都開過它指到的程式或紀錄。\n結果：13 條可以馬上做，其中「手機 /m 離開列」已經修好，只要關檔；8 條要你出手或決定，7 條還在等條件。\n要你決定：你要決定是否照這 13 條進 design，並回答三條待決定的條目。\n還沒驗過或有風險：Desktop 與手機實機的三條沒人點過；快取重量只找到一個沒確認跑過扇出的 session，所以還不能關。": "Go to Design (Recommended)",
    "「survey｜漏看多台機器」要採哪幾項改法？": "survey 加規模與 export 兩項 (Recommended)",
    "「land claude/*｜刪不乾淨」要怎麼改？": "residue.js 加 --remove (Recommended)",
    "手機 /m 的麥克風鈕要怎麼接 JUSSAY？": "偵測，沒裝就灰掉 (Recommended)"
  }
}