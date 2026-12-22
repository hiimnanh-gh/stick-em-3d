import { expect, it } from 'vitest';
import { sampleCatalog } from '../schema/sampleCatalog';
import type { PlacedPart } from '../schema/types';
import { validateAssembly } from '../schema/validator';
import { distance, dot } from '../snap/math3d';
import { getWorldSnapPoints, hasBasicOverlap } from '../snap/snapEngine';
import {
  evaluateLiveDragSnap, filterDetachedJoints, findNextValidRollIndex, makeJointId,
  type LiveDragSnapOptions, type LiveDragSnapResult,
} from '../snap/liveSnapSolver';
import {
  addPartToSnapshot, removePartFromSnapshot, updatePartTransform, type AssemblySnapshot,
} from '../state/assemblyModel';
import { createHistory, pushHistory, redoHistory, resetHistory, undoHistory } from '../state/history';
import { deserializeAssembly, serializeAssembly } from '../state/persistence';

const catalog = new Map(sampleCatalog.map(def => [def.id, def]));

function place(instanceId: string, partId: string, x: number, y = 0, z = 0): PlacedPart {
  return { instanceId, partId, position: { x, y, z }, rotation: { x: 0, y: 0, z: 0 }, properties: {} };
}

const corner = place('corner', 'connector_90', 0);
const stick = place('stick', 'stick_short', 38);
const motor = place('motor', 'servo_micro', -6, -4.5);

function initial(...parts: PlacedPart[]): AssemblySnapshot {
  return parts.reduce(addPartToSnapshot, { parts: [], joints: [] } as AssemblySnapshot);
}

function commit(state: AssemblySnapshot, moving: PlacedPart, preview: LiveDragSnapResult) {
  expect(preview.isValidPlacement).toBe(true);
  const next = updatePartTransform(state, moving.instanceId, preview.transform, {
    detachExistingJoints: true, newJoint: preview.proposedJoint,
  });
  if (preview.proposedJoint) expect(next.joints).toContainEqual(preview.proposedJoint);
  expect(next.parts.find(p => p.instanceId === moving.instanceId)).toMatchObject(preview.transform);
  return next;
}

function snap(state: AssemblySnapshot, moving: PlacedPart, options?: LiveDragSnapOptions) {
  const result = evaluateLiveDragSnap(moving, state.parts, state.joints, catalog, options);
  expect(result.mode).toBe('snapped');
  expect(result.proposedJoint).not.toBeNull();
  return commit(state, moving, result);
}

function checkConnections(state: AssemblySnapshot) {
  expect(validateAssembly({ version: 1, ...state }, sampleCatalog)).toBe(true);
  const endpoints = state.parts.flatMap(part => getWorldSnapPoints(part, catalog.get(part.partId)!));
  for (const joint of state.joints) {
    const from = endpoints.find(p => p.instanceId === joint.fromInstanceId && p.snapId === joint.fromSnapId)!;
    const to = endpoints.find(p => p.instanceId === joint.toInstanceId && p.snapId === joint.toSnapId)!;
    expect(distance(from.position, to.position)).toBeLessThan(1e-4);
    expect(Math.abs(dot(from.direction, to.direction) + 1)).toBeLessThan(1e-4);
  }
}

function basicAssembly(options?: LiveDragSnapOptions) {
  return snap(initial(corner, stick), stick, options);
}

it('commits a valid stick-to-connector joint with coincident, opposing world anchors', () => {
  const state = basicAssembly();
  expect(state.joints).toMatchObject([{
    fromInstanceId: 'stick', fromSnapId: 'left_end', toInstanceId: 'corner', toSnapId: 'x_socket',
  }]);
  checkConnections(state);
});

it('releases the fixed socket after a free move and reuses it for a second stick', () => {
  const attached = basicAssembly();
  const far = place('stick', 'stick_short', 150);
  const free = evaluateLiveDragSnap(far, attached.parts, attached.joints, catalog);
  expect(free).toMatchObject({ mode: 'free', proposedJoint: null, transform: { position: far.position } });
  const detached = commit(attached, far, free);
  expect(detached.joints).toEqual([]);
  const replacement = { ...stick, instanceId: 'replacement' };
  const next = snap(addPartToSnapshot(detached, replacement), replacement);
  expect(next.joints).toMatchObject([{
    fromInstanceId: 'replacement', toInstanceId: 'corner', toSnapId: attached.joints[0].toSnapId,
  }]);
  checkConnections(next);
});

