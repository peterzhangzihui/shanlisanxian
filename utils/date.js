/**
 * 日期与时段工具
 */
const WEEK = ['日', '一', '二', '三', '四', '五', '六']

function pad(n) { return n < 10 ? '0' + n : '' + n }

// 返回 Date 的 YYYY-MM-DD
function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 解析 YYYY-MM-DD 为 Date（本地零点）
function parse(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// 生成从今天起 advanceDays 天内可选日期（排除休息日）
function availableDays(advanceDays, closeWeekdays) {
  advanceDays = advanceDays || 7
  closeWeekdays = closeWeekdays || []
  const list = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = 0; i < advanceDays; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    const wd = d.getDay()
    if (closeWeekdays.indexOf(wd) !== -1) continue
    list.push({
      date: fmt(d),
      day: d.getDate(),
      month: d.getMonth() + 1,
      week: i === 0 ? '今天' : i === 1 ? '明天' : '周' + WEEK[wd],
      weekday: wd
    })
  }
  return list
}

// 判断某日期是否为今天且某时段已过
function isPast(dateStr, timeStr) {
  const slot = parse(dateStr)
  const [h, m] = timeSlotToHourMin(timeStr)
  slot.setHours(h, m, 0, 0)
  return slot.getTime() < Date.now()
}

function timeSlotToTime(str) {
  const [h, m] = str.split(':').map(Number)
  return h * 60 + m
}

function timeSlotToHourMin(str) {
  const [h, m] = str.split(':').map(Number)
  return [h, m]
}

module.exports = { fmt, parse, availableDays, isPast, WEEK }
