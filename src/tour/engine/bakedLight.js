// Baked light for three.js 0.187 (WebGLRenderer). No dependencies besides three.
//
//   const light = await loadBakedLight('/light/light.json', { renderer });
//   light.applyToBuilding(hub.scene);                    // meshes with userData.atlas get their lightmap
//   light.applyToProp(bench.scene.clone(), 'bench', 3);  // instance 3 of the prop called "bench"
//   light.applyToInstances(instancedMesh, 'bench', 0);   // part 0 of the prop, all instances
//
// What the shaders do, for MeshStandardMaterial and MeshPhysicalMaterial:
//   soft light  g = dot(rgb, (0.299, 0.587, 0.114)), c = g + (rgb - g) / colour, E = 2 ^ f * knee * (2 ^ (c * range) - 1):
//               sky + bounces + lamps, as irradiance. knee, range and colour come from the curve map, because every wall
//               and floor has its own curve: knee = 2 ^ (255 r / 2 - 20), range = 255 g / 8, colour = 255 b.
//               f comes from the fine map, which holds what 8 bits lost: f = 0.16 (rgb - 0.5).
//               Strips too narrow for the map, such as wall grooves, multiply it by a factor of their own per vertex.
//               It takes the place of the environment map's diffuse light, so diffuse light is never
//               counted twice. The environment map's reflections are left as they are.
//   sun         visibility V = (1 - alpha) * 255 / 127, used as the shadow of one sun light that goes through three's
//               own RE_Direct. Normal maps and gloss therefore react to sunlight, at no extra shadow pass.
//
// Do not add an AmbientLight, HemisphereLight or a DirectionalLight for the sun: they are in the bake.
import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, Float16BufferAttribute, HalfFloatType, LinearFilter,
  LinearMipmapLinearFilter, NearestFilter, NoColorSpace, RGBAFormat, ShaderChunk, Texture, Vector2, Vector3,
} from 'three';

const swap = (text, from, to, what) => {
  if (!text.includes(from)) throw new Error(`baked light: ${what} not found in this three.js version; runtime.js was written for 0.187`);
  return text.replace(from, to);
};

// ---- shader patch

const PARS = /* glsl */`
uniform vec3 bakedSunColor;
uniform vec3 bakedSunDirection;          // world space, towards the sun
uniform float bakedReflections;          // 0: reflections untouched, 1: scaled to the local light level
#ifdef BAKED_TEXTURE
uniform sampler2D bakedCurves;           // the brightness curve of every piece of the light map
uniform sampler2D bakedFine;             // small correction, smooth
#ifdef BAKED_RELIEF
centroid varying vec2 vBakedRelief;      // light on a narrow strip divided by what the map shows: soft, sun
#endif
#else
centroid varying vec4 vBakedLight;       // rgb soft irradiance, a sun visibility
#endif
`;

const READ = {
  texture: /* glsl */`
		vec4 bakedTexel = texture2D( lightMap, vLightMapUv );
		vec3 bakedCurve = 255.0 * texelFetch( bakedCurves, ivec2( clamp( vLightMapUv, 0.0, 0.99999 ) * vec2( textureSize( bakedCurves, 0 ) ) ), 0 ).rgb;
		vec3 bakedCode = mix( vec3( dot( bakedTexel.rgb, vec3( 0.299, 0.587, 0.114 ) ) ), bakedTexel.rgb, 1.0 / max( bakedCurve.z, 1.0 ) );
		vec3 bakedKnee = exp2( bakedCurve.x * 0.5 - 20.0 + 0.16 * ( texture2D( bakedFine, vLightMapUv ).rgb - 0.5 ) );
		vec3 bakedSoft = bakedKnee * ( exp2( bakedCode * bakedCurve.y * 0.125 ) - 1.0 ) * lightMapIntensity;
		float bakedSun = saturate( ( 1.0 - bakedTexel.a ) * 2.0078740 ) * lightMapIntensity;   // 255 / 127
		#ifdef BAKED_RELIEF
		bakedSoft *= vBakedRelief.x; bakedSun *= vBakedRelief.y;
		#endif`,
  vertex: /* glsl */`
		vec3 bakedSoft = max( vBakedLight.rgb, vec3( 0.0 ) );
		float bakedSun = saturate( vBakedLight.a );`,
};

