// Reads the tour's packed geometry and light files. They are gzip files of plain number streams: differences to the
// vertex before, low and high bytes apart. Written by the tour's build script; no WebAssembly, no workers, no blob URLs.
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

/** Unzips a file. If the server already did (Content-Encoding: gzip), the bytes come through as they are. */
export async function unzip(bytes) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  if (typeof DecompressionStream === "function") {
    const stream = new Response(bytes).body.pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return gunzipSync(bytes);
}

export class Reader {
  constructor(bytes) {
    this.bytes = bytes;
    this.at = 0;
  }

  /** count values of size parts each, 1 or 2 bytes, handed one by one to put(index, part, value). */
  ints(count, size, wide, put) {
    const { bytes } = this;
    for (let k = 0; k < size; k++) {
      let last = 0;
      const lo = this.at;
      const hi = lo + count;
      if (wide) {
        for (let i = 0; i < count; i++) {
          const z = bytes[lo + i] | (bytes[hi + i] << 8);
          last = (last + ((z >>> 1) ^ -(z & 1))) & 0xffff;
          put(i, k, last);
        }
        this.at += count * 2;
      } else {
        for (let i = 0; i < count; i++) {
          const z = bytes[lo + i];
          last = (last + ((z >>> 1) ^ -(z & 1))) & 0xff;
          put(i, k, last);
        }
        this.at += count;
      }
    }
  }

  /** Triangle corners, each stored as the difference to the corner before. */
  index(count, planes, vertices) {
    const { bytes, at } = this;
    const out = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count);
    let last = 0;
    for (let i = 0; i < count; i++) {
      let z = bytes[at + i] | (bytes[at + count + i] << 8);
      if (planes === 3) z |= bytes[at + 2 * count + i] << 16;
      last += (z >>> 1) ^ -(z & 1);
      out[i] = last;
    }
    this.at += count * planes;
    return out;
  }
}

/** One mesh of a file. d: its entry in the index. Returns plain arrays. */
export function readMesh(r, d) {
  const n = d.n;
  const out = { index: r.index(d.t * 3, d.i, n) };
  const position = new Float32Array(n * 3);
  const [lo, step] = d.p;
  r.ints(n, 3, true, (i, k, v) => { position[i * 3 + k] = lo[k] + v * step[k]; });
  out.position = position;

  // octahedral normals, 8 bits for flat things, 11 for the curved bodies of the machines
  const m = (1 << (d.b - 1)) - 1;
  const oct = new Float32Array(n * 2);
  r.ints(n, 2, d.b > 8, (i, k, v) => { oct[i * 2 + k] = (v - m) / m; });
  const fine = d.b > 8;
  const normal = fine ? new Int16Array(n * 4) : new Int8Array(n * 4);
  const top = fine ? 32767 : 127;
  for (let i = 0; i < n; i++) {
    let x = oct[i * 2];
    let y = oct[i * 2 + 1];
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const t = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
      y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1);
      x = t;
    }
    const l = top / Math.hypot(x, y, z);
    normal[i * 4] = Math.round(x * l);
    normal[i * 4 + 1] = Math.round(y * l);
    normal[i * 4 + 2] = Math.round(z * l);
  }
  out.normal = normal;

  if (d.u) {
    const uv = new Float32Array(n * 2);
    const [a, s] = d.u;
    r.ints(n, 2, true, (i, k, v) => { uv[i * 2 + k] = a[k] + v * s[k]; });
    out.uv = uv;
  }
  if (d.l) {
    const uv1 = new Uint16Array(n * 2);
    r.ints(n, 2, true, (i, k, v) => { uv1[i * 2 + k] = v; });
    out.uv1 = uv1;
  }
  if (d.c) {
    const color = new Uint8Array(n * 4);
    r.ints(n, 3, false, (i, k, v) => { color[i * 4 + k] = v; });
    for (let i = 3; i < color.length; i += 4) color[i] = 255;
    out.color = color;
  }
  if (d.r) {
    const surface = new Uint8Array(n * 4);
    r.ints(n, 3, false, (i, k, v) => { surface[i * 4 + k] = v; });
    out.surface = surface;
  }
  // the same vertices with fewer triangles, for a look from afar
  if (d.f) out.far = r.index(d.f[0] * 3, d.f[1], n);
  return out;
}

/** Light of one zone's furniture: a brightness code, the shares of red and blue, and how much sun gets there. */
export function readLight(r, count, [low, high]) {
  const code = new Uint16Array(count);
  r.ints(count, 1, true, (i, k, v) => { code[i] = v; });
  const rest = [new Uint8Array(count), new Uint8Array(count), new Uint8Array(count)];
  r.ints(count, 3, false, (i, k, v) => { rest[k][i] = (v * 255) / 63; });
  const level = Float32Array.from({ length: 512 }, (_, c) => (c ? 2 ** (low + ((c * 2 - 0.5) / 1022) * (high - low)) : 0));
  return { level, code, red: rest[0], blue: rest[1], sun: rest[2] };
}
