import {
  Color,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  WebGLRenderer,
  type Object3D,
  type Texture,
} from 'three';
import { env } from '../core/env';
import { pointer } from '../core/pointer';
import { brand, onTheme, theme } from '../core/theme';
import { grid } from '../core/grid';
import { Fluid, blit } from './fluid';
import { View } from './view';

const COMPOSITE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uScene;
  uniform sampler2D uFluid;
  uniform vec2 uFluidTexel;
  uniform float uAmount;
  uniform float uTime;
  uniform vec2 uCell;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    // smooth water: the page is seen through it, no blocks
    vec2 q = vUv;
    vec2 v = texture2D(uFluid, q).xy * uFluidTexel;
    float m = length(v);
    vec2 off = v * 0.026 * uAmount;

    // refraction with a little dispersion: the scene seen through moving water
    vec3 col = vec3(
      texture2D(uScene, vUv - off * 1.08).r,
      texture2D(uScene, vUv - off).g,
      texture2D(uScene, vUv - off * 0.92).b
    );

    // surface: treat speed as height and light its slope
    vec2 e = uFluidTexel * 3.0;
    float hx = length(texture2D(uFluid, q + vec2(e.x, 0.0)).xy) - length(texture2D(uFluid, q - vec2(e.x, 0.0)).xy);
    float hy = length(texture2D(uFluid, q + vec2(0.0, e.y)).xy) - length(texture2D(uFluid, q - vec2(0.0, e.y)).xy);
    vec2 slope = vec2(hx, hy) * 0.02;
    float s = length(slope);
    float body = smoothstep(0.02, 0.5, m * 1.6);

    // thin spectral rim on the slopes, soft white sheen in the body
    float hue = atan(slope.y, slope.x) / 6.2831 + m * 0.6 + uTime * 0.02;
    vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (hue + vec3(0.0, 0.33, 0.67)));
    float rim = smoothstep(0.004, 0.11, s) * body;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    // the sheen is mostly the brand's lime, with only a trace of spectrum in it
    rainbow = mix(rainbow, vec3(0.62, 0.9, 0.1), 0.72);
    // on the pale canvas the trail reads as a tinted shadow; on dark, as light
    vec3 trail = mix(rainbow * 0.5 + 0.25, rainbow, 0.6);
    col = mix(col, col * (0.93 + 0.14 * trail), rim * 0.5 * uAmount);
    col += trail * rim * 0.075 * (1.0 - lum * 0.45) * uAmount;
    float spec = pow(clamp(dot(normalize(vec3(-slope * 9.0, 1.0)), normalize(vec3(0.35, 0.55, 0.75))), 0.0, 1.0), 26.0);
    col += spec * body * 0.035 * uAmount;

    col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Used while the water is still: one texture read instead of seven. */
const COPY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uScene;
  void main() {
    gl_FragColor = vec4(texture2D(uScene, vUv).rgb, 1.0);
    #include <colorspace_fragment>
  }
