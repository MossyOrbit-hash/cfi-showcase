// The last step of every frame. The scene is drawn in real brightness; this turns it into what a screen can show, the way
// a camera does: exposure, white balance, a faint veil round bright windows and lamps as every lens has it, and a curve with
// a long shoulder so that bright windows keep their colour.
import { AdditiveBlending, BufferAttribute, BufferGeometry, HalfFloatType, Mesh, NoBlending, OrthographicCamera, RawShaderMaterial, Vector2, Vector3, WebGLRenderTarget } from "three";

const LEVELS = 5; // of the veil, each half as large as the one before
const HEAD = "precision highp float; varying vec2 at; uniform sampler2D from; uniform vec2 step;";

function pass(name, uniforms, fragmentShader, blending = NoBlending) {
  return new RawShaderMaterial({
    name, uniforms, fragmentShader, blending, depthTest: false, depthWrite: false,
    vertexShader: "precision highp float; attribute vec3 position; varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4( position, 1.0 ); }",
  });
}

export class Picture {
  /** veil: strength of the glare, 0 leaves it out; calm: takes out lone sparks. */
  constructor(renderer, { samples = 4, veil = 0.05, calm = true } = {}) {
    this.renderer = renderer;
    this.target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples, resolveDepthBuffer: false, stencilBuffer: false });
    this.size = new Vector2();
    this.exposure = new Vector3(1, 1, 1);
    this.veil = veil;
    this.levels = veil ? Array.from({ length: LEVELS }, () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false })) : [];
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const exposure = { value: this.exposure };
    // four soft samples round the middle; the first time only what is brighter than white, and no single spark
    this.shrink = pass("shrink", { from: { value: null }, step: { value: new Vector2() }, first: { value: 0 }, exposure }, /* glsl */`
      ${HEAD}
      uniform float first; uniform vec3 exposure;
      vec3 look( vec2 by ) {
        vec3 x = max( texture2D( from, at + by * step ).rgb, 0.0 );
        if ( first < 0.5 ) return x;
        x *= exposure * 0.8;
        float peak = max( x.r, max( x.g, x.b ) );
        return x * ( max( peak - 0.9, 0.0 ) / max( peak, 1e-4 ) ) * min( 1.0, 4.0 / max( peak, 1e-4 ) );
      }
      void main() { gl_FragColor = vec4( 0.25 * ( look( vec2( -1.0, -1.0 ) ) + look( vec2( 1.0, -1.0 ) ) + look( vec2( -1.0, 1.0 ) ) + look( vec2( 1.0, 1.0 ) ) ), 1.0 ); }`);
    this.spread = pass("spread", { from: { value: null }, step: { value: new Vector2() } }, /* glsl */`
      ${HEAD}
      vec3 look( float x, float y ) { return texture2D( from, at + vec2( x, y ) * step ).rgb; }
      void main() {
        gl_FragColor = vec4( ( 4.0 * look( 0.0, 0.0 ) + 2.0 * ( look( 1.0, 0.0 ) + look( -1.0, 0.0 ) + look( 0.0, 1.0 ) + look( 0.0, -1.0 ) )
          + look( 1.0, 1.0 ) + look( -1.0, 1.0 ) + look( 1.0, -1.0 ) + look( -1.0, -1.0 ) ) / 16.0, 1.0 );
      }`, AdditiveBlending);
    this.material = pass("picture", { scene: { value: this.target.texture }, exposure, veil: { value: this.levels[0]?.texture ?? null }, strength: { value: veil / LEVELS }, texel: { value: new Vector2() } }, /* glsl */`
      precision highp float;
      uniform sampler2D scene, veil;
      uniform vec3 exposure;
      uniform float strength;
      uniform vec2 texel;
      varying vec2 at;
      vec3 look( vec2 by ) { return max( texture2D( scene, at + by * texel ).rgb, 0.0 ); }
      // Where two walls only touch, the bright sky behind them can shine through as a single white dot. A pixel may be twice
      // as bright as the second brightest of its neighbours: that leaves lines and edges as they are.
      vec3 calm( vec3 x ) {
        const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
        vec2 most = vec2( 0.0 );
        for ( int i = 0; i < 9; i++ ) {
          if ( i == 4 ) continue;
          float y = dot( look( vec2( float( i - ( i / 3 ) * 3 ), float( i / 3 ) ) - 1.0 ), LIGHT );
          most = y > most.x ? vec2( y, most.x ) : vec2( most.x, max( most.y, y ) );
        }
        return x * min( 1.0, ( 2.0 * most.y + 1e-4 ) / max( dot( x, LIGHT ), 1e-5 ) );
      }
      vec3 curve( vec3 x ) { return ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ); }
      void main() {
        vec3 x = look( vec2( 0.0 ) );
        #ifdef CALM
          x = calm( x );
        #endif
        x *= exposure * 0.8;
        if ( strength > 0.0 ) x += strength * texture2D( veil, at ).rgb;
        float peak = max( x.r, max( x.g, x.b ) );
        // each channel on its own turns bright colours pale, all together keeps them too strong: some of both
        vec3 c = mix( x * ( curve( vec3( peak ) ).r / max( peak, 1e-5 ) ), curve( x ), 0.6 );
        c = clamp( c, 0.0, 1.0 );
        c = mix( 12.92 * c, 1.055 * pow( max( c, 0.0031308 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
        // a little noise below the last bit keeps smooth walls free of bands
        float grain = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
        gl_FragColor = vec4( c + ( grain - 0.5 ) / 255.0, 1.0 );
      }`);
    if (calm) this.material.defines = { CALM: 1 };
    this.sheet = new Mesh(geometry, this.material);
    this.sheet.frustumCulled = false;
    this.flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  /** light: exposure, tint: white balance as three factors. */
  setExposure(light, tint) { this.exposure.set(tint[0], tint[1], tint[2]).multiplyScalar(light); }

  draw(scene, camera) {
    const { renderer, size, target } = this;
    renderer.getDrawingBufferSize(size);
    if (target.width !== size.x || target.height !== size.y) {
      target.setSize(size.x, size.y);
      this.material.uniforms.texel.value.set(1 / size.x, 1 / size.y);
      this.levels.forEach((level, i) => level.setSize(Math.max(2, size.x >> (i + 2)), Math.max(2, size.y >> (i + 2))));
    }
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    if (this.veil) this.glare();
    this.run(this.material, null);
  }

  run(material, to) {
    this.sheet.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.sheet, this.flat);
  }

  /** What is brighter than white, spread wide: made smaller step by step, then all steps added up again. */
  glare() {
    const { renderer, levels, shrink, spread } = this;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    let from = this.target;
    for (const level of levels) {
      shrink.uniforms.from.value = from.texture;
      shrink.uniforms.first.value = from === this.target ? 1 : 0;
      shrink.uniforms.step.value.set(1 / from.width, 1 / from.height);
      this.run(shrink, level);
      from = level;
    }
    for (let i = levels.length - 1; i > 0; i--) {
      spread.uniforms.from.value = levels[i].texture;
      spread.uniforms.step.value.set(1 / levels[i].width, 1 / levels[i].height);
      this.run(spread, levels[i - 1]);
    }
    renderer.autoClear = auto;
  }

  dispose() {
    this.target.dispose();
    for (const level of this.levels) level.dispose();
    this.sheet.geometry.dispose();
    for (const m of [this.material, this.shrink, this.spread]) m.dispose();
  }
}
