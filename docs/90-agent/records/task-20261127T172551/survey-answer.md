{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 全表盤點，先在 design 處理 Pane，再把其餘可做的排進 plan？\n\n做了什麼：我逐條看完 82 條 TODO。我也查出 Pane 的改版出處：11-27 的 Station v3 任務照 F6 設計稿把它改成文字列。\n結果：Pane 那條新開成第一優先，路線因此加了 design；另有 24 條可以這輪做，其餘在等事件或條件。\n要你決定：你要決定 Pane 先並排看圖還是直接還原，以及任務卡和版本句子兩件怎麼處理。\n還沒驗過或有風險：你說的「盡量視覺化」沒有記在任何檔案，我沒搜逐字稿；我也沒重跑 plugin 型別檢查，沒確認 station 已重啟。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先處理第一優先的 Pane 總覽：把上一版和現在並排畫給你看，照你的選擇定方向，改設計前一定先給圖再問。之後 plan 把其餘 24 條分組排工。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在盤點，你可以改某一條的處置或優先順序。"
        },
        {
          "label": "暫停",
          "description": "現在停下，清單留在報告裡，下次回來從 design 的 Pane 那條接著做。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "Pane 總覽被 11-27 的 Station v3 改成文字列，要怎麼回到你要的樣子？",
      "header": "Pane 方向",
      "options": [
        {
          "label": "先並排看圖再定 (Recommended)",
          "description": "design 把上一版（圖形的環與長條）和現在的文字列並排畫出來，你看過再選還原、合併或重畫。這樣多一輪看圖，但不會再沒看過就改。"
        },
        {
          "label": "直接還原上一版",
          "description": "build 把 Pane overview 退回 11-27 改版前的畫法，不先畫圖。v3 加的「需不需要你」第一列也會跟著拿掉，除非另外補回。"
        },
        {
          "label": "保留現在只修小處",
          "description": "文字列留著，只把個別區塊改回圖形。你說的視覺化方向不會整個回來。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "任務卡的兩條（worktree 漏欄、格式與架構圖）要怎麼做？",
      "header": "任務卡重做",
      "options": [
        {
          "label": "併成一件先畫卡 (Recommended)",
          "description": "兩條改的是同一張卡，所以併成一件。在同一個 design 先畫一張敘事版任務卡給你看，再補 worktree 漏欄與架構圖。"
        },
        {
          "label": "只補 worktree 漏欄",
          "description": "這輪只讓 worktree 任務的卡有 commit 與檔案欄。敘事卡與架構圖留到下次。"
        },
        {
          "label": "這輪不做",
          "description": "兩條都留著，任務卡維持現狀，worktree 任務的卡仍是空欄。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "文件裡 10 處釘了 Claude Code 版本的句子，要不要這輪在目前版本重量？",
      "header": "版本句子",
      "options": [
        {
          "label": "這輪一起重量 (Recommended)",
          "description": "build 逐句在目前 CLI 實測，句子旁寫上版本與日期，被推翻的改寫。量之前要先清掉子 session 記號。"
        },
        {
          "label": "等下次升版再量",
          "description": "這條改成等 Claude Code 下一次升版。句子的量測日期會繼續變舊。"
        },
        {
          "label": "不量，刪掉條目",
          "description": "不再追這些句子的版本，條目刪掉。之後分不出行為是變了還是沒驗過。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 全表盤點，先在 design 處理 Pane，再把其餘可做的排進 plan？\n\n做了什麼：我逐條看完 82 條 TODO。我也查出 Pane 的改版出處：11-27 的 Station v3 任務照 F6 設計稿把它改成文字列。\n結果：Pane 那條新開成第一優先，路線因此加了 design；另有 24 條可以這輪做，其餘在等事件或條件。\n要你決定：你要決定 Pane 先並排看圖還是直接還原，以及任務卡和版本句子兩件怎麼處理。\n還沒驗過或有風險：你說的「盡量視覺化」沒有記在任何檔案，我沒搜逐字稿；我也沒重跑 plugin 型別檢查，沒確認 station 已重啟。": "Go to Design (Recommended)",
    "Pane 總覽被 11-27 的 Station v3 改成文字列，要怎麼回到你要的樣子？": "先並排看圖再定 (Recommended)",
    "任務卡的兩條（worktree 漏欄、格式與架構圖）要怎麼做？": "併成一件先畫卡 (Recommended)",
    "文件裡 10 處釘了 Claude Code 版本的句子，要不要這輪在目前版本重量？": "這輪一起重量 (Recommended)"
  }
}