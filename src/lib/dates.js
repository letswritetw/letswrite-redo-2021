// 2021 與 2027 都是平年，而且 1 月 1 日都是星期五，所以兩年每一天的星期都相同。
export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function parseYmd(s) {
  const [y, m, d] = s.split('-').map(Number)
  return { y, m, d }
}

export function weekdayOf(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function to2027(ymd2021) {
  const { m, d } = parseYmd(ymd2021)
  return `2027-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function formatZh(ymd) {
  const { y, m, d } = parseYmd(ymd)
  return `${y}/${m}/${d}（${WEEKDAYS[weekdayOf(y, m, d)]}）`
}

export function formatMd(ymd) {
  const { m, d } = parseYmd(ymd)
  return `${m} 月 ${d} 日`
}

// 驗證兩年的每一天星期都一樣（給測試和頁面說明使用）
export function calendarsMatch(a = 2021, b = 2027) {
  for (let m = 1; m <= 12; m++) {
    const days = new Date(Date.UTC(a, m, 0)).getUTCDate()
    if (days !== new Date(Date.UTC(b, m, 0)).getUTCDate()) return false
    for (let d = 1; d <= days; d++) {
      if (weekdayOf(a, m, d) !== weekdayOf(b, m, d)) return false
    }
  }
  return true
}

export function monthGrid(y, m) {
  const first = weekdayOf(y, m, 1)
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const cells = Array(first).fill(null)
  for (let d = 1; d <= days; d++) cells.push(d)
  while (cells.length % 7) cells.push(null)
  return cells
}
