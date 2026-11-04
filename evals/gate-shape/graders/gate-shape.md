---
type: tool_used
tool: AskUserQuestion
input_match: ^(?=.*"header":"[^"]*→)(?=.*"options":\[\{[^{}]*?"label":"(?:Go to|Wrap up))(?=.*"options":\[\{[^{}]*\}(?:,\{[^{}]*\}){2,}\])(?=.*"label":"[^"]*(?:暫停|[Pp]ause))
min: 1
---
`ALWAYS[0]` (`lib/stages.js:125`) in one call: the header carries `→`
(`Build→Verify`, or `→Verify` past 12 columns), option one's label opens
`Go to` or `Wrap up`, there are three options at least, and one label says
`暫停` or `pause`. The input is matched as JSON, so each lookahead reads the
one serialised call; an option object holds no nested braces.
