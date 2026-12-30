<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import Icon from './Icon.vue'
import { events2021 } from './data/events2021.js'
import { to2027, formatZh, calendarsMatch, monthGrid, parseYmd, weekdayOf, WEEKDAYS } from './lib/dates.js'
import { buildIcs } from './lib/ics.js'
import { theme, toggleTheme } from './lib/theme.js'
import { drawShareCard } from './lib/shareCard.js'

const STORAGE_KEY = 'redo-2021:items'
const SITE_URL = 'letswritetw.github.io/letswrite-redo-2021'

// 分享網站：只用一般連結，不載入任何社群的程式碼
const HOME_URL = 'https://www.letswrite.tw/'
const YEAR = new Date().getFullYear()
const PAGE_URL = `https://${SITE_URL}/`
const SHARE_TEXT = '2027 的月曆和 2021 一模一樣，把 2021 沒做到的事排進 2027 同一天。'
const enc = encodeURIComponent
const socials = [
  { icon: 'line', name: 'LINE', href: `https://social-plugins.line.me/lineit/share?url=${enc(PAGE_URL)}` },
  { icon: 'facebook', name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(PAGE_URL)}` },
  { icon: 'threads', name: 'Threads', href: `https://www.threads.com/intent/post?text=${enc(SHARE_TEXT)}&url=${enc(PAGE_URL)}` },
]

const copied = ref(false)
let copiedTimer
async function copyLink() {
  try {
    await navigator.clipboard.writeText(PAGE_URL)
  } catch {
    window.prompt('複製這個網址', PAGE_URL)
    return
  }
  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => (copied.value = false), 2500)
}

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

// 日曆頁有兩種內容：輪播 2021 大事（events），或跟著表單的日期走（form）
const SECONDS_PER_PAGE = 6
const view = ref('events')
const playing = ref(!matchMedia('(prefers-reduced-motion: reduce)').matches)
const eventIndex = ref(Math.max(0, events2021.findIndex((e) => e.date === form.value.date2021)))
const hovering = ref(false)
const linkFocused = ref(false)
const announce = ref(false) // 手動翻頁才讓螢幕閱讀器唸出內容

const shownEvents = computed(() =>
  view.value === 'events' ? [events2021[eventIndex.value]] : events2021.filter((e) => e.date === form.value.date2021),
)
const shownDate = computed(() => (view.value === 'events' ? shownEvents.value[0].date : form.value.date2021))
const picked = computed(() => (/^2021-/.test(shownDate.value) ? dayParts(shownDate.value) : null))
const solemn = computed(() => shownEvents.value.some((e) => e.solemn))
// key 一變就撕掉一頁；同一天有兩則大事時，第二則也算新的一頁
const pageKey = computed(() => {
  if (!picked.value) return 'blank'
  const nth = view.value === 'events' ? eventIndex.value - events2021.findIndex((e) => e.date === shownDate.value) : 0
  return `${shownDate.value}-${nth}`
})
// 固定 6 週，換月份時日曆高度不變
const grid = computed(() => {
  if (!picked.value) return []
  const cells = monthGrid(2027, picked.value.m)
  return [...cells, ...Array(42 - cells.length).fill(null)]
})

function nextEvent() {
  eventIndex.value = (eventIndex.value + 1) % events2021.length
}
// 手動翻頁：不改變播放或暫停的狀態，只重新計時
function skipToNext() {
  waited = 0
  announce.value = true
  view.value = 'events'
  nextEvent()
}
function togglePlay() {
  playing.value = !playing.value
  if (!playing.value) return
  view.value = 'events'
  nextEvent()
}
function followForm() {
  playing.value = false
  view.value = 'form'
  linkFocused.value = false
}

