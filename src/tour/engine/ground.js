// Where a visitor may stand: the floors minus walls, furniture and machines on a 10 cm grid, plus the stairs and the front
// door. Made by paths.mjs from the same areas as the ready-made ways.
import data from "../../assets/tour/ground.json";

const STAIR = 0.42; // metres to either side of the middle of a stair
const STEP = 0.4; // the most one goes up or down at once

const floors = data.floors.map(({ runs, high, ...floor }) => {
  const free = new Uint8Array(floor.w * floor.h); // 0, or the free height above in tenths of a metre
  let at = 0;
  runs.forEach((n, i) => {
    if (i % 2) free.fill(1, at, at + n);
    at += n;
  });
  let [run, left] = [-2, 0];
  for (let k = 0; k < free.length; k++) {
    if (!free[k]) continue;
    if (!left) left = high[(run += 2) + 1];
    free[k] = high[run];
    left--;
  }
  return { ...floor, free };
});

let above = 0; // free height over the last ground found

const inside = (polygon, x, z) => {
  let within = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[i];
    const [c, d] = polygon[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) within = !within;
  }
  return within;
};

const levelOf = ({ level, slope }, z) => {
  if (!slope) return level;
  const [[z0, y0], [z1, y1]] = slope;
  return y0 + (y1 - y0) * Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
};

/** Height of the ground at x, z for someone whose feet are at y, or null where one cannot stand. */
export function ground(x, z, y, reach = STEP) {
  let best = null;
  above = 0;
  const offer = (level, high) => {
    if (Math.abs(level - y) > reach || (best !== null && Math.abs(level - y) >= Math.abs(best - y))) return;
    best = level;
    above = high / 10;
  };
  for (const floor of floors) {
    const i = Math.floor((x - floor.x) / data.cell);
    const j = Math.floor((z - floor.z) / data.cell);
    if (i < 0 || j < 0 || i >= floor.w || j >= floor.h || !floor.free[j * floor.w + i]) continue;
    // the grid knows the areas by the middle of each cell, so ask for that point and not for the edge of an area
    const middle = [floor.x + (i + 0.5) * data.cell, floor.z + (j + 0.5) * data.cell];
    const here = floor.areas.filter((area) => inside(area.polygon, ...middle));
    if (here.length) offer(Math.max(...here.map((area) => levelOf(area, z))), floor.free[j * floor.w + i]);
  }
  for (const [n, way] of data.ways.entries()) {
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1], way[i]];
      const u = b[0] - a[0];
      const v = b[2] - a[2];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[2]) * v) / (u * u + v * v || 1)));
      if (Math.hypot(x - a[0] - u * t, z - a[2] - v * t) < STAIR) offer(a[1] + (b[1] - a[1]) * t, data.wayHigh[n][i - 1]);
    }
  }
  return best;
}

/** Free height over the ground at x, z, for someone whose feet are at y: up to the ceiling, a lamp or the top of a door. */
export function headroom(x, z, y) {
  return ground(x, z, y) === null ? 0 : above;
}

/** The lift one stands in front of: the landing here and those on the other floors. */
export function liftAt({ x, y, z }) {
  for (const landings of data.lifts) {
    const here = landings.find(({ position: [a, b, c] }) => Math.abs(b - y) < 1 && Math.hypot(a - x, c - z) < 1.7);
    if (here) return { here, others: landings.filter((landing) => landing !== here) };
  }
  return null;
}

/** The nearest place to stand, within 2 m. Stops are where the photographers stood, now and then a little off the floor. */
export function footing({ x, y, z }) {
  for (let r = 0; r <= 2; r += 0.1) {
    const n = Math.max(1, Math.round(r * 40));
    for (let i = 0; i < n; i++) {
      const at = { x: x + r * Math.cos((i / n) * 2 * Math.PI), z: z + r * Math.sin((i / n) * 2 * Math.PI) };
      const level = ground(at.x, at.z, y, 1.2);
      if (level !== null) return { ...at, y: level };
    }
  }
  return null;
}

const SLIDE = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75].map((d) => (d * Math.PI) / 180);

/** Straight at the edge of a doorway or the end of a railing: one steps aside if the way goes on within 70 cm. */
function aside(from, dx, dz) {
  const pace = Math.hypot(dx, dz);
  if (!pace) return null;
  const [fx, fz] = [dx / pace, dz / pace];
  const open = [1, -1];
  for (let far = 0.1; far <= 0.7; far += 0.1) {
    for (const side of [...open]) {
      const [sx, sz] = [-fz * side, fx * side];
      const y = ground(from.x + sx * far, from.z + sz * far, from.y);
      if (y === null) {
        open.splice(open.indexOf(side), 1);
        continue;
      }
      if (ground(from.x + sx * far + fx * 0.2, from.z + sz * far + fz * 0.2, y) === null || ground(from.x + sx * far + fx * 0.45, from.z + sz * far + fz * 0.45, y) === null) continue;
      const by = Math.min(pace * 0.75, far);
      for (const back of [0, 0.03, 0.06]) {
        const x = from.x + sx * by - fx * back;
        const z = from.z + sz * by - fz * back;
        const level = ground(x, z, from.y);
        if (level !== null) return { x, y: level, z };
      }
    }
  }
  return null;
}

/** One step from { x, y, z } (feet). Along a wall one slides on; in a corner one stops, and null comes back. */
export function step(from, dx, dz) {
  for (const turn of SLIDE) {
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const x = from.x + (dx * c - dz * s) * c;
    const z = from.z + (dx * s + dz * c) * c;
    const y = ground(x, z, from.y);
    if (y !== null) return { x, y, z };
  }
  return aside(from, dx, dz);
}

/** True if one can walk from a to b in a straight line. */
export function straight(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
  let y = a.y;
  for (let i = 1; i < n; i++) {
    y = ground(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, y);
    if (y === null) return false;
  }
  return Math.abs(b.y - y) <= STEP;
}
