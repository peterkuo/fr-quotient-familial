// Project-specific geometric icon for Quotient Familial (balanced share bars).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundRect(x, y, rx, ry, rw, rh, r) {
  const cx = Math.max(rx + r, Math.min(x, rx + rw - r));
  const cy = Math.max(ry + r, Math.min(y, ry + rh - r));
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x345747;
  const ink = 0xf5f3ec;
  const soft = 0xa8c0b4;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      let color = bg;
      // Top wide numerator bar (household income)
      if (inRoundRect(u, v, 0.22, 0.26, 0.56, 0.095, 0.04)) color = ink;
      // Middle thin fraction divider bar
      else if (inRoundRect(u, v, 0.22, 0.455, 0.56, 0.045, 0.02)) color = soft;
      // Bottom stepped share blocks (2.5 parts representation)
      else if (inRoundRect(u, v, 0.22, 0.58, 0.20, 0.14, 0.035)) color = ink;
      else if (inRoundRect(u, v, 0.46, 0.58, 0.20, 0.14, 0.035)) color = ink;
      else if (inRoundRect(u, v, 0.70, 0.58, 0.08, 0.14, 0.03)) color = soft;

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