let waited = 0
let timer
onMounted(() => {
  timer = setInterval(() => {
    // 滑鼠停在日曆上、正在看來源連結、分頁在背景時都先不翻
    if (!playing.value || hovering.value || linkFocused.value || document.hidden) return (waited = 0)
    waited += 0.5
    if (waited < SECONDS_PER_PAGE) return
    waited = 0
    announce.value = false
    nextEvent()
  }, 500)
})
onUnmounted(() => clearInterval(timer))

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
  followForm()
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
        <div class="topbar">
          <a class="brand" :href="HOME_URL" target="_blank" rel="noopener" aria-label="Let's Write 網站 letswrite.tw">
            <img src="/letswrite-logo.svg" width="44" height="44" alt="" /><span>letswrite.tw</span>
          </a>
          <div class="tools" role="group" aria-label="分享與顯示設定">
            <a v-for="s in socials" :key="s.icon" class="tool" :href="s.href" target="_blank" rel="noopener" :aria-label="`分享到 ${s.name}`" :title="`分享到 ${s.name}`"><Icon :name="s.icon" /></a>
            <button type="button" class="tool" aria-label="複製網址" title="複製網址" @click="copyLink"><Icon :name="copied ? 'check' : 'link'" /></button>
            <button type="button" class="tool theme" :aria-label="theme === 'dark' ? '切換成亮色模式' : '切換成深色模式'" :title="theme === 'dark' ? '切換成亮色模式' : '切換成深色模式'" @click="toggleTheme"><Icon :name="theme === 'dark' ? 'sun' : 'moon'" /></button>
            <span class="copied" role="status">{{ copied ? '已複製網址' : '' }}</span>
          </div>
        </div>
        <p class="site">2021 重來計畫</p>
        <h1>2027 的月曆，<br />和 2021 一模一樣。</h1>
        <p class="lead">2021 被疫情卡住的那些事，2027 可以在同一天、同一個星期幾，重新來過。</p>
      </div>

      <!-- 日撕日曆：2021 那頁撕掉，底下是 2027 的同一天 -->
      <div ref="padRef" class="pad" :class="{ solemn }">
        <div class="bind" aria-hidden="true"><i></i><i></i></div>
        <div class="torn">
          <p class="old">
            <b>2021</b>
            <span v-if="picked">{{ picked.m }} 月 {{ picked.d }} 日　{{ picked.week }}</span>
            <span v-else>選一天</span>
          </p>
          <div class="controls">
            <button type="button" class="play" :aria-label="playing ? '暫停輪播 2021 大事' : '輪播 2021 大事'" :title="playing ? '暫停輪播' : '輪播 2021 大事'" @click="togglePlay">
              <Icon :name="playing ? 'pause' : 'play'" />
            </button>
            <button type="button" class="play next" aria-label="下一個 2021 大事" title="下一個" @click="skipToNext">
              <span>下一個</span><Icon name="next" />
            </button>
          </div>
        </div>
        <div
          class="stack"
          :aria-live="playing && !announce ? 'off' : 'polite'"
          @pointerenter="hovering = $event.pointerType === 'mouse'"
          @pointerleave="hovering = false"
          @focusin="linkFocused = true"
          @focusout="linkFocused = false"
        >
          <Transition name="tear">
            <div :key="pageKey" class="sheet" :class="{ solemn }">
              <div class="today">
                <!-- 不寫年份：紙上有 2021 大事，標 2027 會被誤會成那年發生的事 -->
                <p class="ym"><template v-if="picked"><b>{{ picked.m }}</b>月</template></p>
                <p v-if="picked" class="num">{{ picked.d }}</p>
                <p v-else class="num blank">選一天</p>
                <p v-if="picked" class="week">{{ picked.week }}</p>
              </div>
              <div class="month" aria-hidden="true">
                <template v-if="picked">
                  <span v-for="(w, i) in WEEKDAYS" :key="w" class="wk" :class="{ sun: i === 0 }">{{ w }}</span>
                  <span v-for="(c, i) in grid" :key="i" :class="{ sun: i % 7 === 0, sel: c === picked.d }">{{ c || '' }}</span>
                </template>
              </div>
              <div class="story">
                <!-- 看不見的占位：以最長的一則撐高，輪播時版面不會跳動 -->
                <div v-for="e in events2021" :key="e.title" class="sizer" aria-hidden="true">
                  <p class="story-title">{{ e.title }}</p>
                  <p>{{ e.text }}</p>
                  <p>來源：{{ e.source }}</p>
                </div>
                <div>
                  <template v-for="e in shownEvents" :key="e.title">
                    <p class="story-title"><span class="sr">2021 的這天：</span>{{ e.title }}</p>
                    <p v-if="shownEvents.length === 1">{{ e.text }}</p>
                    <p>來源：<a :href="e.url" target="_blank" rel="noopener">{{ e.source }}</a></p>
                  </template>
                  <p v-if="picked && !shownEvents.length">時間軸沒有收錄這天的 2021 大事。</p>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <form ref="formRef" class="write" @focusin="followForm" @submit.prevent="addItem">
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
        <button type="submit" class="btn"><Icon name="plus" />加入我的新機會</button>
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
    <div class="wrap">
      <p><Icon name="lock" /><span>你寫的內容只存在這台裝置的瀏覽器（localStorage），不會傳到任何伺服器。</span></p>
      <p>© {{ YEAR }} <a :href="HOME_URL" target="_blank" rel="noopener">Let's Write</a></p>
    </div>
  </footer>
</template>
