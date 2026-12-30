// 產生 .ics 行事曆檔（RFC 5545），每個新機會是 2027 年的全天事件，當天早上 9 點提醒。
function escapeText(s = '') {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

// 每行最多 75 個位元組（UTF-8），超過要折行，續行開頭加一個空白
function fold(line) {
  const enc = new TextEncoder()
  const out = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = enc.encode(ch).length
    const limit = out.length === 0 ? 75 : 74
    if (bytes + b > limit) {
      out.push(cur)
      cur = ''
      bytes = 0
    }
    cur += ch
    bytes += b
  }
  out.push(cur)
  return out.join('\r\n ')
}

function compact(ymd) {
  return ymd.replace(/-/g, '')
}

function nextDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + 1))
  return t.toISOString().slice(0, 10)
}

function stamp(now = new Date()) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

export function buildIcs(items, { now = new Date() } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//redo-2021//2021 重來計畫//ZH-TW',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:我的 2027 新機會',
  ]
  for (const it of items) {
    const desc = [
      it.past ? `2021 的這一天：${it.past}` : '',
      '來自「2021 重來計畫」：2027 的月曆和 2021 一模一樣。',
    ]
      .filter(Boolean)
      .join('\n')
    lines.push(
      'BEGIN:VEVENT',
      `UID:${it.id}@redo-2021`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${compact(it.date2027)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(it.date2027))}`,
      `SUMMARY:${escapeText('新機會：' + it.plan)}`,
      `DESCRIPTION:${escapeText(desc)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText('新機會：' + it.plan)}`,
      'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
