import { deflateSync } from "node:zlib";

const glyphs = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "111", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "111"],
  "%": ["10001", "00010", "00100", "01000", "10001"],
  "-": ["000", "000", "111", "000", "000"],
};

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

  const letters = [...label].map((character) => glyphs[character]);
  const width = letters.reduce((sum, letter) => sum + letter[0].length + 1, -1);
  const scale = Math.min(4, Math.floor(104 / width));
  let left = Math.floor((size - width * scale) / 2);
  const top = Math.floor((size - 5 * scale) / 2);
  for (const letter of letters) {
    letter.forEach((line, y) => [...line].forEach((pixel, x) => {
      if (pixel !== "1") return;
      for (let dy = 0; dy < scale; dy++) {
        const start = (top + y * scale + dy) * stride + left + x * scale + 1;
        pixels.fill(17, start, start + scale);
      }
    }));
    left += (letter[0].length + 1) * scale;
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
