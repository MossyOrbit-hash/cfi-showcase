// Materials: the building's surfaces (textures repeat at their real size, uv is in metres) and the furniture.
import { Color, DoubleSide, FrontSide, LinearSRGBColorSpace, MeshPhysicalMaterial, MeshStandardMaterial, ShaderChunk, Vector2 } from "three";

const linear = (rgb) => new Color().setRGB(rgb[0], rgb[1], rgb[2], LinearSRGBColorSpace);

function swap(text, from, to) {
  if (!text.includes(from)) throw new Error(`3D tour: "${from.slice(0, 50)}" is not in this version of three.js`);
  return text.replace(from, to);
}

function extend(material, key, change) {
  const before = material.onBeforeCompile;
  const beforeKey = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    change(shader);
  };
  material.customProgramCacheKey = () => `${beforeKey}|${key}`;
  return material;
}

/**
 * Reflections come from one picture taken in the middle of the room. The lookup is corrected for the room's walls, so
 * that a window's mirror image lies in the floor where it should. meets: the room this one is open to. Near the line
 * between the two (axis, from, to) its picture fades in, or the line would show in the floor.
 */
export function insideRoom(material, probe, meets) {
  material.envMap = probe.map;
  return extend(material, meets ? "rooms" : "room", (shader) => {
    const give = (name, room) => {
      for (const what of ["At", "Low", "High"]) shader.uniforms[name + what] = { value: room[what.toLowerCase()] };
    };
    give("probe", probe);
    let chunk = ShaderChunk.envmap_physical_pars_fragment;
    chunk = swap(chunk, "vec3 getIBLIrradiance(", `uniform vec3 probeAt, probeLow, probeHigh;
	vec3 probeSpot() { return cameraPosition + transformDirectionByInverseViewMatrix( normalize( - vViewPosition ), viewMatrix ) * length( vViewPosition ); }
	vec3 probeTurn( vec3 p, const in vec3 r, const in vec3 at, const in vec3 low, const in vec3 high ) {
		p = clamp( p, low, high );
		vec3 t = max( ( low - p ) / r, ( high - p ) / r );
		return normalize( p + r * min( t.x, min( t.y, t.z ) ) - at );
	}
	${meets ? `uniform samplerCube nextMap;
	uniform vec3 nextAt, nextLow, nextHigh, nextLine;
	float nextShare( const in vec3 p ) { return 1.0 - smoothstep( nextLine.y, nextLine.z, nextLine.x > 1.0 ? p.z : p.x ); }` : ""}
	vec3 getIBLIrradiance(`);
    chunk = swap(chunk, "reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );", `vec3 probeRay = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ), probeP = probeSpot();
			reflectVec = probeTurn( probeP, probeRay, probeAt, probeLow, probeHigh );`);
    if (meets) {
      give("next", meets.room);
      shader.uniforms.nextMap = meets.room.shared;
      shader.uniforms.nextLine = { value: meets.line };
      chunk = swap(chunk, "vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );", `vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			envMapColor = mix( envMapColor, textureLod( nextMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD ), nextShare( probeSpot() ) );`);
      chunk = swap(chunk, "vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );", `vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			envMapColor = mix( envMapColor, textureLod( nextMap, envMapRotation * probeTurn( probeP, probeRay, nextAt, nextLow, nextHigh ), roughnessToMip( roughness ) ), nextShare( probeP ) );`);
    }
    shader.fragmentShader = swap(shader.fragmentShader, "#include <envmap_physical_pars_fragment>", chunk);
  });
}

const SHUFFLED = ["map_fragment", "normal_fragment_maps", "roughnessmap_fragment", "metalnessmap_fragment", "aomap_fragment"];

// Large surfaces are multiplied by a slow variation, and the slate floor picks one of its sixteen tiles by chance, mirrored
// or not, so that no pattern shows across the hall.
function withVariation(material, entry, picture) {
  const { variation, size_m: size } = entry;
  const tiles = variation.shuffle;
  const scale = new Vector2(size[0] / variation.size_m[0], size[1] / variation.size_m[1]);
  return extend(material, `varied${tiles || 0}`, (shader) => {
    shader.uniforms.varMap = { value: picture };
    shader.uniforms.varScale = { value: scale };
    shader.uniforms.varStrength = { value: variation.strength };
    let f = swap(shader.fragmentShader, "#include <map_pars_fragment>", "#include <map_pars_fragment>\nuniform sampler2D varMap; uniform vec2 varScale; uniform float varStrength;");
    if (tiles) {
      const n = tiles.toFixed(1);
      for (const name of SHUFFLED) {
        const chunk = ShaderChunk[name]
          .replace("mapN.xy *= normalScale;", "mapN.xy *= normalScale * cellFlip;")
          .replace(/texture2D\( (\w+), v\w+Uv \)/g, "textureGrad( $1, cellUv, cellDx, cellDy )");
        f = f.replace(`#include <${name}>`, chunk);
      }
      f = swap(f, "#ifdef USE_MAP\n\tvec4 sampledDiffuseColor", `vec2 cellPos = vMapUv * ${n}, cellId = floor( cellPos );
vec4 cellRnd = fract( sin( vec4( dot( cellId, vec2( 12.9898, 78.233 ) ), dot( cellId, vec2( 39.346, 11.135 ) ), dot( cellId, vec2( 73.156, 52.235 ) ), dot( cellId, vec2( 26.651, 91.777 ) ) ) ) * 43758.5453 );
vec2 cellTurn = step( 0.5, cellRnd.zw ), cellFlip = 2.0 * cellTurn - 1.0;
vec2 cellUv = ( mod( cellId + floor( ${n} * cellRnd.xy ), ${n} ) + mix( 1.0 - fract( cellPos ), fract( cellPos ), cellTurn ) ) / ${n};
vec2 cellDx = dFdx( vMapUv ) * cellFlip, cellDy = dFdy( vMapUv ) * cellFlip;
#ifdef USE_MAP
	vec4 sampledDiffuseColor`);
    }
    shader.fragmentShader = swap(f, "#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + varStrength * ( 2.0 * texture2D( varMap, vMapUv * varScale ).rgb - 1.0 );");
  });
}

