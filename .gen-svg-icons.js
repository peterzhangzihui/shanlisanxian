/* 临时脚本：生成线性风格 SVG 图标（四种颜色变体）。生成后可删除。 */
const fs = require('fs')
const path = require('path')
const OUT = path.join(__dirname, 'images', 'icons')
fs.mkdirSync(OUT, { recursive: true })

// 每个图标为一段 svg 内部内容（stroke 由外层统一设置）
const ICONS = {
  leaf: '<path d="M4 20C4 10 12 4 20 4c0 10-6 16-16 16Z"/><path d="M4 20c4-6 9-10 14-13"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3Z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  basket: '<path d="M3 10h18l-2 10H5L3 10Z"/><path d="M8 10l4-6 4 6"/><path d="M9 14v3M15 14v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="5" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="18" r="1"/>',
  location: '<path d="M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  phone: '<path d="M6 3h3l1.5 5-2 1.5a12 12 0 0 0 6 6L16 13.5l5 1.5v3a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2Z"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  'arrow-down': '<path d="M12 5v14M6 13l6 6 6-6"/>',
  check: '<path d="M5 13l5 5L19 6"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l2-3h4l2 3"/><circle cx="12" cy="13" r="3.5"/>',
  edit: '<path d="M4 20v-4L16 4l4 4L8 20H4Z"/><path d="M14 6l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="0.8" fill="currentColor" stroke="none"/>',
  star: '<path d="M12 3l3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1 3-6Z"/>',
  package: '<path d="M12 2l9 5v10l-9 5-9-5V7l9-5Z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  sparkles: '<path d="M12 3l1.6 5 5 1.6-5 1.6L12 16l-1.6-4.8-5-1.6 5-1.6L12 3Z"/><path d="M18 15l0.8 2 2 0.8-2 0.8L18 21l-0.8-2.4-2-0.8 2-0.8L18 15Z"/>',
  chef: '<path d="M7 13a4 4 0 1 1 1.5-7.5A4 4 0 0 1 16 6a4 4 0 1 1 1 7v3H7v-3Z"/><rect x="7" y="16" width="10" height="4" rx="1"/>',
  ticket: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7Z"/><path d="M12 8v2M12 14v2"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v5h-5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 14h2"/>'
}

const COLORS = { green: '#2F6B4F', muted: '#9A9A9A', white: '#FFFFFF', dark: '#2B2B2B' }
let count = 0
Object.keys(ICONS).forEach(name => {
  Object.keys(COLORS).forEach(cname => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${COLORS[cname]}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`
    fs.writeFileSync(path.join(OUT, `${name}-${cname}.svg`), svg)
    count++
  })
})
console.log('Generated', count, 'svg icons in', OUT)
