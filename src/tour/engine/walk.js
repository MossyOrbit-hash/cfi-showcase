// Walking from stop to stop. Ways are worked out and checked against the model beforehand (walks.json), so nobody walks
// through a wall. Long ways and lift rides are two pieces with a cut between them.
import { MathUtils, Vector3 } from "three";
import data from "../../assets/tour/walks.json";
import { footing, headroom, liftAt, step, straight } from "./ground.js";
import { placeAt } from "./places.js";

const { clamp, damp, degToRad, radToDeg, smoothstep } = MathUtils;
const TURN = Math.PI * 2;
const PITCH = [-1.05, 1.15];
const PACE = 2.1; // metres per second on foot
const RUN = 4.4;
const TURNING = 1.7; // radians per second with the arrow keys
const FREE_VIEW = 58; // degrees up and down while walking freely
const JUMP = 8.3; // metres per second at take-off. With this gravity it is 1.25 m high and lasts 0.6 seconds, as in Minecraft
const GRAVITY = 27.6;
const HEAD = 0.15; // metres free above the eyes

export const MARKS = data.marks;
export const PLACES_TO_STAND = Object.fromEntries(data.stops.map((s) => [s.id, s]));

/** The shorter way round from one heading to another. */
const turn = (from, to) => ((((to - from) % TURN) + TURN * 1.5) % TURN) - Math.PI;

function heading(from, to) {
  const x = to[0] - from[0];
  const y = to[1] - from[1];
  const z = to[2] - from[2];
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

export function viewFrom(id) {
  const s = PLACES_TO_STAND[id];
  return { position: s.position, fov: s.fov, ...heading(s.position, s.target) };
}

/** Points in metres with the distance walked at each. */
function measure(flat, eye, backwards) {
  const points = [];
  for (let i = 0; i < flat.length; i += 3) points.push([flat[i] / 100, flat[i + 1] / 100 + eye, flat[i + 2] / 100]);
  if (backwards) points.reverse();
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]));
  return { points, at, length: at[at.length - 1] };
}

function pointAt({ points, at, length }, s, out) {
  const d = clamp(s, 0, length);
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const t = at[i] > at[i - 1] ? (d - at[i - 1]) / (at[i] - at[i - 1]) : 0;
  const [a, b] = [points[i - 1], points[i]];
  return out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}

function wayBetween(from, to) {
  const there = data.walks[`${from}>${to}`];
  const pieces = there ?? data.walks[`${to}>${from}`];
  const list = pieces.map((p) => measure(p, data.eye, !there));
  return there ? list : list.reverse();
}

/** A moment without a step, before and after a cut. */
const pause = (at) => ({ points: [at, at], at: [0, 0], length: 0, still: true });

/** The last few metres of a way. */
function ending(way, metres) {
  if (way.length <= metres) return way;
  const start = pointAt(way, way.length - metres, new Vector3()).toArray();
  const from = way.length - metres;
  const kept = way.points.map((p, i) => [p, way.at[i] - from]).filter(([, at]) => at > 0.01);
  return { points: [start, ...kept.map(([p]) => p)], at: [0, ...kept.map(([, at]) => at)], length: metres };
}

const HOME = Object.entries(PLACES_TO_STAND).map(([id, s]) => ({ id, at: s.position, place: placeAt(s.position) }));

/** The stop that belongs to where one stands. A corridor has none, so there it stays the last one, unless that is on another floor. */
function stopNear(position, last) {
  const place = placeAt(position);
  const level = (id) => Math.abs(PLACES_TO_STAND[id].position[1] - position.y) < 2.2;
  let list = HOME.filter((home) => home.place === place);
  if (!list.length && !level(last)) list = HOME.filter(({ id }) => level(id));
  let best = null;
  let near = Infinity;
  for (const home of list) {
    const far = Math.hypot(home.at[0] - position.x, home.at[1] - position.y, home.at[2] - position.z);
    if (far < near) [best, near] = [home.id, far];
  }
  return best;
}

/** Share of the way done at share u of the time: a soft start and stop, even speed between. */
function pace(u, soft, starts, stops) {
  const a = starts ? soft : 0;
  const b = stops ? soft : 0;
  const speed = 1 / (1 - (a + b) / 2);
  const ramp = (x) => x ** 3 - x ** 4 / 2; // the integral of a smooth step
  if (u < a) return speed * a * ramp(u / a);
  if (u > 1 - b) return 1 - speed * b * ramp((1 - u) / b);
  return speed * (u - a / 2);
}

