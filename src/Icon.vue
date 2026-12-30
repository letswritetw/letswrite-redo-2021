<script setup>
// 全站圖示集中在這裡，一律 SVG 線條圖示、24 格線、跟著文字顏色走
defineProps({ name: { type: String, required: true } })
const paths = {
  check: 'M4.5 12.5l5 5L19.5 7',
  plus: 'M12 5v14M5 12h14',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8.5 3v5M15.5 3v5',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  share: 'M12 15V4M7.5 8L12 3.5 16.5 8M6 12H5v8.5h14V12h-1',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9h.01',
  trash: 'M5 7h14M9.5 7V4h5v3M7 7l1 13h8l1-13',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5.5v13l10.5-6.5z',
  next: 'M9 5l7 7-7 7',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
}
</script>

<template>
  <svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path :d="paths[name]" /></svg>
</template>
