// Runs the 3D side of the tour: loads what one sees first, draws when something changes, and follows the visitor.
import { MathUtils, NoToneMapping, Vector3 } from "three";
import { index, places } from "./files.js";
import { Picture } from "./picture.js";
import { placeAt, reflectionOf } from "./places.js";
import { MARKS, PLACES_TO_STAND, Walker } from "./walk.js";
import { World } from "./world.js";

const { clamp, damp } = MathUtils;

export const RENDERER = { antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance", toneMapping: NoToneMapping };

const EVERYTHING = [...Object.keys(index.building).map((z) => `zone:${z}`), ...Object.keys(index.props).map((z) => `things:${z}`)];
const unitOf = (seen) => seen.split("/")[0];
const zoneOf = (seen) => seen.slice(seen.indexOf(":") + 1).split("/").pop();
const once = (list) => [...new Set(list)];
const pause = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

/** What a place needs: near is a good part of the view, far are small things in the distance. Both start with the biggest. */
function needs(id) {
  const { near, far } = places.places[id];
  return {
    near: once(["sky", ...near.map(unitOf)]),
    far: once(far.map(unitOf)).filter((u) => index.building[u.slice(5)] || index.props[u.slice(7)]),
    mirrors: once([id, ...near.map(zoneOf)].map(reflectionOf)).filter((m) => places.mirrors[m]).map((m) => `mirror:${m}`),
  };
}

/** How bright the picture of a place is. In the long spaces that changes along the way, and the measured points nearby count. */
function brightness({ e, along }, x, z) {
  if (!along) return e;
  let sum = 0;
  let all = 0;
  for (let i = 0; i < along.length; i += 3) {
    const weight = 1 / (2 + (along[i] - x) ** 2 + (along[i + 1] - z) ** 2) ** 2;
    sum += weight * Math.log(along[i + 2]);
    all += weight;
  }
  return Math.exp(sum / all);
}

/** Where a place opens into others: { to, at: [x, y, z], across: direction to the other side, e: brightness there }. */
const PASSAGES = {};
for (const [pair, list] of Object.entries(places.passages)) {
  const [a, b] = pair.split("|");
  for (let i = 0; i < list.length; i += 5) {
    const [x, y, z, u, v] = list.slice(i, i + 5);
    (PASSAGES[a] ??= []).push({ to: b, at: [x, y, z], across: [u, v], e: brightness(places.places[b], x, z) });
    (PASSAGES[b] ??= []).push({ to: a, at: [x, y, z], across: [-u, -v], e: brightness(places.places[a], x, z) });
  }
}

export class Tour {
  constructor({ gl, camera, invalidate, stop, phone }) {
    Object.assign(this, { gl, camera, invalidate, phone });
    this.world = new World(gl, { anisotropy: phone ? 4 : 8, mirrorSize: phone ? 128 : 256, pictureSize: phone ? 512 : 4096, finest: phone ? 4 : 2.5, slack: phone ? 1 : 0.6 });
    this.walker = new Walker(camera, stop);
    this.picture = new Picture(gl, { veil: phone ? 0 : 0.05, calm: !phone });
    this.world.prepare = async (group) => {
      await this.compile(group);
      if (!this.gone) this.warm(group);
    };
    this.world.onChange = () => { if (this.ready) this.invalidate(); };
    this.here = null;
    this.last = null;
    this.exposure = 1;
    this.tint = [1, 1, 1];
    this.spot = new Vector3();
    this.sharp = Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2);
    this.quick = Math.min(this.sharp, phone ? 1.25 : 2);
    this.slowest = phone ? 0.8 : 1;
    this.times = [];
    this.ready = false;
  }

  // ---- loading

  async start(onProgress) {
    const { stop } = this.walker;
    const id = placeAt(this.camera.position.toArray());
    // what is in the first picture; the rest of the place follows while one looks at it
    await this.world.load(once(["sky", ...places.stops[stop].first.map(unitOf), ...needs(id).mirrors.slice(0, 1)]), onProgress);
    if (this.gone) return;
    this.stand(id, true);
    this.ready = true;
    this.draw(true);
    this.loadRest();
  }

  /**
   * Loads everything one sees from a point. Resolves when the near things are there; at once if they are already.
   * Walking needs no call: frame() follows the camera by itself. Before a jump, wait for this, then move the camera.
   */
  async enter(position) {
    const { near, mirrors, far } = needs(placeAt(position.toArray?.() ?? position));
    const missing = near.filter((u) => u !== "sky" && !this.world.has(u));
    this.world.load([...mirrors, ...far]).catch(() => {});
    if (missing.length) await this.world.load(near);
  }

  /** The rest of the house, part by part, while nobody waits for it. A phone gets only what is in sight, to spare its memory and data. */
  async loadRest() {
    try {
      const { near, far, mirrors } = needs(this.here);
      for (const unit of once([...mirrors, ...near, ...far, ...(this.phone ? [] : EVERYTHING)])) {
        if (this.gone) return;
        await this.world.load([unit]);
      }
    } catch (error) {
      if (!this.gone) console.warn("3D tour: a part did not load", error);
    }
  }

  /** Goes to a stop, on foot or at once. On foot, things may arrive on the way, but walls and floors have to be there. */
  async goTo(stop, atOnce) {
    this.wanted = stop;
    if (this.ready) {
      const to = PLACES_TO_STAND[stop].position;
      const all = this.enter(to);
      all.catch(() => {});
      if (atOnce) await Promise.race([all, pause(4)]);
      const house = needs(placeAt(to)).near.filter((u) => u.startsWith("zone:") && !this.world.has(u));
      if (house.length) await this.world.load(house);
    }
    if (this.gone || this.wanted !== stop) return;
    if (atOnce || !this.ready) this.walker.standAt(stop);
    else this.walker.walkTo(stop);
    this.show();
  }

  /** Shaders are built for the buffer they draw into, so that one has to be set meanwhile. */
  async compile(group) {
    const { gl, world, camera, picture } = this;
    const before = gl.getRenderTarget();
    gl.setRenderTarget(picture.target);
    const done = gl.compileAsync(group, camera, world.scene);
    gl.setRenderTarget(before);
    await done;
  }

  /** Draws a new part once, on a single pixel: it is on the graphics card then, and the picture does not stop when it first comes into sight. */
  warm(group) {
    const { gl, camera, picture: { target } } = this;
    const before = gl.getRenderTarget();
    const { autoClear } = gl;
    const all = [group, ...group.children].map((o) => [o, o.visible, o.frustumCulled]);
    for (const [o] of all) Object.assign(o, { visible: true, frustumCulled: false });
    const { z, w } = target.viewport;
    target.viewport.set(0, 0, 1, 1);
    gl.autoClear = false;
    gl.setRenderTarget(target);
    gl.render(group, camera);
    gl.setRenderTarget(before);
    gl.autoClear = autoClear;
    target.viewport.set(0, 0, z, w);
    for (const [o, visible, culled] of all) Object.assign(o, { visible, frustumCulled: culled });
  }

  // ---- where one is

  /** One has come to a place: shows what is seen from it and from the one before, so that nothing vanishes in a doorway. */
  stand(id, atOnce = false) {
    if (id !== this.here) {
      this.last = atOnce ? id : this.here;
      this.here = id;
      const seen = (p) => (p ? [...places.places[p].near, ...places.places[p].far] : []);
      this.world.see([...seen(id), ...seen(this.last)]);
      if (this.ready) this.enter(this.camera.position).catch(() => {});
      this.world.keepMirrors(once([id, ...places.places[id].near.map(zoneOf)].map(reflectionOf)), this.phone ? 5 : 12);
    }
    if (atOnce) {
      const { e, t } = this.light();
      this.exposure = e;
      this.tint = [...t];
    }
  }

  /**
   * Brightness and white balance: set by eye for the view of a stop, otherwise the same everywhere in a place. Near a
   * passage the place on the other side counts as well, the more so if one looks there, so that nobody walks into a black
   * hall or out into a white garden.
   */
  light() {
    const { walker, here } = this;
    const { stop } = walker;
    if (!walker.walking && !walker.free && placeAt(PLACES_TO_STAND[stop].position) === here) return places.stops[stop];
    const { x, y, z } = this.camera.position;
    const own = { e: brightness(places.places[here], x, z), t: places.places[here].t };
    const ahead = [-Math.sin(walker.yaw), -Math.cos(walker.yaw)];
    let share = 0;
    let other = own;
    for (const { to, at, across, e } of PASSAGES[here] ?? []) {
      const near = 1 - Math.hypot(at[0] - x, at[1] - y, at[2] - z) / (e > own.e ? 1.6 : 3);
      if (near <= 0) continue;
      const facing = 0.5 + 0.5 * clamp(1.4 * (ahead[0] * across[0] + ahead[1] * across[1]), -1, 1);
      const s = near * near * (3 - 2 * near) * (0.2 + 0.6 * facing);
      if (s > share) [share, other] = [s, { e, t: places.places[to].t }];
    }
    return { e: own.e * (other.e / own.e) ** share, t: own.t.map((v, i) => v + (other.t[i] - v) * share) };
  }

  // ---- drawing

  show() { this.invalidate(); }

  /** One frame. Returns true while more frames are needed. */
  frame(dt) {
    if (!this.ready || this.gone) return false;
    const step = Math.min(dt, 0.05);
    const moving = this.walker.update(step);
    // eyes get used to the light of the place one is in, not to that of the place one goes to; a jump is no change of place
    this.stand(placeAt(this.walker.standing), this.walker.cover > 0.98);
    const light = this.light();
    this.exposure = Math.exp(damp(Math.log(this.exposure), Math.log(light.e), 4, step));
    this.tint = this.tint.map((v, i) => damp(v, light.t[i], 4, step));
    const settled = Math.abs(Math.log(this.exposure / light.e)) < 0.004;
    if (settled) {
      this.exposure = light.e;
      this.tint = [...light.t];
    }
    this.measure(dt, moving);
    this.draw(!moving && settled);
    return moving || !settled;
  }

  draw(still) {
    const { gl, world, picture } = this;
    const ratio = still ? this.sharp : this.quick;
    if (gl.getPixelRatio() !== ratio) gl.setPixelRatio(ratio);
    picture.setExposure(this.exposure, this.tint);
    world.shadeWindows(this.exposure);
    world.leaveOut(this.camera);
    picture.draw(world.scene, this.camera);
  }

  /** Fewer pixels while moving if frames take too long, more again if there is time to spare. */
  measure(dt, moving) {
    if (!moving || dt > 0.25) {
      this.times.length = 0;
      return;
    }
    this.times.push(dt);
    if (this.times.length < 20) return;
    const usual = [...this.times].sort((a, b) => a - b)[10];
    this.times.length = 0;
    if (usual > 1 / 42) this.quick = clamp(this.quick * 0.8, this.slowest, this.sharp);
    else if (usual < 1 / 57 && this.quick < this.sharp) this.quick = clamp(this.quick * 1.08, this.slowest, this.sharp);
  }

  // ---- markers

  /** Where the markers of this stop lie on the picture, in pixels. */
  marks(width, height) {
    if (this.walker.walking || !this.ready) return [];
    return (MARKS[this.walker.stop] ?? []).map(({ to, at }) => {
      const p = this.spot.set(...at);
      const far = p.distanceTo(this.camera.position);
      p.project(this.camera);
      return { to, far, x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height, ahead: p.z < 1 };
    });
  }

  dispose() {
    this.gone = true;
    this.picture.dispose();
    this.world.dispose();
  }
}
