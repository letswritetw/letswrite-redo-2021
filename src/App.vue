<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { events2021 } from './data/events2021.js'
import { to2027, formatZh, formatMd, calendarsMatch, monthGrid, WEEKDAYS } from './lib/dates.js'
import { buildIcs } from './lib/ics.js'
import { drawShareCard } from './lib/shareCard.js'

const STORAGE_KEY = 'redo-2021:items'
const SITE_URL = 'letswritetw.github.io/letswrite-redo-2021'

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const items = ref(load())
watch(items, (v) => localStorage.setItem(STORAGE_KEY, JSON.stringify(v)), { deep: true })

const form = ref({ date2021: '2021-05-19', past: '', plan: '' })
const formRef = ref(null)
const verified = calendarsMatch(2021, 2027)

const previewDate2027 = computed(() => (form.value.date2021 ? to2027(form.value.date2021) : ''))
const previewMonth = computed(() => Number((form.value.date2021 || '2021-01-01').split('-')[1]))
const previewDay = computed(() => Number((form.value.date2021 || '2021-01-01').split('-')[2]))
const grid = computed(() => monthGrid(2027, previewMonth.value))
const sameDayEvents = computed(() => events2021.filter((e) => e.date === form.value.date2021))

const sorted = computed(() => [...items.value].sort((a, b) => a.date2027.localeCompare(b.date2027)))

function addItem() {
  const plan = form.value.plan.trim()
  if (!form.value.date2021 || !plan) return
  items.value.push({
    id: (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()),
    date2021: form.value.date2021,
    date2027: to2027(form.value.date2021),
    past: form.value.past.trim(),
    plan,
  })
  form.value.past = ''
  form.value.plan = ''
}

function removeItem(id) {
  items.value = items.value.filter((i) => i.id !== id)
}

function pickEvent(e) {
  form.value.date2021 = e.date
  nextTick(() => formRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportIcs() {
  if (!sorted.value.length) return
  const ics = buildIcs(sorted.value)
  download(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), '我的2027新機會.ics')
}

const cardName = ref('')
const canvasRef = ref(null)
const cardUrl = ref('')

async function makeCard() {
  if (!sorted.value.length) return
  if (document.fonts?.ready) await document.fonts.ready
  drawShareCard(canvasRef.value, { name: cardName.value.trim(), items: sorted.value, siteUrl: SITE_URL })
  cardUrl.value = canvasRef.value.toDataURL('image/png')
}

function downloadCard() {
  canvasRef.value.toBlob((b) => b && download(b, '我的2027新機會.png'), 'image/png')
}

async function shareCard() {
  canvasRef.value.toBlob(async (b) => {
    if (!b) return
    const file = new File([b], '我的2027新機會.png', { type: 'image/png' })
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: '我的 2027 新機會', text: `2027 的月曆和 2021 一模一樣。https://${SITE_URL}/` })
      } catch {}
    } else {
      downloadCard()
    }
  }, 'image/png')
}

const confirmingClear = ref(false)
function clearAll() {
  if (!confirmingClear.value) {
    confirmingClear.value = true
    setTimeout(() => (confirmingClear.value = false), 4000)
    return
  }
  items.value = []
  confirmingClear.value = false
}
</script>

