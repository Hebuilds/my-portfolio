import {
  AmbientLight,
  CanvasTexture,
  CapsuleGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type WebGLRenderTarget,
} from 'three';
import { clamp, damp, env } from '../core/env';
import { pointer } from '../core/pointer';
import { BALL, PILL, RING, heroMaterials, shapes, studioEnv, type Finish } from '../gl/materials';
import type { Stage } from '../gl/stage';
import { pictureRT, type View } from '../gl/view';
import { LOOP, makeLoop, type LoopModel } from './loopModel';
import { Body, World, arcSpheres, capsuleSpheres } from './physics';

/* ------------------------------------------------------------------ *
 * A physical typeface. Every letter of NOIRGRID is built from one
 * shape family: stems (capsules), arcs (part-rings) and one full
 * ring — the O.
 * Coordinates are letter-local: x from 0 to the letter's width,
 * y centred on the cap height H.
 * Ink carries the word; lime is used three times, like the logo's dot.
 * ------------------------------------------------------------------ */
const H = 5;
const SR = 0.6; // stem radius
const TOP = H / 2 - SR;
const GAP = 0.8;
const DEG = Math.PI / 180;

type Glyph =
  | { kind: 'stem'; a: [number, number]; b: [number, number]; r?: number; mat: Finish }
  | { kind: 'arc'; c: [number, number]; R: number; t: number; a0: number; a1: number; mat: Finish }
  | { kind: 'loop'; c: [number, number] };

const LETTERS: Array<{ w: number; parts: Glyph[] }> = [
  // N
  {
    w: 4,
    parts: [
      { kind: 'stem', a: [0.6, -TOP], b: [0.6, TOP], mat: 'ink' },
      { kind: 'stem', a: [3.4, -TOP], b: [3.4, TOP], mat: 'ink' },
      { kind: 'stem', a: [0.6, TOP], b: [3.4, -TOP], mat: 'graphite' },
    ],
  },
  // O — the ring
  { w: 5, parts: [{ kind: 'loop', c: [2.5, 0] }] },
  // I
  { w: 1.2, parts: [{ kind: 'stem', a: [0.6, -TOP], b: [0.6, TOP], mat: 'lime' }] },
  // R
  {
    w: 2.9,
    parts: [
      { kind: 'stem', a: [0.6, -TOP], b: [0.6, TOP], mat: 'ink' },
      { kind: 'arc', c: [0.75, 1.05], R: 0.9, t: 0.55, a0: -90, a1: 90, mat: 'graphite' },
      { kind: 'stem', a: [1.0, 0.0], b: [2.3, -TOP], mat: 'ink' },
    ],
  },
  // G
  {
    w: 5,
    parts: [
      { kind: 'arc', c: [2.5, 0], R: LOOP.R, t: LOOP.tube, a0: 38, a1: 360, mat: 'ink' },
      { kind: 'stem', a: [2.75, 0], b: [4.38, 0], r: 0.55, mat: 'lime' },
    ],
  },
  // R
  {
    w: 2.9,
    parts: [
      { kind: 'stem', a: [0.6, -TOP], b: [0.6, TOP], mat: 'ink' },
      { kind: 'arc', c: [0.75, 1.05], R: 0.9, t: 0.55, a0: -90, a1: 90, mat: 'ink' },
      { kind: 'stem', a: [1.0, 0.0], b: [2.3, -TOP], mat: 'graphite' },
    ],
  },
  // I
  { w: 1.2, parts: [{ kind: 'stem', a: [0.6, -TOP], b: [0.6, TOP], mat: 'ink' }] },
  // D
  {
    w: 3.3,
    parts: [
      { kind: 'stem', a: [0.6, -TOP], b: [0.6, TOP], mat: 'ink' },
      { kind: 'arc', c: [0.7, 0], R: 1.9, t: 0.6, a0: -90, a1: 90, mat: 'ink' },
    ],
  },
];

