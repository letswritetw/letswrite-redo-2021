<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import Icon from './Icon.vue'
import { events2021 } from './data/events2021.js'
import { to2027, formatZh, calendarsMatch, monthGrid, parseYmd, weekdayOf, WEEKDAYS } from './lib/dates.js'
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
const padRef = ref(null)
const dateRef = ref(null)
const listTitleRef = ref(null)
const verified = calendarsMatch(2021, 2027)

// 把日期拆成日曆頁要用的幾塊；空白或不在 2021 時回傳 null
function dayParts(ymd) {
  const { y, m, d } = parseYmd(ymd)
  const w = weekdayOf(y, m, d)
  return { m, d, week: `星期${WEEKDAYS[w]}`, sunday: w === 0 }
}

const picked = computed(() => (/^2021-/.test(form.value.date2021) ? dayParts(form.value.date2021) : null))
const grid = computed(() => (picked.value ? monthGrid(2027, picked.value.m) : []))
const sameDayEvents = computed(() => events2021.filter((e) => e.date === form.value.date2021))

// 時間軸依月份分組
const eventMonths = computed(() => {
  const groups = []
  for (const e of events2021) {
    const day = dayParts(e.date)
    if (groups.at(-1)?.m !== day.m) groups.push({ m: day.m, events: [] })
    groups.at(-1).events.push({ ...e, day })
  }
  return groups
})

const sorted = computed(() => [...items.value].sort((a, b) => a.date2027.localeCompare(b.date2027)))

const justAdded = ref('')

function addItem() {
  const plan = form.value.plan.trim()
  if (!plan) {
    // 只打空白：清掉後讓瀏覽器提示必填
    form.value.plan = ''
    nextTick(() => formRef.value?.reportValidity())
    return
  }
  if (!form.value.date2021) return
  items.value.push({
    id: (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()),
    date2021: form.value.date2021,
    date2027: to2027(form.value.date2021),
    past: form.value.past.trim(),
    plan,
  })
  justAdded.value = to2027(form.value.date2021)
  form.value.past = ''
  form.value.plan = ''
}

function removeItem(id) {
  justAdded.value = ''
  items.value = items.value.filter((i) => i.id !== id)
  nextTick(() => listTitleRef.value?.focus({ preventScroll: true }))
}

function pickEvent(e) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  form.value.date2021 = e.date
  justAdded.value = ''
  nextTick(() => {
    dateRef.value?.focus({ preventScroll: true })
    padRef.value?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  })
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
// 清單清空時畫布會跟著消失，舊的卡片一起收掉，避免分享到空白圖
watch(() => items.value.length, (n) => { if (!n) cardUrl.value = '' })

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
  nextTick(() => listTitleRef.value?.focus({ preventScroll: true }))
  justAdded.value = ''
  confirmingClear.value = false
}
</script>

