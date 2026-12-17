'use strict';

/**
 * يولّد أيقونات التطبيق (PNG) من نفس شكل الشعار، بدون أي مكتبات خارجية.
 * التشغيل: node scripts/generate-icons.js
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

/* ------------------------------ أدوات PNG ------------------------------ */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeData));
  return Buffer.concat([length, typeData, crc]);
}

function encodePng(width, height, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // عمق البت
  header[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------ الرسم ------------------------------ */

const SS = 3; // supersampling لنعومة الحواف

function roundedRect(x, y, w, h, r) {
  return (px, py) => {
    const cx = Math.max(x + r, Math.min(px, x + w - r));
    const cy = Math.max(y + r, Math.min(py, y + h - r));
    const dx = px - cx;
    const dy = py - cy;
    if (dx * dx + dy * dy > r * r) return false;
    return px >= x && px <= x + w && py >= y && py <= y + h;
  };
}

function circle(cx, cy, r) {
  return (px, py) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

function triangle(ax, ay, bx, by, cx, cy) {
  const sign = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
  return (px, py) => {
    const d1 = sign(px, py, ax, ay, bx, by);
    const d2 = sign(px, py, bx, by, cx, cy);
    const d3 = sign(px, py, cx, cy, ax, ay);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  };
}

const COLORS = {
  cream: [251, 245, 235, 255],
  green: [14, 92, 74, 255],
  coral: [240, 104, 74, 255],
  white: [255, 253, 248, 255],
};

function drawIcon(size) {
  // كل الأشكال بنسبة من مقاس الأيقونة
  const u = size / 48;
  const shapes = [
    [roundedRect(0, 0, 48 * u, 48 * u, 10 * u), COLORS.cream],
    [roundedRect(5 * u, 8 * u, 24 * u, 18 * u, 8 * u), COLORS.green],
    [triangle(11 * u, 25 * u, 10 * u, 31 * u, 17 * u, 25 * u), COLORS.green],
    [roundedRect(19 * u, 19 * u, 24 * u, 17 * u, 7 * u), COLORS.coral],
    [triangle(35 * u, 35 * u, 37 * u, 40 * u, 30 * u, 35 * u), COLORS.coral],
    [circle(25 * u, 27.5 * u, 1.6 * u), COLORS.white],
    [circle(31 * u, 27.5 * u, 1.6 * u), COLORS.white],
    [circle(37 * u, 27.5 * u, 1.6 * u), COLORS.white],
  ];

  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          let color = null;
          for (const [test, c] of shapes) {
            if (test(px, py)) color = c;
          }
          if (color) {
            r += color[0] * color[3];
            g += color[1] * color[3];
            b += color[2] * color[3];
            a += color[3];
          }
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      if (a > 0) {
        rgba[i] = Math.round(r / a);
        rgba[i + 1] = Math.round(g / a);
        rgba[i + 2] = Math.round(b / a);
        rgba[i + 3] = Math.round(a / n);
      }
    }
  }
  return encodePng(size, size, rgba);
}

const outDir = path.join(__dirname, '..', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });
for (const size of [192, 512]) {
  const file = path.join(outDir, `icon-${size}.png`);
  fs.writeFileSync(file, drawIcon(size));
  console.log('wrote', file);
}
