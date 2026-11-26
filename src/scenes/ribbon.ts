import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { clamp, env } from '../core/env';
import { pageTop } from '../core/dom';
import { scrollY } from '../core/scroll';
import type { Stage } from '../gl/stage';

const VERT = /* glsl */ `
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
const FRAG = /* glsl */ `
  precision highp float;
  varying float vLen;
  varying float vSide;
  uniform vec3 uColor;
  uniform float uHead;
  uniform float uHalf;
  void main() {
    // round nose at the drawing head, soft anti-aliased sides
    float nose = length(vec2(max(vLen - (uHead - uHalf), 0.0), vSide));
    float a = 1.0 - smoothstep(uHalf - 1.2, uHalf + 0.4, max(abs(vSide), nose));
    if (vLen > uHead || a <= 0.0) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/**
 * The line that runs through the page. Anchors are given as fractions of the
 * viewport width and of its section's height; the path is rebuilt on resize
 * and its drawn length follows scroll.
 */
export class Ribbon {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  progress = 0;
  private total = 1;
  private shown = 0;

  constructor(
    private stage: Stage,
    private section: HTMLElement,
    private anchors: Array<[number, number]>,
    color: Color,
    range: { start: string; end: string },
  ) {
    const mat = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
      uniforms: { uColor: { value: color }, uHead: { value: 0 }, uHalf: { value: 20 } },
    });
    this.mesh = new Mesh(new BufferGeometry(), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    stage.add(this.mesh);
    this.build();
    stage.onResize(() => this.build());

    ScrollTrigger.create({
      trigger: section,
      start: range.start,
      end: range.end,
      onUpdate: (self) => (this.progress = self.progress),
      onRefresh: (self) => {
        this.build();
        this.progress = self.progress;
      },
    });
  }

  private build() {
    const W = this.stage.W;
    const top = pageTop(this.section);
    const h = this.section.offsetHeight;
    const half = clamp(W * 0.0155, 9, 24);
    const pts = this.anchors.map(([fx, fy]) => new Vector3(fx * W, top + fy * h, 0));
    const curve = new CatmullRomCurve3(pts, false, 'centripetal');
    const n = Math.max(40, Math.ceil(curve.getLength() / 5));
    const spaced = curve.getSpacedPoints(n);

    const pos: number[] = [];
    const len: number[] = [];
    const side: number[] = [];
    const idx: number[] = [];
    const ext = half + 2;
    let L = 0;
    for (let i = 0; i <= n; i++) {
      const p = spaced[i];
      const a = spaced[Math.max(0, i - 1)];
      const b = spaced[Math.min(n, i + 1)];
      let tx = b.x - a.x;
      let ty = b.y - a.y;
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      if (i > 0) L += Math.hypot(p.x - spaced[i - 1].x, p.y - spaced[i - 1].y);
      // page space is y-down; the screen scene is y-up
      pos.push(p.x - ty * ext - W / 2, -(p.y + tx * ext), 0, p.x + ty * ext - W / 2, -(p.y - tx * ext), 0);
      len.push(L, L);
      side.push(-ext, ext);
      if (i < n) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    this.total = L;
    const g = this.mesh.geometry;
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('aLen', new Float32BufferAttribute(len, 1));
    g.setAttribute('aSide', new Float32BufferAttribute(side, 1));
    g.setIndex(idx);
    this.mesh.material.uniforms.uHalf.value = half;
  }

  update(dt: number) {
    // a touch of extra easing on top of the smooth scroll: the line "catches up"
    this.shown += (this.progress - this.shown) * (env.reduced ? 1 : 1 - Math.exp(-dt * 7));
    this.mesh.material.uniforms.uHead.value = this.shown * this.total;
    this.mesh.position.y = this.stage.H / 2 + scrollY();
    this.mesh.visible = this.shown > 0.0005;
  }
}
