import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AmbientLight,
  Color,
  CustomBlending,
  DirectionalLight,
  Euler,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  type WebGLRenderTarget,
} from 'three';
import { clamp, damp, env, lerp, smooth } from '../core/env';
import { pointer } from '../core/pointer';
import { scrollY } from '../core/scroll';
import { theme } from '../core/theme';
import { INK, PAPER, ringMaterials, studioEnv } from '../gl/materials';
import type { Stage } from '../gl/stage';
import { pictureRT, type View } from '../gl/view';
import type { Hero, LoopPose } from './hero';
import { LOOP, makeLoop, type LoopModel } from './loopModel';
import { pageLeft, pageTop } from '../core/dom';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/** One stop on the ring's journey. x/y are viewport fractions, r is the outer radius in px. */
interface Key {
  s: number;
  x: number;
  y: number;
  r: number;
  q: Quaternion;
}

/**
 * The ring on the loose. Once you scroll, the O of the hero wordmark is drawn
 * here instead — in a transparent full-viewport layer above the page's pictures
 * — so it can cross the hero's edge, ride down the page beside the work, and
 * come to rest next to the request form.
 */
export class Loop {
  model: LoopModel;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 10, 20000);
  private rt: WebGLRenderTarget;
  private plane: Mesh<PlaneGeometry, ShaderMaterial>;
  private shadow: Mesh<PlaneGeometry, ShaderMaterial>;
  private keys: Key[] = [];
  private s0 = 14; // hand-off scroll, px
  private away = false;
  private kick = 0; // 1 right after leaving the hero: how much of the captured pose is still mixed in
  private captured: LoopPose = { x: 0, y: 0, radius: 0, quat: new Quaternion() };
  private capturedScroll = 0;
  private home: LoopPose = { x: 0, y: 0, radius: 0, quat: new Quaternion() };
  private q = new Quaternion();
  private pq = new Quaternion();
  private e = new Euler();
  private v = new Vector3();
  private lean = { x: 0, y: 0 };
  private bead = 0;
  private lastScroll = 0;
  private vel = 0;
  /** lime surfaces the ring can be over (the banner, the request panel) */
  surfaces: View[] = [];
  /** 0 = ink, 1 = paper white: follows what the ring is sitting on */
  private pale = 0;
  private inkC = new Color(INK);
  private paperC = new Color(PAPER);

  constructor(private stage: Stage, private hero: Hero) {
    this.model = makeLoop(ringMaterials());
    this.scene.add(this.model.group);
    this.scene.environment = studioEnv(stage.renderer);
    const key = new DirectionalLight(0xffffff, 2.4);
    key.position.set(-0.5, 0.8, 1);
    const rim = new DirectionalLight(0xd6e4ff, 0.6);
    rim.position.set(0.8, 0.5, -0.9);
    const fill = new DirectionalLight(0xffffff, 0.5);
    fill.position.set(0.6, -0.7, 0.8);
    this.scene.add(key, rim, fill, new AmbientLight(0xffffff, 0.12));

    this.rt = pictureRT(2, 2, env.msaa);
    this.plane = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERT,
        // the layer is stored premultiplied, so it is laid over the page as-is
        fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D uTex; void main(){ gl_FragColor = texture2D(uTex, vUv); }',
        uniforms: { uTex: { value: this.rt.texture } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
        blendSrcAlpha: OneFactor,
        blendDstAlpha: OneMinusSrcAlphaFactor,
      }),
    );
    this.plane.renderOrder = 4;
    this.plane.frustumCulled = false;
    this.plane.visible = false;

    // a faint contact shadow: the object rests on the page, it isn't pasted onto it
    this.shadow = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader:
          'precision highp float; varying vec2 vUv; uniform float uA; void main(){ vec2 p = (vUv - 0.5) * 2.0; float d = dot(p, p); gl_FragColor = vec4(0.03, 0.04, 0.05, exp(-d * 3.2) * (1.0 - smoothstep(0.7, 1.0, d)) * uA); }',
        uniforms: { uA: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.shadow.renderOrder = 3;
    this.shadow.frustumCulled = false;
    this.shadow.visible = false;
    stage.add(this.shadow);
    stage.add(this.plane);

    stage.onResize(() => this.resize());
    ScrollTrigger.addEventListener('refresh', () => this.buildKeys());
    this.resize();
  }

  warm() {
    return this.stage.renderer.compileAsync(this.scene, this.camera);
  }

  private resize() {
    const { W, H, dpr } = this.stage;
    this.rt.setSize(Math.max(2, Math.round(W * dpr)), Math.max(2, Math.round(H * dpr)));
    // a camera whose z=0 plane is exactly the viewport in CSS pixels
    this.camera.aspect = W / H;
    this.camera.position.set(0, 0, H / 2 / Math.tan((15 * Math.PI) / 180));
    this.camera.far = this.camera.position.z * 3;
    this.camera.updateProjectionMatrix();
    this.plane.scale.set(W, H, 1);
    this.buildKeys();
  }

  /** The journey, rebuilt from the real layout. */
  private buildKeys() {
    const { W, H } = this.stage;
    const q = (x: number, y: number, z: number) => new Quaternion().setFromEuler(new Euler(x, y, z));
    const el = (s: string) => document.querySelector<HTMLElement>(s);
    const title = el('.statement__title');
    const banner = el('.banner__wrap');
    const grid = el('.work__grid');
    const process = el('.process');
    const dock = el('[data-ring-dock]');
    if (!title || !banner || !grid || !process || !dock) return;
    const small = W < 860;
    // in the page margin: small enough to sit beside the work without covering it
    const gutter = clamp(W * 0.05, 20, 72);
    const rG = clamp(gutter * 0.42, 15, 30);
    const xG = 1 - gutter / 2 / W;
    // the empty square beside the form is the ring's seat
    const dw = Math.max(40, dock.offsetWidth);
    this.keys = [
      // beside "Design and code from one desk"
      small
        ? { s: pageTop(title) + title.offsetHeight / 2 - H * 0.42, x: 0.84, y: 0.2, r: clamp(W * 0.16, 44, 76), q: q(0.5, -0.65, 0.15) }
        : { s: pageTop(title) + title.offsetHeight / 2 - H * 0.42, x: 0.81, y: 0.47, r: clamp(W * 0.085, 60, 132), q: q(0.5, -0.65, 0.15) },
      // perched on the corner of the request banner
      { s: pageTop(banner) - H * 0.13, x: small ? 0.82 : 0.88, y: small ? 0.7 : 0.82, r: small ? clamp(W * 0.13, 38, 66) : clamp(W * 0.06, 46, 96), q: q(1.0, 0.3, 0.4) },
      // then it rides the margin past the work…
      { s: pageTop(grid) - H * 0.35, x: xG, y: 0.52, r: rG, q: q(0.25, -0.5, 0) },
      { s: pageTop(process) + process.offsetHeight - H * 1.15, x: xG, y: 0.52, r: rG, q: q(-0.2, 0.4, 0.2) },
      // …and comes to rest beside the request form, where it scrolls with the page
      // (it is seated by the time its seat is a little way into view, so it never drifts across the form)
      { s: pageTop(dock) + dw / 2 - H * 0.84, x: (pageLeft(dock) + dw / 2) / W, y: 0.84, r: dw * 0.43, q: q(0.35, -0.45, 0.1) },
    ];
  }

  update(t: number, dt: number) {
    const { W, H } = this.stage;
    const S = scrollY();
    this.vel = damp(this.vel, (S - this.lastScroll) / Math.max(dt, 0.001), 6, dt);
    this.lastScroll = S;

    // ---- hand-off with the hero ----
    const shouldBeAway = S > this.s0 && this.keys.length > 0;
    if (shouldBeAway !== this.away) {
      this.away = shouldBeAway;
      if (shouldBeAway) {
        this.hero.loopPose(this.captured);
        this.capturedScroll = S;
        this.bead = this.hero.loopBead;
        this.kick = 1;
      }
      this.hero.setLoopAway(shouldBeAway);
    }
    if (!this.away) {
      this.plane.visible = this.shadow.visible = false;
      return;
    }
    this.kick = damp(this.kick, 0, 5, dt);

    // ---- where should the ring be at this scroll position? ----
    const k = this.keys;
    const last = k[k.length - 1];
    const tmpQ = this.pq;
    let x: number;
    let y: number;
    let r: number;
    let onPage = 1; // 0 while still "in" the hero, 1 once free on the page
    if (S <= k[0].s) {
      // leaving the wordmark: start exactly where the O sits, end beside the statement
      this.hero.loopHomePose(this.home);
      const e = smooth(this.s0, k[0].s, S);
      const ee = e * e * (3 - 2 * e);
      onPage = smooth(0.05, 0.5, e);
      x = lerp(this.home.x, k[0].x * W, ee);
      y = lerp(this.home.y, k[0].y * H, ee);
      r = lerp(this.home.radius, k[0].r, ee);
      tmpQ.copy(this.home.quat).slerp(k[0].q, ee);
      if (this.kick > 0.002) {
        // it was knocked out of place when the scroll began: ease from there
        x = lerp(x, this.captured.x, this.kick);
        y = lerp(y, this.captured.y - (S - this.capturedScroll), this.kick);
        r = lerp(r, this.captured.radius, this.kick);
        tmpQ.slerp(this.captured.quat, this.kick);
      }
    } else if (S < last.s) {
      let i = 0;
      while (i < k.length - 2 && S > k[i + 1].s) i++;
      const a = k[i];
      const b = k[i + 1];
      const e = smooth(a.s, b.s, S);
      x = lerp(a.x, b.x, e) * W;
      y = lerp(a.y, b.y, e) * H;
      r = lerp(a.r, b.r, e);
      tmpQ.copy(a.q).slerp(b.q, e);
    } else {
      // docked: it belongs to the page now
      x = last.x * W;
      y = last.y * H - (S - last.s);
      r = last.r;
      tmpQ.copy(last.q);
    }
    if (y < -r * 2 || y > H + r * 2) {
      this.plane.visible = this.shadow.visible = false;
      return;
    }

    // ---- life: cursor lean, idle float, a tilt with scroll speed ----
    const px = pointer.active ? clamp((pointer.x - x) / W, -0.6, 0.6) : 0;
    const py = pointer.active ? clamp((pointer.y - y) / H, -0.6, 0.6) : 0;
    this.lean.x = damp(this.lean.x, py * 0.55 * onPage, 4, dt);
    this.lean.y = damp(this.lean.y, px * 0.7 * onPage, 4, dt);
    const tilt = clamp(this.vel / 2600, -0.5, 0.5) * onPage * (env.reduced ? 0 : 1);
    this.q.setFromEuler(
      this.e.set(this.lean.x + tilt + Math.sin(t * 0.7) * 0.05 * onPage, this.lean.y + Math.cos(t * 0.55) * 0.06 * onPage, 0),
    );
    const g = this.model.group;
    g.quaternion.copy(this.q).multiply(tmpQ);
    const bob = Math.sin(t * 0.9) * r * 0.035 * onPage;
    g.position.set(x - W / 2, H / 2 - y + bob, 0);
    g.scale.setScalar(r / LOOP.outer);

    // In inverted colours the page is dark, so out there the ring turns white to stay readable;
    // inside the pale hero frame and over lime it is ink, as in the logo.
    let onLime = 0;
    for (const v of this.surfaces) {
      if (!v.visible) continue;
      const s = v.rect;
      const inside = Math.min(x - s.x, s.x + s.w - x, y - s.y, s.y + s.h - y);
      onLime = Math.max(onLime, smooth(-r * 0.6, r * 0.6, inside));
    }
    const want = theme.inverted ? onPage * (1 - onLime) : 0;
    this.pale = damp(this.pale, want, 7, dt);
    ringMaterials().ink.color.copy(this.inkC).lerp(this.paperC, this.pale);

    // the bead rolls toward the cursor
    let target = this.bead;
    if (pointer.active) {
      this.v.set(pointer.x - x, -(pointer.y - y), 0).applyQuaternion(this.q.copy(g.quaternion).invert());
      target = Math.atan2(this.v.y, this.v.x);
    }
    let d = target - this.bead;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.bead += d * (1 - Math.exp(-dt * 7));
    this.model.setBead(this.bead);

    // shadow sits lower and softer the bigger the object
    this.shadow.visible = true;
    this.shadow.material.uniforms.uA.value = 0.13 * onPage * (1 - this.pale);
    this.shadow.position.set(x - W / 2 + r * 0.12, H / 2 - y - r * 1.22, 0);
    this.shadow.scale.set(r * 2.7, r * 0.62, 1);

    // ---- draw the layer ----
    const rr = this.stage.renderer;
    const prevAlpha = rr.getClearAlpha();
    rr.setClearAlpha(0);
    rr.setRenderTarget(this.rt);
    rr.render(this.scene, this.camera);
    rr.setClearAlpha(prevAlpha);
    this.plane.visible = true;
  }
}
