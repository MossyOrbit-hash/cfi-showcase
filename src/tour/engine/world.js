// The building and everything in it: loads it part by part, puts light on it, shows what can be seen from where one is.
// Units: sky, light:0 (a light map), zone:hall (building), things:hall (furniture, people), mirror:hall (reflections).
import { BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Quaternion, Scene, Sphere, Vector2, Vector3 } from "three";
import { BakedLight } from "./bakedLight.js";
import { decodePicture, fetchFile, index, makeTexture, places } from "./files.js";
import { innerPane, openDoor, outerPane, PALE_SKY } from "./glass.js";
import { unfold } from "./mirror.js";
import { atLeast, pile } from "./piles.js";
import { makeSky } from "./sky.js";
import { makeTreeline } from "./treeline.js";
import { buildingSurface, insideRoom, plainThing, texturedThing } from "./surfaces.js";
import { Reader, readLight, readMesh, unzip } from "./unpack.js";
import { openAir, PLACES, REFLECTIONS, reflectionOf, UNDER } from "./places.js";

const pause = () => new Promise((done) => setTimeout(done));

/**
 * Daylight is many times stronger than the light in a room, more than a screen can show. As with a photographer's filter,
 * windows hold back daylight for someone inside and let the rooms look a little brighter from outside.
 */
const contrast = (exposure) => (exposure < 5 ? Math.min(5 / exposure, 4) : Math.min(exposure / 5, 50));
const vector = (v) => new Vector3(v[0], v[1], v[2]);

// Shiny coats take their reflections from the same room picture, so they must dim with the room as well.
function coatsToo(material) {
  if (!material.clearcoat) return;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("clearcoatRadiance += getIBLRadiance(", "clearcoatRadiance += bakedReflectionScale * getIBLRadiance(");
  };
  material.customProgramCacheKey = () => `${key}|coat`;
}

function toGeometry(mesh) {
  const g = new BufferGeometry();
  g.setIndex(new BufferAttribute(mesh.index, 1));
  g.setAttribute("position", new BufferAttribute(mesh.position, 3));
  g.setAttribute("normal", new BufferAttribute(mesh.normal, 4, true));
  if (mesh.uv) g.setAttribute("uv", new BufferAttribute(mesh.uv, 2));
  if (mesh.uv1) g.setAttribute("uv1", new BufferAttribute(mesh.uv1, 2, true));
  if (mesh.color) g.setAttribute("color", new BufferAttribute(mesh.color, 4, true));
  if (mesh.surface) g.setAttribute("surface", new BufferAttribute(mesh.surface, 4, true));
  if (mesh.far) g.userData.far = mesh.far;
  return g;
}

/** The same vertices with the simpler shape. */
function simpler(geometry) {
  if (!geometry.userData.far) return geometry;
  const g = new BufferGeometry();
  g.setIndex(new BufferAttribute(geometry.userData.far, 1));
  for (const name in geometry.attributes) g.setAttribute(name, geometry.attributes[name]);
  return g;
}

/** A part of a mesh: same buffers, its own range of triangles and its own size. */
function partOf(geometry, start, count) {
  const g = new BufferGeometry();
  g.setIndex(geometry.index);
  for (const name in geometry.attributes) g.setAttribute(name, geometry.attributes[name]);
  g.setDrawRange(start, count);
  const { position } = geometry.attributes;
  const low = new Vector3(Infinity, Infinity, Infinity);
  const high = low.clone().negate();
  const p = new Vector3();
  for (let i = start; i < start + count; i++) {
    p.fromBufferAttribute(position, geometry.index.getX(i));
    low.min(p);
    high.max(p);
  }
  const middle = low.clone().add(high).multiplyScalar(0.5);
  g.boundingSphere = new Sphere(middle, high.distanceTo(middle));
  return g;
}

/** From the index: position, turn (one angle or three), scale (none, one or three). */
function placed(v) {
  const tilted = v.length > 5;
  const [x = 1, y = x, z = x] = v.slice(tilted ? 6 : 4);
  const turn = tilted ? new Euler(v[3], v[4], v[5]) : new Euler(0, v[3], 0);
  return new Matrix4().compose(vector(v), new Quaternion().setFromEuler(turn), new Vector3(x, y, z));
}