// three sets the energy compensation of direct highlights only when the scene has lights; ours has none
const COMPENSATION = ShaderChunk.lights_fragment_begin.includes('material.multiScatteringCompensation = ')
  ? 'material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / ( material.dfg.x + material.dfg.y ) - 1.0 );' : '';

const LIGHT = /* glsl */`
		iblIrradiance += bakedSoft;
		${COMPENSATION}
		IncidentLight bakedSunLight;
		bakedSunLight.color = bakedSunColor * bakedSun;
		bakedSunLight.direction = normalize( ( viewMatrix * vec4( bakedSunDirection, 0.0 ) ).xyz );
		bakedSunLight.visible = true;
		if ( bakedSun > 0.0 ) RE_Direct( bakedSunLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		float bakedReflectionScale = 1.0;
		#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		if ( bakedReflections > 0.0 ) {
			// a reflection map taken in the open is too bright in a dim room: scale it by local light / map light
			vec3 bakedAll = bakedSoft + bakedSunLight.color * saturate( dot( geometryNormal, bakedSunLight.direction ) );
			float bakedRatio = luminance( bakedAll ) / max( luminance( getIBLIrradiance( geometryNormal ) ), 1e-4 );
			bakedReflectionScale = mix( 1.0, min( bakedRatio, 1.0 ), bakedReflections );
		}
		#endif
`;

function lightChunk(kind) {
  let c = ShaderChunk.lights_fragment_maps;
  c = swap(c, 'iblIrradiance += getIBLIrradiance( geometryNormal );', '// the diffuse part of the environment map is in the bake', 'the diffuse environment light');
  c = swap(c, 'radiance += iblRadiance;', 'radiance += iblRadiance * bakedReflectionScale;', 'the reflection sum');
  // three's own light map lines are replaced, not kept: the texture holds encoded values
  const a = c.indexOf('#ifdef USE_LIGHTMAP'), b = c.indexOf('#endif', a);
  if (a < 0 || b < 0) throw new Error('baked light: the light map block was not found in this three.js version; runtime.js was written for 0.187');
  return c.slice(0, a) + READ[kind] + LIGHT + c.slice(b + '#endif'.length);
}

const RELIEF_PARS = /* glsl */`
attribute vec4 bakedRelief;
centroid varying vec2 vBakedRelief;
`;
const RELIEF_MAIN = /* glsl */`
	vBakedRelief = vec2( exp2( 3.0 * bakedRelief.x ), 1.0 + bakedRelief.y );
`;
const VERTEX_PARS = /* glsl */`
centroid varying vec4 vBakedLight;
#ifdef USE_INSTANCING
uniform highp sampler2D bakedInstances;  // one row after the other: instance * vertices + vertex
uniform highp ivec2 bakedLayout;         // texture width, vertices per instance
#else
attribute vec4 bakedLight;
#endif
`;
const VERTEX_MAIN = /* glsl */`
#ifdef USE_INSTANCING
	int bakedAt = gl_InstanceID * bakedLayout.y + gl_VertexID;
	vBakedLight = texelFetch( bakedInstances, ivec2( bakedAt % bakedLayout.x, bakedAt / bakedLayout.x ), 0 );
#else
	vBakedLight = bakedLight;
#endif
`;

