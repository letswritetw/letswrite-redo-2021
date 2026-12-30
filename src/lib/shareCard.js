import { formatZh } from './dates.js'

// 用 Canvas 直接畫分享卡（1080×1350，適合 IG／Threads 直式貼文），不依賴外部套件
const W = 1080
const H = 1350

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

export function drawShareCard(canvas, { name, items, siteUrl }) {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const font = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'

  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, '#0f2b46')
  g.addColorStop(1, '#1f6f78')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // 裝飾：2021 → 2027
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.font = `900 300px ${font}`
  ctx.fillText('2027', 60, H - 60)

  ctx.fillStyle = '#ffd36e'
  ctx.font = `700 40px ${font}`
  ctx.fillText('2021 重來計畫', 80, 130)

  ctx.fillStyle = '#ffffff'
  ctx.font = `900 76px ${font}`
  const title = name ? `${name} 的 2027 新機會` : '我的 2027 新機會'
  const titleLines = wrap(ctx, title, W - 160)
  let y = 240
  for (const l of titleLines.slice(0, 2)) {
    ctx.fillText(l, 80, y)
    y += 92
  }

  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.font = `400 34px ${font}`
  ctx.fillText('2027 的月曆和 2021 一模一樣，這次換我來。', 80, y + 10)
  y += 90

  const list = items.slice(0, 5)
  for (const it of list) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    const boxTop = y - 10
    ctx.font = `700 46px ${font}`
    const planLines = wrap(ctx, it.plan, W - 220).slice(0, 2)
    const boxH = 70 + planLines.length * 58
    roundRect(ctx, 80, boxTop, W - 160, boxH, 24)
    ctx.fill()

    ctx.fillStyle = '#ffd36e'
    ctx.font = `700 32px ${font}`
    ctx.fillText(formatZh(it.date2027), 110, boxTop + 50)
    ctx.fillStyle = '#ffffff'
    ctx.font = `700 46px ${font}`
    let ly = boxTop + 110
    for (const l of planLines) {
      ctx.fillText(l, 110, ly)
      ly += 58
    }
    y = boxTop + boxH + 30
    if (y > H - 200) break
  }
  if (items.length > list.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.font = `400 32px ${font}`
    ctx.fillText(`還有 ${items.length - list.length} 個新機會…`, 80, Math.min(y + 20, H - 150))
  }

  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.font = `400 30px ${font}`
  ctx.fillText(siteUrl, 80, H - 70)
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
