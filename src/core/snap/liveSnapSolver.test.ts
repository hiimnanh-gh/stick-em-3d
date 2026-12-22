import { describe, expect, it } from 'vitest';
import { sampleCatalog } from '../schema/sampleCatalog';
import type { JointConnection, PlacedPart } from '../schema/types';
import {
  evaluateLiveDragSnap,
  filterDetachedJoints,
  findNextValidRollIndex,
  makeJointId,
  normalizeRollIndex,
} from './liveSnapSolver';

const catalog = new Map(sampleCatalog.map(definition => [definition.id, definition]));

function place(instanceId: string, partId: string, x: number, y = 0): PlacedPart {
  return {
    instanceId, partId,
    position: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    properties: {},
  };
}

const corner = place('corner', 'connector_90', 0);
const bar = place('bar', 'stick_short', 37);
const connection: JointConnection = {
  id: makeJointId('bar', 'left_end', 'corner', 'x_socket'),
  fromInstanceId: 'bar',
  fromSnapId: 'left_end',
  toInstanceId: 'corner',
  toSnapId: 'x_socket',
};

describe('Live joint selection', () => {
  it('keeps IDs stable across drag directions and distinguishes separators in IDs', () => {
    expect(makeJointId('corner', 'x_socket', 'bar', 'left_end')).toBe(connection.id);
    expect(makeJointId('a:b', 'c', 'd', 'e')).not.toBe(makeJointId('a', 'b:c', 'd', 'e'));
  });

  it('snaps at the default 15 mm boundary and checks the corrected pose', () => {
    const dragged = place('bar', 'stick_short', 50);
    const result = evaluateLiveDragSnap(dragged, [corner, dragged], [], catalog);
    expect(result).toMatchObject({
      mode: 'snapped',
      candidate: { distance: 15 },
      proposedJoint: connection,
      transform: { position: { x: 35, y: 0, z: 0 } },
      hasOverlap: false,
      isValidPlacement: true,
    });
  });

  it('uses the snapped pose even when the initial free pose penetrates the target', () => {
    const dragged = place('bar', 'stick_short', 33);
    const result = evaluateLiveDragSnap(dragged, [corner], [], catalog);
    expect(result.mode).toBe('snapped');
    expect(result.isValidPlacement).toBe(true);
    expect(dragged.position.x).toBe(33);
  });

  it('releases both ends of the dragged part without changing the original joints', () => {
    const incoming = {
      id: 'incoming', fromInstanceId: 'sensor', fromSnapId: 'left_mount',
      toInstanceId: 'bar', toSnapId: 'right_end',
    };
    const other = { ...connection, id: 'other', fromInstanceId: 'other-bar', toSnapId: 'y_socket' };
    const joints = [incoming, connection, other];
    expect(filterDetachedJoints(joints, 'bar')).toEqual([other]);
    expect(evaluateLiveDragSnap(bar, [corner], joints, catalog).proposedJoint).toEqual(connection);
    expect(joints).toEqual([incoming, connection, other]);
  });

  it('preserves a socket occupied by two other parts', () => {
    const fixed = place('fixed', 'stick_short', 35);
    const joint = { ...connection, id: 'fixed-joint', fromInstanceId: fixed.instanceId };
    const result = evaluateLiveDragSnap(bar, [corner, fixed], [joint], catalog, { snapRadius: 3 });
    expect(result).toMatchObject({ mode: 'free', candidate: null, proposedJoint: null, hasOverlap: true });
  });
});

