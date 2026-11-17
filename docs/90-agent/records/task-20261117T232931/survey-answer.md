{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 全表盤點，討論完第三批 12 條 Watch 就進 design 嗎？\n\n做了什麼：我照你的勾選保留 10 條 Watch，關掉 Agent Teams 與外部事件叫醒兩條。\n結果：要動手的現在有 20 條，加上 Pane 底部與帳號名兩件前端改動；這一輪再問 12 條 Watch。\n要你決定：你要在三題裡勾出要保留的 Watch，或直接進 design。\n還沒驗過或有風險：Watch 只查了 git 與程式，沒有實際試這些事件；分支是 main。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先畫 Pane 底部與帳號名，之後 plan 排 20 條；沒問到的 2 條 Watch 與兩條決定題照舊保留。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 問最後一輪：2 條 Watch，以及 login 欄位、進行中帳號兩條決定題。"
        },
        {
          "label": "暫停",
          "description": "清單和你的回答先存著，什麼都不做；之後回來從 design 接著走。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "畫面與展示第五批：勾選要保留的，沒勾的關掉。",
      "header": "畫面與展示",
      "options": [
        {
          "label": "設計走查效果待量",
          "description": "11-14 加了設計走查，要等三個有畫面的任務做完，看缺漏留言是否降到一半。建議保留。"
        },
        {
          "label": "station 圖 gate 標記",
          "description": "mermaid 圖可拖拉已拍到，還沒人在真 gate 頁標記 node 並送出。建議保留。"
        },
        {
          "label": "講解影片",
          "description": "3Blue1Brown 風格的講解影片，等發版或對外展示需要時再做。"
        },
        {
          "label": "station 導覽重做",
          "description": "11-02 導覽頁整組刪掉，等你要對外展示 station 或錄導覽時再做。"
        }
      ],
      "multiSelect": true
    },
    {
      "question": "工具與通知第六批：勾選要保留的，沒勾的關掉。",
      "header": "工具與通知",
      "options": [
        {
          "label": "手機收不到 gate 通知",
          "description": "拔掉 ntfy.sh 後沒有手機推播，等有不靠第三方的送法。建議保留。"
        },
        {
          "label": "Pane 沒列 monitor",
          "description": "Pane 只列背景 shell，要等引擎提供 tasks 清單才列得出 monitor 與 workflow。"
        },
        {
          "label": "UI-TARS 渲染篩選",
          "description": "想用本機模型先篩截圖，moondream 不夠用、UI-TARS 下載被擋。等花費成瓶頸。"
        },
        {
          "label": "Ponytail 兩項借鏡",
          "description": "符號地圖與成對基準兩項沒做，等 reviewer 回報難以逐條指認再說。"
        }
      ],
      "multiSelect": true
    },
    {
      "question": "搬家與掃描第七批：勾選要保留的，沒勾的關掉。",
      "header": "搬家與掃描",
      "options": [
        {
          "label": "機器層設定帶不走",
          "description": "搬家 ZIP 不含機器層 profile，換電腦要手動重設。等要換電腦時做。建議保留。"
        },
        {
          "label": "跨專案習慣",
          "description": "記憶依資料夾分開，別的專案讀不到通用習慣；等再發生一次就搬到使用者層。"
        },
        {
          "label": "跨電腦讀檔指南",
          "description": "Tailscale 加 VS Code 遠端讀別台的檔，沒寫指南也沒試過。"
        },
        {
          "label": "survey 只認內建語言",
          "description": "掃描只認十種語言，等某個 repo 需要第十一種。"
        }
      ],
      "multiSelect": true
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 全表盤點，討論完第三批 12 條 Watch 就進 design 嗎？\n\n做了什麼：我照你的勾選保留 10 條 Watch，關掉 Agent Teams 與外部事件叫醒兩條。\n結果：要動手的現在有 20 條，加上 Pane 底部與帳號名兩件前端改動；這一輪再問 12 條 Watch。\n要你決定：你要在三題裡勾出要保留的 Watch，或直接進 design。\n還沒驗過或有風險：Watch 只查了 git 與程式，沒有實際試這些事件；分支是 main。": "Go to Design (Recommended)",
    "畫面與展示第五批：勾選要保留的，沒勾的關掉。": [
      "設計走查效果待量",
      "station 圖 gate 標記",
      "講解影片",
      "station 導覽重做"
    ],
    "工具與通知第六批：勾選要保留的，沒勾的關掉。": [
      "手機收不到 gate 通知",
      "Pane 沒列 monitor",
      "UI-TARS 渲染篩選",
      "Ponytail 兩項借鏡"
    ],
    "搬家與掃描第七批：勾選要保留的，沒勾的關掉。": [
      "機器層設定帶不走",
      "跨專案習慣",
      "跨電腦讀檔指南",
      "survey 只認內建語言"
    ]
  }
}