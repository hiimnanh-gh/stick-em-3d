import type { JointConnection, PartDefinition, PlacedPart, SnapPoint, Vec3 } from '../schema/types';
import {
  add, cross, distance, dot, eulerFromQuaternion, length, multiplyQuaternions,
  normalize, quaternionFromAxisAngle, quaternionFromEuler, quaternionFromUnitVectors,
  rotateVector, scale, sub, type Quaternion,
} from './math3d';

type SocketType = SnapPoint['socketType'];
type CatalogMap = ReadonlyMap<string, PartDefinition>;

export interface WorldSnapPoint {
  instanceId: string;
  snapId: string;
  position: Vec3;
  direction: Vec3;
  socketType: SocketType;
}

export interface SnapCandidate {
  movingSnapLocal: SnapPoint;
  targetSnapWorld: WorldSnapPoint;
  distance: number;
}

export function getWorldSnapPoints(part: PlacedPart, definition: PartDefinition): WorldSnapPoint[] {
  const rotation = quaternionFromEuler(part.rotation);
  return definition.snapPoints.map((snap) => ({
    instanceId: part.instanceId,
    snapId: snap.id,
    position: add(part.position, rotateVector(snap.localPosition, rotation)),
    direction: normalize(rotateVector(snap.localDirection, rotation)),
    socketType: snap.socketType,
  }));
}

export function isSocketCompatible(typeA: SocketType, typeB: SocketType): boolean {
  return typeA === 'universal' || typeB === 'universal' || typeA !== typeB;
}

export function findBestSnapCandidate(
  movingPart: PlacedPart,
  movingDef: PartDefinition,
  existingParts: readonly PlacedPart[],
  catalogMap: CatalogMap,
  existingJoints: readonly JointConnection[],
  { snapRadius = 15 }: { snapRadius?: number } = {},
): SnapCandidate | null {
  const occupied = new Map<string, Set<string>>();
  function occupy(instanceId: string, snapId: string) {
    const ids = occupied.get(instanceId) ?? new Set<string>();
    ids.add(snapId);
    occupied.set(instanceId, ids);
  }
  for (const joint of existingJoints) {
    occupy(joint.fromInstanceId, joint.fromSnapId);
    occupy(joint.toInstanceId, joint.toSnapId);
  }

  const rotation = quaternionFromEuler(movingPart.rotation);
  const movingSnaps = movingDef.snapPoints
    .filter((snap) => !occupied.get(movingPart.instanceId)?.has(snap.id))
    .map((snap) => ({
      snap,
      position: add(movingPart.position, rotateVector(snap.localPosition, rotation)),
    }));

  let best: SnapCandidate | null = null;
  for (const part of existingParts) {
    if (part.instanceId === movingPart.instanceId) continue;
    const definition = catalogMap.get(part.partId);
    if (!definition) continue;

    for (const target of getWorldSnapPoints(part, definition)) {
      if (occupied.get(part.instanceId)?.has(target.snapId)) continue;
      for (const { snap, position } of movingSnaps) {
        if (!isSocketCompatible(snap.socketType, target.socketType)) continue;
        const gap = distance(position, target.position);
        if (gap <= snapRadius && (!best || gap < best.distance)) {
          best = { movingSnapLocal: snap, targetSnapWorld: target, distance: gap };
        }
      }
    }
  }
  return best;
}

/** Positive roll follows the right-hand rule around the target's outward normal. */
export function computeSnappedTransform(
  movingSnapLocal: Pick<SnapPoint, 'localPosition' | 'localDirection'>,
  targetSnapWorld: Pick<WorldSnapPoint, 'position' | 'direction'>,
  rollStepDeg = 15,
  rollIndex = 0,
): Pick<PlacedPart, 'position' | 'rotation'> {
  const normal = normalize(targetSnapWorld.direction);
  const alignment = quaternionFromUnitVectors(
    normalize(movingSnapLocal.localDirection),
    scale(normal, -1),
  );
  const roll = quaternionFromAxisAngle(normal, (rollIndex * rollStepDeg % 360) * Math.PI / 180);
  const orientation = multiplyQuaternions(roll, alignment);
  const offset = rotateVector(movingSnapLocal.localPosition, orientation);
  return {
    position: sub(targetSnapWorld.position, offset),
    rotation: eulerFromQuaternion(orientation),
  };
}

function makeBox(center: Vec3, dimensions: Vec3, rotation: Quaternion) {
  const axes = [
    rotateVector({ x: 1, y: 0, z: 0 }, rotation),
    rotateVector({ x: 0, y: 1, z: 0 }, rotation),
    rotateVector({ x: 0, y: 0, z: 1 }, rotation),
  ];
  const half = scale(dimensions, 0.5);
  function projectedRadius(axis: Vec3) {
    return half.x * Math.abs(dot(axes[0], axis))
      + half.y * Math.abs(dot(axes[1], axis))
      + half.z * Math.abs(dot(axes[2], axis));
  }
  return { center, rotation, axes, projectedRadius };
}

type OrientedBox = ReturnType<typeof makeBox>;

function getOuterBox(part: PlacedPart, definition: PartDefinition) {
  return makeBox(part.position, definition.dimensions, quaternionFromEuler(part.rotation));
}

function getWorldOrientedBoxes(
  part: PlacedPart,
  definition: PartDefinition,
  outer = getOuterBox(part, definition),
): OrientedBox[] {
  if (!definition.colliders?.length) return [outer];
  return definition.colliders.map(box => {
    const center = add(part.position, rotateVector(box.center, outer.rotation));
    const rotation = box.rotation
      ? multiplyQuaternions(outer.rotation, quaternionFromEuler(box.rotation))
      : outer.rotation;
    return makeBox(center, box.dimensions, rotation);
  });
}

function boxesOverlap(a: OrientedBox, b: OrientedBox, tolerance: number): boolean {
  const delta = sub(b.center, a.center);
  function separated(axis: Vec3) {
    const magnitude = length(axis);
    if (magnitude < 1e-12) return false;
    const unit = scale(axis, 1 / magnitude);
    const radiusSum = a.projectedRadius(unit) + b.projectedRadius(unit);
    return radiusSum - Math.abs(dot(delta, unit)) <= tolerance;
  }

  // SAT: test the six face normals before computing the nine edge cross products.
  if (a.axes.some(separated) || b.axes.some(separated)) return false;
  for (const axisA of a.axes) {
    for (const axisB of b.axes) {
      if (separated(cross(axisA, axisB))) return false;
    }
  }
  return true;
}

export function hasBasicOverlap(
  candidatePart: PlacedPart,
  candidateDef: PartDefinition,
  existingParts: readonly PlacedPart[],
  catalogMap: CatalogMap,
  toleranceMm = 0.01,
): boolean {
  const candidate = getOuterBox(candidatePart, candidateDef);
  let candidateBoxes: OrientedBox[] | undefined;
  const tolerance = Math.max(0, toleranceMm) + 1e-9;
  return existingParts.some((part) => {
    if (part.instanceId === candidatePart.instanceId) return false;
    const definition = catalogMap.get(part.partId);
    if (!definition) return false;

    const other = getOuterBox(part, definition);
    if (!boxesOverlap(candidate, other, tolerance)) return false;
    if (!candidateDef.colliders?.length && !definition.colliders?.length) return true;

    candidateBoxes ??= getWorldOrientedBoxes(candidatePart, candidateDef, candidate);
    const otherBoxes = getWorldOrientedBoxes(part, definition, other);
    return candidateBoxes.some(a => otherBoxes.some(b => boxesOverlap(a, b, tolerance)));
  });
}
