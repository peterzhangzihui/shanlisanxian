/* 临时脚本：生成 tabBar PNG 图标（线性风格，统一描边）。生成后可删除。 */
const fs = require('fs')
const zlib = require('zlib')
const path = require('path')

const SIZE = 81
const OUT = path.join(__dirname, 'images', 'tabbar')
fs.mkdirSync(OUT, { recursive: true })

// 简易 RGBA 画布
function canvas() {
  const data = Buffer.alloc(SIZE * SIZE * 4, 0)
  return {
    data,
    // 绘制带抗锯齿的线段
    line(x1, y1, x2, y2, color, w = 5) {
      const r = w / 2
      const minX = Math.floor(Math.min(x1, x2) - r - 1)
      const maxX = Math.ceil(Math.max(x1, x2) + r + 1)
      const minY = Math.floor(Math.min(y1, y2) - r - 1)
      const maxY = Math.ceil(Math.max(y1, y2) + r + 1)
      const dx = x2 - x1, dy = y2 - y1
      const len2 = dx * dx + dy * dy || 1
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          let t = ((x - x1) * dx + (y - y1) * dy) / len2
          t = t < 0 ? 0 : t > 1 ? 1 : t
          const px = x1 + t * dx, py = y1 + t * dy
          const d = Math.hypot(x - px, y - py)
          const a = Math.max(0, Math.min(1, r + 0.5 - d))
          if (a <= 0) continue
          blend(this.data, x, y, color, a)
        }
      }
    },
    rect(x, y, w, h, color, lw = 5) {
      this.line(x, y, x + w, y, color, lw)
      this.line(x + w, y, x + w, y + h, color, lw)
      this.line(x + w, y + h, x, y + h, color, lw)
      this.line(x, y + h, x, y, color, lw)
    },
    circle(cx, cy, radius, color, lw = 5) {
      const seg = 48
      for (let i = 0; i < seg; i++) {
        const a1 = (i / seg) * Math.PI * 2
        const a2 = ((i + 1) / seg) * Math.PI * 2
        this.line(cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius,
                  cx + Math.cos(a2) * radius, cy + Math.sin(a2) * radius, color, lw)
      }
    },
    dot(cx, cy, radius, color) {
      for (let y = Math.floor(cy - radius - 1); y <= Math.ceil(cy + radius + 1); y++) {
        for (let x = Math.floor(cx - radius - 1); x <= Math.ceil(cx + radius + 1); x++) {
          const d = Math.hypot(x - cx, y - cy)
          const a = Math.max(0, Math.min(1, radius + 0.5 - d))
          if (a > 0) blend(this.data, x, y, color, a)
        }
      }
    },
    // 圆弧（startAngle/endAngle 单位弧度，沿顺时针从 start 到 end）
    arc(cx, cy, radius, startAngle, endAngle, color, lw = 5) {
      const seg = 32
      const delta = endAngle - startAngle
      for (let i = 0; i < seg; i++) {
        const a1 = startAngle + (delta * i) / seg
        const a2 = startAngle + (delta * (i + 1)) / seg
        this.line(cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius,
                  cx + Math.cos(a2) * radius, cy + Math.sin(a2) * radius, color, lw)
      }
    }
  }
}

function blend(data, x, y, color, a) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  const oldA = data[i + 3] / 255
  const newA = a
  const outA = newA + oldA * (1 - newA)
  if (outA <= 0) return
  for (let c = 0; c < 3; c++) {
    data[i + c] = Math.round((color[c] * newA + data[i + c] * oldA * (1 - newA)) / outA)
  }
  data[i + 3] = Math.round(outA * 255)
}

// CRC32
const crcTable = (() => {
  const t = []
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf) {
  let c = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0)
  const t = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0)
  return Buffer.concat([len, t, data, crc])
}
function writePNG(file, data) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE)
  for (let y = 0; y < SIZE; y++) {
    raw[y * (SIZE * 4 + 1)] = 0
    data.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })
  const png = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
  fs.writeFileSync(path.join(OUT, file), png)
}

