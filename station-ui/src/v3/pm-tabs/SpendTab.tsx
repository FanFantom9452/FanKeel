// station-ui/src/v3/pm-tabs/SpendTab.tsx — 花費 tab（spec §3 第 5 條）：外框裡放現有的 v3 花費頁（review/Spend.tsx），不重做；
// query 照外框路由給的那份傳下去，花費頁自己的期間、依什麼分、帳號照舊寫 #/review/spend 的 hash query。
import { ReviewSpend } from '../review/Spend';

export function SpendTab({ query }: { query: URLSearchParams }) {
  return <div data-block="tab-spend"><ReviewSpend id={null} query={query} /></div>;
}
