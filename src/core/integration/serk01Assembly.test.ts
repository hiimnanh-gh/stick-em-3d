import { expect, it } from 'vitest';
import { buildFullCatalogMap, serk01LegacyAliasMap } from '../catalog/serk01Catalog';
import type { PlacedPart } from '../schema/types';
import { validateAssembly } from '../schema/validator';
import { evaluateLiveDragSnap, type LiveDragSnapOptions } from '../snap/liveSnapSolver';
import { add, distance, dot, normalize, sub } from '../snap/math3d';
import { getWorldSnapPoints, hasBasicOverlap } from '../snap/snapEngine';
import { addPartToSnapshot, updatePartTransform, type AssemblySnapshot } from '../state/assemblyModel';
import { createHistory, pushHistory, redoHistory, undoHistory } from '../state/history';
import { deserializeAssembly, serializeAssembly } from '../state/persistence';

const catalog = buildFullCatalogMap(false);
const definitions = [...catalog.values()];

function part(partId: string, instanceId = partId): PlacedPart {
  return {
    instanceId, partId, properties: {},
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
  };
}

function start(partId: string): AssemblySnapshot {
  return { parts: [part(partId)], joints: [] };
}

function world(placed: PlacedPart, snapId: string) {
  const points = getWorldSnapPoints(placed, catalog.get(placed.partId)!);
  const point = points.find(p => p.snapId === snapId);
  if (!point) throw new Error('Missing socket ' + placed.partId + '.' + snapId);
  return point;
}

function longitudinalAxis(placed: PlacedPart) {
  return normalize(sub(world(placed, 'right_end').position, world(placed, 'left_end').position));
}

// Start 1 mm outside the requested socket. The live solver supplies the rotation and final position.
function approach(moving: PlacedPart, from: string, fixed: PlacedPart, to: string): PlacedPart {
  const target = world(fixed, to);
  const offset = sub(add(target.position, target.direction), world(moving, from).position);
  return { ...moving, position: add(moving.position, offset) };
}

function attach(
  state: AssemblySnapshot,
  moving: PlacedPart,
  from: string,
  fixed: PlacedPart,
  to: string,
  options?: LiveDragSnapOptions,
): AssemblySnapshot {
  const dragged = approach(moving, from, fixed, to);
  const preview = evaluateLiveDragSnap(dragged, state.parts, state.joints, catalog, options);
  expect(preview.mode).toBe('snapped');
  expect(preview.proposedJoint).toMatchObject({
    fromInstanceId: moving.instanceId, fromSnapId: from,
    toInstanceId: fixed.instanceId, toSnapId: to,
  });

  const pose = { ...dragged, ...preview.transform };
  const source = world(pose, from);
  const target = world(fixed, to);
  expect(distance(source.position, target.position)).toBeLessThan(1e-4);
  expect(Math.abs(dot(source.direction, target.direction) + 1)).toBeLessThan(1e-6);
  const collisions = state.parts.filter(other =>
    hasBasicOverlap(pose, catalog.get(pose.partId)!, [other], catalog));
  const pair = `${moving.partId}.${from} -> ${fixed.partId}.${to}`;
  expect(preview.isValidPlacement, pair + ' overlaps ' + collisions.map(p => p.instanceId).join(', ')).toBe(true);
  expect(preview.hasOverlap).toBe(false);
  expect(collisions).toEqual([]);

  const next = updatePartTransform(addPartToSnapshot(state, dragged), moving.instanceId, preview.transform, {
    newJoint: preview.proposedJoint,
  });
  expect(next.parts).toContainEqual(pose);
  expect(next.joints).toEqual([...state.joints, preview.proposedJoint]);
  return next;
}

function checkAssembly(state: AssemblySnapshot) {
  expect(validateAssembly({ version: 1, ...state }, definitions)).toBe(true);
  for (const [index, placed] of state.parts.entries()) {
    for (const other of state.parts.slice(index + 1)) {
      const overlap = hasBasicOverlap(placed, catalog.get(placed.partId)!, [other], catalog);
      expect(overlap, placed.instanceId + ' vs ' + other.instanceId).toBe(false);
    }
  }
}

