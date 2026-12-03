import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three';
import { clamp, damp, env } from '../core/env';
import { pageLeft, pageTop } from '../core/dom';
import { grid } from '../core/grid';
import { scrollY } from '../core/scroll';
import { onTheme, theme } from '../core/theme';
import type { Stage } from '../gl/stage';

type P = [number, number];

const LINE_VERT = /* glsl */ `
  attribute float aLen;
  attribute float aSide;
  varying float vLen;
  varying float vSide;
  void main() {
    vLen = aLen;
    vSide = aSide;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const LINE_FRAG = /* glsl */ `
  precision highp float;
  varying float vLen;
  varying float vSide;
  uniform vec3 uColor;
  uniform float uHead;
  uniform float uHalf;
  void main() {
    if (vLen > uHead) discard;
    // crisp sides with a soft pixel of anti-aliasing
    float a = 1.0 - smoothstep(uHalf - 0.8, uHalf + 0.4, abs(vSide));
    if (a <= 0.0) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

const MARK_VERT = /* glsl */ `
  attribute float aLen;
  attribute float aKind;
  varying float vLen;
  varying float vKind;
  void main() {
    vLen = aLen;
    vKind = aKind;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// kinds: 0 = turn mark (+), shown once passed · 1 = station frame, always · 2 = station core, lime once passed
// 3 = head outline · 4 = head fill
const MARK_FRAG = /* glsl */ `
  precision highp float;
  varying float vLen;
  varying float vKind;
  uniform float uHead;
  uniform vec3 uInk;
  uniform vec3 uPaper;
  uniform vec3 uLime;
  void main() {
    bool passed = vLen <= uHead + 0.5;
    if (vKind < 0.5) {
      if (!passed) discard;
      gl_FragColor = vec4(uInk, 0.55);
    } else if (vKind < 1.5) {
      gl_FragColor = vec4(uInk, 1.0);
    } else if (vKind < 2.5) {
      gl_FragColor = vec4(passed ? uLime : uPaper, 1.0);
    } else if (vKind < 3.5) {
      gl_FragColor = vec4(uInk, 1.0);
    } else {
      gl_FragColor = vec4(uLime, 1.0);
    }
  }
`;

/** Straight runs and 45° diagonals only: the diagonal first, then whatever is left straight. */
function route(points: P[]): P[] {
  const out: P[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = out[out.length - 1];
    const [bx, by] = points[i];
    const dx = bx - ax;
    const dy = by - ay;
    if (Math.abs(dx) > 0.5 && Math.abs(dy) > 0.5) {
      const m = Math.min(Math.abs(dx), Math.abs(dy));
      const c: P = [ax + Math.sign(dx) * m, ay + Math.sign(dy) * m];
      if (Math.hypot(bx - c[0], by - c[1]) > 0.5) out.push(c);
    }
    out.push([bx, by]);
  }
  return out;
}

/**
 * The Noirgrid line. One line through the whole page: it comes in from the right
 * edge, turns only at right angles and at 45° (the angle of the N-mark), stops at a
 * station by every section and every project, and ends at the request form's send
 * button. Its tip — a lime N-triangle — stays at the reader's eye line, so the line
 * draws itself as the page is read.
 */
export class GridLine {
  private line: Mesh<BufferGeometry, ShaderMaterial>;
  private marks: Mesh<BufferGeometry, ShaderMaterial>;
  private head: Mesh<BufferGeometry, ShaderMaterial>;
  private xs: Float32Array = new Float32Array(0);
  private ys: Float32Array = new Float32Array(0);
  private lens: Float32Array = new Float32Array(0);
  /** running maximum of y along the path, for finding the tip from the scroll position */
  private ymax: Float32Array = new Float32Array(0);
  private total = 1;
  private shown = 0;
  private half = 5;
  private reached = false;
  /** page y of the line's end, and the furthest the page can scroll */
  private endY = 0;
  private maxScroll = 0;
  private end: HTMLElement | null = null;
  private ink = new Color();
  private paper = new Color();
  private lime = new Color('#A6D800');

  constructor(private stage: Stage) {
    const colors = () => {
      this.ink.set(theme.inverted ? '#F4F5F1' : '#0B0D12');
      this.paper.set(theme.inverted ? '#0B0D12' : '#F4F5F1');
    };
    colors();
    onTheme(colors);

    this.line = new Mesh(
      new BufferGeometry(),
      new ShaderMaterial({
        vertexShader: LINE_VERT,
        fragmentShader: LINE_FRAG,
        transparent: true,
        side: DoubleSide,
        depthTest: false,
        depthWrite: false,
        uniforms: { uColor: { value: this.ink }, uHead: { value: 0 }, uHalf: { value: 5 } },
      }),
    );
    const markMat = () =>
      new ShaderMaterial({
        vertexShader: MARK_VERT,
        fragmentShader: MARK_FRAG,
        transparent: true,
        side: DoubleSide,
        depthTest: false,
        depthWrite: false,
        uniforms: { uHead: { value: 0 }, uInk: { value: this.ink }, uPaper: { value: this.paper }, uLime: { value: this.lime } },
      });
    this.marks = new Mesh(new BufferGeometry(), markMat());
    this.head = new Mesh(new BufferGeometry(), markMat());
    // above the pictures (so it can cross the lime banner), below the travelling ring
    for (const [m, order] of [
      [this.line, 3],
      [this.marks, 3.1],
      [this.head, 3.2],
    ] as const) {
      m.renderOrder = order;
      m.frustumCulled = false;
      m.visible = false;
      stage.add(m);
    }
    this.build();
    stage.onResize(() => this.build());
    ScrollTrigger.addEventListener('refresh', () => this.build());
  }

  /** The route, from the real layout. */
  private build() {
    const g = grid.measure();
    const W = this.stage.W;
    const q = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
    const title = q('.statement__title');
    const split = q('.split');
    const banner = q('.banner__wrap');
    const form = q('.rform');
    this.end = q('[data-line-end]');
    if (!title || !split || !banner || !form || !this.end) return;
    const small = W <= 860;
    this.half = clamp(W * 0.0034, 2.6, 4.6);
    const R = small ? 18 : 34; // elbow radius
    // the line rides down the left margin (on phones, just outside the request panel's edge)
    const margin = small ? Math.min(g.gutter / 2, 6.5) : g.gutter / 2;
    const bTop = pageTop(banner);

    // ---- waypoints ----
    const way: P[] = [];
    if (!small) {
      // in from the right between the title and the text, down the empty seventh column…
      const y0 = pageTop(split) - Math.max(28, g.gap * 1.6);
      const c7 = (g.x(6) + g.x(7)) / 2;
      way.push([W + 40, y0], [c7, y0], [c7, bTop - 60]);
    } else {
      way.push([W + 40, bTop - 36], [W - g.gutter * 2, bTop - 36]);
    }
    // …then a 45° cut across the lime banner, like the bar of the N, into the left margin
    const stations = [...document.querySelectorAll<HTMLElement>('[data-station]')]
      .map((el) => {
        const y = pageTop(el) + Math.min(el.offsetHeight, 40) / 2;
        return { y, el };
      })
      // a project gets a stop only if it sits against the margin the line runs down
      .filter((s) => s.y > bTop + 40 && (!s.el.closest('.work__item') || pageLeft(s.el.closest<HTMLElement>('.work__item')!) <= g.gutter + 4))
      .sort((a, b) => a.y - b.y);
    const endY = pageTop(this.end) + this.end.offsetHeight / 2;
    const endX = pageLeft(form);
    this.endY = endY;
    this.maxScroll = Math.max(0, document.documentElement.scrollHeight - this.stage.H);
    const firstY = stations.length ? stations[0].y - 80 : endY - 200;
    way.push([margin, Math.max(firstY, way[way.length - 1][1] + 10)]);
    way.push([margin, endY], [endX, endY]);

    const corners = route(way);

    // ---- smooth the elbows (quadratic, corner as control point), sample every ~4 px ----
    const pts: P[] = [];
    const turnMarks: P[] = [];
    const push = (p: P) => {
      const l = pts[pts.length - 1];
      if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.01) pts.push(p);
    };
    const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let from = corners[0];
    for (let i = 1; i < corners.length; i++) {
      const c = corners[i];
      const next = corners[i + 1];
      if (!next) {
        const n = Math.max(1, Math.ceil(Math.hypot(c[0] - from[0], c[1] - from[1]) / 4));
        for (let k = 0; k <= n; k++) push(lerpP(from, c, k / n));
        break;
      }
      const lin = Math.hypot(c[0] - from[0], c[1] - from[1]);
      const lout = Math.hypot(next[0] - c[0], next[1] - c[1]);
      const r = Math.min(R, lin / 2, lout / 2);
      const a = lerpP(c, from, r / lin);
      const b = lerpP(c, next, r / lout);
      const n = Math.max(1, Math.ceil(Math.hypot(a[0] - from[0], a[1] - from[1]) / 4));
      for (let k = 0; k <= n; k++) push(lerpP(from, a, k / n));
      for (let k = 1; k <= 10; k++) {
        const t = k / 10;
        const u = 1 - t;
        push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
      }
      turnMarks.push(c);
      from = b;
    }

    // ---- the strip ----
    const N = pts.length;
    this.xs = new Float32Array(N);
    this.ys = new Float32Array(N);
    this.lens = new Float32Array(N);
    this.ymax = new Float32Array(N);
    const pos: number[] = [];
    const len: number[] = [];
    const side: number[] = [];
    const idx: number[] = [];
    const ext = this.half + 1.5;
    let L = 0;
    let ym = -Infinity;
    for (let i = 0; i < N; i++) {
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(N - 1, i + 1)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      if (i > 0) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      this.xs[i] = p[0];
      this.ys[i] = p[1];
      this.lens[i] = L;
      ym = Math.max(ym, p[1]);
      this.ymax[i] = ym;
      // page space is y-down; the screen scene is y-up
      pos.push(p[0] - ty * ext - W / 2, -(p[1] + tx * ext), 0, p[0] + ty * ext - W / 2, -(p[1] - tx * ext), 0);
      len.push(L, L);
      side.push(-ext, ext);
      if (i < N - 1) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    this.total = L;
    const lg = this.line.geometry;
    lg.setAttribute('position', new Float32BufferAttribute(pos, 3));
    lg.setAttribute('aLen', new Float32BufferAttribute(len, 1));
    lg.setAttribute('aSide', new Float32BufferAttribute(side, 1));
    lg.setIndex(idx);
    lg.computeBoundingSphere();
    this.line.material.uniforms.uHalf.value = this.half;

    // ---- marks: a + outside every elbow, a station square by every section and project ----
    const mp: number[] = [];
    const ml: number[] = [];
    const mk: number[] = [];
    const mi: number[] = [];
    const quad = (cx: number, cy: number, hw: number, hh: number, s: number, kind: number) => {
      const base = mp.length / 3;
      mp.push(cx - hw - W / 2, -(cy - hh), 0, cx + hw - W / 2, -(cy - hh), 0, cx + hw - W / 2, -(cy + hh), 0, cx - hw - W / 2, -(cy + hh), 0);
      ml.push(s, s, s, s);
      mk.push(kind, kind, kind, kind);
      mi.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const lenAt = (x: number, y: number) => {
      let best = 0;
      let bd = Infinity;
      for (let i = 0; i < N; i++) {
        const d = (this.xs[i] - x) ** 2 + (this.ys[i] - y) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      return this.lens[best];
    };
    const arm = small ? 5 : 7;
    for (const c of turnMarks) {
      const s = lenAt(c[0], c[1]);
      quad(c[0], c[1], arm, 0.75, s, 0);
      quad(c[0], c[1], 0.75, arm, s, 0);
    }
    const st = this.half + (small ? 3 : 4);
    for (const s of stations) {
      if (s.y > endY) continue;
      const at = lenAt(margin, s.y);
      quad(margin, s.y, st, st, at, 1);
      quad(margin, s.y, st - 2, st - 2, at, 2);
    }
    const mg = this.marks.geometry;
    mg.setAttribute('position', new Float32BufferAttribute(mp, 3));
    mg.setAttribute('aLen', new Float32BufferAttribute(ml, 1));
    mg.setAttribute('aKind', new Float32BufferAttribute(mk, 1));
    mg.setIndex(mi);
    mg.computeBoundingSphere();

    // ---- the tip: a small N-triangle, drawn around the origin and placed every frame ----
    const s = this.half * 3.4;
    const tri = (k: number, grow: number) => [
      // an arrowhead pointing along +x
      [s * 0.9 + grow, 0, -s * 0.55 - grow, s * 0.75 + grow, -s * 0.55 - grow, -s * 0.75 - grow].flatMap((v, i) => (i % 2 === 1 ? [v, 0] : [v])),
      k,
    ];
    const outline = tri(3, 2.2);
    const fill = tri(4, 0);
    const hp = [...(outline[0] as number[]), ...(fill[0] as number[])];
    const hg = this.head.geometry;
    hg.setAttribute('position', new Float32BufferAttribute(hp, 3));
    hg.setAttribute('aLen', new Float32BufferAttribute([0, 0, 0, 0, 0, 0], 1));
    hg.setAttribute('aKind', new Float32BufferAttribute([3, 3, 3, 4, 4, 4], 1));
    hg.setIndex(null);
    hg.computeBoundingSphere();
    this.shown = Math.min(this.shown, this.total);
  }

  /** How far along the path the reader has got: where the path crosses the eye line. */
  private target() {
    const S = scrollY();
    let read = S + this.stage.H * 0.62;
    // the send button sits low on the last screen: over the final stretch of scrolling the eye line
    // slides down so the line still arrives when the page can't scroll any further
    const short = this.endY + 2 - (this.maxScroll + this.stage.H * 0.62);
    if (short > 0) {
      const t = clamp((S - (this.maxScroll - this.stage.H * 0.7)) / (this.stage.H * 0.7));
      read += short * t * t * (3 - 2 * t);
    }
    const ym = this.ymax;
    if (!ym.length || read < ym[0]) return 0;
    let lo = 0;
    let hi = ym.length - 1;
    if (read >= ym[hi]) return this.total;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ym[mid] <= read) lo = mid;
      else hi = mid - 1;
    }
    return this.lens[lo];
  }

  update(dt: number) {
    const target = env.reduced ? this.total : this.target();
    if (env.reduced) this.shown = target;
    else {
      // follow the eye line, but never faster than a pen could draw: flat runs sweep across instead of popping
      const next = damp(this.shown, target, 6, dt);
      const step = 2800 * dt;
      this.shown = clamp(next, this.shown - step, this.shown + step);
    }
    const head = this.shown;
    const on = head > 0.5;
    this.line.visible = this.marks.visible = true;
    this.head.visible = on && head < this.total - 1;
    this.line.material.uniforms.uHead.value = head;
    this.marks.material.uniforms.uHead.value = head;
    const y = this.stage.H / 2 + scrollY();
    this.line.position.y = this.marks.position.y = y;

    if (this.head.visible && this.lens.length > 1) {
      // place the tip at the head and point it along the path
      let i = 0;
      let lo = 0;
      let hi = this.lens.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (this.lens[mid] < head) lo = mid + 1;
        else hi = mid;
      }
      i = Math.max(1, lo);
      const t = (head - this.lens[i - 1]) / Math.max(0.001, this.lens[i] - this.lens[i - 1]);
      const x = this.xs[i - 1] + (this.xs[i] - this.xs[i - 1]) * t;
      const py = this.ys[i - 1] + (this.ys[i] - this.ys[i - 1]) * t;
      const j = Math.min(this.lens.length - 1, i + 3);
      const ang = Math.atan2(-(this.ys[j] - this.ys[Math.max(0, i - 3)]), this.xs[j] - this.xs[Math.max(0, i - 3)]);
      this.head.position.set(x - this.stage.W / 2, y - py, 0);
      this.head.rotation.z = ang;
    }

    // the line has arrived: the send button answers
    const reached = head >= this.total - 1;
    if (reached !== this.reached && this.end) {
      this.reached = reached;
      this.end.classList.toggle('is-reached', reached);
    }
  }
}
