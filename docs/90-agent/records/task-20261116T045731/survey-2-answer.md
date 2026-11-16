{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : dispatch.workflow 開關，以 architectural 類進 design 嗎？\n\n做了什麼：我派三個 reader 讀了 Workflow 的開法、dispatch.inflight 的讀取處和各 stage 的扇出，每一行引用都親自打開核對過。\n結果：profile 鍵本身打不開 Workflow，因為只有主對話能叫它，所以 brain 要寫 script 交給主對話跑；script 也得自己分批，才守得住 dispatch.inflight。\n要你決定：要不要以 architectural 類進 design，在那裡實測宿主認不認「skill 文字依 profile 叫它跑」。\n還沒驗過或有風險：宿主可能不把 profile 驅動的 skill 文字當成開法；Workflow 的宣告式 schema 沒讀到，所以分批寫法還沒確認。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 類與六站路線。design 先實測宿主認不認 profile 觸發的 skill 文字，再定哪些扇出改走 Workflow、怎麼分批。"
        },
        {
          "label": "Stay in Survey",
          "description": "類別或範圍要改時選這個，例如只做主對話自己的扇出、先不管 brain 交 script。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，報告留著，回來之後從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : dispatch.workflow 開關，以 architectural 類進 design 嗎？\n\n做了什麼：我派三個 reader 讀了 Workflow 的開法、dispatch.inflight 的讀取處和各 stage 的扇出，每一行引用都親自打開核對過。\n結果：profile 鍵本身打不開 Workflow，因為只有主對話能叫它，所以 brain 要寫 script 交給主對話跑；script 也得自己分批，才守得住 dispatch.inflight。\n要你決定：要不要以 architectural 類進 design，在那裡實測宿主認不認「skill 文字依 profile 叫它跑」。\n還沒驗過或有風險：宿主可能不把 profile 驅動的 skill 文字當成開法；Workflow 的宣告式 schema 沒讀到，所以分批寫法還沒確認。": "Go to Design (Recommended)"
  }
}