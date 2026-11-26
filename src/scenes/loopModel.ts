import { Group, LatheGeometry, Mesh, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import type { MatSet } from '../gl/materials';

/** The ring's proportions, in the same units as the hero pieces. Outer radius = R + tube. */
export const LOOP = { R: 1.88, tube: 0.62, outer: 2.5 };

export interface LoopModel {
  group: Group;
  /** roll the bead to an angle on the rim (radians, ring-local) */
  setBead(angle: number): void;
}

let shellGeo: LatheGeometry | null = null;
function shellHalf() {
  if (shellGeo) return shellGeo;
  // cross-section of one shell half: an arc of the tube that stops short of the
  // equators, leaving a slit on the outer and inner rim where the inlay shows
  const { R, tube } = LOOP;
  const slit = 0.3;
  const pts: Vector2[] = [];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = slit + ((Math.PI - 2 * slit) * i) / n;
    pts.push(new Vector2(R + Math.cos(a) * tube, Math.sin(a) * tube));
  }
  for (let i = n; i >= 0; i--) {
    const a = slit + ((Math.PI - 2 * slit) * i) / n;
    pts.push(new Vector2(R + Math.cos(a) * (tube - 0.1), Math.sin(a) * (tube - 0.1)));
  }
  pts.push(pts[0].clone());
  shellGeo = new LatheGeometry(pts, 96);
  shellGeo.rotateX(Math.PI / 2); // lathe axis Y → ring axis Z
  shellGeo.computeVertexNormals();
  return shellGeo;
}

/**
 * The O of the wordmark: two ink shell halves around a lime inlay, and one
 * chrome bead that rolls round the rim toward whoever is pointing at it.
 */
export function makeLoop(mats: MatSet): LoopModel {
  const { R, tube } = LOOP;
  const group = new Group();

  const front = new Mesh(shellHalf(), mats.ink);
  const back = new Mesh(shellHalf(), mats.ink);
  back.rotation.x = Math.PI;
  const inlay = new Mesh(new TorusGeometry(R, tube - 0.13, 28, 96), mats.lime);
  const bead = new Mesh(new SphereGeometry(0.22, 32, 20), mats.chrome);
  for (const m of [front, back, inlay, bead]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  group.add(front, back, inlay, bead);

  const place = (angle: number) => {
    const rad = R + tube + 0.05;
    bead.position.set(Math.cos(angle) * rad, Math.sin(angle) * rad, 0);
  };
  place(0);
  return { group, setBead: place };
}
