{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 驗收用 script 擋繞過，需求與七站路線可以嗎？\n\n做了什麼：我讀了 todo.js 的 new 和 done、negations 和 14 條待做條目，也把任務升成 architectural 七站。\n結果：new 只認「完成條件：」這幾個字，所以拿掉 --from 就能繞過；done 只看 sha 長得像不像，不跑驗收；14 條裡只有 2 條寫了能跑的指令。\n要你決定：你要確認一句話需求，也要同意走七站，因為這次改的 todo.js 有 land 和 todo-writer 在用。\n還沒驗過或有風險：改 NEGATION 也會改到 handoff-upstream 檢查；舊條目要不要遷移還沒決定；--from 當初為何選填，git 查不到。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "同意需求與七站：寫不清楚、沒做完的 TODO 不能建立也不能關閉；design 定三段格式、new/done 檢查與舊條目處理。"
        },
        {
          "label": "Stay in Survey",
          "description": "選這個就留在 survey，改需求那一句或路線。例如你要先限定只管新建的 TODO，或只走 bounded 五站。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不改；三條未 commit 的注入分段條目留在原處。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 驗收用 script 擋繞過，需求與七站路線可以嗎？\n\n做了什麼：我讀了 todo.js 的 new 和 done、negations 和 14 條待做條目，也把任務升成 architectural 七站。\n結果：new 只認「完成條件：」這幾個字，所以拿掉 --from 就能繞過；done 只看 sha 長得像不像，不跑驗收；14 條裡只有 2 條寫了能跑的指令。\n要你決定：你要確認一句話需求，也要同意走七站，因為這次改的 todo.js 有 land 和 todo-writer 在用。\n還沒驗過或有風險：改 NEGATION 也會改到 handoff-upstream 檢查；舊條目要不要遷移還沒決定；--from 當初為何選填，git 查不到。": "Go to Design (Recommended)"
  }
}