it.each([
  { angle: 60, stick: 'stick_quarter' },
  { angle: 120, stick: 'stick_half' },
])('fits two $stick rods on conn_$angle at the specified world angle', ({ angle, stick }) => {
  const base = start('conn_' + angle);
  const hub = base.parts[0];
  const first = attach(base, part(stick, 'straight'), 'left_end', hub, 'x_socket');
  const both = attach(first, part(stick, 'angled'), 'left_end', hub, 'socket_' + angle);
  expect(both.joints).toHaveLength(2);
  checkAssembly(both);
  const radians = Math.acos(dot(longitudinalAxis(both.parts[1]), longitudinalAxis(both.parts[2])));
  expect(Math.abs(radians - angle * Math.PI / 180)).toBeLessThan(1e-4);
});

it.each([
  { id: 'conn_90t', sockets: ['x_socket', 'y_socket', 'socket_180'] },
  { id: 'conn_120t', sockets: ['x_socket', 'socket_120', 'socket_240'] },
  { id: 'conn_cross', sockets: ['x_socket', 'y_socket', 'socket_180', 'socket_270'] },
])('fills every arm of $id and refuses an extra stick', ({ id, sockets }) => {
  let state = start(id);
  const hub = state.parts[0];
  expect(catalog.get(id)!.snapPoints).toHaveLength(sockets.length);
  for (const socket of sockets) {
    state = attach(state, part('stick_quarter', 'rod-' + socket), 'left_end', hub, socket);
  }
  expect(state.joints).toHaveLength(sockets.length);
  checkAssembly(state);
  const extra = approach(part('stick_quarter', 'extra'), 'left_end', hub, 'x_socket');
  expect(evaluateLiveDragSnap(extra, state.parts, state.joints, catalog)).toMatchObject({
    mode: 'free', candidate: null, proposedJoint: null,
  });
});

it('fills conn_60t with three sticks at 60, 120 and 180 degrees', () => {
  const base = start('conn_60t');
  const hub = base.parts[0];
  const straight = attach(base, part('stick_quarter', 'straight'), 'left_end', hub, 'x_socket');
  const angled = attach(straight, part('stick_quarter', 'angled'), 'left_end', hub, 'socket_60');
  const full = attach(angled, part('stick_quarter', 'opposite'), 'left_end', hub, 'socket_180');
  expect(full.joints).toHaveLength(3);
  checkAssembly(full);
  const [a, b, c] = full.parts.slice(1).map(longitudinalAxis);
  expect(Math.acos(dot(a, b))).toBeCloseTo(Math.PI / 3, 6);
  expect(Math.acos(dot(b, c))).toBeCloseTo(2 * Math.PI / 3, 6);
  expect(Math.acos(dot(a, c))).toBeCloseTo(Math.PI, 6);
});

it('allows flush contact on the side clip with both tube ends occupied', () => {
  const base = start('conn_180_clip');
  const hub = base.parts[0];
  const first = attach(base, part('stick_peg', 'first'), 'left_end', hub, 'x_socket');
  const second = attach(first, part('stick_peg', 'second'), 'right_end', hub, 'socket_180');
  const full = attach(second, part('stick_peg', 'side'), 'left_end', hub, 'side_clip');
  expect(full.joints).toHaveLength(3);
  checkAssembly(full);
});

it('assembles a coaxial wheel and insert and restores both joints after undo and redo', () => {
  const base = start('axle');
  const wheel = attach(base, part('wheel'), 'left_end', base.parts[0], 'right_end');
  const full = attach(wheel, part('wheel_insert'), 'right_end', wheel.parts[1], 'right_end');
  checkAssembly(full);
  expect(full.parts).toHaveLength(3);
  expect(full.joints).toHaveLength(2);
  const axis = longitudinalAxis(full.parts[0]);
  for (const mounted of full.parts.slice(1)) {
    expect(Math.abs(dot(axis, longitudinalAxis(mounted)))).toBeCloseTo(1, 8);
    const offset = sub(mounted.position, full.parts[0].position);
    expect(Math.abs(dot(axis, normalize(offset)))).toBeCloseTo(1, 8);
  }
  const expected = structuredClone(full);
  const history = pushHistory(pushHistory(createHistory(base), wheel), full);
  const undone = undoHistory(history);
  expect(undone.present).toEqual(wheel);
  expect(redoHistory(undone).present).toEqual(expected);
});