// source: the material this one was cloned from. clone() drops its shader hook and cache key, so both are taken over here.
// kind: texture (light map), relief (light map and a factor per vertex) or vertex (light per vertex).
function patch(material, source, kind, uniforms) {
  if (!material.isMeshStandardMaterial) throw new Error(`baked light: ${material.type} "${material.name}" is not a MeshStandardMaterial or MeshPhysicalMaterial`);
  const before = source.onBeforeCompile, beforeKey = source.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    const mapped = kind !== 'vertex', define = (mapped ? '#define BAKED_TEXTURE\n' : '') + (kind === 'relief' ? '#define BAKED_RELIEF\n' : '');
    shader.fragmentShader = swap(swap(shader.fragmentShader, '#include <common>', `#include <common>\n${define}${PARS}`, '<common>'), '#include <lights_fragment_maps>', lightChunk(mapped ? 'texture' : 'vertex'), '<lights_fragment_maps>');
    // Antialiasing also asks for points just outside a surface's edge, where the map holds some other surface's light.
    // centroid keeps the lookup inside.
    if (mapped) for (const [stage, chunk] of [['vertexShader', 'uv_pars_vertex'], ['fragmentShader', 'uv_pars_fragment']]) shader[stage] = swap(shader[stage], `#include <${chunk}>`, swap(ShaderChunk[chunk], 'varying vec2 vLightMapUv;', 'centroid varying vec2 vLightMapUv;', 'the light map coordinate'), `<${chunk}>`);
    const [pars, main] = { vertex: [VERTEX_PARS, VERTEX_MAIN], relief: [RELIEF_PARS, RELIEF_MAIN] }[kind] ?? [];
    if (pars) shader.vertexShader = swap(swap(shader.vertexShader, '#include <common>', `#include <common>\n${pars}`, '<common>'), '#include <begin_vertex>', `#include <begin_vertex>\n${main}`, '<begin_vertex>');
  };
  material.customProgramCacheKey = () => `${beforeKey}|baked:${kind}`;
  material.needsUpdate = true;
  return material;
}

// ---- files

// Alpha carries data here, so the browser must not multiply it into the colours. createImageBitmap can be told so.
async function loadImage(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`baked light: ${url} answered ${r.status}`);
  const blob = await r.blob();
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { /* older Safari: no options */ }
  }
  const img = new Image(), src = URL.createObjectURL(blob);
  try { img.src = src; await img.decode(); return img; } finally { URL.revokeObjectURL(src); }
}

// props.bin: a gzip file with five blocks of one byte per vertex. Blocks 1 and 2: a brightness code of 10 bits on a log
// scale, as folded differences; 3 and 4: the red and blue share; 5: sun visibility.
async function unpackProps(buffer, { vertices: n, low, high }) {
  let bytes = new Uint8Array(buffer);
  // some servers and browsers have unpacked it already
  if (bytes.length !== n * 5 && bytes[0] === 31 && bytes[1] === 139) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (bytes.length !== n * 5) throw new Error(`baked light: props.bin holds ${bytes.length} bytes, expected ${n * 5}`);
  const code = new Uint16Array(n), level = Float32Array.from({ length: 1024 }, (_, c) => (c ? 2 ** (low + (c - 1) / 1022 * (high - low)) : 0));
  for (let i = 0, last = 0; i < n; i++) { const z = bytes[i] | bytes[n + i] << 8; code[i] = last = (last + (z & 1 ? -(z + 1) / 2 : z / 2)) & 1023; }
  return { level, code, red: bytes.subarray(n * 2, n * 3), blue: bytes.subarray(n * 3, n * 4), sun: bytes.subarray(n * 4) };
}

// light of some vertices as half floats: rgb soft light, a sun visibility
function decodeVertices({ level, code, red, blue, sun }, at, count) {
  const out = new Uint16Array(count * 4), half = DataUtils.toHalfFloat;
  for (let i = 0, k = at; i < count; i++, k++) {
    const r = red[k] / 255, b = blue[k] / 255, g = Math.max(0, 1 - r - b), t = level[code[k]] / (0.2126 * r + 0.7152 * g + 0.0722 * b);
    out[i * 4] = half(r * t); out[i * 4 + 1] = half(g * t); out[i * 4 + 2] = half(b * t); out[i * 4 + 3] = half(sun[k] / 255);
  }
  return out;
}

