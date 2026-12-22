import { describe, expect, it } from 'vitest';
import { sampleCatalog } from '../schema/sampleCatalog';
import type { JointConnection, PlacedPart } from '../schema/types';
import {
  addPartToSnapshot, detachPartJoints, removePartFromSnapshot, updatePartTransform,
  type AssemblySnapshot,
} from './assemblyModel';
import { canRedo, canUndo, createHistory, pushHistory, redoHistory, resetHistory, undoHistory } from './history';
import { deserializeAssembly, serializeAssembly } from './persistence';

const catalog = new Map(sampleCatalog.map(part => [part.id, part]));
const transform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0.5, z: 0 } };

function part(instanceId: string, partId: string): PlacedPart {
  return {
    instanceId, partId,
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 },
    properties: { settings: [true, null, { name: 'mẫu' }] },
  };
}

const bar = part('bar', 'stick_short');
const elbow = part('elbow', 'connector_90');
const sensor = part('sensor', 'sensor_ultrasonic');
const joint: JointConnection = {
  id: 'first', fromInstanceId: 'bar', fromSnapId: 'left_end',
  toInstanceId: 'elbow', toSnapId: 'x_socket',
};
const nextJoint: JointConnection = {
  ...joint, id: 'next', toInstanceId: 'sensor', toSnapId: 'right_mount',
};
const snapshot: AssemblySnapshot = { parts: [bar, elbow, sensor], joints: [joint] };

describe('Assembly edits', () => {
  it('adds a part immutably and ignores a duplicate instance ID', () => {
    const added = addPartToSnapshot(snapshot, part('spare', 'stick_short'));
    expect(added.parts).toHaveLength(4);
    expect(snapshot.parts).toHaveLength(3);
    expect(addPartToSnapshot(added, bar)).toBe(added);
  });

  it('detaches incoming and outgoing joints and preserves unrelated ones on removal', () => {
    const incoming = { ...joint, id: 'incoming', fromInstanceId: 'sensor', toInstanceId: 'bar' };
    const unrelated = { ...joint, id: 'other', fromInstanceId: 'sensor' };
    const before = { ...snapshot, joints: [joint, incoming, unrelated] };
    expect(detachPartJoints(before, 'bar')).toEqual({ parts: before.parts, joints: [unrelated] });
    expect(removePartFromSnapshot(before, 'bar')).toEqual({ parts: [elbow, sensor], joints: [unrelated] });
    expect(before.joints).toHaveLength(3);
  });

  it('detaches before attaching at the released socket in one move', () => {
    const moved = updatePartTransform(snapshot, 'bar', transform, { detachExistingJoints: true, newJoint: nextJoint });
    expect(moved).toEqual({ parts: [{ ...bar, ...transform }, elbow, sensor], joints: [nextJoint] });
    expect(snapshot.parts[0].position.x).toBe(0);
    expect(snapshot.joints).toEqual([joint]);
    expect(updatePartTransform(snapshot, 'missing', transform)).toBe(snapshot);
  });

  it.each([
    ['occupied source', nextJoint],
    ['occupied target', { ...nextJoint, fromSnapId: 'right_end', toInstanceId: 'bar', toSnapId: 'left_end', fromInstanceId: 'sensor' }],
    ['reversed duplicate', { id: 'reverse', fromInstanceId: 'elbow', fromSnapId: 'x_socket', toInstanceId: 'bar', toSnapId: 'left_end' }],
    ['duplicate ID', { ...nextJoint, id: joint.id, fromSnapId: 'right_end' }],
    ['missing peer', { ...nextJoint, toInstanceId: 'missing', fromSnapId: 'right_end' }],
  ] as const)('blocks a joint with %s while applying the transform', (_, proposed) => {
    const moved = updatePartTransform(snapshot, 'bar', transform, { newJoint: proposed });
    expect(moved.joints).toEqual([joint]);
    expect(moved.parts[0]).toEqual({ ...bar, ...transform });
  });
});

describe('History', () => {
  it('pushes, undoes and redoes in order, preserving identity at boundaries', () => {
    const initial = createHistory('A');
    expect(undoHistory(initial)).toBe(initial);
    const latest = pushHistory(pushHistory(initial, 'B'), 'C');
    const oldest = undoHistory(undoHistory(latest));
    expect(oldest.present).toBe('A');
    expect(canUndo(oldest)).toBe(false);
    expect(canRedo(oldest)).toBe(true);
    expect(redoHistory(redoHistory(oldest))).toEqual(latest);
    expect(redoHistory(latest)).toBe(latest);
  });

  it('discards the old future after branching', () => {
    const undone = undoHistory(pushHistory(createHistory(1), 2));
    const branch = pushHistory(undone, 3);
    expect(branch.past).toEqual([1]);
    expect(canRedo(branch)).toBe(false);
    expect(redoHistory(undone).present).toBe(2);
  });

  it('retains the newest entries up to maxDepth, including zero', () => {
    const full = [1, 2, 3].reduce((h, n) => pushHistory(h, n), createHistory(0, 2));
    expect(full.past).toEqual([1, 2]);
    expect(pushHistory(createHistory(0, 0), 1).past).toEqual([]);
  });

  it('resets both stacks on load and preserves maxDepth', () => {
    const history = undoHistory(pushHistory(pushHistory(createHistory(0, 3), 1), 2));
    expect(resetHistory(history, 9)).toEqual(createHistory(9, 3));
  });
});

describe('Persistence', () => {
  it('round-trips all data with two-space indentation and numeric schema version', () => {
    const doc = { version: 1, ...snapshot };
    const text = serializeAssembly(snapshot);
    expect(text).toBe(JSON.stringify(doc, null, 2));
    expect(deserializeAssembly(text, catalog)).toEqual({ ok: true, document: doc });
    expect(JSON.parse(serializeAssembly(snapshot, '2.0')).version).toBe(2);
    expect(() => serializeAssembly(snapshot, '1.5')).toThrow(RangeError);
  });

  it('validates against the supplied catalog including custom parts', () => {
    const custom = { ...sampleCatalog[0], id: 'custom' };
    const text = serializeAssembly({ parts: [part('item', custom.id)], joints: [] });
    expect(deserializeAssembly(text, new Map([[custom.id, custom]])).ok).toBe(true);
    expect(deserializeAssembly(text, new Map([['wrong-key', custom]])).ok).toBe(false);
  });

  it('reports a syntax error for malformed JSON', () => {
    expect(deserializeAssembly('{', catalog)).toEqual({ ok: false, errors: [expect.stringMatching(/syntax/i)] });
  });

  it.each([
    ['missing field', { version: 1, parts: [] }],
    ['unknown part ID', { version: 1, parts: [part('new', 'unknown')], joints: [] }],
    ['missing instance', { version: 1, ...snapshot, joints: [{ ...joint, toInstanceId: 'missing' }] }],
    ['missing snap point', { version: 1, ...snapshot, joints: [{ ...joint, toSnapId: 'missing' }] }],
  ])('rejects a document with %s', (_, document) => {
    expect(deserializeAssembly(JSON.stringify(document), catalog)).toEqual({
      ok: false, errors: [expect.any(String)],
    });
  });
});
