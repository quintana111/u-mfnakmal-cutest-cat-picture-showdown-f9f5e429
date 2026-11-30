// "The Butterfly Truce" — Cutest Cat Picture Showdown entry.
//
// A tiny cream-and-ginger kitten in a sunny meadow, face filling the frame,
// gazing up at a small coral butterfly that has just landed on its ear.
// Rendered programmatically: a hand-built vector-style illustration,
// rasterised here with a tiny supersampled canvas and encoded as PNG with
// Node's stdlib only (node:zlib). No external assets, no network.
//
// Usage: node main.ts   (writes entry.png into $MAKEFUN_OUTPUT_DIR,
//          else $OUTPUT_PATH, else argv[2], else /output)

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------- canvas --

const W = 1024;
const H = 1024;
const SS = 2; // supersample factor for smooth edges
const SW = W * SS;
const SH = H * SS;
const buf = new Uint8Array(SW * SH * 3);

type RGB = [number, number, number];

const C = {
  skyTop: [255, 227, 194] as RGB,
  skyMid: [255, 205, 150] as RGB,
  skyBot: [247, 178, 128] as RGB,
  sun: [255, 244, 214] as RGB,
  grass: [168, 198, 134] as RGB,
  grassDark: [140, 178, 110] as RGB,
  fur: [255, 233, 201] as RGB,
  furLight: [255, 246, 228] as RGB,
  ginger: [245, 165, 92] as RGB,
  gingerDark: [232, 141, 66] as RGB,
  pink: [247, 168, 160] as RGB,
  pinkSoft: [244, 150, 150] as RGB,
  nose: [242, 125, 125] as RGB,
  eye: [74, 46, 30] as RGB,
  white: [255, 255, 255] as RGB,
  coral: [255, 138, 122] as RGB,
  coralDark: [235, 105, 90] as RGB,
  cream: [255, 240, 210] as RGB,
  shadow: [120, 70, 40] as RGB,
};

function idx(x: number, y: number): number {
  return (y * SW + x) * 3;
}

function setPx(x: number, y: number, c: RGB, a = 1): void {
  if (x < 0 || y < 0 || x >= SW || y >= SH) return;
  const i = idx(x, y);
  if (a >= 1) {
    buf[i] = c[0];
    buf[i + 1] = c[1];
    buf[i + 2] = c[2];
  } else {
    buf[i] = Math.round(buf[i] * (1 - a) + c[0] * a);
    buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + c[1] * a);
    buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + c[2] * a);
  }
}

const S = (v: number): number => Math.round(v * SS);

function fillCircle(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  const x0 = Math.max(0, S(cx - r));
  const x1 = Math.min(SW - 1, S(cx + r));
  const y0 = Math.max(0, S(cy - r));
  const y1 = Math.min(SH - 1, S(cy + r));
  const ccx = S(cx);
  const ccy = S(cy);
  const rr = S(r) * S(r);
  for (let y = y0; y <= y1; y++) {
    const dy = y - ccy;
    for (let x = x0; x <= x1; x++) {
      const dx = x - ccx;
      if (dx * dx + dy * dy <= rr) setPx(x, y, c, a);
    }
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  const x0 = Math.max(0, S(cx - rx));
  const x1 = Math.min(SW - 1, S(cx + rx));
  const y0 = Math.max(0, S(cy - ry));
  const y1 = Math.min(SH - 1, S(cy + ry));
  const ccx = S(cx);
  const ccy = S(cy);
  const arx = S(rx);
  const ary = S(ry);
  for (let y = y0; y <= y1; y++) {
    const dy = (y - ccy) / ary;
    for (let x = x0; x <= x1; x++) {
      const dx = (x - ccx) / arx;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c, a);
    }
  }
}

