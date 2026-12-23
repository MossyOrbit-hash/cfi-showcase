// Reflection pictures of the places. The files hold a view all round, brightness as sqrt(x g / (1 + x g)) with a factor g
// for every place. Here they become linear again, in the shape three.js makes reflections from.
import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, Mesh, NoBlending,
  OrthographicCamera, RawShaderMaterial, RepeatWrapping, WebGLRenderTarget,
} from "three";

export function sheet(fragmentShader, uniforms) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = new RawShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending,
    vertexShader: "precision highp float; attribute vec3 position; varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4( position, 1.0 ); }",
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export const FLAT = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

export function unfold(renderer, picture, gain, width) {
  const target = new WebGLRenderTarget(width, width / 2, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, generateMipmaps: false });
  target.texture.mapping = EquirectangularReflectionMapping;
  const mesh = sheet(`precision highp float; varying vec2 at; uniform sampler2D picture; uniform float gain;
    void main() { vec3 v = min( texture2D( picture, at ).rgb, 0.992 ); v *= v; gl_FragColor = vec4( v / ( 1.0 - v ) / gain, 1.0 ); }`, { picture: { value: picture }, gain: { value: gain } });
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(mesh, FLAT);
  renderer.setRenderTarget(before);
  mesh.geometry.dispose();
  mesh.material.dispose();
  return target;
}