/** One of the building's surfaces. pictures: its textures by role. */
export function buildingSurface(key, entry, pictures) {
  const { maps } = entry;
  const settings = { color: linear(maps?.color ? entry.tint ?? [1, 1, 1] : entry.albedo), roughness: maps?.orm ? 1 : entry.roughness.mean, metalness: maps?.orm ? 1 : entry.metalness };
  if (maps?.color) settings.map = pictures.color;
  if (maps?.normal) {
    settings.normalMap = pictures.normal;
    settings.normalScale = new Vector2(entry.normal_strength, entry.normal_strength);
  }
  if (maps?.orm) settings.aoMap = settings.roughnessMap = settings.metalnessMap = pictures.orm;
  const material = entry.clearcoat
    ? new MeshPhysicalMaterial({ ...settings, clearcoat: entry.clearcoat, clearcoatRoughness: entry.clearcoat_roughness })
    : new MeshStandardMaterial(settings);
  if (entry.emissive) {
    material.emissive.copy(linear(entry.emissive.color));
    material.emissiveIntensity = entry.emissive.intensity_at_sky_scale;
  }
  material.name = key;
  return entry.variation && maps ? withVariation(material, entry, pictures.variation) : material;
}

// Colours of the furniture are stored as square roots, which keeps dark tones apart in 8 bits.
const squareColor = (shader) => {
  shader.vertexShader = swap(shader.vertexShader, "#include <color_vertex>", "#include <color_vertex>\n\tvColor.rgb *= vColor.rgb;");
};

/** Everything without a texture shares one material: colour, roughness, metalness and gloss come with the vertices. */
export function plainThing() {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  material.name = "plain";
  return extend(material, "plain", (shader) => {
    squareColor(shader);
    shader.vertexShader = swap(shader.vertexShader, "#include <common>", "#include <common>\nattribute vec4 surface;\nvarying vec3 vSurface;");
    shader.vertexShader = swap(shader.vertexShader, "#include <begin_vertex>", "#include <begin_vertex>\n\tvSurface = surface.xyz;");
    let f = swap(shader.fragmentShader, "#include <common>", "#include <common>\nvarying vec3 vSurface;");
    f = swap(f, "#include <roughnessmap_fragment>", "float roughnessFactor = roughness * vSurface.x;");
    f = swap(f, "#include <metalnessmap_fragment>", "float metalnessFactor = metalness * vSurface.y;");
    shader.fragmentShader = swap(f, "#include <lights_physical_fragment>", swap(ShaderChunk.lights_physical_fragment, "material.specularColor = vec3( 0.04 );", "material.specularColor = vec3( 0.04 * vSurface.z );"));
  });
}

/** A textured part of the furniture, a machine or a plant. entry: from the index, pictures: by role. */
export function texturedThing(entry, pictures, hasColor) {
  const physical = entry.cc || entry.s !== undefined;
  const material = new (physical ? MeshPhysicalMaterial : MeshStandardMaterial)({ color: linear(entry.c), roughness: entry.r, metalness: entry.m, vertexColors: hasColor, side: entry.d ? DoubleSide : FrontSide });
  material.name = entry.k;
  if (entry.map) material.map = pictures.map;
  if (entry.l) {
    // a screen shines by itself; what falls on it only makes the glass gleam
    material.color.setScalar(0.03);
    material.emissive.setScalar(entry.l);
    material.emissiveMap = pictures.map;
  }
  if (entry.n) {
    material.normalMap = pictures.n;
    material.normalScale.set(entry.ns, entry.ns);
  }
  if (entry.o) {
    material.roughnessMap = material.metalnessMap = pictures.o;
    if (entry.ao) material.aoMap = pictures.o;
  }
  if (entry.a === "mask") {
    material.alphaTest = entry.t;
    material.alphaToCoverage = true;
  }
  if (entry.a === "blend") {
    material.transparent = true;
    material.opacity = entry.c[3];
    material.depthWrite = false;
  }
  if (physical) {
    material.specularIntensity = entry.s ?? 1;
    material.clearcoat = entry.cc ?? 0;
    material.clearcoatRoughness = entry.cr ?? 0;
  }
  return hasColor ? extend(material, "root", squareColor) : material;
}
