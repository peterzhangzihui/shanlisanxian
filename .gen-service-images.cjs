/* 临时脚本：生成服务项目示例图（渐变 + 简约图形）。生成后可删除。 */
const fs = require('fs')
const zlib = require('zlib')
const path = require('path')

const W = 600, H = 380
const OUT = path.join(__dirname, 'images', 'services')
fs.mkdirSync(OUT, { recursive: true })

function crc32(buf) {
  let c = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
  }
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
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4)
  ihdr[8] = 8; ihdr[9] = 6
  const raw = Buffer.alloc((W * 4 + 1) * H)
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0
    data.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4)
  }
  fs.writeFileSync(path.join(OUT, file), Buffer.concat([
    sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]))
}

function lerp(a, b, t) { return Math.round(a + (b - a) * t) }
function makeImage(top, bottom, motif) {
  const data = Buffer.alloc(W * H * 4, 0)
  const set = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return
    const i = (y * W + x) * 4
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a
  }
  // 竖向渐变背景
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1)
    const r = lerp(top[0], bottom[0], t), g = lerp(top[1], bottom[1], t), b = lerp(top[2], bottom[2], t)
    for (let x = 0; x < W; x++) set(x, y, r, g, b)
  }
  // 装饰圆
  const circ = (cx, cy, rr, col, a) => {
    for (let y = cy - rr; y <= cy + rr; y++)
      for (let x = cx - rr; x <= cx + rr; x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= rr * rr) set(x, y, col[0], col[1], col[2], a)
  }
  const disc = (cx, cy, rr, col, a) => circ(cx, cy, rr, col, a)
  circ(470, 90, 60, [255, 255, 255], 26)
  circ(470, 90, 42, [255, 255, 255], 30)
  // 远山剪影
  const hill = (baseY, amp, col, a) => {
    for (let x = 0; x < W; x++) {
      const y = baseY - Math.abs(Math.sin(x / 130 + amp)) * 70 - Math.sin(x / 47) * 10
      for (let yy = Math.floor(y); yy < H; yy++) set(x, yy, col[0], col[1], col[2], a)
    }
  }
  hill(300, 0.4, [255, 255, 255], 26)
  hill(340, 1.7, [255, 255, 255], 30)
  // 主体图形：菌菇 / 山珍篮 / 药材叶 / 礼盒
  if (motif === 'mushroom') {
    disc(210, 210, 66, [255, 255, 255], 235)
    disc(210, 200, 46, [47, 107, 79], 255)
    // 菌盖斑点
    disc(190, 190, 8, [255, 255, 255], 220)
    disc(224, 186, 6, [255, 255, 255], 220)
    disc(210, 210, 5, [255, 255, 255], 220)
    // 菌柄
    for (let y = 198; y < 250; y++) for (let x = 194; x < 226; x++) if ((x - 210) ** 2 < 16 ** 2) set(x, y, 245, 240, 228, 255)
  } else if (motif === 'basket') {
    disc(210, 200, 70, [255, 255, 255], 235)
    disc(210, 200, 52, [217, 160, 91], 255)
    disc(210, 188, 30, [47, 107, 79], 255)
    disc(196, 198, 12, [139, 168, 136], 255)
    disc(224, 196, 12, [139, 168, 136], 255)
    disc(210, 210, 10, [245, 240, 228], 255)
  } else if (motif === 'leaf') {
    disc(210, 205, 70, [255, 255, 255], 235)
    disc(210, 205, 52, [47, 107, 79], 255)
    for (let y = 168; y < 244; y++) for (let x = 178; x < 242; x++) {
      const nx = (x - 210) / 30, ny = (y - 206) / 40
      if (nx * nx + ny * ny <= 1) set(x, y, 139, 168, 136, 255)
    }
    for (let y = 205; y < 250; y++) set(210, y, 245, 240, 228, 255)
  } else if (motif === 'box') {
    disc(210, 205, 70, [255, 255, 255], 235)
    for (let y = 170; y < 245; y++) for (let x = 165; x < 255; x++) set(x, y, 217, 160, 91, 255)
    for (let x = 165; x < 255; x++) { set(x, 205, 47, 107, 79, 255); set(x, 206, 47, 107, 79, 255) }
    for (let y = 170; y < 245; y++) { set(210, y, 47, 107, 79, 255); set(211, y, 47, 107, 79, 255) }
  }
  return data
}

const items = [
  ['mushroom.png', [74, 128, 96], [36, 82, 60], 'mushroom'],
  ['basket.png', [224, 168, 92], [176, 112, 52], 'basket'],
  ['leaf.png', [126, 166, 128], [58, 110, 74], 'leaf'],
  ['box.png', [210, 150, 92], [150, 92, 48], 'box']
]
items.forEach(([f, t, b, m]) => writePNG(f, makeImage(t, b, m)))
console.log('Generated', items.length, 'service images in', OUT)
