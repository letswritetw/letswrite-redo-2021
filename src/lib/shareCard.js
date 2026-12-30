import { WEEKDAYS, parseYmd, weekdayOf } from './dates.js'

// 用 Canvas 直接畫分享卡（1080×1350，適合 IG／Threads 直式貼文），和網站同一本日撕日曆
const W = 1080
const H = 1350
const PAD = { x: 70, w: W - 140, bottom: 1220 }
const BODY = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'
const FONT = `"Archivo", ${BODY}`
const C = { wall: '#006a4c', bind: '#06291f', paper: '#ffffff', old: '#dce5df', oldInk: '#46544c', ink: '#14211c', green: '#006a4c', red: '#c41e2d', soft: '#55635c', rule: '#cbd8d0', mark: '#ffd84a' }
const TEAR = [4, 16, 8, 22, 12, 26, 6, 18, 28, 10, 20, 5, 24, 14, 8, 26, 12, 20, 4, 18, 10, 24, 6]

function wrap(ctx, text, maxWidth) {
  const lines = []
  let cur = ''
  for (const ch of text) {
    if (ctx.measureText(cur + ch).width > maxWidth && cur) {
      lines.push(cur)
      cur = ch
    } else {
      cur += ch
    }
  }
  if (cur) lines.push(cur)
  return lines
}

// 最多 max 行，放不下時最後一行用刪節號收尾
function clampLines(ctx, text, maxWidth, max) {
  const lines = wrap(ctx, text, maxWidth)
  if (lines.length <= max) return lines
  const kept = lines.slice(0, max)
  let last = kept[max - 1]
  while (last && ctx.measureText(last + '…').width > maxWidth) last = [...last].slice(0, -1).join('')
  kept[max - 1] = last + '…'
  return kept
}

function day(ymd) {
  const { y, m, d } = parseYmd(ymd)
  const w = weekdayOf(y, m, d)
  return { m, d, week: `星期${WEEKDAYS[w]}`, color: w === 0 ? C.red : C.green }
}

export function drawShareCard(canvas, { name, items, siteUrl }) {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const text = (s, x, y, size, color, { weight = 800, align = 'left' } = {}) => {
    ctx.font = `${weight} ${size}px ${weight === 800 ? FONT : BODY}` // Archivo 只載入 800
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(s, x, y)
  }

  ctx.fillStyle = C.wall
  ctx.fillRect(0, 0, W, H)

  // 標題
  ctx.font = `800 76px ${FONT}`
  const title = clampLines(ctx, name ? `${name} 的 2027 新機會` : '我的 2027 新機會', PAD.w, 2)
  let y = 130
  for (const l of title) {
    text(l, PAD.x, y, 76, '#ffffff')
    y += 92
  }
  text('2027 的月曆和 2021 一模一樣，這次換我來。', PAD.x, y - 20, 34, '#ffffff', { weight: 400 })

  // 日曆：紙、裝訂條、撕掉的 2021
  const top = y + 26
  ctx.fillStyle = '#9fb3a8'
  ctx.fillRect(PAD.x, top, PAD.w, PAD.bottom - top + 14)
  ctx.fillStyle = C.paper
  ctx.fillRect(PAD.x, top, PAD.w, PAD.bottom - top)
  ctx.fillStyle = C.bind
  ctx.fillRect(PAD.x, top, PAD.w, 44)
  ctx.fillStyle = '#c9d6cf'
  for (const f of [0.25, 0.75]) {
    ctx.beginPath()
    ctx.arc(PAD.x + PAD.w * f, top + 22, 9, 0, Math.PI * 2)
    ctx.fill()
  }
  const stripTop = top + 44
  const stripBottom = stripTop + 110
  ctx.save()
  ctx.shadowColor = 'rgba(0,20,14,.3)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 7
  ctx.fillStyle = C.old
  ctx.beginPath()
  ctx.moveTo(PAD.x, stripTop)
  ctx.lineTo(PAD.x + PAD.w, stripTop)
  TEAR.forEach((t, i) => ctx.lineTo(PAD.x + PAD.w * (1 - i / (TEAR.length - 1)), stripBottom - t))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  text('2021 重來計畫', PAD.x + 44, stripTop + 60, 38, C.oldInk)

  const area = { top: stripBottom + 10, bottom: PAD.bottom - 20 }
  if (items.length === 1) drawSingle(ctx, text, items[0], area)
  else drawRows(ctx, text, items, area)

  text(siteUrl, PAD.x, H - 52, 32, '#ffffff', { weight: 400 })
}

// 只有一個新機會：整頁就是那一天
function drawSingle(ctx, text, item, area) {
  const d = day(item.date2027)
  const cx = W / 2
  text(`2027 年 ${d.m} 月`, cx, area.top + 70, 48, d.color, { align: 'center' })
  text(String(d.d), cx, area.top + 420, 420, d.color, { align: 'center' })
  text(d.week, cx, area.top + 505, 56, d.color, { align: 'center' })
  ctx.font = `800 56px ${FONT}`
  const lines = clampLines(ctx, item.plan, PAD.w - 100, 2)
  let y = area.top + (lines.length === 1 ? 640 : 605)
  for (const l of lines) {
    text(l, cx, y, 56, C.ink, { align: 'center' })
    y += 72
  }
}

function drawRows(ctx, text, items, area) {
  const max = 5
  const shown = items.slice(0, items.length > max ? max - 1 : max)
  const rest = items.length - shown.length
  const height = area.bottom - area.top - (rest ? 70 : 0)
  const rowH = Math.min(height / shown.length, 230)
  const planX = PAD.x + 280
  const planW = PAD.x + PAD.w - 44 - planX

  shown.forEach((it, i) => {
    const d = day(it.date2027)
    const top = area.top + i * rowH
    const mid = top + rowH / 2
    if (i) {
      ctx.fillStyle = C.rule
      ctx.fillRect(PAD.x + 44, top, PAD.w - 88, 2)
    }
    text(`${d.m}/${d.d}`, PAD.x + 44, mid + 14, 76, d.color)
    text(d.week, PAD.x + 46, mid + 56, 30, d.color)
    ctx.font = `800 44px ${FONT}`
    const lines = clampLines(ctx, it.plan, planW, 2)
    lines.forEach((l, n) => text(l, planX, mid + 16 + (n - (lines.length - 1) / 2) * 58, 44, C.ink))
  })
  if (rest) text(`還有 ${rest} 個新機會`, PAD.x + 44, area.bottom - 18, 34, C.soft, { weight: 700 })
}
