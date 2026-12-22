import type { EulerRot, JointConnection, PartDefinition, PlacedPart, Vec3 } from '../schema/types';
import {
  computeSnappedTransform,
  findBestSnapCandidate,
  hasBasicOverlap,
  type SnapCandidate,
} from './snapEngine';

type CatalogMap = ReadonlyMap<string, PartDefinition>;

export interface LiveDragSnapOptions {
  snapEnabled?: boolean;
  snapRadius?: number;
  rollStepDeg?: number;
  rollIndex?: number;
  overlapToleranceMm?: number;
}

export interface LiveDragSnapResult {
  mode: 'snapped' | 'free';
  transform: { position: Vec3; rotation: EulerRot };
  candidate: SnapCandidate | null;
  proposedJoint: JointConnection | null;
  hasOverlap: boolean;
  isValidPlacement: boolean;
}

export function makeJointId(
  fromInstanceId: string,
  fromSnapId: string,
  toInstanceId: string,
  toSnapId: string,
): string {
  // Dragging either end of the same connection produces the same ID.
  const from = encodeURIComponent(fromInstanceId) + ':' + encodeURIComponent(fromSnapId);
  const to = encodeURIComponent(toInstanceId) + ':' + encodeURIComponent(toSnapId);
  return from < to ? from + '|' + to : to + '|' + from;
}

export function filterDetachedJoints(
  joints: readonly JointConnection[],
  movingInstanceId: string,
): JointConnection[] {
  return joints.filter(joint =>
    joint.fromInstanceId !== movingInstanceId && joint.toInstanceId !== movingInstanceId);
}

export function evaluateLiveDragSnap(
  draggedPart: PlacedPart,
  existingParts: readonly PlacedPart[],
  existingJoints: readonly JointConnection[],
  catalogMap: CatalogMap,
  {
    snapEnabled = true,
    snapRadius = 15,
    rollStepDeg = 45,
    rollIndex = 0,
    overlapToleranceMm = 0.01,
  }: LiveDragSnapOptions = {},
): LiveDragSnapResult {
  const definition = catalogMap.get(draggedPart.partId);
  let candidate: SnapCandidate | null = null;
  if (definition && snapEnabled) {
    const activeJoints = filterDetachedJoints(existingJoints, draggedPart.instanceId);
    candidate = findBestSnapCandidate(
      draggedPart, definition, existingParts, catalogMap, activeJoints, { snapRadius },
    );
  }

  let transform = { position: draggedPart.position, rotation: draggedPart.rotation };
  let proposedJoint: JointConnection | null = null;
  if (candidate) {
    const { movingSnapLocal, targetSnapWorld } = candidate;
    transform = computeSnappedTransform(movingSnapLocal, targetSnapWorld, rollStepDeg, rollIndex);
    const fromInstanceId = draggedPart.instanceId;
    const fromSnapId = movingSnapLocal.id;
    const { instanceId: toInstanceId, snapId: toSnapId } = targetSnapWorld;
    proposedJoint = {
      id: makeJointId(fromInstanceId, fromSnapId, toInstanceId, toSnapId),
      fromInstanceId,
      fromSnapId,
      toInstanceId,
      toSnapId,
    };
  }

  const placement = candidate ? { ...draggedPart, ...transform } : draggedPart;
  const hasOverlap = definition
    ? hasBasicOverlap(placement, definition, existingParts, catalogMap, overlapToleranceMm)
    : false;
  return {
    mode: candidate ? 'snapped' : 'free',
    transform,
    candidate,
    proposedJoint,
    hasOverlap,
    isValidPlacement: !hasOverlap,
  };
}

function stepsPerTurn(rollStepDeg: number): number {
  // Count the discrete angles in [0, 360), including a partial final step.
  const steps = Math.ceil(360 / rollStepDeg);
  if (!Number.isSafeInteger(steps) || steps < 1) {
    throw new RangeError('Roll step must be a positive finite angle');
  }
  return steps;
}

export function normalizeRollIndex(rollIndex: number, rollStepDeg: number): number {
  const steps = stepsPerTurn(rollStepDeg);
  return ((rollIndex % steps) + steps) % steps;
}

export function findNextValidRollIndex(
  draggedPart: PlacedPart,
  candidate: SnapCandidate,
  existingParts: readonly PlacedPart[],
  catalogMap: CatalogMap,
  rollStepDeg: number,
  startRollIndex: number,
  direction: 1 | -1,
  overlapToleranceMm = 0.01,
): number | null {
  const definition = catalogMap.get(draggedPart.partId);
  if (!definition) return null;

  const steps = stepsPerTurn(rollStepDeg);
  let index = normalizeRollIndex(startRollIndex, rollStepDeg);
  for (let attempt = 0; attempt < steps; attempt++) {
    index = (index + direction + steps) % steps;
    const transform = computeSnappedTransform(
      candidate.movingSnapLocal, candidate.targetSnapWorld, rollStepDeg, index,
    );
    const snappedPart = { ...draggedPart, ...transform };
    if (!hasBasicOverlap(snappedPart, definition, existingParts, catalogMap, overlapToleranceMm)) {
      return index;
    }
  }
  return null;
}