<template>
  <header class="hero">
    <div class="years" aria-hidden="true"><span class="y-old">2021</span><span class="y-eq">＝</span><span class="y-new">2027</span></div>
    <p class="eyebrow">2021 重來計畫</p>
    <h1>2027 的月曆，<br />和 2021 一模一樣。</h1>
    <p class="lead">
      2021 被疫情卡住的那些事，2027 可以在同一天、同一個星期幾，重新來過。寫下你的新機會，排進 2027 的行事曆。
    </p>
    <p class="check" :class="{ ok: verified }">
      <span v-if="verified"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".15"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>已逐日驗證：2021 和 2027 都是平年、1 月 1 日都是星期五，365 天的星期全部相同。</span>
      <span v-else>月曆驗證失敗</span>
    </p>
  </header>

  <main>
    <section ref="formRef" class="card">
      <h2>寫下一個新機會</h2>
      <form @submit.prevent="addItem" class="form">
        <label>
          2021 的哪一天
          <input type="date" v-model="form.date2021" min="2021-01-01" max="2021-12-31" required />
        </label>
        <label>
          那天原本想做什麼（可不填）
          <input type="text" v-model="form.past" maxlength="60" placeholder="例如：去日本看櫻花" />
        </label>
        <label>
          2027 的新機會
          <input type="text" v-model="form.plan" maxlength="40" placeholder="例如：這次真的出發去京都" required />
        </label>
        <button type="submit" class="primary" :disabled="!form.plan.trim()">加入我的新機會</button>
      </form>

      <div v-if="form.date2021" class="mapping">
        <div class="map-text">
          <span class="from">{{ formatZh(form.date2021) }}</span>
          <svg class="arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M2 8h26M21 2l7 6-7 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span class="to">{{ formatZh(previewDate2027) }}</span>
        </div>
        <div class="mini-cal" aria-hidden="true">
          <div class="mini-title">2021 年 {{ previewMonth }} 月 ＝ 2027 年 {{ previewMonth }} 月</div>
          <div class="mini-grid">
            <span v-for="w in WEEKDAYS" :key="w" class="wk">{{ w }}</span>
            <span v-for="(c, i) in grid" :key="i" :class="{ day: c, sel: c === previewDay }">{{ c || '' }}</span>
          </div>
        </div>
        <p v-for="e in sameDayEvents" :key="e.title" class="same-day">
          2021 的這天：{{ e.title }}（<a :href="e.url" target="_blank" rel="noopener">{{ e.source }}</a>）
        </p>
      </div>
    </section>

    <section class="card">
      <div class="row">
        <h2>我的 2027 新機會 <small v-if="sorted.length">（{{ sorted.length }}）</small></h2>
        <button v-if="sorted.length" class="link" @click="clearAll">{{ confirmingClear ? '再按一次確定清除' : '全部清除' }}</button>
      </div>
      <p v-if="!sorted.length" class="muted">還沒有新機會。從上面寫下第一個，或從下面的 2021 大事挑一天。</p>
      <ul class="list">
        <li v-for="it in sorted" :key="it.id">
          <div>
            <div class="date">{{ formatZh(it.date2027) }}</div>
            <div class="plan">{{ it.plan }}</div>
            <div v-if="it.past" class="past">2021 的這天：{{ it.past }}</div>
          </div>
          <button class="link" @click="removeItem(it.id)" aria-label="刪除">刪除</button>
        </li>
      </ul>
      <div v-if="sorted.length" class="actions">
        <button class="primary" @click="exportIcs">匯出行事曆（.ics）</button>
        <span class="muted small">可匯入 Google 日曆、iPhone 行事曆、Outlook，當天早上 9 點提醒。</span>
      </div>
    </section>

    <section v-if="sorted.length" class="card">
      <h2>產生分享卡</h2>
      <div class="form inline">
        <label>
          卡片上的名字（可不填）
          <input type="text" v-model="cardName" maxlength="12" placeholder="例如：小明" />
        </label>
        <button class="primary" @click="makeCard">產生圖片</button>
      </div>
      <canvas ref="canvasRef" class="hidden"></canvas>
      <div v-if="cardUrl" class="card-preview">
        <img :src="cardUrl" alt="我的 2027 新機會分享卡" />
        <div class="actions">
          <button class="primary" @click="shareCard">分享</button>
          <button @click="downloadCard">下載 PNG</button>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>2021 台灣大事時間軸</h2>
      <p class="muted small">點一則，把那天帶進上面的表單。每則都附來源。</p>
      <ol class="timeline">
        <li v-for="e in events2021" :key="e.date + e.title">
          <button class="tl-date" @click="pickEvent(e)">{{ formatMd(e.date) }}</button>
          <div>
            <div class="tl-title">{{ e.title }}</div>
            <div class="tl-text">{{ e.text }}</div>
            <div class="tl-meta">
              2027 的這天是 {{ formatZh(to2027(e.date)) }}・來源：<a :href="e.url" target="_blank" rel="noopener">{{ e.source }}</a>
            </div>
          </div>
        </li>
      </ol>
    </section>
  </main>

  <footer>
    <p><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="15.5" r="1.6" fill="var(--bg)"/></svg>你寫的內容只存在這台裝置的瀏覽器（localStorage），不會傳到任何伺服器。</p>
    <p class="muted small">日期只對應國曆（新曆），不含農曆和放假資訊。</p>
  </footer>
</template>
