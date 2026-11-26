import { Quaternion, Vector3 } from 'three';

/**
 * A small rigid-body solver, written for the hero and nothing else.
 *
 * Every piece is a rigid cluster of spheres (a capsule is a row of them, a ring
 * a circle of them). Overlaps are pushed apart with a damped spring, which is
 * plenty for pieces that are heavily damped and sprung to a home position —
 * and it replaces a 4 MB physics engine download with about 200 lines.
 */

const K = 950; // contact stiffness, 1/s²
const C = 34; // contact damping, 1/s

export class Body {
  pos = new Vector3();
  quat = new Quaternion();
  vel = new Vector3();
  ang = new Vector3();
  force = new Vector3();
  torque = new Vector3();
  mass = 1;
  inertia = 1;
  /** bounding radius around the origin */
  bound = 1;
  linDamp = 3.4;
  angDamp = 2.6;
  enabled = true;
  readonly n: number;
  /** sphere centres in world space, refreshed every step */
  readonly world: Float32Array;

  /**
   * @param local sphere list as x, y, z, r per sphere, around the body's origin
   * @param group pieces sharing a group below 8 pass through each other (parts of one letter)
   */
  constructor(readonly local: Float32Array, readonly group: number) {
    this.n = local.length / 4;
    this.world = new Float32Array(this.n * 3);
    let m = 0;
    let inertia = 0;
    let bound = 0;
    for (let i = 0; i < this.n; i++) {
      const x = local[i * 4];
      const y = local[i * 4 + 1];
      const z = local[i * 4 + 2];
      const r = local[i * 4 + 3];
      const mi = r * r * r;
      const d2 = x * x + y * y + z * z;
      m += mi;
      inertia += mi * (d2 + 0.4 * r * r);
      bound = Math.max(bound, Math.sqrt(d2) + r);
    }
    this.mass = m;
    this.inertia = inertia;
    this.bound = bound;
  }

  refresh() {
    const { x: qx, y: qy, z: qz, w: qw } = this.quat;
    const L = this.local;
    const W = this.world;
    for (let i = 0; i < this.n; i++) {
      const x = L[i * 4];
      const y = L[i * 4 + 1];
      const z = L[i * 4 + 2];
      // v + 2 q × (q × v + w v)
      const tx = 2 * (qy * z - qz * y);
      const ty = 2 * (qz * x - qx * z);
      const tz = 2 * (qx * y - qy * x);
      W[i * 3] = this.pos.x + x + qw * tx + (qy * tz - qz * ty);
      W[i * 3 + 1] = this.pos.y + y + qw * ty + (qz * tx - qx * tz);
      W[i * 3 + 2] = this.pos.z + z + qw * tz + (qx * ty - qy * tx);
    }
  }
}

/** A row of spheres along local Y. */
export function capsuleSpheres(half: number, r: number): Float32Array {
  const count = Math.max(2, Math.ceil((half * 2) / (r * 0.9)) + 1);
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) out.set([0, -half + (2 * half * i) / (count - 1), 0, r], i * 4);
  return out;
}

/** Spheres round an arc in the local XY plane. */
export function arcSpheres(R: number, tube: number, a0: number, a1: number): Float32Array {
  const sweep = a1 - a0;
  const full = sweep >= Math.PI * 2 - 0.01;
  const count = Math.max(2, Math.ceil((R * sweep) / (tube * 0.95)) + (full ? 0 : 1));
  const out = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    const a = a0 + (sweep * k) / (full ? count : count - 1);
    out.set([Math.cos(a) * R, Math.sin(a) * R, 0, tube], k * 4);
  }
  return out;
}

export class World {
  bodies: Body[] = [];
  /** the pointer, as an immovable ball */
  cursor = { pos: new Vector3(0, 0, 60), r: 2.2 };

  add(b: Body) {
    this.bodies.push(b);
    return b;
  }

  /** push A and B apart at one overlapping pair of spheres */
  private touch(a: Body, b: Body, ax: number, ay: number, az: number, bx: number, by: number, bz: number, sum: number, d2: number, mEff: number) {
    const d = Math.sqrt(d2) || 1e-4;
    const nx = (bx - ax) / d;
    const ny = (by - ay) / d;
    const nz = (bz - az) / d;
    const overlap = sum - d;
    // contact point: halfway through the overlap
    const cx = (ax + bx) / 2;
    const cy = (ay + by) / 2;
    const cz = (az + bz) / 2;
    const rax = cx - a.pos.x;
    const ray = cy - a.pos.y;
    const raz = cz - a.pos.z;
    const rbx = cx - b.pos.x;
    const rby = cy - b.pos.y;
    const rbz = cz - b.pos.z;
    // closing speed along the normal
    const vax = a.vel.x + a.ang.y * raz - a.ang.z * ray;
    const vay = a.vel.y + a.ang.z * rax - a.ang.x * raz;
    const vaz = a.vel.z + a.ang.x * ray - a.ang.y * rax;
    const vbx = b.vel.x + b.ang.y * rbz - b.ang.z * rby;
    const vby = b.vel.y + b.ang.z * rbx - b.ang.x * rbz;
    const vbz = b.vel.z + b.ang.x * rby - b.ang.y * rbx;
    const vn = (vbx - vax) * nx + (vby - vay) * ny + (vbz - vaz) * nz;
    const f = Math.max(0, (K * Math.min(overlap, 1.2) - C * vn) * mEff);
    if (f === 0) return;
    const fx = nx * f;
    const fy = ny * f;
    const fz = nz * f;
    a.force.x -= fx;
    a.force.y -= fy;
    a.force.z -= fz;
    a.torque.x -= ray * fz - raz * fy;
    a.torque.y -= raz * fx - rax * fz;
    a.torque.z -= rax * fy - ray * fx;
    b.force.x += fx;
    b.force.y += fy;
    b.force.z += fz;
    b.torque.x += rby * fz - rbz * fy;
    b.torque.y += rbz * fx - rbx * fz;
    b.torque.z += rbx * fy - rby * fx;
  }

