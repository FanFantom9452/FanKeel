{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 全表盤點，帶 Pane 重新設計與 24 條小修進 design？\n\n做了什麼：我照你的答案把路線加上 design，三條 Pane 的 bug 併進這次重新設計，另外三個答案也記下了。\n結果：這次做 25 條：Pane 重新設計先進 design，站 agent 設定退回、suite 單檔重跑、title 鉤子關閉，其餘是小修。\n要你決定：要不要照這個範圍進 design，以及其餘小修跟 Pane 一起做還是先做。\n還沒驗過或有風險：你還沒說 Pane 要改成什麼，所以 design 的範圍未知；reader 只讀不跑，commit.js 回 2 還沒重現；分支是 main。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先問你 Pane 現在哪裡不好用、要它回答什麼，再畫版面給你看；計數、收合、打不開三條 bug 在新版一起解掉。"
        },
        {
          "label": "Stay in Survey",
          "description": "如果你要先說清楚 Pane 要改成什麼，或要縮小小修的範圍，留在 survey 重寫清單。"
        },
        {
          "label": "暫停",
          "description": "清單、你的四個答案與新路線都已存下，下次從這份 survey 接著進 design。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "Pane 以外的小修（await 四條、測試加速、suite 重跑等）要怎麼排？",
      "header": "小修排序",
      "options": [
        {
          "label": "跟 Pane 同一個任務做 (Recommended)",
          "description": "小修不用等 design，plan 會把它們排在 Pane 前面先做，所以一次 land 全部。"
        },
        {
          "label": "這次只做 Pane",
          "description": "小修留在 TODO 等下一次巡查，所以這次的 plan 和 verify 較小。"
        },
        {
          "label": "小修先 land，Pane 另開任務",
          "description": "這個任務改成只做小修，Pane 重新設計另起一個 /fankeel 任務。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 全表盤點，帶 Pane 重新設計與 24 條小修進 design？\n\n做了什麼：我照你的答案把路線加上 design，三條 Pane 的 bug 併進這次重新設計，另外三個答案也記下了。\n結果：這次做 25 條：Pane 重新設計先進 design，站 agent 設定退回、suite 單檔重跑、title 鉤子關閉，其餘是小修。\n要你決定：要不要照這個範圍進 design，以及其餘小修跟 Pane 一起做還是先做。\n還沒驗過或有風險：你還沒說 Pane 要改成什麼，所以 design 的範圍未知；reader 只讀不跑，commit.js 回 2 還沒重現；分支是 main。": "Go to Design (Recommended)",
    "Pane 以外的小修（await 四條、測試加速、suite 重跑等）要怎麼排？": "跟 Pane 同一個任務做 (Recommended)"
  }
}