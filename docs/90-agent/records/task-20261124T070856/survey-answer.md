{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : worktree.js gc，照 architectural 七段路線進 design 嗎？\n\n做了什麼：我讀了 residue.js、land.js、commit.js、task.js、stall.js 和 TODO，也把任務類別升成 architectural。\n結果：現有的 sweep 只清 .claude/worktrees/agent-*。fk worktree 的殘殼、暫存 A/B worktree 和 junction 都沒有人處理，所以 gc 應該擴充 sweep。\n要你決定：你要決定是否照 architectural 的七段路線，進 design 設計 gc 的刪除規則。\n還沒驗過或有風險：Windows 上刪除會不會穿過 junction，我沒有實測，因為殘留已經清光了；兩份 planned 計畫我也沒打開。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 七段路線。design 會以擴充 residue.js 的 sweep 為主軸，設計刪除規則與 junction 安全刪除。"
        },
        {
          "label": "Stay in Survey",
          "description": "類別或範圍要改，例如降回 bounded 跳過 plan 和 audit，或把桌面版的 claude/* worktree 也納入刪除範圍。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，報告會留著，下次從這裡接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : worktree.js gc，照 architectural 七段路線進 design 嗎？\n\n做了什麼：我讀了 residue.js、land.js、commit.js、task.js、stall.js 和 TODO，也把任務類別升成 architectural。\n結果：現有的 sweep 只清 .claude/worktrees/agent-*。fk worktree 的殘殼、暫存 A/B worktree 和 junction 都沒有人處理，所以 gc 應該擴充 sweep。\n要你決定：你要決定是否照 architectural 的七段路線，進 design 設計 gc 的刪除規則。\n還沒驗過或有風險：Windows 上刪除會不會穿過 junction，我沒有實測，因為殘留已經清光了；兩份 planned 計畫我也沒打開。": "Go to Design (Recommended)"
  }
}