  /** Advance by dt. Forces and torques added to bodies beforehand are used once, then cleared. */
  step(dt: number) {
    const bodies = this.bodies;
    for (const b of bodies) if (b.enabled) b.refresh();

    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (!a.enabled) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (!b.enabled || (a.group === b.group && a.group < 8)) continue;
        const reach = a.bound + b.bound;
        if (a.pos.distanceToSquared(b.pos) > reach * reach) continue;
        const mEff = (a.mass * b.mass) / (a.mass + b.mass);
        const A = a.world;
        const B = b.world;
        for (let p = 0; p < a.n; p++) {
          const ax = A[p * 3];
          const ay = A[p * 3 + 1];
          const az = A[p * 3 + 2];
          const ar = a.local[p * 4 + 3];
          for (let q = 0; q < b.n; q++) {
            const dx = B[q * 3] - ax;
            const dy = B[q * 3 + 1] - ay;
            const dz = B[q * 3 + 2] - az;
            const sum = ar + b.local[q * 4 + 3];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < sum * sum) this.touch(a, b, ax, ay, az, B[q * 3], B[q * 3 + 1], B[q * 3 + 2], sum, d2, mEff);
          }
        }
      }
    }

    // the pointer shoves whatever it overlaps
    const c = this.cursor;
    for (const b of bodies) {
      if (!b.enabled) continue;
      const reach = b.bound + c.r;
      if (b.pos.distanceToSquared(c.pos) > reach * reach) continue;
      for (let p = 0; p < b.n; p++) {
        const dx = b.world[p * 3] - c.pos.x;
        const dy = b.world[p * 3 + 1] - c.pos.y;
        const dz = b.world[p * 3 + 2] - c.pos.z;
        const sum = c.r + b.local[p * 4 + 3];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= sum * sum) continue;
        const d = Math.sqrt(d2) || 1e-4;
        const nx = dx / d;
        const ny = dy / d;
        const nz = dz / d;
        const rx = b.world[p * 3] - b.pos.x;
        const ry = b.world[p * 3 + 1] - b.pos.y;
        const rz = b.world[p * 3 + 2] - b.pos.z;
        const vn =
          (b.vel.x + b.ang.y * rz - b.ang.z * ry) * nx +
          (b.vel.y + b.ang.z * rx - b.ang.x * rz) * ny +
          (b.vel.z + b.ang.x * ry - b.ang.y * rx) * nz;
        const f = Math.max(0, (K * Math.min(sum - d, 1.2) - C * vn) * b.mass * 0.6);
        b.force.x += nx * f;
        b.force.y += ny * f;
        b.force.z += nz * f;
        b.torque.x += ry * nz * f - rz * ny * f;
        b.torque.y += rz * nx * f - rx * nz * f;
        b.torque.z += rx * ny * f - ry * nx * f;
      }
    }

    for (const b of bodies) {
      if (b.enabled) {
        const lin = Math.exp(-b.linDamp * dt);
        const rot = Math.exp(-b.angDamp * dt);
        b.vel.x = (b.vel.x + (b.force.x / b.mass) * dt) * lin;
        b.vel.y = (b.vel.y + (b.force.y / b.mass) * dt) * lin;
        b.vel.z = (b.vel.z + (b.force.z / b.mass) * dt) * lin;
        b.ang.x = (b.ang.x + (b.torque.x / b.inertia) * dt) * rot;
        b.ang.y = (b.ang.y + (b.torque.y / b.inertia) * dt) * rot;
        b.ang.z = (b.ang.z + (b.torque.z / b.inertia) * dt) * rot;
        // keep a hard shove from turning into a missile
        const sp = b.vel.length();
        if (sp > 90) b.vel.multiplyScalar(90 / sp);
        const sa = b.ang.length();
        if (sa > 24) b.ang.multiplyScalar(24 / sa);
        b.pos.x += b.vel.x * dt;
        b.pos.y += b.vel.y * dt;
        b.pos.z += b.vel.z * dt;
        // q += ½ ω q dt
        const { x, y, z, w } = b.quat;
        const hx = b.ang.x * dt * 0.5;
        const hy = b.ang.y * dt * 0.5;
        const hz = b.ang.z * dt * 0.5;
        b.quat.set(x + hx * w + hy * z - hz * y, y + hy * w + hz * x - hx * z, z + hz * w + hx * y - hy * x, w - hx * x - hy * y - hz * z).normalize();
      }
      b.force.set(0, 0, 0);
      b.torque.set(0, 0, 0);
    }
  }
}