// Copies of a tree share their shape on the graphics card; for smaller things one large mesh is quicker.
const MANY = 60000;

export class World {
  /**
   * mirrorSize: pixels of a reflection picture's side; anisotropy: sharpness of floors at a flat angle;
   * finest: furniture smaller than this many pixels is left out; slack: by so many pixels a simpler shape may be off;
   * single: every model stays a mesh of its own.
   */
  constructor(renderer, { anisotropy = 4, mirrorSize = 256, pictureSize = 4096, finest = 2.5, slack = 0.6, single = false } = {}) {
    this.renderer = renderer;
    this.anisotropy = anisotropy;
    this.mirrorSize = mirrorSize;
    this.pictureSize = pictureSize;
    this.finest = finest;
    this.slack = slack;
    this.size = new Vector2();
    this.single = single;
    this.scene = new Scene();
    this.scene.matrixWorldAutoUpdate = false;
    this.stopLoading = new AbortController();
    this.units = new Map();
    this.pictures = new Map();
    this.models = new Map();
    this.surfaces = new Map();
    this.things = new Map();
    this.lights = [];
    this.groups = new Map();
    this.windows = [];
    this.lamps = [];
    this.piles = [];
    this.crowds = [];
    this.arrived = new Map();
    this.wholes = new Map();
    this.pmrem = new PMREMGenerator(renderer);
    this.mirrors = new Map(REFLECTIONS.map((id) => [id, {
      id, at: vector(PLACES[id].at), low: vector(PLACES[id].mirrorLow ?? PLACES[id].low), high: vector(PLACES[id].mirrorHigh ?? PLACES[id].high), map: null, shared: { value: null }, target: null, materials: new Set(), used: 0,
      // for windows, which mirror the picture itself
      sharp: openAir(id) && { picture: { value: PALE_SKY.value }, gain: { value: PALE_SKY.gain }, at: vector(PLACES[id].at), low: vector((PLACES[id].garden ?? PLACES[id]).low), high: vector((PLACES[id].garden ?? PLACES[id]).high) },
    }]));
    for (const mirror of this.mirrors.values()) {
      const { meets } = PLACES[mirror.id];
      if (meets) mirror.meets = { room: this.mirrors.get(meets.place), line: new Vector3(meets.axis, meets.from, meets.to) };
    }
  }

  // ---- files

  /** The files of a unit as the server has them. */
  filesOf(unit) { return this.partsOf(unit).map((f) => index.joined?.[f]?.[0] ?? f); }

  partsOf(unit) {
    const [kind, id] = unit.split(":");
    if (kind === "sky") return [index.sky.file, index.trees?.file].filter(Boolean);
    if (kind === "mirror") return places.mirrors[id] ? [places.mirrors[id].file] : [];
    if (kind === "light") {
      const a = index.atlases[id];
      return [a.file, a.curves, a.fine, a.relief?.packed].filter(Boolean);
    }
    if (kind === "zone") {
      const zone = index.building[id];
      const files = zone.meshes.flatMap(({ m }) => [...Object.values(index.table[m].maps ?? {}), index.table[m].variation?.map]);
      return [zone.file, ...files, ...zone.meshes.flatMap((m) => (m.a === null ? [] : this.partsOf(`light:${m.a}`)))].filter(Boolean);
    }
    const zone = index.props[id];
    return [zone.file, ...zone.items.flatMap(({ model }) => {
      const { file, parts } = index.models[model];
      return [file, ...parts.flatMap(({ m }) => (m < 0 ? [] : [index.materials[m].map, index.materials[m].n, index.materials[m].o]))];
    })].filter(Boolean);
  }

  sizeOf(units) {
    return [...new Set(units.flatMap((u) => this.filesOf(u)))].reduce((sum, f) => sum + (index.bytes[f] ?? places.bytes[f]), 0);
  }

  /** A file, or its part of the file it was joined into. */
  async file(name) {
    const part = index.joined?.[name];
    if (!part) return this.fetch(name);
    const [whole, from, to] = part;
    if (!this.wholes.has(whole)) {
      const job = this.fetch(whole);
      job.catch(() => this.wholes.delete(whole));
      this.wholes.set(whole, job);
    }
    return (await this.wholes.get(whole)).slice(from, to, name.endsWith(".webp") ? "image/webp" : "");
  }

