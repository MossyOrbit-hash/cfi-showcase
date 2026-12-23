// The sky behind everything, in real brightness: the picture holds sqrt(x / (1 + x)).
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, LinearFilter, Mesh, ShaderMaterial } from "three";

export function makeSky(picture, [rows, kept]) {
  picture.generateMipmaps = false;
  picture.minFilter = LinearFilter;
  picture.wrapT = ClampToEdgeWrapping;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, 3, -1, 1, -1, 3, 1]), 3));
  const material = new ShaderMaterial({
    name: "sky",
    uniforms: { sky: { value: picture }, part: { value: rows / kept } },
    vertexShader: /* glsl */`
      varying vec3 toSky;
      void main() {
        vec4 far = inverse( projectionMatrix ) * vec4( position, 1.0 );
        toSky = ( vec4( far.xyz / far.w, 0.0 ) * viewMatrix ).xyz;
        gl_Position = vec4( position.xy, 1.0, 1.0 );
      }`,
    fragmentShader: /* glsl */`
      varying vec3 toSky;
      uniform sampler2D sky;
      uniform float part;
      void main() {
        vec3 d = normalize( toSky );
        vec2 at = vec2( atan( d.z, d.x ) * 0.15915494 + 0.5, min( 0.999, ( 0.5 - asin( clamp( d.y, -1.0, 1.0 ) ) * 0.31830989 ) * part ) );
        vec3 v = min( texture2D( sky, at ).rgb, 0.992 );
        v *= v;
        gl_FragColor = vec4( v / ( 1.0 - v ), 1.0 );
      }`,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "sky";
  mesh.frustumCulled = false;
  mesh.renderOrder = 5; // after everything solid, so hidden sky costs nothing
  return mesh;
}