`;

const COMPOSITE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * The single renderer. Draws the page's imagery (DOM-synced planes, ribbons)
 * into one buffer, then pushes it through the fluid for the water effect.
 */
export class Stage {
  renderer: WebGLRenderer;
  W = 1;
  H = 1;
  dpr = 1;
  scene = new Scene();
  camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
  fluid: Fluid;
  views: View[] = [];
  shared = {
    uFluid: { value: null as Texture | null },
    uFluidTexel: { value: new Vector2() },
    uScreen: { value: new Vector2(1, 1) },
    uCellPx: { value: 14 },
  };
  private sceneRT: WebGLRenderTarget;
  private composite: ShaderMaterial;
  private copy: ShaderMaterial;
  /** seconds since the water was last disturbed */
  private calm = 99;
  private sizedW = -1;
  private resizers: Array<() => void> = [];
  private gridLines: Mesh<PlaneGeometry, ShaderMaterial>;
  private late: Array<(t: number, dt: number) => void> = [];
  private frameAvg = 16;
  /** how many saving steps have been taken (see render) */
  private saving = 0;
  private halfWater = false;
  private noWater = false;
  private tick = 0;
  private slowFrames = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    const paper = new Color(brand.paper);
    this.renderer.setClearColor(paper, 1);
    this.scene.background = paper;
    onTheme(() => {
      paper.set(brand.paper);
      this.renderer.setClearColor(paper, 1);
    });

    this.sceneRT = new WebGLRenderTarget(2, 2, { colorSpace: SRGBColorSpace, depthBuffer: false });
    this.fluid = new Fluid(this.renderer, env.simRes);
    this.fluid.enabled = !env.reduced;
    this.fluid.iters = env.fluidIters;
    this.fluid.swirl = env.tier !== 'low';
    this.shared.uFluidTexel.value = this.fluid.texel;

    this.composite = new ShaderMaterial({
      vertexShader: COMPOSITE_VERT,
      fragmentShader: COMPOSITE_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uScene: { value: this.sceneRT.texture },
        uFluid: this.shared.uFluid,
        uFluidTexel: this.shared.uFluidTexel,
        uAmount: { value: env.reduced ? 0 : 1 },
        uTime: { value: 0 },
        uCell: { value: new Vector2(0.01, 0.01) },
      },
    });

    this.copy = new ShaderMaterial({
      vertexShader: COMPOSITE_VERT,
      fragmentShader: COPY_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: { uScene: { value: this.sceneRT.texture } },
    });

    // the page grid: hairlines down every column edge, under the pictures, moved by the water
    this.gridLines = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          precision highp float;
          uniform float uX[13];
          uniform float uN;
          uniform float uDpr;
          uniform vec4 uColor;
          void main() {
            float x = gl_FragCoord.x;
            float d = 1e5;
            for (int i = 0; i < 13; i++) {
              if (float(i) >= uN) break;
              d = min(d, abs(x - uX[i] * uDpr));
            }
            float a = clamp(1.0 - d / max(uDpr, 1.0), 0.0, 1.0);
            if (a <= 0.0) discard;
            gl_FragColor = vec4(uColor.rgb, uColor.a * a);
          }`,
        uniforms: {
          uX: { value: new Array(13).fill(-100) },
          uN: { value: 13 },
          uDpr: { value: 1 },
          uColor: { value: [0.043, 0.051, 0.071, 0.075] },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.gridLines.renderOrder = 0;
    this.gridLines.frustumCulled = false;
    this.scene.add(this.gridLines);
    const gridColor = () => {
      this.gridLines.material.uniforms.uColor.value = theme.inverted ? [0.957, 0.961, 0.945, 0.07] : [0.043, 0.051, 0.071, 0.075];
    };
    gridColor();
    onTheme(gridColor);

    this.resize();
    window.addEventListener('resize', () => {
      // On phones the address bar sliding in and out fires `resize` over and over while you
      // scroll. Only the height changes, and rebuilding every buffer for it is what made
      // scrolling stutter — so on touch devices only a real width change (rotation) counts.
      if (env.touch && document.documentElement.clientWidth === this.sizedW) return;
      this.resize();
    });
  }

  onResize(fn: () => void) {
    this.resizers.push(fn);
  }

  /** Run each frame after every view has read its rect and drawn its picture, before the page is composed. */
  onLate(fn: (t: number, dt: number) => void) {
    this.late.push(fn);
  }

  add(obj: Object3D) {
    this.scene.add(obj);
  }

  addView(el: HTMLElement): View {
    const v = new View(el, this.shared);
    this.views.push(v);
    this.scene.add(v.mesh);
    return v;
  }

  resize() {
    // clientWidth excludes the scrollbar, so planes line up with DOM rects exactly
    this.W = document.documentElement.clientWidth;
    // the canvas is as tall as the largest viewport (CSS 100lvh), a height that does not
    // change when the phone's address bar hides or shows
    this.H = this.renderer.domElement.clientHeight || window.innerHeight;
    this.sizedW = this.W;
    this.dpr = env.dpr;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.W, this.H, false);
    const pw = Math.round(this.W * this.dpr);
    const ph = Math.round(this.H * this.dpr);
    this.sceneRT.setSize(pw, ph);
    this.shared.uScreen.value.set(pw, ph);
    this.camera.left = -this.W / 2;
    this.camera.right = this.W / 2;
    this.camera.top = this.H / 2;
    this.camera.bottom = -this.H / 2;
    this.camera.updateProjectionMatrix();
    this.fluid.resize(this.W, this.H);
    // water cells: 14 CSS px
    (this.composite.uniforms.uCell.value as Vector2).set(14 / this.W, 14 / this.H);
    this.shared.uCellPx.value = 14 * this.dpr;
    // grid lines follow the CSS grid exactly
    if (this.gridLines) {
      const xs = grid.measure().lines();
      const u = this.gridLines.material.uniforms;
      u.uX.value = Array.from({ length: 13 }, (_, i) => xs[i] ?? -100);
      u.uN.value = xs.length;
      u.uDpr.value = this.dpr;
      this.gridLines.scale.set(this.W, this.H, 1);
    }
    this.views.forEach((v) => v.measureRadius());
    this.resizers.forEach((fn) => fn());
  }

  private feedFluid() {
    if (!pointer.active || !this.fluid.enabled) return;
    const { dx, dy } = pointer;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5) return;
    // several splats along the stroke so fast moves stay continuous
    const steps = Math.min(4, Math.max(1, Math.round(dist / 40)));
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const x = (pointer.x - dx * (1 - k)) / this.W;
      const y = 1 - (pointer.y - dy * (1 - k)) / this.H;
      this.fluid.splat(x, y, dx / this.W / steps, -dy / this.H / steps);
    }
    this.calm = 0;
  }

  render(t: number, dt: number) {
    // If this machine can't hold the frame rate, save where it shows least, one step at a time:
    // a cheaper water solver, then water every other frame, then no water refraction at all.
    // The page and the 3D wordmark stay at full resolution on computers; only phones may
    // lower the page resolution, and never below 1 pixel per CSS pixel.
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.05;
    if (this.frameAvg > 22) {
      if (++this.slowFrames > (env.touch ? 40 : 75)) {
        this.slowFrames = 0;
        this.frameAvg = 16;
        if (this.saving === 0) {
          this.fluid.iters = Math.min(this.fluid.iters, 5);
          this.fluid.swirl = false;
        } else if (this.saving === 1) this.halfWater = true;
        else if (!env.touch) this.noWater = true;
        else if (env.dpr > 1.01) {
          env.dprScale = Math.max(1 / Math.min(window.devicePixelRatio || 1, env.dprCap), env.dprScale * 0.85);
          this.resize();
        }
        this.saving++;
      }
    } else this.slowFrames = 0;

    // the water only costs anything while it is moving: a few seconds after the last
    // touch it has settled, and both the simulation and the refraction pass are skipped
    this.calm += dt;
    this.feedFluid();
    const wet = this.fluid.enabled && !this.noWater && this.calm < 3.5;
    this.tick++;
    if (wet && (!this.halfWater || this.tick % 2 === 0)) this.fluid.step(Math.min(this.halfWater ? dt * 2 : dt, 1 / 30));
    this.shared.uFluid.value = this.fluid.texture;

    for (const v of this.views) {
      if (v.update(this.W, this.H) && v.onRender) v.onRender(t, dt);
    }

    for (const fn of this.late) fn(t, dt);

    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(this.scene, this.camera);

    this.composite.uniforms.uTime.value = t;
    blit(this.renderer, wet ? this.composite : this.copy, null);
  }
}