describe('Free placement', () => {
  it.each([
    { reason: 'outside the radius', options: { snapRadius: 1 } },
    { reason: 'snap disabled', options: { snapEnabled: false } },
  ])('checks overlap at the drag pose with $reason', ({ options }) => {
    const dragged = place('bar', 'stick_short', 33);
    expect(evaluateLiveDragSnap(dragged, [corner], [], catalog, options)).toEqual({
      mode: 'free',
      transform: { position: dragged.position, rotation: dragged.rotation },
      candidate: null,
      proposedJoint: null,
      hasOverlap: true,
      isValidPlacement: false,
    });
  });

  it('honours the contact tolerance when snap is disabled', () => {
    const dragged = place('bar', 'stick_short', 34.98);
    const options = { snapEnabled: false };
    expect(evaluateLiveDragSnap(dragged, [corner], [], catalog, options).hasOverlap).toBe(true);
    const allowed = evaluateLiveDragSnap(dragged, [corner], [], catalog, {
      ...options, overlapToleranceMm: 0.03,
    });
    expect(allowed.isValidPlacement).toBe(true);
  });

  it('keeps the full transform for an unknown part definition', () => {
    const dragged = { ...bar, partId: 'unknown', rotation: { x: 0.2, y: 0.3, z: 1 } };
    expect(evaluateLiveDragSnap(dragged, [corner], [], catalog)).toEqual({
      mode: 'free',
      transform: { position: dragged.position, rotation: dragged.rotation },
      candidate: null, proposedJoint: null, hasOverlap: false, isValidPlacement: true,
    });
  });
});

describe('Roll and OBB clearance', () => {
  // The off-centre shaft meets x_socket at (10, 0, 0). Roll moves the body around X.
  const servo = { ...place('motor', 'servo_micro', 24.5, -6), rotation: { x: 0, y: 0, z: Math.PI / 2 } };
  const obstacle = place('obstacle', 'stick_short', 40, -14);
  const parts = [corner, obstacle];

  it('wraps negative indices, exact turns and multiple turns', () => {
    expect(normalizeRollIndex(-1, 45)).toBe(7);
    expect(normalizeRollIndex(-8, 45)).toBe(0);
    expect(normalizeRollIndex(9, 90)).toBe(1);
    expect(normalizeRollIndex(-25, 15)).toBe(23);
  });

  it('rejects an invalid step before searching', () => {
    expect(() => normalizeRollIndex(1, 0)).toThrow(RangeError);
  });

  it('keeps a blocked snap proposal and skips the blocked 45 degree pose', () => {
    const blocked = evaluateLiveDragSnap(servo, parts, [], catalog);
    expect(blocked).toMatchObject({
      mode: 'snapped', hasOverlap: true, isValidPlacement: false,
      proposedJoint: { fromSnapId: 'shaft', toInstanceId: 'corner', toSnapId: 'x_socket' },
    });
    expect(evaluateLiveDragSnap(servo, parts, [], catalog, { rollIndex: 1 }).hasOverlap).toBe(true);
    const next = findNextValidRollIndex(servo, blocked.candidate!, parts, catalog, 45, 0, 1);
    expect(next).toBe(2);
    const clear = evaluateLiveDragSnap(servo, parts, [], catalog, { rollIndex: next! });
    expect(clear).toMatchObject({
      mode: 'snapped', proposedJoint: blocked.proposedJoint, hasOverlap: false, isValidPlacement: true,
    });
    expect(clear.transform.position.z).toBeCloseTo(-6);
  });

  it('searches backwards across zero and uses the supplied roll step', () => {
    const { candidate } = evaluateLiveDragSnap(servo, parts, [], catalog);
    const next = findNextValidRollIndex(servo, candidate!, parts, catalog, 90, 0, -1);
    expect(next).toBe(3);
    const clear = evaluateLiveDragSnap(servo, parts, [], catalog, { rollStepDeg: 90, rollIndex: next! });
    expect(clear.transform.position.z).toBeCloseTo(6);
    expect(clear.isValidPlacement).toBe(true);
  });

  it('returns null if an obstacle blocks the entire turn', () => {
    const blocked = [corner, place('blocker', 'stick_short', 40)];
    const { candidate } = evaluateLiveDragSnap(servo, blocked, [], catalog);
    expect(findNextValidRollIndex(servo, candidate!, blocked, catalog, 45, 0, 1)).toBeNull();
  });
});
