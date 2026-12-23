// Panes of glass. Where rooms end and the open air begins, the two sides of a pane differ: from the garden it is a mirror of
// trees and sky with a room behind it, from the room it is a window.
import { ConstantColorFactor, CustomBlending, DataTexture, LinearSRGBColorSpace, Color, MeshBasicMaterial, MeshStandardMaterial, OneFactor, ShaderMaterial, Vector3, ZeroFactor } from "three";

const linear = (rgb) => new Color().setRGB(rgb[0], rgb[1], rgb[2], LinearSRGBColorSpace);

// one pass: picture = mirror image + what is behind the pane x the share that comes through
const oneThrough = (entry) => ({
  transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: ConstantColorFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  blendColor: linear(entry.transmittance_rgb),
});

/** A pane inside the house, or the inner side of a window. shine: share it mirrors when looked at straight. */
export function innerPane(entry, shine) {
  return new MeshStandardMaterial({ color: linear([shine, shine, shine]), metalness: 1, roughness: entry.roughness.mean, ...oneThrough(entry) });
}

/** An open doorway in the outer skin: nothing to see, but the light behind it is balanced like that behind the panes. */
export const openDoor = (entry) => new MeshBasicMaterial({ color: 0, ...oneThrough(entry) });

// until the picture of the garden is there: a pale sky, coded like the picture
const pale = new DataTexture(new Uint8Array([118, 136, 154, 255]), 1, 1);
pale.needsUpdate = true;
export const PALE_SKY = { value: pale, gain: 1 };

/**
 * A window seen from the open air. It mirrors the picture taken in front of the house as sharply as the file allows;
 * low and high: a box as large as the garden, which places the trees at their distance.
 */
export function outerPane(entry, { picture, gain, at, low, high }) {
  return new ShaderMaterial({
    uniforms: { picture, gain, at: { value: at }, low: { value: low }, high: { value: high }, shine: { value: new Vector3(...entry.mirror) } },
    vertexShader: /* glsl */`
      varying vec3 where, facing;
      void main() {
        where = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        facing = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4( where, 1.0 );
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D picture;
      uniform float gain;
      uniform vec3 at, low, high, shine;
      varying vec3 where, facing;
      void main() {
        vec3 n = normalize( facing ), v = normalize( where - cameraPosition );
        vec3 r = reflect( v, n ) + 1e-5, p = clamp( where, low, high ), t = max( ( low - p ) / r, ( high - p ) / r );
        r = normalize( p + r * min( t.x, min( t.y, t.z ) ) - at );
        vec3 x = min( textureLod( picture, vec2( atan( r.z, r.x ) / 6.28318531 + 0.5, asin( clamp( r.y, - 1.0, 1.0 ) ) / 3.14159265 + 0.5 ), 0.0 ).rgb, 0.992 );
        x *= x;
        gl_FragColor = vec4( x / ( 1.0 - x ) / gain * ( shine + ( 1.0 - shine ) * pow( 1.0 - clamp( - dot( v, n ), 0.0, 1.0 ), 5.0 ) ), 1.0 );
      }`,
    ...oneThrough(entry),
  });
}
