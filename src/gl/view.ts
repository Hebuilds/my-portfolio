import {
  Color,
  Mesh,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  HalfFloatType,
  type Texture,
} from 'three';

const plane = new PlaneGeometry(1, 1);

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform sampler2D uTex2;
  uniform sampler2D uFluid;
  uniform vec2 uFluidTexel;
  uniform vec2 uScreen;
  uniform float uCellPx;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uCut;
  uniform float uCells;
  /** 1 when uTex arrives with its sRGB colours undecoded (video frames): decode them here */
  uniform float uRawSrgb;
  uniform float uTexAspect;
  uniform float uMix;
  uniform float uReveal;
  uniform float uHover;
  uniform float uDuo;
  uniform float uTone;
  uniform float uDistort;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uDuoA;
  uniform vec3 uDuoB;

  // a rectangle with its top-right corner cut off at 45° (the N-mark's angle)
  float sdCut(vec2 p, vec2 b, float c) {
    vec2 q = abs(p) - b;
    float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    return max(box, (p.x + p.y - (b.x + b.y - c)) * 0.70710678);
  }
  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.1; }
  vec3 srgbToLinear(vec3 c) {
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  }
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

  vec2 cover(vec2 uv) {
    float pa = uSize.x / uSize.y;
    vec2 s = pa > uTexAspect ? vec2(1.0, uTexAspect / pa) : vec2(pa / uTexAspect, 1.0);
    return (uv - 0.5) * s + 0.5;
  }

  vec3 sampleRGB(sampler2D t, vec2 uv, vec2 off) {
    return vec3(
      texture2D(t, uv - off * 1.12).r,
      texture2D(t, uv - off).g,
      texture2D(t, uv - off * 0.88).b
    );
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float r = min(uRadius, min(uSize.x, uSize.y) * 0.5);
    float d = uCut > 0.0 ? sdCut(p, uSize * 0.5, uCut) : sdRound(p, uSize * 0.5, r);
    float alpha = 1.0 - smoothstep(-1.0, 0.6, d);
    if (alpha <= 0.0) discard;

    // liquid entrance: a wavy threshold rises through the frame while the image settles
    float n = fbm(vUv * vec2(2.6, 2.0) + uSeed);
    float t = uReveal;
    float field = (1.0 - vUv.y) * 0.62 + n * 0.38;
    float mask = smoothstep(field - 0.02, field + 0.1, t * 1.14);
    if (uCells > 0.0) {
      // square cells switch on one by one, sweeping down-right along the diagonal
      vec2 cs = vec2(uSize.x / uCells);
      vec2 cell = floor((vUv * uSize) / cs);
      vec2 cn = floor(uSize / cs) + 1.0;
      float order = (cell.x / cn.x + (cn.y - 1.0 - cell.y) / cn.y) * 0.5 + fract(sin(dot(cell, vec2(12.9, 78.2))) * 43758.5) * 0.08;
      float on = smoothstep(order, order + 0.06, t * 1.12);
      vec2 inCell = fract((vUv * uSize) / cs) - 0.5;
      mask = on * step(max(abs(inCell.x), abs(inCell.y)), 0.5 * on + 0.001);
    }
    if (mask <= 0.0) discard;
    float settle = (1.0 - t) * (1.0 - t);

    vec2 uv = cover(vUv);
    uv = (uv - 0.5) * (1.0 - 0.14 * settle - 0.045 * uHover) + 0.5;
    uv.y -= settle * 0.22 * (0.4 + n);

    // the fluid under the cursor drags the picture with it
    vec2 vel = texture2D(uFluid, gl_FragCoord.xy / uScreen).xy * uFluidTexel;
    vec2 off = vel * uDistort;

    vec3 col = sampleRGB(uTex, uv, off);
    if (uMix > 0.0) {
      // liquid cross-dissolve to the next picture
      float m = smoothstep(n - 0.12, n + 0.12, uMix * 1.24 - 0.12);
      vec2 push = (vec2(n) - 0.5) * 0.08;
      vec3 a = sampleRGB(uTex, uv + push * uMix, off);
      vec3 b = sampleRGB(uTex2, uv - push * (1.0 - uMix), off);
      col = mix(a, b, m);
    }
    if (uRawSrgb > 0.5) col = srgbToLinear(col);
    if (uTone > 0.5) col = aces(col);

    if (uDuo > 0.0) {
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 duo = mix(uDuoA, uDuoB, smoothstep(0.02, 0.75, l));
      col = mix(col, duo, uDuo);
    }

    // a thin wet edge where the entrance front is passing
    float front = smoothstep(0.0, 0.5, mask) * (1.0 - smoothstep(0.5, 1.0, mask));
    col += front * 0.25;

    gl_FragColor = vec4(col, alpha * mask * uOpacity);
  }