export class Walker {
  constructor(camera, stop) {
    this.camera = camera;
    camera.rotation.order = "YXZ";
    this.yaw = 0;
    this.pitch = 0;
    this.fov = 60;
    this.spin = { yaw: 0, pitch: 0 };
    this.trip = null;
    this.free = false; // walking with keys or stick, not from stop to stop
    this.drive = { ahead: 0, right: 0, turn: 0, tilt: 0, run: false };
    this.speed = { x: 0, z: 0 };
    this.feet = { x: 0, y: 0, z: 0 };
    this.level = 0; // of the eyes without the jump, smoothed on stairs
    this.air = { up: 0, speed: 0, bend: 0, again: false }; // feet above the ground, and knees that give way on landing
    this.ahead = new Vector3();
    this.behind = new Vector3();
    this.standAt(stop);
  }

  get walking() { return this.trip !== null; }

  /** Where one's eyes are without the jump. Tells which place one is in. */
  get standing() {
    const { x, y, z } = this.camera.position;
    return new Vector3(x, this.free ? this.level : y, z);
  }

  standAt(id) {
    const view = viewFrom(id);
    this.stop = id;
    this.trip = null;
    this.free = false;
    this.speed.x = this.speed.z = 0;
    this.land();
    this.spin.yaw = this.spin.pitch = 0;
    this.camera.position.set(...view.position);
    this.yaw = view.yaw;
    this.pitch = view.pitch;
    this.fov = view.fov;
    this.apply();
  }

  /** Starts walking. A walk that is under way ends at once. */
  walkTo(id) {
    if (this.trip) this.standAt(this.trip.to);
    if (id === this.stop && !this.free) return;
    const pieces = this.free ? this.wayFromHere(id) : wayBetween(this.stop, id);
    const end = viewFrom(id);
    this.spin.yaw = this.spin.pitch = 0;
    this.trip = {
      to: id, pieces, piece: 0, time: 0, end,
      start: { yaw: this.yaw, pitch: this.pitch, fov: this.fov },
      times: pieces.map((p) => (p.still ? 0.5 : clamp(1.1 + p.length / 4.3, 1.5, 8) * (pieces.length > 1 ? 0.8 : 1))),
    };
    this.free = false;
    this.land();
  }

  /** From a place of one's own choice: straight there if nothing is in between, otherwise with a cut. */
  wayFromHere(id) {
    const [x, y, z] = viewFrom(id).position;
    const here = this.camera.position.toArray();
    if (straight(this.feet, { x, y: y - data.eye, z })) return [{ points: [here, [x, y, z]], at: [0, Math.hypot(x - here[0], z - here[2])], length: Math.hypot(x - here[0], z - here[2]) }];
    const way = id === this.stop ? pause([x, y, z]) : ending(wayBetween(this.stop, id).at(-1), 6);
    return [pause(here), way];
  }

  /** To a stop without walking: the picture goes dark for a moment. */
  cutTo(id) {
    const end = viewFrom(id);
    this.free = false;
    this.speed.x = this.speed.z = 0;
    this.spin.yaw = this.spin.pitch = 0;
    this.land();
    this.trip = {
      to: id, piece: 0, time: 0, end, dark: true,
      pieces: [pause(this.camera.position.toArray()), pause(end.position)],
      start: { yaw: this.yaw, pitch: this.pitch, fov: this.fov }, times: [0.4, 0.5],
    };
  }

  /** What the keys or the stick ask for, each from -1 to 1. Walking to a stop ends as soon as one walks oneself. */
  steer(drive) {
    Object.assign(this.drive, drive);
    if (this.trip?.dark) return;
    if (this.drive.ahead || this.drive.right) this.setOff();
  }

  /** From a stop, or on the way to one, to a walk of one's own. Returns false where there is no floor. */
  setOff() {
    if (this.free) return true;
    const { x, y, z } = this.camera.position;
    const feet = footing({ x, y: y - data.eye, z });
    if (!feet) return false;
    if (this.trip) this.stop = this.trip.to; // the panel is there already, see arrived
    this.trip = null;
    this.free = true;
    this.pitch = clamp(this.pitch, ...PITCH);
    this.level = y;
    Object.assign(this.feet, feet);
    return true;
  }

  /** Jumps from where one stands, again and again for as long as the key is held. Not on the way to a stop. */
  jump(held) {
    this.air.again = held;
    if (held && !this.trip && !this.flying && this.setOff()) this.air.speed = JUMP;
  }

  get flying() { return this.air.up > 0 || this.air.speed !== 0; }

  land() { this.air.up = this.air.speed = this.air.bend = 0; }