it.each([45, 90])('keeps the servo shaft fixed through a full turn in %i degree steps', rollStepDeg => {
  const base = start('servo_micro');
  const servo = base.parts[0];
  const frame = attach(base, part('stick_half'), 'right_end', servo, 'left_mount');
  const shaft = world(servo, 'shaft');
  expect(shaft.direction).toEqual({ x: 0, y: 1, z: 0 });
  const directions = [];
  for (let rollIndex = 0; rollIndex <= 360 / rollStepDeg; rollIndex++) {
    const state = attach(frame, part('conn_90'), 'x_socket', servo, 'shaft', { rollStepDeg, rollIndex });
    checkAssembly(state);
    const anchor = world(state.parts[2], 'x_socket');
    expect(distance(anchor.position, shaft.position)).toBeLessThan(1e-4);
    expect(dot(anchor.direction, shaft.direction)).toBeCloseTo(-1, 9);
    directions.push(world(state.parts[2], 'y_socket').direction);
  }
  for (let i = 1; i < directions.length; i++) {
    expect(dot(directions[i - 1], directions[i])).toBeCloseTo(Math.cos(rollStepDeg * Math.PI / 180), 9);
  }
});

it('round-trips the bank, holder, support stick and ESP32 with all transforms and joints', () => {
  const base = start('stick_half');
  const stick = base.parts[0];
  const frame = attach(base, part('power_bank_holder'), 'stick_socket', stick, 'right_end');
  const powered = attach(frame, part('power_bank'), 'left_mount', frame.parts[1], 'left_clip');
  const state = attach(powered, part('controller_esp32'), 'left_mount', stick, 'left_end');
  checkAssembly(state);
  expect(state.joints).toHaveLength(3);
  const loaded = deserializeAssembly(serializeAssembly(state), catalog);
  if (!loaded.ok) throw new Error(loaded.errors.join(', '));
  expect(loaded.document.joints).toEqual(state.joints);
  expect(loaded.document.parts).toHaveLength(4);
  for (const [index, restored] of loaded.document.parts.entries()) {
    const original = state.parts[index];
    expect(restored.instanceId).toBe(original.instanceId);
    expect(restored.partId).toBe(original.partId);
    expect(distance(restored.position, original.position)).toBeLessThan(1e-9);
    expect(distance(restored.rotation, original.rotation)).toBeLessThan(1e-9);
  }
  checkAssembly(loaded.document);
});

it('normalizes both Sprint 2 stick aliases and preserves the sensor and joint across a second load', () => {
  const full = buildFullCatalogMap(true);
  const parts = [
    part('stick_short', 'bar'), part('short_stick', 'spare'),
    part('connector_90', 'corner'), part('sensor_ultrasonic', 'range'),
  ];
  const joint = {
    id: 'old-joint', fromInstanceId: 'bar', fromSnapId: 'left_end',
    toInstanceId: 'corner', toSnapId: 'x_socket',
  };
  const text = JSON.stringify({ version: 1, parts, joints: [joint] });
  const first = deserializeAssembly(text, full, serk01LegacyAliasMap);
  if (!first.ok) throw new Error(first.errors.join(', '));
  expect(first.document.parts.map(p => p.partId)).toEqual([
    'stick_quarter', 'stick_quarter', 'conn_90', 'sensor_ultrasonic',
  ]);
  expect(first.document.parts[3]).toEqual(parts[3]);
  expect(first.document.joints).toEqual([joint]);
  expect(validateAssembly(first.document, [...full.values()])).toBe(true);
  const second = deserializeAssembly(serializeAssembly(first.document), full);
  expect(second).toEqual(first);
});