/** Loose pieces that keep the frame alive around the word: [x, y] in units of the word's half-size. */
const SATELLITES: Array<{ shape: 'pill' | 'ring' | 'ball'; at: [number, number]; s: number; mat: Finish }> = [
  { shape: 'ball', at: [1.06, -0.76], s: 0.72, mat: 'lime' }, // the full stop after the D
  { shape: 'ring', at: [-0.78, 2.1], s: 1.1, mat: 'chrome' },
  { shape: 'pill', at: [0.62, -2.2], s: 1.15, mat: 'bone' },
  { shape: 'ball', at: [-0.3, -2.3], s: 1.2, mat: 'chrome' },
  { shape: 'pill', at: [0.2, 2.25], s: 1.0, mat: 'graphite' },
  { shape: 'ring', at: [0.95, 2.0], s: 0.9, mat: 'bone' },
  { shape: 'ball', at: [-1.0, -1.9], s: 0.9, mat: 'bone' },
  { shape: 'pill', at: [-0.55, -2.0], s: 0.85, mat: 'chrome' },
  { shape: 'ball', at: [0.5, 2.35], s: 0.7, mat: 'graphite' },
];

interface Piece {
  mesh: Object3D;
  body: Body;
  home: Vector3;
  /** how the piece finds its orientation: align one axis (± either way), match fully, or don't care */
  align: 'axis' | 'full' | 'none';
  localAxis: Vector3;
  homeAxis: Vector3;
  /** equivalent home orientations for 'full' pieces */
  homeQuats: Quaternion[];
  lane: number;
  /** layout slot, so homes can be recomputed on resize */
  slot: { letter: number; local: [number, number] } | { sat: number };
}

export interface LoopPose {
  x: number;
  y: number;
  radius: number;
  quat: Quaternion;
}

const capsules = new Map<string, CapsuleGeometry>();
function capsule(r: number, len: number) {
  const key = `${r.toFixed(2)}:${len.toFixed(2)}`;
  let g = capsules.get(key);
  if (!g) capsules.set(key, (g = new CapsuleGeometry(r, len, 12, 28)));
  return g;
}

const STEP = 1 / 120;
const WALL_Z = -2.9;

/**
 * Hero: the studio's name, built from loose pieces. Each piece is sprung to
 * its place in a letter; the cursor is an invisible ball that knocks them out,
 * and they find their way back.
 */
export class Hero {
  view: View;
  /** 0→1 as the hero scrolls out */
  scroll = 0;
  private scene = new Scene();
  private camera = new PerspectiveCamera(28, 2, 0.1, 140);
  private group = new Group();
  private rt: WebGLRenderTarget;
  private world = new World();
  private pieces: Piece[] = [];
  private loopPiece!: Piece;
  private loop!: LoopModel;
  private loopAway = false;
  private cursorTarget = new Vector3(0, 0, 60);
  private cursorInside = false;
  private ray = new Raycaster();
  private plane = new Plane(new Vector3(0, 0, 1), 0);
  private ndc = new Vector2();
  private hit = new Vector3();
  private acc = 0;
  private pull = 0;
  private started = false;
  private twoLine = false;
  private wordW = 30;
  private wordH = H;
  private v = new Vector3();
  private v2 = new Vector3();
  private q = new Quaternion();
  private q2 = new Quaternion();
  private beadAngle = 0;
  private backdrop!: Mesh;