`;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A WebGL plane glued to a DOM element's rect. The element reserves layout
 * space; this draws the picture, with rounded corners that hold their radius
 * while the rect animates.
 */
export class View {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  u: ShaderMaterial['uniforms'];
  rect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  visible = false;
  /** set false to stop the plane following CSS radius (when animating it) */
  autoRadius = true;
  onRender?: (t: number, dt: number) => void;

  constructor(
    public el: HTMLElement,
    shared: { uFluid: { value: Texture | null }; uFluidTexel: { value: Vector2 }; uScreen: { value: Vector2 }; uCellPx: { value: number } },
  ) {
    const mat = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTex: { value: null },
        uTex2: { value: null },
        uFluid: shared.uFluid,
        uFluidTexel: shared.uFluidTexel,
        uScreen: shared.uScreen,
        uCellPx: shared.uCellPx,
        uSize: { value: new Vector2(1, 1) },
        uRadius: { value: 0 },
        uCut: { value: 0 },
        uCells: { value: 0 },
        uRawSrgb: { value: 0 },
        uTexAspect: { value: 1.5 },
        uMix: { value: 0 },
        uReveal: { value: 1 },
        uHover: { value: 0 },
        uDuo: { value: 0 },
        uTone: { value: 0 },
        uDistort: { value: 0.035 },
        uSeed: { value: Math.random() * 20 },
        uOpacity: { value: 1 },
        uDuoA: { value: new Color('#0B0D12') },
        uDuoB: { value: new Color('#F4F5F1') },
      },
    });
    this.u = mat.uniforms;
    this.mesh = new Mesh(plane, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.measureRadius();
  }

  measureRadius() {
    if (!this.autoRadius) return;
    const cs = getComputedStyle(this.el);
    this.u.uRadius.value = parseFloat(cs.borderTopLeftRadius) || 0;
    // the corner cut is declared in CSS (--cut) so the still fallback and the canvas agree
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--cut)';
    this.el.appendChild(probe);
    this.u.uCut.value = probe.offsetWidth;
    probe.remove();
  }

  setTexture(tex: Texture, aspect: number) {
    this.u.uTex.value = tex;
    this.u.uTexAspect.value = aspect;
  }

  /** Read the element's rect and place the plane. Returns visibility. */
  update(W: number, H: number): boolean {
    const b = this.el.getBoundingClientRect();
    const r = this.rect;
    r.x = b.left;
    r.y = b.top;
    r.w = b.width;
    r.h = b.height;
    this.visible = r.w > 1 && r.h > 1 && b.bottom > -40 && b.top < H + 40 && b.right > 0 && b.left < W;
    this.mesh.visible = this.visible && this.u.uTex.value !== null && this.u.uOpacity.value > 0.001;
    if (this.visible) {
      this.mesh.position.set(r.x + r.w / 2 - W / 2, H / 2 - (r.y + r.h / 2), 0);
      this.mesh.scale.set(r.w, r.h, 1);
      (this.u.uSize.value as Vector2).set(r.w, r.h);
    }
    return this.visible;
  }
}

/** Render target for a 3D picture. 8-bit sRGB (banding-free) or HDR for bloom. */
export function pictureRT(w: number, h: number, samples: number, hdr = false) {
  return hdr
    ? new WebGLRenderTarget(w, h, { samples, type: HalfFloatType })
    : new WebGLRenderTarget(w, h, { samples, colorSpace: SRGBColorSpace });
}