// the strips of one atlas: which vertices of which mesh, and where their factors start in the file
function readRelief(relief) {
  let offset = 0;
  return relief.meshes.map((m) => {
    const runs = m.runs.split(' ').map(Number), c = m.check.split(' ').map(Number), start = offset; for (let r = 1; r < runs.length; r += 2) offset += runs[r] * 2;
    return { name: m.name, vertices: m.vertices, runs, start, check: Array.from({ length: c.length / 3 }, (_, i) => c.slice(i * 3, i * 3 + 3)) };
  });
}

const meshesOf = (root) => { const list = []; root.traverse((o) => { if (o.isMesh) list.push(o); }); return list; };

export class BakedLight {
  constructor(index, images, props, { anisotropy = 4, reflections = 0, strips = [] } = {}) {
    this.index = index;
    const dir = new Vector3(...index.sun.direction).normalize();
    this.shared = { bakedSunDirection: { value: dir }, bakedReflections: { value: reflections } };
    this.atlases = index.atlases.map((a, i) => {
      if (!images[i]) return null;
      const [t, k, f] = images[i].map((x) => new Texture(x));
      k.name = a.curves; k.flipY = false; k.colorSpace = NoColorSpace; k.magFilter = k.minFilter = NearestFilter; k.generateMipmaps = false; k.needsUpdate = true;
      f.name = a.fine; f.flipY = false; f.colorSpace = NoColorSpace; f.magFilter = LinearFilter; f.minFilter = LinearMipmapLinearFilter; f.needsUpdate = true;
      t.name = a.file; t.channel = 1; t.flipY = false; t.colorSpace = NoColorSpace; t.premultiplyAlpha = false; t.format = RGBAFormat;
      t.wrapS = t.wrapT = ClampToEdgeWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy;
      t.needsUpdate = true;
      return { texture: t, curves: k, fine: f, strips: strips[i], relief: strips[i] ? readRelief(a.relief) : [], uniforms: { ...this.shared, bakedCurves: { value: k }, bakedFine: { value: f }, bakedSunColor: { value: new Vector3(...a.sun) } } };
    });
    if (props) {
      this.props = { light: props, items: new Map(index.props.items.map((x) => [x.name, x])) };
      this.propUniforms = { ...this.shared, bakedSunColor: { value: new Vector3(...index.props.sun) } };
    }
    this.variants = new Map();
    this.owned = [];
  }

  /** Turn of the whole model in the scene, if it is not placed as modelled. */
  setSunDirection(worldDirection) { this.shared.bakedSunDirection.value.copy(worldDirection).normalize(); return this; }

