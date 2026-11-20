// station-ui/src/lib/phoneWhy.ts — /phone/say 與 /station/stop 用英文回的原因，換成發生什麼、為什麼、下一步。
// 照抄 station-ui/src/components/Mobile.tsx:375-397（SAY、sayRefusal、stopWhy）；Mobile.tsx 那份還在，兩邊要一起改。
const SAY: Record<string, string> = {
  'the message is empty': '訊息是空的，所以沒送出。打幾個字再送。',
  'the phone has not attached this session': '這支手機還沒接手這個 session，所以沒送出。按上面的「接上這個 session」（有的話）；沒有這個鈕的 session 要先在電腦上交出來。',
  'a message is already waiting for this turn to end': '上一則還在等這一輪結束才會送進去，所以這則沒收下。等它送進去再送，不用重按。',
  'no such session': '測站找不到這個 session（可能已結束），所以沒送出。回清單重新選一個。',
};
/** lib/phone.js 用英文回的原因（舊 /m refusal，assets/station/mobile.js:292）。 */
export function sayRefusal(status: number, why: string) {
  const m = /^a message is at most (\d+) characters$/.exec(why);
  if (m) return '訊息超過 ' + m[1] + ' 個字，所以沒送出。刪短或拆成兩則再送。';
  return status === 0 ? '送不到 station serve：確認電腦醒著，再送一次。' : (SAY[why] ?? '測站沒收下（' + status + '）：' + why);
}
/** /station/stop（scripts/station.js:1307-1328）的 reason；認不得的寫通用句，不把英文原樣搬上畫面。 */
export function stopWhy(status: number, reason: string): string {
  if (status === 0) return '送不到 station serve：確認電腦醒著、station 還開著，再按一次。';
  if (status === 403) return '測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。';
  if (reason === 'no such session on this page') return '測站這一頁找不到這個 session，可能已經結束。重新整理看它還在不在。';
  if (/^that session is not running/.test(reason)) return '這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。';
  if (reason === 'that process is the station itself') return '這個 session 的程序就是 station 本身，停了測站也會關，所以沒停。到那個終端自己結束它。';
  if (/^could not end process \d+$/.test(reason)) return '測站結束不了這個 session 的程序，可能權限不夠。到那個終端按 Ctrl+C 或關掉視窗。';
  if (/ended but its entry could not be marked stopped$/.test(reason)) return '程序已經停了，但紀錄沒改成已停止，頁面可能還顯示在跑。重新整理；還在的話到 Sessions 清掉。';
  return '測站沒停下它（' + status + '）。重新整理再試一次；一直這樣，到那個終端自己結束它。';
}