function fillPoly(pts: Array<[number, number]>, c: RGB, a = 1): void {
  // Even-odd scanline fill over the polygon's bounding box.
  const P = pts.map(([x, y]) => [S(x), S(y)] as [number, number]);
  let minX = SW;
  let maxX = 0;
  let minY = SH;
  let maxY = 0;
  for (const [x, y] of P) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  minX = Math.max(0, minX);
  maxX = Math.min(SW - 1, maxX);
  minY = Math.max(0, minY);
  maxY = Math.min(SH - 1, maxY);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      let inside = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i];
        const [xj, yj] = P[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
          inside = !inside;
        }
      }
      if (inside) setPx(x, y, c, a);
    }
  }
}

function stroke(x1: number, y1: number, x2: number, y2: number, w: number, c: RGB, a = 1): void {
  const ax = S(x1);
  const ay = S(y1);
  const bx = S(x2);
  const by = S(y2);
  const hw = S(w) / 2;
  const pad = Math.ceil(hw) + 1;
  const x0 = Math.max(0, Math.min(ax, bx) - pad);
  const x1b = Math.min(SW - 1, Math.max(ax, bx) + pad);
  const y0 = Math.max(0, Math.min(ay, by) - pad);
  const y1b = Math.min(SH - 1, Math.max(ay, by) + pad);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  for (let y = y0; y <= y1b; y++) {
    for (let x = x0; x <= x1b; x++) {
      let t = ((x - ax) * dx + (y - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const px = ax + t * dx;
      const py = ay + t * dy;
      const ddx = x - px;
      const ddy = y - py;
      if (ddx * ddx + ddy * ddy <= hw * hw) setPx(x, y, c, a);
    }
  }
}

function polyline(pts: Array<[number, number]>, w: number, c: RGB, a = 1): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    stroke(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, c, a);
  }
}