  constructor(private stage: Stage, el: HTMLElement) {
    this.view = stage.addView(el);
    this.rt = pictureRT(2, 2, env.touch ? 2 : 4);
    this.view.setTexture(this.rt.texture, 2);
    this.view.u.uDistort.value = 0.02;

    // The set: a pale paper backdrop, lit from the upper left. It is the same in light and
    // inverted mode — the hero is a photograph of a studio, not part of the page's colours.
    this.scene.environment = studioEnv(stage.renderer);
    this.scene.environmentIntensity = 1;
    this.scene.add(this.group);

    const shadows = env.tier !== 'low';
    // key: large and soft, upper left, slightly warm
    const key = new DirectionalLight(0xfff3e4, 2.1);
    key.position.set(-7, 10, 20);
    key.castShadow = shadows;
    key.shadow.mapSize.setScalar(env.tier === 'high' ? 2048 : 1024);
    const sc = key.shadow.camera;
    sc.left = -26;
    sc.right = 26;
    sc.top = 16;
    sc.bottom = -16;
    sc.near = 1;
    sc.far = 80;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 9;
    key.shadow.blurSamples = 16;
    this.scene.add(key);
    // a little cool light from behind. Kept low: against a pale wall, black pieces need dark
    // edges and bright faces, the opposite of a dark-background product shot
    const rim = new DirectionalLight(0xd6e4ff, 0.55);
    rim.position.set(11, 7, -12);
    this.scene.add(rim);
    const rim2 = new DirectionalLight(0xffffff, 0.2);
    rim2.position.set(-12, -5, -9);
    this.scene.add(rim2);
    // fill from below right, so undersides are not a void
    const fill = new DirectionalLight(0xf4f5f1, 0.55);
    fill.position.set(8, -9, 14);
    this.scene.add(fill);
    this.scene.add(new AmbientLight(0xffffff, 0.1));

    // backdrop: paper that is brightest where the key light lands and falls away to the corners
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 256;
    const g = bc.getContext('2d')!;
    const grad = g.createRadialGradient(190, 80, 10, 256, 128, 330);
    grad.addColorStop(0, '#EFF0EA');
    grad.addColorStop(0.55, '#E6E8E0');
    grad.addColorStop(1, '#D3D6CC');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
    const paper = new CanvasTexture(bc);
    paper.colorSpace = SRGBColorSpace;
    const backdrop = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: paper, depthWrite: false }));
    backdrop.renderOrder = -2;
    backdrop.frustumCulled = false;
    this.backdrop = backdrop;
    this.scene.add(backdrop);

    // the wall the pieces throw their shadows on
    const wall = new Mesh(new PlaneGeometry(240, 140), new ShadowMaterial({ opacity: 0.2, color: 0x1a2030 }));
    wall.position.z = WALL_Z;
    wall.receiveShadow = true;
    wall.visible = shadows;
    this.scene.add(wall);

    this.view.onRender = (t, dt) => this.render(t, dt);
    stage.renderer.shadowMap.enabled = shadows;
    this.build();
    stage.onResize(() => this.resize());
    this.resize();
  }

  private build() {
    const mats = heroMaterials();
    let n = 0;
    const spawn = (mesh: Object3D, spheres: Float32Array, group: number) => {
      mesh.traverse((o) => {
        o.castShadow = true;
        o.receiveShadow = true;
      });
      this.group.add(mesh);
      const body = this.world.add(new Body(spheres, group));
      // start scattered on a wide shell, so the name assembles as the page opens
      const a = n * 2.399;
      const rad = 24 + (n % 5) * 3;
      body.pos.set(Math.cos(a) * rad * 1.3, Math.sin(a) * rad * 0.75, ((n % 7) - 3) * 2);
      const b = n * 1.117;
      body.quat.set(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a), Math.cos(b * 0.5)).normalize();
      n++;
      return body;
    };

    // ---- letters ----
    LETTERS.forEach((letter, li) => {
      for (const g of letter.parts) {
        if (g.kind === 'stem') {
          const r = g.r ?? SR;
          const dx = g.b[0] - g.a[0];
          const dy = g.b[1] - g.a[1];
          const len = Math.hypot(dx, dy);
          const mesh = new Mesh(capsule(r, len), mats[g.mat]);
          this.pieces.push({
            mesh,
            body: spawn(mesh, capsuleSpheres(len / 2, r), li),
            home: new Vector3(),
            align: 'axis',
            localAxis: new Vector3(0, 1, 0),
            homeAxis: new Vector3(dx / len, dy / len, 0),
            homeQuats: [],
            lane: 0,
            slot: { letter: li, local: [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2] },
          });
        } else if (g.kind === 'arc') {
          const a0 = g.a0 * DEG;
          const a1 = g.a1 * DEG;
          const mat = mats[g.mat];
          const geo = new TorusGeometry(g.R, g.t, 22, Math.max(24, Math.round((a1 - a0) * 14)), a1 - a0);
          geo.rotateZ(a0);
          const mesh = new Group();
          mesh.add(new Mesh(geo, mat));
          // round off the open ends
          const cap = new SphereGeometry(g.t, 24, 16);
          for (const a of [a0, a1]) {
            const end = new Mesh(cap, mat);
            end.position.set(Math.cos(a) * g.R, Math.sin(a) * g.R, 0);
            mesh.add(end);
          }
          // an arc looks the same flipped over its own bisector
          const mid = (a0 + a1) / 2;
          const flip = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(mid), Math.sin(mid), 0), Math.PI);
          this.pieces.push({
            mesh,
            body: spawn(mesh, arcSpheres(g.R, g.t, a0, a1), li),
            home: new Vector3(),
            align: 'full',
            localAxis: new Vector3(0, 0, 1),
            homeAxis: new Vector3(0, 0, 1),
            homeQuats: [new Quaternion(), flip],
            lane: 0,
            slot: { letter: li, local: g.c },
          });
        } else {
          this.loop = makeLoop(mats);
          this.loopPiece = {
            mesh: this.loop.group,
            body: spawn(this.loop.group, arcSpheres(LOOP.R, LOOP.tube, 0, Math.PI * 2), li),
            home: new Vector3(),
            align: 'axis',
            localAxis: new Vector3(0, 0, 1),
            homeAxis: new Vector3(0, 0, 1),
            homeQuats: [],
            lane: 0,
            slot: { letter: li, local: g.c },
          };
          this.pieces.push(this.loopPiece);
        }
      }
    });

    // ---- satellites ----
    SATELLITES.slice(0, env.satellites).forEach((s, si) => {
      const mesh = new Mesh(shapes[s.shape], mats[s.mat]);
      mesh.scale.setScalar(s.s);
      const spheres =
        s.shape === 'pill'
          ? capsuleSpheres(PILL.half * s.s, PILL.r * s.s)
          : s.shape === 'ball'
            ? new Float32Array([0, 0, 0, BALL.r * s.s])
            : arcSpheres(RING.R * s.s, RING.tube * s.s, 0, Math.PI * 2);
      const tilt = si * 1.9;
      this.pieces.push({
        mesh,
        body: spawn(mesh, spheres, 8),
        home: new Vector3(),
        align: s.shape === 'ball' ? 'none' : 'axis',
        localAxis: s.shape === 'ring' ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0),
        homeAxis:
          s.shape === 'ring'
            ? new Vector3(Math.sin(tilt) * 0.5, Math.cos(tilt) * 0.4, 1).normalize()
            : new Vector3(Math.cos(tilt), Math.sin(tilt), 0.3).normalize(),
        homeQuats: [],
        lane: 0,
        slot: { sat: si },
      });
    });
    this.pieces.forEach((p, i) => (p.lane = [1, 0.45, -0.6, 0.8, -0.35][i % 5]));
    this.sync();
  }

  /** Compile shaders before the first visible frame. */
  warm() {
    return this.stage.renderer.compileAsync(this.scene, this.camera);
  }

  /** Let the name assemble. */
  start() {
    this.started = true;
  }

  /** Run the physics ahead by a number of seconds (reduced motion, and checking the settled wordmark). */
  settle(seconds: number) {
    this.started = true;
    this.pull = 1;
    for (let i = 0; i < seconds / STEP; i++) {
      this.forces();
      this.world.step(STEP);
    }
    this.sync();
  }

  /** Where every piece belongs, for the current frame shape. */
  private layout() {
    const rows = this.twoLine ? [LETTERS.slice(0, 4), LETTERS.slice(4)] : [LETTERS];
    const rowGap = 1.3;
    const widths = rows.map((r) => r.reduce((s, l) => s + l.w, 0) + GAP * (r.length - 1));
    this.wordW = Math.max(...widths);
    this.wordH = rows.length * H + (rows.length - 1) * rowGap;
    const origin: Array<[number, number]> = [];
    rows.forEach((row, ri) => {
      let x = -widths[ri] / 2;
      const y = this.wordH / 2 - H / 2 - ri * (H + rowGap);
      for (const l of row) {
        origin.push([x, y]);
        x += l.w + GAP;
      }
    });
    for (const p of this.pieces) {
      if ('letter' in p.slot) {
        const [ox, oy] = origin[p.slot.letter];
        p.home.set(ox + p.slot.local[0], oy + p.slot.local[1], 0);
      } else {
        const s = SATELLITES[p.slot.sat];
        // the full stop hugs the word; the rest sit in the free space above and below
        if (p.slot.sat === 0) p.home.set(this.wordW / 2 + 1.1, -this.wordH / 2 + 0.62, 0);
        else p.home.set(s.at[0] * (this.wordW / 2), s.at[1] * (this.twoLine ? this.wordH * 0.36 : H * 0.62), ((p.slot.sat % 3) - 1) * 1.2);
      }
    }
  }

  private resize() {
    const b = this.view.el.getBoundingClientRect();
    // its own resolution: full pixel ratio, not lowered when frames run slow
    const w = Math.max(2, Math.round(b.width * env.heroDpr));
    const h = Math.max(2, Math.round(b.height * env.heroDpr));
    this.rt.setSize(w, h);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // one line across a wide frame, NOIR / GRID stacked on a tall one
    this.twoLine = aspect < 1.75;
    this.layout();
    const tan = Math.tan((this.camera.fov * DEG) / 2);
    // (stacked, the full stop hangs off the end of GRID: leave it room)
    const fitW = this.wordW / (this.twoLine ? 0.76 : 0.86) / (2 * tan * aspect);
    const fitH = this.wordH / (this.twoLine ? 0.66 : 0.5) / (2 * tan);
    this.camera.position.set(0, 0, Math.max(fitW, fitH));
    this.camera.updateProjectionMatrix();
    // the paper backdrop is sized to fill the frame exactly, just behind the shadow wall
    const depth = this.camera.position.z - (WALL_Z - 0.2);
    this.backdrop.position.set(0, 0, WALL_Z - 0.2);
    this.backdrop.scale.set(2 * tan * depth * aspect * 1.02, 2 * tan * depth * 1.02, 1);
    this.view.u.uTexAspect.value = aspect;
  }

  private sync() {
    for (const p of this.pieces) {
      if (p === this.loopPiece && this.loopAway) continue;
      p.mesh.position.copy(p.body.pos);
      p.mesh.quaternion.copy(p.body.quat);
    }
  }

  private forces() {
    const kp = 13 * this.pull;
    const kr = 23 * this.pull;
    const { v, v2, q2 } = this;
    for (const p of this.pieces) {
      const b = p.body;
      if (!b.enabled) continue;
      // spring home; while far away, travel in a lane off the letter plane so pieces pass each other
      const dx = p.home.x - b.pos.x;
      const dy = p.home.y - b.pos.y;
      const lift = clamp((Math.hypot(dx, dy) - 0.6) * 0.3, 0, 3.6) * p.lane;
      const m = b.mass;
      b.force.x += dx * kp * m;
      b.force.y += dy * kp * m;
      b.force.z += (p.home.z + lift - b.pos.z) * kp * m;

      if (p.align === 'none') continue;
      if (p.align === 'axis') {
        // turn the piece's own axis onto the home axis, whichever way round is nearer
        v.copy(p.localAxis).applyQuaternion(b.quat);
        const s = v.dot(p.homeAxis) < 0 ? -1 : 1;
        v2.copy(p.homeAxis).multiplyScalar(s);
        v.cross(v2).multiplyScalar(kr * b.inertia);
        b.torque.add(v);
      } else {
        let best = p.homeQuats[0];
        let bd = -1;
        for (const h of p.homeQuats) {
          const d = Math.abs(h.dot(b.quat));
          if (d > bd) {
            bd = d;
            best = h;
          }
        }
        q2.copy(b.quat).invert().premultiply(best); // best * q⁻¹
        if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w);
        const half = Math.acos(clamp(q2.w, -1, 1));
        const sin = Math.sin(half);
        if (sin > 1e-4) {
          const k = ((2 * half) / sin) * kr * b.inertia;
          b.torque.x += q2.x * k;
          b.torque.y += q2.y * k;
          b.torque.z += q2.z * k;
        }
      }
    }
  }

  private step(dt: number) {
    this.pull = damp(this.pull, this.started ? 1 : 0, 1.6, dt);
    this.world.cursor.pos.lerp(this.cursorTarget, 1 - Math.exp(-dt * 16));

    this.acc = Math.min(this.acc + dt, 4 * STEP);
    while (this.acc >= STEP) {
      this.forces();
      this.world.step(STEP);
      this.acc -= STEP;
    }
    this.sync();
  }

  private aim() {
    const r = this.view.rect;
    // a finger only pushes while it is on the glass; a mouse pushes wherever it rests
    const live = pointer.active && (!env.touch || pointer.down);
    const inside = live && pointer.x > r.x && pointer.x < r.x + r.w && pointer.y > r.y && pointer.y < r.y + r.h;
    this.cursorInside = inside;
    if (!inside) {
      const c = this.world.cursor.pos;
      this.cursorTarget.set(c.x, c.y, 60);
      return;
    }
    this.ndc.set(((pointer.x - r.x) / r.w) * 2 - 1, -(((pointer.y - r.y) / r.h) * 2 - 1));
    this.ray.setFromCamera(this.ndc, this.camera);
    if (this.ray.ray.intersectPlane(this.plane, this.hit)) {
      this.group.worldToLocal(this.hit);
      this.cursorTarget.copy(this.hit);
    }
  }

  /* ---------------- the ring's hand-off to the page ---------------- */

  private poseOf(local: Vector3, quat: Quaternion, out: LoopPose): LoopPose {
    const r = this.view.rect;
    this.v.copy(local);
    this.group.localToWorld(this.v);
    const depth = this.camera.position.z - this.v.z;
    const focal = r.h / 2 / Math.tan((this.camera.fov * DEG) / 2);
    this.v.project(this.camera);
    out.x = r.x + (this.v.x * 0.5 + 0.5) * r.w;
    out.y = r.y + (1 - (this.v.y * 0.5 + 0.5)) * r.h;
    out.radius = (LOOP.outer * focal) / Math.max(0.1, depth);
    out.quat.copy(this.group.quaternion).multiply(quat);
    return out;
  }

  /** The ring as it is right now inside the hero frame, in viewport pixels. */
  loopPose(out: LoopPose): LoopPose {
    return this.poseOf(this.loop.group.position, this.loop.group.quaternion, out);
  }

  /** The ring seated as the O. */
  loopHomePose(out: LoopPose): LoopPose {
    return this.poseOf(this.loopPiece.home, this.q.identity(), out);
  }

  get loopBead() {
    return this.beadAngle;
  }

  /** The page layer takes the ring out of the hero (true) or hands it back (false). */
  setLoopAway(away: boolean) {
    if (away === this.loopAway) return;
    this.loopAway = away;
    const b = this.loopPiece.body;
    if (away) {
      b.enabled = false;
      this.loop.group.visible = false;
    } else {
      b.pos.copy(this.loopPiece.home);
      b.quat.identity();
      b.vel.set(0, 0, 0);
      b.ang.set(0, 0, 0);
      b.enabled = true;
      this.loop.group.visible = true;
      this.sync();
    }
  }

  private render(t: number, dt: number) {
    // a slight sway, plus a turn as the hero scrolls away
    this.group.rotation.y = Math.sin(t * 0.13) * 0.06 + this.scroll * 0.55;
    this.group.rotation.x = Math.sin(t * 0.09 + 1.3) * 0.03 - this.scroll * 0.16;
    this.group.position.y = this.scroll * 1.6;
    this.group.updateMatrixWorld();

    this.aim();
    this.step(dt);

    // the bead rolls to the side nearest the cursor
    if (!this.loopAway) {
      let target = t * 0.35;
      if (this.cursorInside) {
        this.v.copy(this.cursorTarget);
        this.loop.group.worldToLocal(this.group.localToWorld(this.v));
        target = Math.atan2(this.v.y, this.v.x);
      }
      let d = target - this.beadAngle;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.beadAngle += d * (1 - Math.exp(-dt * 7));
      this.loop.setBead(this.beadAngle);
    }

    const r = this.stage.renderer;
    r.setRenderTarget(this.rt);
    r.render(this.scene, this.camera);
  }
}