  fetch(name) {
    return fetchFile(name, this.stopLoading.signal, (bytes) => {
      this.arrived.set(name, bytes);
      this.onArrive?.();
    });
  }

  async bytes(name) {
    return unzip(new Uint8Array(await (await this.file(name)).arrayBuffer()));
  }

  picture(name, options = {}) {
    const key = `${name}|${options.kind ?? "srgb"}|${options.size ?? ""}`;
    if (!this.pictures.has(key)) {
      const job = this.file(name)
        .then((blob) => decodePicture(blob, name, { largest: this.pictureSize < 1024 && name.startsWith("t-who") ? 256 : this.pictureSize, ...options })) // many figures: small pictures on phones
        .then((image) => {
          const texture = makeTexture(image, { anisotropy: this.anisotropy, name, ...options });
          if (!this.gone) this.renderer.initTexture(texture); // to the graphics card now, one by one, not all in one frame
          return texture;
        });
      job.catch(() => this.pictures.delete(key)); // so that a later try can fetch it again
      this.pictures.set(key, job);
    }
    return this.pictures.get(key);
  }

  // ---- loading

  /** Loads units (once each). onProgress(bytes so far, bytes in all). */
  async load(units, onProgress) {
    const files = [...new Set(units.flatMap((u) => this.filesOf(u)))];
    const bytes = (f) => index.bytes[f] ?? places.bytes[f];
    const total = files.reduce((sum, f) => sum + bytes(f), 0);
    let last = -1;
    const report = () => {
      const done = files.reduce((sum, f) => sum + Math.min(bytes(f), this.arrived.get(f) ?? 0), 0);
      const percent = Math.floor((done / total) * 100);
      if (percent !== last) onProgress?.(done, total);
      last = percent;
    };
    const before = this.onArrive;
    if (onProgress) this.onArrive = report;
    report();
    try {
      await Promise.all(units.map((u) => this.unit(u)));
    } finally {
      if (onProgress) this.onArrive = before;
    }
  }

  has(unit) { return this.groups.has(unit); }

  unit(name) {
    if (!this.units.has(name)) {
      const [kind, id] = name.split(":");
      const make = { sky: () => this.loadSky(), light: () => this.loadLight(Number(id)), zone: () => this.loadZone(id), things: () => this.loadThings(id), mirror: () => this.loadMirror(id) }[kind];
      const job = make();
      job.catch(() => this.units.delete(name));
      this.units.set(name, job);
    }
    return this.units.get(name);
  }

