import type { EulerRot, Vec3 } from '../schema/types';

export interface Quaternion extends Vec3 {
  w: number;
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale(v: Vec3, factor: number): Vec3 {
  return { x: v.x * factor, y: v.y * factor, z: v.z * factor };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function length(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function normalize(v: Vec3): Vec3 {
  const magnitude = length(v);
  if (magnitude === 0) throw new RangeError('A zero vector has no direction');
  return scale(v, 1 / magnitude);
}

export function distance(a: Vec3, b: Vec3): number {
  return length(sub(a, b));
}

/** Intrinsic XYZ, in radians. */
export function quaternionFromEuler(rotation: EulerRot): Quaternion {
  const cx = Math.cos(rotation.x / 2);
  const cy = Math.cos(rotation.y / 2);
  const cz = Math.cos(rotation.z / 2);
  const sx = Math.sin(rotation.x / 2);
  const sy = Math.sin(rotation.y / 2);
  const sz = Math.sin(rotation.z / 2);
  return {
    x: sx * cy * cz + cx * sy * sz,
    y: cx * sy * cz - sx * cy * sz,
    z: cx * cy * sz + sx * sy * cz,
    w: cx * cy * cz - sx * sy * sz,
  };
}

export function eulerFromQuaternion({ x, y, z, w }: Quaternion): EulerRot {
  // The pairs encode (X + Z)/2 and (X - Z)/2. At Y = ±π/2 one
  // pair vanishes, so choose zero for the unconstrained half-angle.
  const plus = Math.hypot(w + y, x + z);
  const minus = Math.hypot(w - y, x - z);
  const halfSum = plus < 1e-12 ? 0 : Math.atan2(x + z, w + y);
  const halfDifference = minus < 1e-12 ? 0 : Math.atan2(x - z, w - y);
  return {
    x: halfSum + halfDifference,
    y: 2 * Math.atan2(plus, minus) - Math.PI / 2,
    z: halfSum - halfDifference,
  };
}

/** Hamilton product, applying b first and then a. */
export function multiplyQuaternions(a: Quaternion, b: Quaternion): Quaternion {
  return {
    ...add(add(scale(b, a.w), scale(a, b.w)), cross(a, b)),
    w: a.w * b.w - dot(a, b),
  };
}

export function rotateVector(v: Vec3, rotation: Quaternion): Vec3 {
  const twiceCross = scale(cross(rotation, v), 2);
  return add(v, add(scale(twiceCross, rotation.w), cross(rotation, twiceCross)));
}

/** The axis must be a unit vector. */
export function quaternionFromAxisAngle(axis: Vec3, radians: number): Quaternion {
  return { ...scale(axis, Math.sin(radians / 2)), w: Math.cos(radians / 2) };
}

export function quaternionFromUnitVectors(from: Vec3, to: Vec3): Quaternion {
  const cosine = dot(from, to);
  // Adding from to the second operand leaves the cross product unchanged.
  // Near a half-turn this avoids subtracting large, nearly equal products.
  const axis = cross(from, cosine < 0 ? add(from, to) : to);
  const sine = length(axis);

  // The cross product retains small angles even when the dot rounds to ±1.
  if (sine > 1e-12) {
    return quaternionFromAxisAngle(scale(axis, 1 / sine), Math.atan2(sine, cosine));
  }
  if (cosine >= 0) return { x: 0, y: 0, z: 0, w: 1 };

  // For a half-turn, choose a well-conditioned perpendicular in XZ or YZ.
  const perpendicular = Math.abs(from.x) > Math.abs(from.y)
    ? { x: -from.z, y: 0, z: from.x }
    : { x: 0, y: -from.z, z: from.y };
  return { ...normalize(perpendicular), w: 0 };
}
