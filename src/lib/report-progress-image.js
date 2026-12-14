import { deflateSync } from "node:zlib";

const glyphs = {
  0: [[[3, 0], [1, 0], [0, 2], [0, 7], [1, 9], [3, 9], [5, 9], [6, 7], [6, 2], [5, 0], [3, 0]]],
  1: [[[1, 2], [3, 0], [3, 9]], [[1, 9], [5, 9]]],
  2: [[[0, 2], [1, 0], [5, 0], [6, 2], [6, 3], [0, 9], [6, 9]]],
  3: [[[0, 1], [2, 0], [5, 0], [6, 2], [5, 4.5], [3, 4.5]], [[5, 4.5], [6, 6], [6, 8], [5, 9], [1, 9], [0, 8]]],
  4: [[[4.5, 0], [0, 6], [6, 6]], [[4.5, 0], [4.5, 9]]],
  5: [[[6, 0], [0.5, 0], [0.5, 4], [4.5, 4], [6, 5.5], [6, 7.5], [4.5, 9], [1, 9], [0, 8]]],
  6: [[[5.5, 0.5], [3.5, 0], [1, 1.5], [0, 4], [0, 7.5], [1.5, 9], [4.5, 9], [6, 7.5], [6, 5.5], [4.5, 4], [1.5, 4], [0, 5.5]]],
  7: [[[0, 0], [6, 0], [2, 9]]],
  8: [[[3, 4.3], [1, 4], [0.5, 2.7], [0.5, 1.3], [2, 0], [4, 0], [5.5, 1.3], [5.5, 2.7], [5, 4], [3, 4.3], [1, 5], [0, 6.4], [0.5, 8], [2, 9], [4, 9], [5.5, 8], [6, 6.4], [5, 5], [3, 4.3]]],
  9: [[[0.5, 8.5], [2.5, 9], [5, 7.5], [6, 5], [6, 1.5], [4.5, 0], [1.5, 0], [0, 1.5], [0, 3.5], [1.5, 5], [4.5, 5], [6, 3.5]]],
  "%": [[[0, 9], [8, 0]], [[1, 0], [2, 0.5], [2, 2.5], [1, 3], [0, 2.5], [0, 0.5], [1, 0]],
    [[7, 6], [8, 6.5], [8, 8.5], [7, 9], [6, 8.5], [6, 6.5], [7, 6]]],
  "-": [[[0, 4.5], [6, 4.5]]],
};

function distanceToSegment(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const projection = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
  const position = Math.max(0, Math.min(1, projection));
  return Math.hypot(x - ax - position * dx, y - ay - position * dy);
}

function chunk(type, data) {
  const payload = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const byte of payload) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, payload, checksum]);
}

export function reportProgressImage(value) {
  const percentage = /^\d{1,8}%$/.test(value) ? Number.parseInt(value, 10) : null;
  const label = percentage === null ? "-" : value;
  const fraction = Math.min(percentage ?? 0, 100) / 100;
  const size = 144;
  const stride = size + 1;
  const pixels = Buffer.alloc(size * stride);
  const turn = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let shade = 0;
      for (const dy of [0.25, 0.75]) {
        for (const dx of [0.25, 0.75]) {
          const horizontal = x + dx - size / 2;
          const vertical = y + dy - size / 2;
          const radius = Math.hypot(horizontal, vertical);
          const angle = (Math.atan2(horizontal, -vertical) + turn) % turn;
          shade += radius >= 61 && radius <= 70 ? (angle < fraction * turn ? 17 : 229) : 255;
        }
      }
      pixels[y * stride + x + 1] = Math.round(shade / 4);
    }
  }

  const widths = [...label].map((character) => character === "%" ? 8 : 6);
  const width = widths.reduce((sum, letterWidth) => sum + letterWidth + 2.6, -2.6);
  const scale = Math.min(3.1, 104 / (width + 2));
  let left = (size - width * scale) / 2;
  const top = (size - 9 * scale) / 2;
  for (const [index, character] of [...label].entries()) {
    const segments = glyphs[character].flatMap((path) =>
      path.slice(1).map((point, index) => [path[index], point]));
    for (let y = Math.floor(top - scale); y <= top + 10 * scale; y++) {
      for (let x = Math.floor(left - scale); x <= left + (widths[index] + 1) * scale; x++) {
        const distance = Math.min(...segments.map(([start, end]) =>
          distanceToSegment((x + 0.5 - left) / scale, (y + 0.5 - top) / scale, start, end)));
        const coverage = Math.max(0, Math.min(1, (0.72 - distance) * scale + 0.5));
        const offset = y * stride + x + 1;
        pixels[offset] = Math.min(pixels[offset], Math.round(255 - 238 * coverage));
      }
    }
    left += (widths[index] + 2.6) * scale;
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