function lerp(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

// ------------------------------------------------------------------ scene --

function drawBackground(): void {
  // Warm peach sky gradient.
  for (let y = 0; y < SH; y++) {
    const t = y / SH;
    const col = t < 0.55 ? lerp(C.skyTop, C.skyMid, t / 0.55) : lerp(C.skyMid, C.skyBot, (t - 0.55) / 0.45);
    for (let x = 0; x < SW; x++) {
      const i = idx(x, y);
      buf[i] = col[0];
      buf[i + 1] = col[1];
      buf[i + 2] = col[2];
    }
  }
  // Soft sun glow, upper right.
  const gx = S(770);
  const gy = S(170);
  const gr = S(430);
  for (let y = Math.max(0, gy - gr); y <= Math.min(SH - 1, gy + gr); y++) {
    for (let x = Math.max(0, gx - gr); x <= Math.min(SW - 1, gx + gr); x++) {
      const d = Math.sqrt((x - gx) ** 2 + (y - gy) ** 2) / gr;
      if (d < 1) setPx(x, y, C.sun, 0.5 * (1 - d) * (1 - d));
    }
  }
  // Gentle bokeh dots.
  const bokeh: Array<[number, number, number, number]> = [
    [140, 180, 34, 0.35],
    [880, 420, 26, 0.3],
    [120, 620, 22, 0.28],
    [930, 700, 30, 0.25],
    [220, 380, 16, 0.3],
    [820, 120, 18, 0.3],
  ];
  for (const [x, y, r, a] of bokeh) fillCircle(x, y, r, C.white, a);
  // Meadow band along the bottom.
  fillEllipse(512, 1120, 900, 260, C.grass, 1);
  fillEllipse(512, 1160, 700, 200, C.grassDark, 0.55);
}

function drawTail(): void {
  // Ginger tail lying flat along the grass to the right, cream tip.
  polyline(
    [
      [790, 955],
      [870, 965],
      [940, 945],
      [985, 905],
    ],
    44,
    C.ginger,
  );
  fillCircle(990, 898, 24, C.furLight);
}

function drawBody(): void {
  fillEllipse(512, 900, 330, 215, C.fur);
  fillEllipse(512, 930, 210, 150, C.furLight);
  // Ginger patches low on the body, clear of the head.
  fillEllipse(315, 895, 72, 52, C.ginger, 0.9);
  fillEllipse(709, 900, 66, 50, C.ginger, 0.9);
  // Front paws tucked at the bottom edge, outlined so they read as paws.
  // Warm tan fill so they stand out against the pale belly patch.
  fillEllipse(400, 952, 88, 56, [255, 205, 150] as RGB);
  fillEllipse(624, 952, 88, 56, [255, 205, 150] as RGB);
  polyline(
    [
      [326, 930],
      [360, 902],
      [400, 894],
      [440, 902],
      [474, 930],
    ],
    5,
    C.gingerDark,
    0.55,
  );
  polyline(
    [
      [550, 930],
      [584, 902],
      [624, 894],
      [664, 902],
      [698, 930],
    ],
    5,
    C.gingerDark,
    0.55,
  );
}

function drawEar(cx: number, tipX: number, tipY: number, mirror: boolean): void {
  const baseL: [number, number] = mirror ? [640, 300] : [384, 300];
  const baseR: [number, number] = mirror ? [760, 330] : [264, 330];
  const tip: [number, number] = [tipX, tipY];
  fillPoly([baseL, tip, baseR], C.ginger);
  // Pink inner ear, slightly inset toward the tip.
  const inL: [number, number] = mirror ? [655, 285] : [369, 285];
  const inR: [number, number] = mirror ? [735, 310] : [289, 310];
  const inTip: [number, number] = [cx + (mirror ? 12 : -12), tipY + 42];
  fillPoly([inL, inTip, inR], C.pink);
}

function drawHead(): void {
  // Fluffy cheek tufts behind the head circle.
  for (const [x, y, r] of [
    [250, 620, 62],
    [280, 700, 70],
    [774, 620, 62],
    [744, 700, 70],
  ] as Array<[number, number, number]>) {
    fillCircle(x, y, r, C.fur);
  }
  drawEar(330, 300, 118, false);
  drawEar(694, 724, 118, true);
  // Head.
  fillCircle(512, 500, 300, C.fur);
  // Forehead tabby stripes.
  stroke(470, 250, 462, 300, 16, C.ginger, 0.9);
  stroke(512, 240, 512, 296, 16, C.ginger, 0.9);
  stroke(554, 250, 562, 300, 16, C.ginger, 0.9);
  // Cheek stripes.
  stroke(280, 520, 330, 540, 12, C.ginger, 0.55);
  stroke(744, 520, 694, 540, 12, C.ginger, 0.55);
  // Blush.
  fillEllipse(330, 610, 52, 32, C.pinkSoft, 0.5);
  fillEllipse(694, 610, 52, 32, C.pinkSoft, 0.5);
}

function drawEye(cx: number, cy: number, side: number): void {
  fillEllipse(cx, cy, 48, 64, C.eye);
  fillEllipse(cx, cy + 6, 26, 40, [30, 18, 12] as RGB);
  // Catchlights — the sparkle that sells the cuteness.
  fillCircle(cx - 14, cy - 20, 15, C.white);
  fillCircle(cx + 16, cy + 18, 7, C.white, 0.9);
  // Two tiny lashes fanning off the top-outer corner.
  const ox = cx + side * 40;
  stroke(ox, cy - 46, ox + side * 16, cy - 62, 5, C.eye);
  stroke(ox + side * 6, cy - 38, ox + side * 24, cy - 46, 5, C.eye);
}

function drawFace(): void {
  drawEye(400, 470, -1);
  drawEye(624, 470, 1);
  // Tiny pink nose.
  fillPoly(
    [
      [486, 566],
      [538, 566],
      [512, 592],
    ],
    C.nose,
  );
  // Philtrum + mouth.
  stroke(512, 592, 512, 614, 6, C.gingerDark, 0.7);
  polyline(
    [
      [512, 614],
      [492, 632],
      [468, 630],
    ],
    6,
    C.gingerDark,
    0.7,
  );
  polyline(
    [
      [512, 614],
      [532, 632],
      [556, 630],
    ],
    6,
    C.gingerDark,
    0.7,
  );
  // Whiskers.
  for (const s of [-1, 1]) {
    const bx = 512 + s * 250;
    polyline(
      [
        [bx, 570],
        [bx + s * 90, 556],
        [bx + s * 165, 548],
      ],
      4,
      C.white,
      0.85,
    );
    polyline(
      [
        [bx, 596],
        [bx + s * 95, 596],
        [bx + s * 170, 600],
      ],
      4,
      C.white,
      0.85,
    );
    polyline(
      [
        [bx, 622],
        [bx + s * 88, 638],
        [bx + s * 160, 652],
      ],
      4,
      C.white,
      0.85,
    );
  }
}

function drawButterfly(): void {
  // Perched on the kitten's left ear tip, wings half-open.
  const cx = 306;
  const cy = 128;
  fillEllipse(cx - 34, cy - 8, 34, 20, C.coral);
  fillEllipse(cx + 34, cy - 8, 34, 20, C.coral);
  fillEllipse(cx - 30, cy + 18, 24, 15, C.coralDark);
  fillEllipse(cx + 30, cy + 18, 24, 15, C.coralDark);
  fillCircle(cx - 34, cy - 10, 7, C.cream);
  fillCircle(cx + 34, cy - 10, 7, C.cream);
  fillEllipse(cx, cy, 7, 26, [70, 40, 35] as RGB);
  polyline(
    [
      [cx - 4, cy - 22],
      [cx - 18, cy - 48],
    ],
    3,
    [70, 40, 35] as RGB,
  );
  polyline(
    [
      [cx + 4, cy - 22],
      [cx + 18, cy - 48],
    ],
    3,
    [70, 40, 35] as RGB,
  );
  fillCircle(cx - 18, cy - 50, 4, [70, 40, 35] as RGB);
  fillCircle(cx + 18, cy - 50, 4, [70, 40, 35] as RGB);
}

function drawFlowers(): void {
  // A few tiny meadow flowers in the bottom corners.
  const spots: Array<[number, number, RGB]> = [
    [90, 940, C.white],
    [150, 980, C.pink],
    [934, 950, C.white],
    [880, 985, C.coral],
  ];
  for (const [x, y, petal] of spots) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      fillCircle(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 9, petal);
    }
    fillCircle(x, y, 7, [255, 214, 90] as RGB);
  }
}