  /** Room for the eyes to rise above standing height at a point of the floor. */
  room({ x, y, z }) { return Math.max(0, headroom(x, z, y) - data.eye - HEAD); }

  /** Up and down by dt seconds. Returns false once both feet are on the ground and the knees straight. */
  fly(dt) {
    const { air } = this;
    air.bend = damp(air.bend, 0, 12, dt);
    if (air.bend < 0.001) air.bend = 0;
    if (!this.flying && !air.again) return air.bend > 0;
    if (!this.flying) air.speed = JUMP;
    air.up += air.speed * dt - (GRAVITY * dt * dt) / 2;
    air.speed -= GRAVITY * dt;
    const top = this.room(this.feet);
    if (air.up > top) { // the head meets the ceiling
      air.up = top;
      air.speed = Math.min(air.speed, 0);
    }
    if (air.up <= 0 && air.speed <= 0) {
      air.bend = Math.min(0.06, -air.speed * 0.007);
      air.up = air.speed = 0;
    }
    return true;
  }

  /** Walking freely. Returns false once one stands still and looks nowhere else. */
  stroll(dt) {
    const { drive, speed, feet } = this;
    const push = Math.min(1, Math.hypot(drive.ahead, drive.right));
    const top = (drive.run ? RUN : PACE) * (push && 1 / Math.hypot(drive.ahead, drive.right)) * push;
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    speed.x = damp(speed.x, (drive.right * c - drive.ahead * s) * top, 9, dt);
    speed.z = damp(speed.z, (-drive.right * s - drive.ahead * c) * top, 9, dt);
    const fast = Math.hypot(speed.x, speed.z);
    if (fast > 0.02) {
      const steps = Math.ceil((fast * dt) / 0.06);
      for (let i = 0; i < steps; i++) {
        const next = step(feet, (speed.x * dt) / steps, (speed.z * dt) / steps);
        // in the air one's head may meet the top of a door. One goes on below it
        if (next && this.air.up > this.room(next) + 0.02) break;
        if (!next) {
          speed.x = speed.z = 0;
          break;
        }
        Object.assign(feet, next);
      }
    } else speed.x = speed.z = 0;
    const { position } = this.camera;
    // stairs and the first step away from a stop are smoothed out
    this.ahead.set(feet.x, feet.y + data.eye, feet.z);
    const flies = this.fly(dt);
    this.level = damp(this.level, this.ahead.y, 10, dt);
    position.set(damp(position.x, feet.x, 16, dt), this.level + this.air.up - this.air.bend, damp(position.z, feet.z, 16, dt));
    const settled = !flies && position.distanceTo(this.ahead) < 0.002 && Math.abs(this.fov - FREE_VIEW) < 0.05;
    this.fov = settled ? FREE_VIEW : damp(this.fov, FREE_VIEW, 4, dt);
    if (settled) {
      position.copy(this.ahead);
      this.level = this.ahead.y;
    }
    this.apply();
    return !settled || fast > 0.02 || push > 0;
  }

  /** The lift one stands in front of while walking freely, or null. */
  get lift() { return this.free ? liftAt(this.feet) : null; }

  /** Takes the lift: the picture goes dark, then one steps out on the other floor. It stays dark until loaded(place) is done. */
  ride({ position: [x, y, z], faces }, loaded) {
    const feet = footing({ x, y, z });
    if (!feet) return;
    const end = { yaw: Math.atan2(-faces[0], -faces[1]), pitch: 0, fov: FREE_VIEW };
    this.free = false;
    this.speed.x = this.speed.z = 0;
    this.land();
    this.trip = {
      to: this.stop, piece: 0, time: 0, end, out: feet, dark: true,
      pieces: [pause(this.camera.position.toArray()), pause([feet.x, feet.y + data.eye, feet.z])],
      start: { yaw: this.yaw, pitch: this.pitch, fov: this.fov }, times: [0.6, 0.6], waits: true,
    };
    const { trip } = this;
    loaded([feet.x, feet.y + data.eye, feet.z]).catch(() => {}).finally(() => { trip.waits = false; });
  }

  /** The stop one has walked into, or null. */
  get arrived() {
    if (!this.free) return null;
    const near = stopNear(this.standing, this.stop);
    if (!near || near === this.stop) return null;
    this.stop = near;
    return near;
  }

  /** How far the picture is covered, for the cut in the middle of a long way: 0 clear, 1 covered. */
  get cover() {
    const { trip } = this;
    if (!trip || trip.pieces.length < 2) return 0;
    const left = trip.piece === 0 ? trip.times[0] - trip.time : trip.time;
    return 1 - smoothstep(left, 0.05, 0.4);
  }