  async loadSky() {
    const { trees } = index;
    const [picture, belt] = await Promise.all([this.picture(index.sky.file, { kind: "plain", largest: Math.max(1024, this.pictureSize) }), trees && this.picture(trees.file, { largest: Math.max(1536, this.pictureSize) })]);
    this.sky = makeSky(picture, index.sky.rows);
    this.scene.add(this.sky);
    if (belt) {
      this.trees = makeTreeline(belt, trees);
      this.trees.updateMatrixWorld(true);
      this.scene.add(this.trees);
    }
    // the floors of two rooms do not meet to the last bit: without something dark below, the bright sky glints through
    for (const [[x0, z0], [x1, z1]] of UNDER) this.scene.add(new Mesh(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -0.02, (z0 + z1) / 2), new MeshBasicMaterial({ color: 0x0b0b0c })));
    // until a place's own picture is there, things outside reflect the open sky and things inside a dim grey room
    const alone = new Scene();
    alone.add(makeSky(picture, index.sky.rows));
    this.open = this.pmrem.fromScene(alone, 0, 0.1, 100, { size: this.mirrorSize });
    alone.clear();
    alone.background = new Color(0.02, 0.02, 0.02);
    this.dim = this.pmrem.fromScene(alone, 0, 0.1, 100, { size: this.mirrorSize });
    for (const mirror of this.mirrors.values()) if (!mirror.map) this.setReflection(mirror, this.standIn(mirror.id));
  }

  async loadLight(number) {
    const a = index.atlases[number];
    const [images, strips] = await Promise.all([
      Promise.all([a.file, a.curves, a.fine].map(async (f) => decodePicture(await this.file(f), f))),
      a.relief ? this.bytes(a.relief.packed).then((b) => new Int8Array(b.buffer, b.byteOffset, b.length)) : null,
    ]);
    const only = (x) => index.atlases.map((_, i) => (i === number ? x : null));
    const light = new BakedLight({ sun: index.sun, atlases: only(a) }, only(images), null, { anisotropy: this.anisotropy, reflections: 1, strips: only(strips) });
    this.lights.push(light);
    return light;
  }

  /** side: for panes in the outer skin, "out" for the face that looks into the open air and "in" for the other one. */
  async surface(key, mirror, side) {
    const id = `${key}@${mirror.id}${side ?? ""}`;
    if (!this.surfaces.has(id)) {
      this.surfaces.set(id, (async () => {
        const entry = index.table[key];
        if (entry.open) return openDoor(entry);
        if (entry.kind === "glass") return side === "out" ? outerPane(entry, mirror.sharp) : insideRoom(innerPane(entry, side ? 0.02 : 0.08), mirror);
        const at = { size: entry.size_m, flip: true };
        const roles = Object.entries(entry.maps ?? {}).map(async ([role, file]) => [role, await this.picture(file, { ...at, kind: role === "color" ? "srgb" : "data" })]);
        if (entry.variation && entry.maps) roles.push(this.picture(entry.variation.map, { flip: true, kind: entry.variation.filter === "nearest" ? "cells" : "data" }).then((t) => ["variation", t]));
        return insideRoom(buildingSurface(key, entry, Object.fromEntries(await Promise.all(roles))), mirror, mirror.meets);
      })());
    }
    return this.surfaces.get(id);
  }

  async loadZone(id) {
    const entry = index.building[id];
    const group = new Group();
    group.name = `zone:${id}`;
    const [bytes] = await Promise.all([this.bytes(entry.file), this.unit("sky")]);
    const reader = new Reader(bytes);
    for (const d of entry.meshes) {
      const geometry = toGeometry(readMesh(reader, d));
      const light = d.a === null || !d.l ? null : await this.unit(`light:${d.a}`);
      const ranges = d.g ?? [[null, 0, geometry.index.count]]; // room, triangles, for glass also what it mirrors and its side
      const mirrorOf = ([room, , , faces]) => this.mirrors.get(faces ?? reflectionOf(room ?? id));
      const whole = new Mesh(geometry, await this.surface(d.m, mirrorOf(ranges[0]), ranges[0][4]));
      whole.userData.atlas = d.a;
      if (light) light.applyToBuilding(whole);
      const relief = Boolean(geometry.attributes.bakedRelief);
      for (const range of ranges) {
        const [room, start, count, , side] = range;
        const mirror = mirrorOf(range);
        const mesh = d.g ? new Mesh(partOf(geometry, start, count), await this.surface(d.m, mirror, side)) : whole;
        if (d.g && light) mesh.material = light.material(mesh.material, d.a, relief);
        mesh.name = room ? `${d.name}:${room}` : d.name;
        mesh.userData.seenAs = room ? `${group.name}/${room}` : group.name;
        if (d.m.startsWith("glass")) mesh.renderOrder = 11;
        if (side) this.windows.push({ mesh, side, clear: mesh.material.blendColor.clone() });
        if (index.table[d.m].emissive) this.lamps.push({ mesh, full: mesh.material.emissiveIntensity });
        this.reflects(mesh.material, mirror);
        group.add(mesh);
      }
    }
    await this.add(group);
  }

  model(name) {
    if (!this.models.has(name)) {
      this.models.set(name, (async () => {
        const entry = index.models[name];
        const reader = new Reader(await this.bytes(entry.file));
        return entry.parts.map((d) => toGeometry(readMesh(reader, d)));
      })());
    }
    return this.models.get(name);
  }

  async thing(number, hasColor, mirror) {
    const id = `${number}|${hasColor}|${mirror.id}`;
    if (!this.things.has(id)) {
      this.things.set(id, (async () => {
        if (number < 0) return insideRoom(plainThing(), mirror);
        const e = index.materials[number];
        if (e.g) return insideRoom(innerPane({ transmittance_rgb: e.c.slice(0, 3).map((v) => v * 0.9), roughness: { mean: e.r } }, 0.05), mirror);
        const load = async (role, file) => [role, await this.picture(file, { kind: role === "map" ? "srgb" : "data" })];
        const pictures = Object.fromEntries(await Promise.all(["map", "n", "o"].filter((r) => e[r]).map((r) => load(r, e[r]))));
        return insideRoom(texturedThing(e, pictures, hasColor), mirror);
      })());
    }
    return this.things.get(id);
  }

  async loadThings(id) {
    const entry = index.props[id];
    const group = new Group();
    group.name = `things:${id}`;
    const [bytes] = await Promise.all([this.bytes(entry.file), this.unit("sky")]);
    const mirror = this.mirrors.get(reflectionOf(id));
    let offset = 0;
    const items = entry.items.map(({ k, model, i }) => ({
      name: k, instances: i.length,
      parts: index.models[model].parts.map(({ n, unlit }) => {
        const part = { node: model, vertices: n, offset: unlit ? null : offset };
        if (!unlit) offset += n * i.length;
        return part;
      }),
    }));
    const light = new BakedLight({ sun: index.sun, atlases: [], props: { sun: index.propSun, items } }, [], readLight(new Reader(bytes), offset, index.propRange), { reflections: 1 });
    this.lights.push(light);
    const piles = new Map();
    for (const { k, model, i } of entry.items) {
      const geometries = await this.model(model);
      const { parts } = index.models[model];
      const copies = i.map(placed);
      for (let p = 0; p < parts.length; p++) {
        const surface = [parts[p].m, Boolean(parts[p].c), mirror];
        if (this.single || (copies.length > 2 && copies.length * parts[p].n > MANY)) {
          const mesh = new InstancedMesh(geometries[p], await this.thing(...surface), copies.length);
          copies.forEach((matrix, n) => mesh.setMatrixAt(n, matrix));
          light.applyToInstances(mesh, k, p);
          this.furnish(group, mesh, `${k}:${p}`, mirror);
          mesh.computeBoundingBox();
          this.crowds.push({ mesh, whole: geometries[p], simple: simpler(geometries[p]) });
          continue;
        }
        // glass and lamps, on which the bake puts no light, only mirror the room
        const { n: vertices, unlit } = parts[p];
        const key = [...surface.slice(0, 2), unlit].join("|");
        if (!piles.has(key)) piles.set(key, { surface, unlit, pieces: [] });
        copies.forEach((matrix, n) => piles.get(key).pieces.push({ geometry: geometries[p], matrix, light: () => (unlit ? new Uint16Array(vertices * 4) : light.vertices(k, p, n)) }));
      }
      await pause();
    }
    for (const [key, { surface, unlit, pieces }] of piles) {
      const material = await this.thing(...surface);
      const mesh = new Mesh(pile(pieces), unlit ? material : light.lit(material));
      this.furnish(group, mesh, `pile:${key}`, mirror);
      this.piles.push(mesh);
      await pause();
    }
    await this.add(group);
  }

  furnish(group, mesh, name, mirror) {
    mesh.name = `${group.name.slice(7)}/${name}`;
    mesh.userData.seenAs = group.name;
    coatsToo(mesh.material);
    if (mesh.material.transparent) mesh.renderOrder = 4;
    this.reflects(mesh.material, mirror);
    group.add(mesh);
  }

  /** Puts a finished group into the scene. prepare, if set, builds its shaders first, so that the picture does not stop. */
  async add(group) {
    group.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
    group.updateMatrixWorld(true);
    await this.prepare?.(group);
    if (this.gone) return;
    this.groups.set(group.name, group);
    this.show(group);
    this.scene.add(group);
    this.onChange?.(group);
  }

  // ---- what can be seen

  /** Shows only these parts (names of units, or unit/room for a room of the building). null: everything. */
  see(names) {
    this.seen = names && new Set(names);
    for (const group of this.groups.values()) this.show(group);
  }

  show(group) {
    let any = false;
    for (const mesh of group.children) {
      mesh.visible = !this.seen || this.seen.has(mesh.userData.seenAs);
      any ||= mesh.visible;
    }
    group.visible = any;
  }

  /** Leaves out what would be too small to see, and draws simpler shapes where the difference is below a pixel. */
  leaveOut(camera) {
    const pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / this.renderer.getDrawingBufferSize(this.size).y; // width of a pixel, one metre away
    const simple = index.far / (pixel * this.slack);
    for (const { geometry, visible, parent } of this.piles) {
      if (!visible || !parent?.visible) continue;
      const away = geometry.boundingBox.distanceToPoint(camera.position);
      atLeast(geometry, pixel * this.finest * away, away > simple);
    }
    for (const c of this.crowds) c.mesh.geometry = c.mesh.boundingBox.distanceToPoint(camera.position) > simple ? c.simple : c.whole;
  }

  // ---- reflections

  standIn(id) { return (openAir(id) ? this.open : this.dim).texture; }

  reflects(material, mirror) {
    if (mirror.materials.has(material) || !material.isMeshStandardMaterial) return;
    material.envMap = mirror.map;
    mirror.materials.add(material);
  }

  setReflection(mirror, texture) {
    mirror.map = mirror.shared.value = texture;
    for (const m of mirror.materials) m.envMap = texture;
  }

  /** Reflections of a place from its picture, which was made beforehand from the same model. */
  async loadMirror(id) {
    const entry = places.mirrors[id];
    if (!entry) return;
    const [image] = await Promise.all([this.file(entry.file).then((blob) => decodePicture(blob, entry.file)), this.unit("sky")]);
    if (this.gone) return;
    const picture = makeTexture(image, { kind: "plain", name: entry.file });
    const flat = unfold(this.renderer, picture, entry.gain, this.mirrorSize * 4);
    this.mirrorTo(id, this.pmrem.fromEquirectangular(flat.texture), picture, entry.gain);
    flat.dispose();
    if (openAir(id)) return;
    picture.dispose();
    image.close?.();
  }

  /** target: reflections for rough and smooth surfaces. picture, gain: the picture itself, for windows. */
  mirrorTo(id, target, picture, gain) {
    const mirror = this.mirrors.get(id);
    this.setReflection(mirror, target.texture);
    mirror.target?.dispose();
    mirror.target = target;
    if (!mirror.sharp || !picture) return;
    mirror.sharp.picture.value = picture;
    mirror.sharp.gain.value = gain;
  }

  /** Lets go of the reflections of places that were not needed for the longest time. */
  keepMirrors(wanted, most) {
    this.turn = (this.turn ?? 0) + 1;
    for (const id of wanted) if (this.mirrors.has(id)) this.mirrors.get(id).used = this.turn;
    const held = [...this.mirrors.values()].filter((m) => m.target).sort((a, b) => b.used - a.used);
    for (const mirror of held.slice(most)) {
      if (mirror.used === this.turn || mirror.sharp) continue;
      this.setReflection(mirror, this.standIn(mirror.id));
      mirror.target.dispose();
      mirror.target = null;
      this.units.delete(`mirror:${mirror.id}`);
    }
  }

  /**
   * Sets the windows for the brightness of the picture. evenly: as things look in a mirror, where both sides are seen at once.
   * From outside the far side of the house is drawn before the near one, from inside the other way round.
   * Lamps are drawn no brighter than white: beyond that only their edges would change, from smooth to jagged.
   */
  shadeWindows(exposure, evenly = false) {
    const k = evenly ? Math.sqrt(contrast(exposure)) : contrast(exposure);
    const near = exposure < 5 ? "out" : "in";
    for (const { mesh, side, clear } of this.windows) {
      mesh.material.blendColor.copy(clear).multiplyScalar(side === "out" ? k : 1 / k);
      mesh.renderOrder = side === near ? 12 : 10;
    }
    for (const { mesh, full } of this.lamps) mesh.material.emissiveIntensity = evenly ? full : Math.min(full, 3.5 / exposure);
  }

  dispose() {
    this.gone = true;
    this.stopLoading.abort();
    this.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    for (const light of this.lights) light.dispose();
    for (const p of this.pictures.values()) p.then((t) => { t.dispose(); t.image?.close?.(); }, () => {});
    for (const m of this.mirrors.values()) {
      m.target?.dispose();
      if (m.sharp && m.sharp.picture.value !== PALE_SKY.value) m.sharp.picture.value.dispose();
    }
    this.open?.dispose();
    this.dim?.dispose();
    this.pmrem.dispose();
  }
}