function drawVignette(): void {
  const cx = S(512);
  const cy = S(512);
  const r = S(760);
  for (let y = 0; y < SH; y += 1) {
    for (let x = 0; x < SW; x += 1) {
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r;
      if (d > 0.72) setPx(x, y, C.shadow, 0.1 * (d - 0.72) * 3.5);
    }
  }
}

function drawScene(): void {
  drawBackground();
  drawTail();
  drawBody();
  drawHead();
  drawFace();
  drawButterfly();
  drawFlowers();
  drawVignette();
}

// -------------------------------------------------------------------- png --

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(): Buffer {
  // Downsample the 2x buffer to 1024x1024 RGB and deflate it.
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    for (let x = 0; x < W; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const i = idx(x * SS + dx, y * SS + dy);
          r += buf[i];
          g += buf[i + 1];
          b += buf[i + 2];
        }
      }
      const o = y * (1 + W * 3) + 1 + x * 3;
      raw[o] = Math.round(r / (SS * SS));
      raw[o + 1] = Math.round(g / (SS * SS));
      raw[o + 2] = Math.round(b / (SS * SS));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------- main --

function resolveOutputDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  void here;
  return (
    process.env.MAKEFUN_OUTPUT_DIR ||
    process.env.OUTPUT_PATH ||
    process.argv[2] ||
    "/output"
  );
}

const outDir = resolveOutputDir();
drawScene();
const png = encodePNG();
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, png);
console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