it('rolls a blocked servo around the same anchor and commits a clear pose', () => {
  const moving = { ...place('motor', 'servo_micro', 24.5, -6), rotation: { x: 0, y: 0, z: Math.PI / 2 } };
  const state = initial(corner, moving, place('obstacle', 'stick_short', 40, -14));
  const blocked = evaluateLiveDragSnap(moving, state.parts, state.joints, catalog, { rollIndex: 0 });
  expect(blocked).toMatchObject({ mode: 'snapped', hasOverlap: true, isValidPlacement: false });
  const index = findNextValidRollIndex(moving, blocked.candidate!, state.parts, catalog, 45, 0, 1);
  expect(index).toBe(2);
  const clear = evaluateLiveDragSnap(moving, state.parts, state.joints, catalog, { rollIndex: index! });
  expect(clear).toMatchObject({ mode: 'snapped', hasOverlap: false, proposedJoint: blocked.proposedJoint });
  const next = commit(state, moving, clear);
  expect(next.joints).toHaveLength(1);
  checkConnections(next);
});

it('undoes and redoes the snapped transform and joint together', () => {
  const state = initial(corner, stick);
  const before = structuredClone(state);
  const history = pushHistory(createHistory(state), snap(state, stick));
  expect(history.present.joints).toHaveLength(1);
  expect(history.present.parts[1].position).not.toEqual(before.parts[1].position);
  const after = structuredClone(history.present);
  const undone = undoHistory(history);
  expect(undone.present).toEqual(before);
  expect(redoHistory(undone).present).toEqual(after);
});

function threePartChain() {
  return snap(addPartToSnapshot(basicAssembly(), motor), motor);
}

it('undoes removal of the middle connector and recovers both joints', () => {
  const state = threePartChain();
  const before = structuredClone(state);
  expect(state.joints.map(j => j.toSnapId)).toEqual(['x_socket', 'y_socket']);
  const history = pushHistory(createHistory(state), removePartFromSnapshot(state, 'corner'));
  expect(history.present.parts.map(p => p.instanceId)).toEqual(['stick', 'motor']);
  expect(history.present.joints).toEqual([]);
  expect(undoHistory(history).present).toEqual(before);
});

it('round-trips a 37-degree assembly with sub-nanometre precision and clear OBBs', () => {
  const state = basicAssembly({ rollStepDeg: 37, rollIndex: 1 });
  expect(state.parts[1].rotation.x).toBeCloseTo(37 * Math.PI / 180, 12);
  const loaded = deserializeAssembly(serializeAssembly(state), catalog);
  expect(loaded.ok).toBe(true);
  if (!loaded.ok) throw new Error(loaded.errors.join(', '));
  const doc = loaded.document;
  expect(doc.parts).toHaveLength(state.parts.length);
  expect(doc.joints).toEqual(state.joints);
  expect(validateAssembly(doc)).toBe(true);
  checkConnections(doc);
  for (const part of doc.parts) {
    const original = state.parts.find(p => p.instanceId === part.instanceId)!;
    expect(distance(part.position, original.position)).toBeLessThan(1e-9);
    expect(distance(part.rotation, original.rotation)).toBeLessThan(1e-9);
    expect(hasBasicOverlap(part, catalog.get(part.partId)!, doc.parts, catalog)).toBe(false);
  }
});

it.each(['partId', 'socketId'])('rejects an unknown %s and preserves the current history', field => {
  const initialState = initial(corner, stick);
  let history = pushHistory(createHistory(initialState), snap(initialState, stick));
  const before = structuredClone(history);
  const file = structuredClone(history.present);
  if (field === 'partId') file.parts[0].partId = 'unknown';
  else file.joints[0].toSnapId = 'unknown';
  const loaded = deserializeAssembly(serializeAssembly(file), catalog);
  if (loaded.ok) history = resetHistory(history, loaded.document);
  expect(loaded).toMatchObject({
    ok: false, errors: [expect.stringMatching(field === 'partId' ? /part id/i : /joint|socket/i)],
  });
  expect(history).toEqual(before);
});

it('keeps unique reversible joint IDs and isolates detachment in a four-part chain', () => {
  const sensor = place('sensor', 'sensor_ultrasonic', 79, -7, 7.5);
  const state = snap(addPartToSnapshot(threePartChain(), sensor), sensor);
  expect(state.joints.map(j => [j.fromInstanceId, j.toInstanceId])).toEqual([
    ['stick', 'corner'], ['motor', 'corner'], ['sensor', 'stick'],
  ]);
  checkConnections(state);
  expect(new Set(state.joints.map(j => j.id)).size).toBe(3);
  for (const joint of state.joints) {
    expect(makeJointId(joint.toInstanceId, joint.toSnapId, joint.fromInstanceId, joint.fromSnapId))
      .toBe(joint.id);
  }
  expect(filterDetachedJoints(state.joints, 'stick')).toEqual([state.joints[1]]);
  expect(state.joints).toHaveLength(3);
});
