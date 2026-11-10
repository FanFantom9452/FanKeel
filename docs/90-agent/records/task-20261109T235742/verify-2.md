# 第二輪 verify：三項修正成立，但新的硬停正則有可用的繞過

結論：build-2 的三項修正都成立，快速套件在 HEAD 上通過；但第二次修正（df5b6810）的正則，對抗審查找到數種仍能改掉 preanswer.rules 的寫法，以及會誤擋唯讀指令的寫法。這些是 guard-14 之外的新缺口，建議記成待辦並在 land 前決定是否回 build。

```
$ node --test tests/source.test.js tests/guard-rules-edit.test.js
ℹ pass 14
ℹ fail 0

$ node F:/ymlab/fankeel-dist/scripts/suite.js --session d5f2863c-5018-46fd-97cc-986b32035bff --fast
suite: 7407 pass, 1 fail @ c7356c81 — retried tests/serve.test.js alone, passed: health answers answered, busy or dead, and never rejects
```

套件的一個失敗是 tests/serve.test.js 的 health 測試，單獨重跑通過，判為偶發（當時鄰座 session eba3464c 也在跑套件）。HEAD 是鄰座的提交 c7356c81，不是 2da9588de；本任務的三項修正都在其祖先上。

- TODO 描述改白話，tests/source.test.js 轉綠 — held（上面 14 通過 0 失敗，含 guard-rules-edit）
- hooks/guard.js 讀 profile 自成一個 try — held（tests/guard-rules-edit.test.js 內有此案例並通過；我沒有另外逐行重讀 hook）
- 預答中改 preanswer.rules 是硬停，allow 放不過 — held，只限測試列出的寫法；繞過見下
- 快速套件全綠 — 大致成立：7407 通過，1 個偶發失敗，單獨重跑通過；@slow 留給 land
- docs: 沒有新增的錯誤頁；docs-check 仍是 build-2 列的同八筆（profile.md:76 兩處、collisions.md:182 與 :200、subagents.md:602、model-3.md:12、fankeel-survey/SKILL.md:346、station.md:38 句長），依指示帶到 land，未修
- fixed here: 無（沒有派 fixer，沒有 commit 檔）；docs/README.md 的鄰座改動未動
- adversary: 一位 fankeel-reviewer（sonnet，唯讀）攻正則，我親自重跑其中四條確認（三條繞過回 null，一條誤擋回 rules）。defeated → build：

繞過（preanswerHit 回 null，即沒被擋）：
1. 鍵名拆引號：`node scripts/task.js profile set preanswer.rul""es x`
2. 從父鍵改：`profile set preanswer '{"rules":[1]}'`、`profile unset preanswer`、`profile set preanswer.* x`
3. `profile import f.json`、`profile --file p.json`
4. 檔名用引號或萬用字元組出：`> .fankeel/"pro""file.json"`、`> .fankeel/profile.js*`、`> .fankeel/profil?.json`、`p=prof; echo x > .fankeel/${p}ile.json`、`cd .fankeel && echo x > prof*.json`
5. 整個目錄或萬用字元的其他工具：`mv .fankeel x`、`cp /tmp/p.json .fankeel/pro*`、`truncate -s0 .fankeel/prof*`、`git restore .fankeel`、`git apply`、`patch -p1 < p.patch`
6. PowerShell 與 python：`Set-Content .fankeel\prof* x`、`python -c "open('.fankeel/pro'+'file.json','w')"`

誤擋（唯讀卻被硬停）：`git diff -- .fankeel/profile.json`、`git log -p`、`git show HEAD:.fankeel/profile.json`、`git status .fankeel/profile.json`、`node -e "console.log(require('./.fankeel/profile.json'))"`，以及任何訊息提到 profile.json 的 `git commit -m`。

未能檢查：對抗者的唯讀 hook 擋掉含 writeFileSync、appendFile、`[IO.File]::WriteAllText` 的探測，這幾種沒驗；Edit/Write 工具路徑已知未覆蓋（guard-14）。這個防線本質是字串比對，擋不住有意拼出檔名的人；它擋的是代理人無心的寫法。是否值得補，是範圍判斷，不是這個階段能定的。

reads:
- lib/guard.js — rulesEdit 與 PROFILE_* 常數，約 420 到 465 行，繞過的所在
- tests/guard-rules-edit.test.js — 現有繞過案例，新增案例放這裡
- docs/90-agent/todo/guard-14.md — 已記缺口，新繞過可併入
- .fankeel/build/task-20261109T235742/build-2.md — 八筆 docs-check 清單

```json gate
{
  "plain": {
    "done": "我重驗了三項修正，在 HEAD 上跑快速套件與相關測試，並派一位對抗審查員攻擊預答硬停的正則，同時重跑 docs-check。",
    "result": "三項修正都成立，套件 7407 通過、1 個偶發失敗單獨重跑通過；但正則仍可被引號拆鍵名、萬用字元檔名、profile import 等寫法繞過，並會誤擋 git diff 讀 profile.json。",
    "decide": "是否接受這些繞過直接進 land（記成待辦），或回 build 補正則。",
    "risk": "繞過是我重跑其中四條確認的，其餘為對抗者所報；writeFileSync 類寫法沒能驗；八筆 docs-check 行號問題未修，帶到 land；@slow 測試還沒跑。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，三項修正成立但硬停正則有已知繞過，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 land：三項修正與套件都過，繞過屬字串比對的已知極限，land 時記成待辦；八筆行號問題在 land 處理。"},
        {"label": "Back to Build", "description": "回 build 補正則：擋住鍵名拆引號、父鍵設定、profile import，並讓 git diff 之類唯讀指令不被誤擋；代價是多一輪，且字串比對仍無法擋全。"},
        {"label": "暫停", "description": "先停在這裡，之後再接手；報告已寫好，沒有任何新提交。"}
      ]
    }
  ],
  "next": "進 land 前先決定硬停繞過是記待辦還是回 build 補；八筆 docs-check 留給 land。"
}
```