  #variant(material, key, make) {
    const k = `${material.uuid}|${key}`;
    if (!this.variants.has(k)) { const m = make(material.clone()); m.name = material.name; this.variants.set(k, m); this.owned.push(m); }
    return this.variants.get(k);
  }

  // Factors for the strips of this mesh that are too narrow for the map. The mesh is recognised by its number of vertices
  // and by where four of them lie in the map; a model that was reordered after the bake must not get them.
  #relief(geometry, A) {
    const uv = geometry.attributes.uv1, e = A.relief.find((r) => r.vertices === uv.count && r.check.every(([i, u, v]) => Math.abs(uv.getX(i) - u) < 1e-3 && Math.abs(uv.getY(i) - v) < 1e-3));
    if (!e) return false;
    if (!geometry.attributes.bakedRelief) {
      const data = new Int8Array(uv.count * 4); let at = 0, o = e.start;
      for (let r = 0; r < e.runs.length; r += 2) { at += e.runs[r]; for (let k = 0; k < e.runs[r + 1]; k++, at++, o += 2) { data[at * 4] = A.strips[o]; data[at * 4 + 1] = A.strips[o + 1]; } }
      geometry.setAttribute('bakedRelief', new BufferAttribute(data, 4, true));
    }
    return e.found = true;
  }

  /** The lightmapped version of a material for one atlas. Textures are shared with the original. */
  material(material, atlas, relief = false) {
    const A = this.atlases[atlas];
    if (!A) throw new Error(`baked light: there is no atlas ${atlas}`);
    return this.#variant(material, `atlas ${atlas}${relief ? ' relief' : ''}`, (m) => {
      m.lightMap = A.texture; m.lightMapIntensity = material.lightMapIntensity ?? 1;
      return patch(m, material, relief ? 'relief' : 'texture', A.uniforms);
    });
  }

  /**
   * Gives every mesh under root that has userData.atlas its lightmap. Call it after the final materials are set.
   * Glass and lamps are left alone. skip(mesh) can leave out more.
   */
  applyToBuilding(root, { skip = () => false } = {}) {
    let done = 0; const plain = [];
    for (const mesh of meshesOf(root)) {
      const atlas = mesh.userData.atlas ?? mesh.parent?.userData.atlas;
      if (!Number.isInteger(atlas) || !this.atlases[atlas] || skip(mesh)) continue;
      if (/__(glass|light)_/.test(mesh.name) || !mesh.geometry.attributes.uv1) continue;
      const relief = this.#relief(mesh.geometry, this.atlases[atlas]); if (!relief) plain.push(mesh.userData.name ?? mesh.name);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => this.material(m, atlas, relief)) : this.material(mesh.material, atlas, relief);
      done++;
    }
    const lost = this.atlases.flatMap((a) => a?.relief ?? []).filter((r) => !r.found && plain.includes(r.name));
    if (lost.length) console.warn(`baked light: ${lost.map((r) => r.name).join(', ')}: not the vertices that were baked, so narrow grooves and edges are lit like the face beside them. Bake again from the file you ship.`);
    return done;
  }

  #prop(name) {
    const p = this.props?.items.get(name);
    if (!p) throw new Error(`baked light: no baked prop called "${name}"; there are: ${[...(this.props?.items.keys() ?? [])].join(', ')}`);
    return p;
  }
  #check(mesh, part, name) {
    const n = mesh.geometry.attributes.position.count;
    if (n !== part.vertices) throw new Error(`baked light: "${name}" was baked with ${part.vertices} vertices in part "${part.node}" but the model has ${n}. Bake again from the file you ship.`);
  }

  /** Lights one placed copy of a prop. root: its gltf.scene or a clone of it. */
  applyToProp(root, name, instance = 0) {
    const item = this.#prop(name), meshes = meshesOf(root);
    if (instance >= item.instances) throw new Error(`baked light: "${name}" has ${item.instances} baked instances, asked for number ${instance}`);
    if (meshes.length !== item.parts.length) throw new Error(`baked light: "${name}" was baked with ${item.parts.length} parts but the model has ${meshes.length}`);
    meshes.forEach((mesh, i) => {
      const part = item.parts[i]; this.#check(mesh, part, name);
      if (part.offset === null) return;                         // glass and lamps carry no baked light
      // same buffers as the original, plus this copy's own light
      const g = new BufferGeometry(), src = mesh.geometry;
      g.setIndex(src.index); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
      g.groups = src.groups; g.boundingBox = src.boundingBox; g.boundingSphere = src.boundingSphere; g.morphAttributes = src.morphAttributes; g.drawRange = src.drawRange;
      g.setAttribute('bakedLight', new Float16BufferAttribute(decodeVertices(this.props.light, part.offset + instance * part.vertices, part.vertices), 4));
      mesh.geometry = g; this.owned.push(g);
      const lit = (m) => this.#variant(m, 'prop', (c) => patch(c, m, 'vertex', this.propUniforms));
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(lit) : lit(mesh.material);
    });
    return root;
  }

  /** Lights an InstancedMesh of one part of a prop. Instance i of the mesh must be instance i of props.json. */
  applyToInstances(mesh, name, partIndex = 0) {
    const item = this.#prop(name), part = item.parts[partIndex];
    if (!part) throw new Error(`baked light: "${name}" has no part ${partIndex}`);
    this.#check(mesh, part, name);
    if (part.offset === null) return mesh;
    if (mesh.count > item.instances) throw new Error(`baked light: "${name}" has ${item.instances} baked instances but the mesh draws ${mesh.count}`);
    const n = part.vertices * item.instances, w = Math.min(4096, Math.max(1, n)), h = Math.max(1, Math.ceil(n / w)), data = new Uint16Array(w * h * 4);
    data.set(decodeVertices(this.props.light, part.offset, n));
    const t = new DataTexture(data, w, h, RGBAFormat, HalfFloatType);
    t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; this.owned.push(t);
    const uniforms = { ...this.propUniforms, bakedInstances: { value: t }, bakedLayout: { value: new Vector2(w, part.vertices) } };
    const lit = (m) => this.#variant(m, `instances ${name} ${partIndex}`, (c) => patch(c, m, 'vertex', uniforms));
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(lit) : lit(mesh.material);
    return mesh;
  }

  /** Light of one copy of one part of a prop, four half floats per vertex: for models that are joined into one mesh. */
  vertices(name, partIndex, instance) {
    const part = this.#prop(name).parts[partIndex];
    return decodeVertices(this.props.light, part.offset + instance * part.vertices, part.vertices);
  }

  /** The version of a material for such a mesh. Its geometry holds the light in the attribute bakedLight. */
  lit(material) { return this.#variant(material, 'prop', (c) => patch(c, material, 'vertex', this.propUniforms)); }

  dispose() { this.atlases.forEach((a) => { if (a) for (const t of [a.texture, a.curves, a.fine]) t.dispose(); }); this.owned.forEach((x) => x.dispose()); this.variants.clear(); this.owned = []; }
}