// 图标绘制函数：中心、颜色
const COLORS = { normal: [138, 138, 138], active: [47, 107, 79] }
function drawIcon(name, c) {
  const cv = canvas()
  const M = 14 // 边距
  const S = SIZE - M * 2
  if (name === 'home') {
    // 房子：屋顶 + 墙体 + 门
    cv.line(M, M + S * 0.42, SIZE / 2, M + S * 0.12, c, 5)
    cv.line(SIZE / 2, M + S * 0.12, SIZE - M, M + S * 0.42, c, 5)
    cv.rect(M + S * 0.12, M + S * 0.42, S * 0.76, S * 0.46, c, 5)
    cv.rect(SIZE / 2 - S * 0.12, M + S * 0.62, S * 0.24, S * 0.26, c, 5)
  } else if (name === 'service') {
    // 服务：四格方块
    const g = S * 0.41, pad = M + S * 0.08
    cv.rect(pad, pad, g, g, c, 5)
    cv.rect(pad + g + S * 0.14, pad, g, g, c, 5)
    cv.rect(pad, pad + g + S * 0.14, g, g, c, 5)
    cv.rect(pad + g + S * 0.14, pad + g + S * 0.14, g, g, c, 5)
  } else if (name === 'booking') {
    // 日历
    cv.rect(M + S * 0.06, M + S * 0.16, S * 0.88, S * 0.74, c, 5)
    cv.line(M + S * 0.06, M + S * 0.38, SIZE - M - S * 0.06, M + S * 0.38, c, 5)
    cv.line(M + S * 0.30, M + S * 0.06, M + S * 0.30, M + S * 0.24, c, 5)
    cv.line(SIZE - M - S * 0.30, M + S * 0.06, SIZE - M - S * 0.30, M + S * 0.24, c, 5)
    cv.dot(M + S * 0.30, M + S * 0.60, 2.5, c)
    cv.dot(SIZE / 2, M + S * 0.60, 2.5, c)
    cv.dot(SIZE - M - S * 0.30, M + S * 0.60, 2.5, c)
  } else if (name === 'records') {
    // 记录：清单
    cv.rect(M + S * 0.10, M + S * 0.10, S * 0.80, S * 0.80, c, 5)
    cv.line(M + S * 0.26, M + S * 0.34, M + S * 0.34, M + S * 0.42, c, 5)
    cv.line(M + S * 0.34, M + S * 0.42, M + S * 0.52, M + S * 0.24, c, 5)
    cv.line(M + S * 0.60, M + S * 0.36, SIZE - M - S * 0.18, M + S * 0.36, c, 5)
    cv.line(M + S * 0.26, M + S * 0.66, M + S * 0.34, M + S * 0.74, c, 5)
    cv.line(M + S * 0.34, M + S * 0.74, M + S * 0.52, M + S * 0.56, c, 5)
    cv.line(M + S * 0.60, M + S * 0.68, SIZE - M - S * 0.18, M + S * 0.68, c, 5)
  } else if (name === 'profile') {
    // 我的：人像
    cv.circle(SIZE / 2, M + S * 0.30, S * 0.18, c, 5)
    cv.line(M + S * 0.10, SIZE - M - S * 0.02, M + S * 0.18, M + S * 0.68, c, 5)
    cv.line(M + S * 0.18, M + S * 0.68, SIZE - M - S * 0.18, M + S * 0.68, c, 5)
    cv.line(SIZE - M - S * 0.18, M + S * 0.68, SIZE - M - S * 0.10, SIZE - M - S * 0.02, c, 5)
    cv.rect(M + S * 0.10, M + S * 0.68, S * 0.80, S * 0.24, c, 5)
  } else if (name === 'menu') {
    // 点餐：碗
    cv.arc(M + S * 0.14, M + S * 0.34, S * 0.36, Math.PI, 0, c, 5)
    cv.arc(SIZE - M - S * 0.14, M + S * 0.34, S * 0.36, Math.PI, 0, c, 5)
    cv.line(M + S * 0.14, M + S * 0.34, M + S * 0.14, M + S * 0.72, c, 5)
    cv.line(SIZE - M - S * 0.14, M + S * 0.34, SIZE - M - S * 0.14, M + S * 0.72, c, 5)
    cv.arc(SIZE / 2, M + S * 0.72, S * 0.22, Math.PI, 0, c, 5)
    cv.line(M + S * 0.28, M + S * 0.12, M + S * 0.28, M + S * 0.24, c, 4)
    cv.line(SIZE - M - S * 0.28, M + S * 0.12, SIZE - M - S * 0.28, M + S * 0.24, c, 4)
  } else if (name === 'group') {
    // 团购：礼盒
    cv.rect(M + S * 0.12, M + S * 0.30, S * 0.76, S * 0.56, c, 5)
    cv.line(M + S * 0.12, M + S * 0.48, SIZE - M - S * 0.12, M + S * 0.48, c, 5)
    cv.line(M + S * 0.42, M + S * 0.48, M + S * 0.42, M + S * 0.86, c, 5)
    cv.line(M + S * 0.58, M + S * 0.48, M + S * 0.58, M + S * 0.86, c, 5)
    cv.arc(SIZE / 2, M + S * 0.30, S * 0.20, Math.PI, 0, c, 5)
    cv.line(M + S * 0.30, M + S * 0.30, M + S * 0.30, M + S * 0.16, c, 5)
    cv.line(SIZE - M - S * 0.30, M + S * 0.30, SIZE - M - S * 0.30, M + S * 0.16, c, 5)
  }
  return cv.data
}

const icons = ['home', 'menu', 'booking', 'group', 'profile', 'service', 'records']
icons.forEach(name => {
  writePNG(`${name}.png`, drawIcon(name, COLORS.normal))
  writePNG(`${name}-active.png`, drawIcon(name, COLORS.active))
})
console.log('Generated', icons.length * 2, 'icons in', OUT)
