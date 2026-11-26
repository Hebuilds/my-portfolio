import {
  BufferGeometry,
  Float32BufferAttribute,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three';

/** Full-screen triangle shared by every screen-space pass. */
export const fsTriangle = (() => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  return g;
})();

const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const scene = new Scene();
const quad = new Mesh(fsTriangle);
quad.frustumCulled = false;
scene.add(quad);

export function blit(renderer: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null) {
  quad.material = material;
  renderer.setRenderTarget(target);
  renderer.render(scene, cam);
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform vec2 texel;
  void main() {
    vUv = uv;
    vL = uv - vec2(texel.x, 0.0);
    vR = uv + vec2(texel.x, 0.0);
    vT = uv + vec2(0.0, texel.y);
    vB = uv - vec2(0.0, texel.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const HEAD = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform vec2 texel;
`;

const FRAG = {
  splat: /* glsl */ `${HEAD}
    uniform sampler2D uTarget; uniform float aspect; uniform vec2 point; uniform vec2 force; uniform float radius;
    void main() {
      vec2 p = vUv - point; p.x *= aspect;
      vec2 base = texture2D(uTarget, vUv).xy;
      gl_FragColor = vec4(base + exp(-dot(p, p) / radius) * force, 0.0, 1.0);
    }`,
  advect: /* glsl */ `${HEAD}
    uniform sampler2D uVelocity; uniform float dt; uniform float dissipation;
    void main() {
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texel;
      gl_FragColor = vec4(dissipation * texture2D(uVelocity, coord).xy, 0.0, 1.0);
    }`,
  curl: /* glsl */ `${HEAD}
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;
      gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
    }`,
  vorticity: /* glsl */ `${HEAD}
    uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
    void main() {
      float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      f /= length(f) + 0.0001;
      f *= curl * C; f.y *= -1.0;
      vec2 v = texture2D(uVelocity, vUv).xy + f * dt;
      gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
    }`,
  divergence: /* glsl */ `${HEAD}
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
      if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
      gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
    }`,
  scale: /* glsl */ `${HEAD}
    uniform sampler2D uTarget; uniform float value;
    void main() { gl_FragColor = value * texture2D(uTarget, vUv); }`,
  pressure: /* glsl */ `${HEAD}
    uniform sampler2D uPressure; uniform sampler2D uDivergence;
    void main() {
      float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
      float d = texture2D(uDivergence, vUv).x;
      gl_FragColor = vec4((L + R + B + T - d) * 0.25, 0.0, 0.0, 1.0);
    }`,
  gradient: /* glsl */ `${HEAD}
    uniform sampler2D uPressure; uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
      vec2 v = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
      gl_FragColor = vec4(v, 0.0, 1.0);
    }`,
};

class Double {
  read: WebGLRenderTarget;
  write: WebGLRenderTarget;
  constructor(w: number, h: number) {
    this.read = makeRT(w, h);
    this.write = makeRT(w, h);
  }
  swap() {
    const t = this.read;
    this.read = this.write;
    this.write = t;
  }
  setSize(w: number, h: number) {
    this.read.setSize(w, h);
    this.write.setSize(w, h);
  }
}

function makeRT(w: number, h: number) {
  return new WebGLRenderTarget(w, h, {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

/**
 * Stable-fluids velocity solver. No dye: the page reads the velocity field
 * directly — for refraction in the composite pass and for the liquid
 * distortion inside image planes.
 */
export class Fluid {
  texel = new Vector2();
  enabled = true;
  /** pressure passes per step */
  iters = 12;
  /** swirl pass (two extra draws); skipped on phones */
  swirl = true;
  private vel: Double;
  private pres: Double;
  private div: WebGLRenderTarget;
  private curlRT: WebGLRenderTarget;
  private m: Record<keyof typeof FRAG, ShaderMaterial>;
  private w = 1;
  private h = 1;
  private aspect = 1;

  constructor(private renderer: WebGLRenderer, private res: number) {
    this.vel = new Double(2, 2);
    this.pres = new Double(2, 2);
    this.div = makeRT(2, 2);
    this.curlRT = makeRT(2, 2);
    const mk = (frag: string, uniforms: Record<string, { value: unknown }>) =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: frag,
        uniforms: { texel: { value: this.texel }, ...uniforms },
        depthTest: false,
        depthWrite: false,
      });
    this.m = {
      splat: mk(FRAG.splat, { uTarget: { value: null }, aspect: { value: 1 }, point: { value: new Vector2() }, force: { value: new Vector2() }, radius: { value: 0.002 } }),
      advect: mk(FRAG.advect, { uVelocity: { value: null }, dt: { value: 0.016 }, dissipation: { value: 0.98 } }),
      curl: mk(FRAG.curl, { uVelocity: { value: null } }),
      vorticity: mk(FRAG.vorticity, { uVelocity: { value: null }, uCurl: { value: null }, curl: { value: 6 }, dt: { value: 0.016 } }),
      divergence: mk(FRAG.divergence, { uVelocity: { value: null } }),
      scale: mk(FRAG.scale, { uTarget: { value: null }, value: { value: 0.8 } }),
      pressure: mk(FRAG.pressure, { uPressure: { value: null }, uDivergence: { value: null } }),
      gradient: mk(FRAG.gradient, { uPressure: { value: null }, uVelocity: { value: null } }),
    };
  }

  get texture(): Texture {
    return this.vel.read.texture;
  }

  resize(width: number, height: number) {
    this.aspect = width / height;
    this.h = this.res;
    this.w = Math.round(this.res * this.aspect);
    if (this.aspect < 1) {
      this.w = this.res;
      this.h = Math.round(this.res / this.aspect);
    }
    this.texel.set(1 / this.w, 1 / this.h);
    this.vel.setSize(this.w, this.h);
    this.pres.setSize(this.w, this.h);
    this.div.setSize(this.w, this.h);
    this.curlRT.setSize(this.w, this.h);
  }

  /** x,y and dx,dy in 0..1 screen UV (y up). */
  splat(x: number, y: number, dx: number, dy: number, radius = 0.0022) {
    if (!this.enabled) return;
    const u = this.m.splat.uniforms;
    u.uTarget.value = this.vel.read.texture;
    u.aspect.value = this.aspect;
    u.point.value.set(x, y);
    // cap the kick so a flick of the wrist can't blow the whole field out
    const fx = dx * this.w * 30;
    const fy = dy * this.h * 30;
    const mag = Math.hypot(fx, fy);
    const k = mag > 260 ? 260 / mag : 1;
    u.force.value.set(fx * k, fy * k);
    u.radius.value = radius;
    blit(this.renderer, this.m.splat, this.vel.write);
    this.vel.swap();
  }

  step(dt: number) {
    if (!this.enabled) return;
    const r = this.renderer;
    const m = this.m;

    if (this.swirl) {
      m.curl.uniforms.uVelocity.value = this.vel.read.texture;
      blit(r, m.curl, this.curlRT);

      m.vorticity.uniforms.uVelocity.value = this.vel.read.texture;
      m.vorticity.uniforms.uCurl.value = this.curlRT.texture;
      m.vorticity.uniforms.dt.value = dt;
      blit(r, m.vorticity, this.vel.write);
      this.vel.swap();
    }

    m.divergence.uniforms.uVelocity.value = this.vel.read.texture;
    blit(r, m.divergence, this.div);

    m.scale.uniforms.uTarget.value = this.pres.read.texture;
    blit(r, m.scale, this.pres.write);
    this.pres.swap();

    m.pressure.uniforms.uDivergence.value = this.div.texture;
    for (let i = 0; i < this.iters; i++) {
      m.pressure.uniforms.uPressure.value = this.pres.read.texture;
      blit(r, m.pressure, this.pres.write);
      this.pres.swap();
    }

    m.gradient.uniforms.uPressure.value = this.pres.read.texture;
    m.gradient.uniforms.uVelocity.value = this.vel.read.texture;
    blit(r, m.gradient, this.vel.write);
    this.vel.swap();

    m.advect.uniforms.uVelocity.value = this.vel.read.texture;
    m.advect.uniforms.dt.value = dt;
    m.advect.uniforms.dissipation.value = Math.exp(-dt * 1.35);
    blit(r, m.advect, this.vel.write);
    this.vel.swap();
  }
}