/**
 * url: the light.json written by bake.mjs; the other files are looked up next to it.
 * renderer: optional, uploads the lightmaps right away so the first frame does not stall.
 * reflections: 0 leaves the environment map's reflections as they are, 1 scales them to the local light level.
 */
export async function loadBakedLight(url, { renderer = null, anisotropy = 4, reflections = 0 } = {}) {
  const base = new URL(url, globalThis.location?.href), r = await fetch(base);
  if (!r.ok) throw new Error(`baked light: ${url} answered ${r.status}`);
  const index = await r.json();
  if (index.version !== 4) throw new Error(`baked light: ${url} has format ${index.version}, this runtime.js reads format 4. Bake again.`);
  const at = (f) => new URL(f, base).href;
  const [props, strips, ...images] = await Promise.all([
    index.props ? fetch(at(index.props.file)).then((x) => { if (!x.ok) throw new Error(`baked light: ${index.props.file} answered ${x.status}`); return x.arrayBuffer(); }).then((x) => unpackProps(x, index.props)) : null,
    Promise.all(index.atlases.map((a) => (a?.relief ? fetch(at(a.relief.file)).then((x) => { if (!x.ok) throw new Error(`baked light: ${a.relief.file} answered ${x.status}`); return x.arrayBuffer(); }).then((x) => new Int8Array(x)) : null))),
    ...index.atlases.map((a) => (a ? Promise.all([a.file, a.curves, a.fine].map((f) => loadImage(at(f)))) : null)),
  ]);
  const light = new BakedLight(index, images, props, { anisotropy, reflections, strips });
  if (renderer) light.atlases.forEach((a) => { if (a) for (const t of [a.texture, a.curves, a.fine]) renderer.initTexture(t); });
  return light;
}
