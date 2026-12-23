// The trees of the campus behind the garden: one long picture on three rings around the site. The further ring is larger,
// turned and a little paler, so that the edge moves naturally while one walks.
import { BackSide, ClampToEdgeWrapping, CylinderGeometry, Group, Mesh, RepeatWrapping, ShaderMaterial } from "three";

// distance from the middle of the site, how often the picture goes round, height, turn, haze
const RINGS = [[68, 1, 1, 0, 0], [98, 1, 1.18, 0.37, 0.1], [142, 2, 1.12, 0.71, 0.22]];

export function makeTreeline(picture, { low, high, gain, at }) {
  picture.wrapS = RepeatWrapping;
  picture.wrapT = ClampToEdgeWrapping;
  const group = new Group();
  group.name = "treeline";
  for (const [radius, times, tall, turn, haze] of RINGS) {
    const height = (high - low) * tall;
    const geometry = new CylinderGeometry(radius, radius, height, 96, 1, true);
    const material = new ShaderMaterial({
      name: "treeline",
      uniforms: { picture: { value: picture }, times: { value: times }, turn: { value: turn }, haze: { value: haze }, gain: { value: gain } },
      vertexShader: /* glsl */`
        varying vec3 around;
        varying float up;
        void main() {
          around = position;
          up = uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`,
      // the picture lies in two halves, one above the other; it goes round from +x over +z
      fragmentShader: /* glsl */`
        varying vec3 around;
        varying float up;
        uniform sampler2D picture;
        uniform float times, turn, haze, gain;
        void main() {
          float way = fract( atan( around.z, around.x ) * 0.15915494 * times + turn );
          float along = way * 2.0;
          float row = step( 1.0, along );
          // steps of the picture are taken from the direction, which has no seam
          vec2 size = vec2( 2.0 * times * 0.15915494 / dot( around.xz, around.xz ), 0.5 );
          vec2 dx = vec2( ( around.x * dFdx( around.z ) - around.z * dFdx( around.x ) ) * size.x, - dFdx( up ) * size.y );
          vec2 dy = vec2( ( around.x * dFdy( around.z ) - around.z * dFdy( around.x ) ) * size.x, - dFdy( up ) * size.y );
          vec2 spot = vec2( clamp( along - row, 0.0005, 0.9995 ), ( clamp( 1.0 - up, 0.004, 0.996 ) + row ) * 0.5 );
          vec4 c = textureGrad( picture, spot, dx, dy );
          if ( c.a < 0.01 ) discard;
          gl_FragColor = vec4( mix( c.rgb / gain, vec3( 0.52, 0.6, 0.7 ), haze ), c.a );
        }`,
      side: BackSide, transparent: true, depthWrite: false,
    });
    const ring = new Mesh(geometry, material);
    ring.position.set(at[0], low + height / 2, at[1]);
    ring.renderOrder = 3 - radius / 1000; // the furthest first, all before the glass
    ring.frustumCulled = false;
    group.add(ring);
  }
  return group;
}