  /** Moves on by dt seconds. Returns false once everything stands still. */
  update(dt) {
    const { trip, spin } = this;
    if (!trip) {
      const { turn: around, tilt } = this.drive;
      if (around || tilt) this.look(-around * TURNING * dt, tilt * TURNING * 0.7 * dt);
      const busy = (this.free && this.stroll(dt)) || around !== 0 || tilt !== 0;
      if (!spin.yaw && !spin.pitch) return busy;
      this.look(spin.yaw * dt, spin.pitch * dt);
      const slow = Math.exp(-dt * 7);
      spin.yaw *= slow;
      spin.pitch *= slow;
      if (Math.abs(spin.yaw) + Math.abs(spin.pitch) < 0.01) spin.yaw = spin.pitch = 0;
      return true;
    }
    trip.time += dt;
    if (trip.waits) trip.time = Math.min(trip.time, trip.times[0]);
    else if (trip.time >= trip.times[trip.piece]) {
      if (trip.piece === trip.pieces.length - 1) {
        if (trip.out) {
          this.trip = null;
          this.free = true;
          this.level = this.camera.position.y;
          Object.assign(this.feet, trip.out);
          return true;
        }
        this.standAt(trip.to);
        return false;
      }
      trip.time -= trip.times[trip.piece];
      trip.piece++;
    }
    const way = trip.pieces[trip.piece];
    const first = trip.piece === 0;
    const last = trip.piece === trip.pieces.length - 1;
    const u = trip.time / trip.times[trip.piece];
    const s = way.length * pace(u, Math.min(0.4, 1.3 / trip.times[trip.piece]), first, last);
    pointAt(way, s, this.camera.position);

    // eyes on the way ahead, then on what there is to see
    pointAt(way, s + 2.4, this.ahead);
    pointAt(way, s - 0.7, this.behind);
    const x = this.ahead.x - this.behind.x;
    const z = this.ahead.z - this.behind.z;
    const along = Math.atan2(-x, -z);
    const lead = Math.min(4, way.length * 0.45);
    const begin = first ? smoothstep(s, 0, lead) : 1;
    const arrive = last ? smoothstep(s, way.length - Math.min(6, way.length * 0.6), way.length - 0.15) : 0;
    let yaw = along;
    if (way.still) yaw = first ? trip.start.yaw : trip.end.yaw;
    else if (way.length < 3) yaw = trip.start.yaw + turn(trip.start.yaw, trip.end.yaw) * smoothstep(u, 0, 1);
    else {
      yaw = first ? trip.start.yaw + turn(trip.start.yaw, along) * begin : along;
      yaw += turn(yaw, trip.end.yaw) * arrive;
    }
    this.yaw = yaw;
    const level = first ? trip.start.pitch * (1 - begin) : 0;
    if (way.still) this.pitch = first ? trip.start.pitch : trip.end.pitch;
    else this.pitch = level + (trip.end.pitch - level) * arrive;
    const share = trip.pieces.length > 1 ? (first ? 0 : 1) : smoothstep(u, 0, 1);
    this.fov = trip.start.fov + (trip.end.fov - trip.start.fov) * share;
    this.apply();
    return true;
  }

  look(yaw, pitch) {
    this.yaw += yaw;
    this.pitch = clamp(this.pitch + pitch, ...PITCH);
    this.apply();
  }

  /** The picture's shape, and how many pixels its middle moves to the right and up to stay clear of the panel. */
  frame(width, height, [right, up] = [0, 0]) {
    this.size = { width, height, right, up };
    this.apply();
  }

  /** Radians per pixel at the middle of the picture. */
  get scale() { return degToRad(this.camera.fov) / (this.size?.height ?? 800); }

  apply() {
    const { camera, size } = this;
    camera.rotation.set(this.pitch, this.yaw, 0);
    if (size) {
      const shape = size.width / size.height;
      // stops are framed for 16:10. Narrow pictures see more up and down instead of losing the sides, within reason.
      const half = Math.tan(degToRad(this.fov) / 2);
      const wanted = shape < 1.6 ? (half * 1.6) / shape : half * Math.min(1, 1.9 / shape);
      camera.aspect = shape;
      camera.fov = radToDeg(2 * Math.atan(Math.min(wanted, shape < 1 ? 0.9 : 0.84)));
      if (size.right || size.up) camera.setViewOffset(size.width, size.height, -size.right, size.up, size.width, size.height);
      else camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
}
