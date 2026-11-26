import {
  BackSide,
  BoxGeometry,
  CapsuleGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  type Material,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { env } from '../core/env';

export const INK = '#07080B';
export const PAPER = '#F4F5F1';
export const LIME = '#A6D800';

/**
 * What the pieces reflect: a small photo studio built for black gloss.
 * A dark room with one large softbox overhead and a tall strip light either side of the camera. Polished ink then shows long, clean
 * highlights with deep blacks between them, instead of a grey wash.
 */
let envTex: Texture | null = null;
export function studioEnv(renderer: WebGLRenderer): Texture {
  if (envTex) return envTex;
  const scene = new Scene();
  const glow = (v: number, tint = '#ffffff') => {
    const m = new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(v), toneMapped: false });
    return m;
  };
  const room = new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: new Color(0.028, 0.029, 0.032), side: BackSide, toneMapped: false }));
  scene.add(room);
  const panel = (w: number, h: number, v: number, pos: [number, number, number], tint?: string) => {
    const m = new Mesh(new PlaneGeometry(w, h), glow(v, tint));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  // Every light is in front of the pieces, none beside or behind them: the highlights land on
  // the faces and the silhouettes stay dark, which is what keeps black crisp against a pale wall.
  panel(20, 9, 6.5, [0, 15, 11], '#fff8ee'); // overhead softbox, a touch warm
  panel(2.4, 22, 6, [-9, 3, 17]); // left strip: the long streak down each stem
  panel(1.6, 22, 3.6, [11, 5, 15], '#eaf2ff'); // right strip, thinner and cooler
  panel(26, 16, 0.3, [0, 1, 19]); // faint card behind the camera
  panel(30, 30, 0.22, [0, -17, 0], '#f1f2ec'); // a little light back up off the floor

  const pmrem = new PMREMGenerator(renderer);
  envTex = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      (mesh.material as Material).dispose();
    }
  });
  return envTex;
}

const TONE = /* glsl */ `
vec3 ngTone(vec3 c) {
  c *= 0.92;
  return clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
}
`;

/**
 * three only tone-maps when drawing to the canvas. Our 3D pictures are drawn
 * into 8-bit targets first, so the filmic curve is baked into the material.
 */
export function tone<T extends Material>(mat: T): T {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader =
      TONE + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = ngTone(gl_FragColor.rgb);');
  };
  mat.customProgramCacheKey = () => 'ng-tone';
  return mat;
}

/** Polished lacquer: a soft base under a sharp clear coat. Phones get the single-layer version. */
function lacquer(color: string, roughness: number, envMapIntensity: number, clearcoatRoughness = 0.035) {
  return env.lite
    ? new MeshStandardMaterial({ color, roughness: roughness * 0.45, envMapIntensity: envMapIntensity * 1.1 })
    : new MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness, envMapIntensity });
}

function build() {
  return {
    ink: tone(lacquer(INK, 0.34, 1.25)),
    bone: tone(new MeshStandardMaterial({ color: '#ECEDE7', roughness: 0.5, envMapIntensity: 0.75 })),
    // satin metal: a second texture next to the gloss
    graphite: tone(new MeshStandardMaterial({ color: '#555A62', roughness: 0.34, metalness: 0.9, envMapIntensity: 1.3 })),
    lime: tone(lacquer(LIME, 0.36, 0.7, 0.1)),
    chrome: tone(new MeshStandardMaterial({ color: '#E4E6E2', roughness: 0.07, metalness: 1, envMapIntensity: 1.35 })),
  };
}
export type MatSet = ReturnType<typeof build>;
export type Finish = keyof MatSet;

let hero: MatSet | null = null;
/** The wordmark's finishes. The hero is a lit studio set: it looks the same whatever the page colours are. */
export function heroMaterials(): MatSet {
  // lime holds its colour better with a little of its own light under the filmic curve
  if (!hero) {
    hero = build();
    hero.lime.emissive.set(LIME);
    hero.lime.emissiveIntensity = 0.1;
  }
  return hero;
}

let ring: MatSet | null = null;
/** The travelling ring shares everything with the hero except its ink, which changes with the surface it is over. */
export function ringMaterials(): MatSet {
  if (!ring) ring = { ...heroMaterials(), ink: tone(lacquer(INK, 0.34, 1.25)) };
  return ring;
}

/** Shared shape family: the pill, the ring, the ball. */
export const shapes = {
  pill: new CapsuleGeometry(0.62, 1.5, 12, 32),
  ring: new TorusGeometry(1.0, 0.34, 28, 72),
  ball: new SphereGeometry(0.82, 48, 32),
};
export const PILL = { r: 0.62, half: 0.75 };
export const RING = { R: 1.0, tube: 0.34 };
export const BALL = { r: 0.82 };
