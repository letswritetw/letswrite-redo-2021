import { ref } from 'vue'

// 深亮色：預設跟著系統；手動切換後記住選擇，切回和系統相同時就恢復跟著系統
const KEY = 'redo-2021:theme'
const COLORS = { light: '#f8eeec', dark: '#1e1617' }
const system = matchMedia('(prefers-color-scheme: dark)')
const systemTheme = () => (system.matches ? 'dark' : 'light')

export const theme = ref(systemTheme())

function apply(choice) {
  theme.value = choice || systemTheme()
  if (choice) document.documentElement.dataset.theme = choice
  else delete document.documentElement.dataset.theme
  // 瀏覽器網址列的顏色一起換
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = COLORS[theme.value]
}

function saved() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'dark' || v === 'light' ? v : ''
  } catch {
    return ''
  }
}

export function toggleTheme() {
  const next = theme.value === 'dark' ? 'light' : 'dark'
  const choice = next === systemTheme() ? '' : next
  try {
    if (choice) localStorage.setItem(KEY, choice)
    else localStorage.removeItem(KEY)
  } catch {}
  apply(choice)
}

apply(saved())
system.addEventListener('change', () => apply(saved()))
