import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendarsMatch, to2027, formatZh } from '../src/lib/dates.js'
import { buildIcs } from '../src/lib/ics.js'
import { events2021 } from '../src/data/events2021.js'

test('2021 與 2027 每一天星期相同', () => {
  assert.equal(calendarsMatch(2021, 2027), true)
  assert.equal(calendarsMatch(2021, 2026), false)
})

test('日期對應', () => {
  assert.equal(to2027('2021-05-19'), '2027-05-19')
  assert.equal(formatZh('2021-05-19'), '2021/5/19（三）')
  assert.equal(formatZh('2027-05-19'), '2027/5/19（三）')
  assert.equal(formatZh('2027-01-01'), '2027/1/1（五）')
})

test('ics 格式', () => {
  const ics = buildIcs([{ id: 'a1', date2021: '2021-12-31', date2027: '2027-12-31', past: '跨年, 被取消', plan: '去看 101 煙火;和朋友' }], { now: new Date('2026-12-30T00:00:00Z') })
  assert.match(ics, /DTSTART;VALUE=DATE:20271231/)
  assert.match(ics, /DTEND;VALUE=DATE:20280101/)
  assert.ok(ics.includes('SUMMARY:新機會：去看 101 煙火\\;和朋友'))
  assert.ok(ics.includes('\r\n'))
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line)
})

test('2021 大事：每個月至少一則、依日期排序、都有來源', () => {
  assert.equal(new Set(events2021.map((e) => e.date.slice(0, 7))).size, 12)
  assert.deepEqual(events2021.map((e) => e.date), events2021.map((e) => e.date).sort())
  for (const e of events2021) assert.ok(e.date.startsWith('2021-') && e.title && e.text && e.source && e.url.startsWith('https://'), e.title)
})