<template>
  <header class="hero">
    <div class="wrap hero-grid">
      <div class="intro">
        <p class="site">2021 重來計畫</p>
        <h1>2027 的月曆，<br />和 2021 一模一樣。</h1>
        <p class="lead">2021 被疫情卡住的那些事，2027 可以在同一天、同一個星期幾，重新來過。</p>
      </div>

      <!-- 日撕日曆：2021 那頁撕掉，底下是 2027 的同一天 -->
      <div ref="padRef" class="pad" :class="{ sunday: picked?.sunday }">
        <div class="bind" aria-hidden="true"><i></i><i></i></div>
        <div class="torn">
          <p class="old">
            <b>2021</b>
            <span v-if="picked">{{ picked.m }} 月 {{ picked.d }} 日　{{ picked.week }}</span>
            <span v-else>選一天</span>
          </p>
        </div>
        <div class="sheet">
          <div class="today" aria-live="polite">
            <p class="ym"><b>2027</b><span v-if="picked">{{ picked.m }} 月</span></p>
            <p v-if="picked" :key="form.date2021" class="num">{{ picked.d }}</p>
            <p v-else class="num blank">選一天</p>
            <p v-if="picked" class="week">{{ picked.week }}</p>
          </div>
          <div class="month" aria-hidden="true">
            <template v-if="picked">
              <span v-for="(w, i) in WEEKDAYS" :key="w" class="wk" :class="{ sun: i === 0 }">{{ w }}</span>
              <span v-for="(c, i) in grid" :key="i" :class="{ sun: i % 7 === 0, sel: c === picked.d }">{{ c || '' }}</span>
            </template>
          </div>
          <div v-if="sameDayEvents.length" class="same-day">
            <p v-for="e in sameDayEvents" :key="e.title">
              2021 的這天：{{ e.title }}（<a :href="e.url" target="_blank" rel="noopener">{{ e.source }}</a>）
            </p>
          </div>
        </div>
      </div>

      <form ref="formRef" class="write" @submit.prevent="addItem">
        <h2>寫下一個新機會</h2>
        <label class="f-date">
          2021 的哪一天
          <input ref="dateRef" type="date" v-model="form.date2021" min="2021-01-01" max="2021-12-31" required />
        </label>
        <label class="f-past">
          那天原本想做什麼（可不填）
          <input type="text" v-model="form.past" maxlength="60" placeholder="例如：去日本看櫻花" />
        </label>
        <label class="f-plan">
          2027 的新機會
          <input type="text" v-model="form.plan" maxlength="40" placeholder="例如：這次真的出發去京都" required />
        </label>
        <button type="submit" class="btn mark"><Icon name="plus" />加入我的新機會</button>
        <p class="added" role="status">
          <template v-if="justAdded"><Icon name="check" />已排進 {{ formatZh(justAdded) }}，<a href="#mine">看我的新機會</a></template>
        </p>
      </form>
    </div>
    <p class="wrap proof">
      <template v-if="verified"><Icon name="check" />已逐日驗證：兩年都是平年、1 月 1 日都是星期五，365 天的星期全部相同。</template>
      <template v-else>月曆驗證失敗</template>
    </p>
  </header>

  <main>
    <section id="mine" class="wrap band">
      <div class="head">
        <h2 ref="listTitleRef" tabindex="-1">我的 2027 新機會<small v-if="sorted.length">{{ sorted.length }} 個</small></h2>
        <button v-if="sorted.length" class="quiet" @click="clearAll">{{ confirmingClear ? '再按一次確定清除' : '全部清除' }}</button>
      </div>
      <div v-if="!sorted.length" class="empty">
        <Icon name="calendar" />
        <p><b>還沒有新機會。</b><br />從上面寫下第一個，或從下面的 2021 大事挑一天。</p>
      </div>
      <template v-else>
        <ul class="plans">
          <li v-for="it in sorted" :key="it.id">
            <p class="when" :class="{ sun: dayParts(it.date2027).sunday }">
              <b>{{ dayParts(it.date2027).m }}/{{ dayParts(it.date2027).d }}</b><span>{{ dayParts(it.date2027).week }}</span>
            </p>
            <div>
              <p class="plan">{{ it.plan }}</p>
              <p v-if="it.past" class="sub">2021 的這天：{{ it.past }}</p>
            </div>
            <button class="quiet icon" :aria-label="`刪除「${it.plan}」`" title="刪除" @click="removeItem(it.id)"><Icon name="trash" /></button>
          </li>
        </ul>
        <div class="actions">
          <button class="btn" @click="exportIcs"><Icon name="download" />匯出行事曆（.ics）</button>
          <p class="sub">可匯入 Google 日曆、iPhone 行事曆、Outlook，當天早上 9 點提醒。</p>
        </div>
      </template>
    </section>

    <section v-if="sorted.length" class="tint">
      <div class="wrap band share">
        <div>
          <h2>產生分享卡</h2>
          <p class="sub">把你的新機會做成一張直式圖片，適合 IG 和 Threads。</p>
          <label>
            卡片上的名字（可不填）
            <input type="text" v-model="cardName" maxlength="12" placeholder="例如：小明" />
          </label>
          <button class="btn" @click="makeCard"><Icon name="image" />產生圖片</button>
        </div>
        <canvas ref="canvasRef" hidden></canvas>
        <div v-if="cardUrl" class="card-out">
          <img :src="cardUrl" width="1080" height="1350" alt="我的 2027 新機會分享卡" />
          <div class="actions">
            <button class="btn" @click="shareCard"><Icon name="share" />分享</button>
            <button class="btn line" @click="downloadCard"><Icon name="download" />下載 PNG</button>
          </div>
        </div>
        <p v-else class="card-slot">按「產生圖片」，卡片會出現在這裡</p>
      </div>
    </section>

    <section class="wrap band">
      <div class="head">
        <h2>2021 台灣大事時間軸</h2>
        <p class="sub">選一天，日期會帶進上面的表單。每則都附來源。</p>
      </div>
      <div v-for="g in eventMonths" :key="g.m" class="tl-month">
        <h3><b>{{ g.m }}</b> 月</h3>
        <ol>
          <li v-for="e in g.events" :key="e.date + e.title">
            <p class="tl-day" :class="{ sun: e.day.sunday }"><b>{{ e.day.d }}</b><span>{{ e.day.week }}</span></p>
            <div>
              <h4>{{ e.title }}</h4>
              <p>{{ e.text }}</p>
              <p class="sub">2027 的這天也是{{ e.day.week }}・來源：<a :href="e.url" target="_blank" rel="noopener">{{ e.source }}</a></p>
            </div>
            <button class="btn line" :aria-label="`選 ${e.day.m} 月 ${e.day.d} 日，帶進表單`" @click="pickEvent(e)">選這天</button>
          </li>
        </ol>
      </div>
    </section>
  </main>

  <footer>
    <p class="wrap"><Icon name="lock" /><span>你寫的內容只存在這台裝置的瀏覽器（localStorage），不會傳到任何伺服器。</span></p>
  </footer>
</template>
