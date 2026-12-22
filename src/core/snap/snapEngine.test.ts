import { describe, expect, it } from 'vitest';
import { buildFullCatalogMap } from '../catalog/serk01Catalog';
import { sampleCatalog } from '../schema/sampleCatalog';
import type { JointConnection, PartDefinition, PlacedPart } from '../schema/types';
import {
  add, distance, dot, eulerFromQuaternion, normalize, quaternionFromEuler,
  quaternionFromUnitVectors, rotateVector, scale, sub,
} from './math3d';
import {
  computeSnappedTransform, findBestSnapCandidate, getWorldSnapPoints,
  hasBasicOverlap, isSocketCompatible,
} from './snapEngine';
import type { WorldSnapPoint } from './snapEngine';

const catalog = new Map(sampleCatalog.map((definition) => [definition.id, definition]));
const stick = catalog.get('stick_short')!;
const connector = catalog.get('connector_90')!;
const servo = catalog.get('servo_micro')!;
const origin = { x: 0, y: 0, z: 0 };
const quarterTurn = Math.PI / 2;

function place(
  instanceId: string,
  definition: PartDefinition,
  position = origin,
  rotation = origin,
): PlacedPart {
  return { instanceId, partId: definition.id, position, rotation, properties: {} };
}

const corner = place('corner', connector);
const target = getWorldSnapPoints(corner, connector).find((snap) => snap.snapId === 'x_socket')!;
const moving = place('moving', stick, { x: 35, y: 0, z: 0 });

function expectAligned(snap: WorldSnapPoint, anchor: WorldSnapPoint) {
  expect(distance(snap.position, anchor.position)).toBeLessThan(1e-4);
  expect(Math.abs(dot(snap.direction, anchor.direction) + 1)).toBeLessThan(1e-4);
}

describe('World coordinates and rotations', () => {
  it.each([
    {
      axes: 'XY',
      rotation: { x: quarterTurn, y: quarterTurn, z: 0 },
      direction: { x: 0, y: 1, z: 0 },
      position: { x: 3, y: 29, z: 5 },
    },
    {
      axes: 'XZ',
      rotation: { x: quarterTurn, y: 0, z: quarterTurn },
      direction: { x: 0, y: 0, z: 1 },
      position: { x: 3, y: 4, z: 30 },
    },
  ])('rotates 90 degrees on $axes before translating', ({ rotation, direction, position }) => {
    const part = place('bar', stick, { x: 3, y: 4, z: 5 }, rotation);
    const end = getWorldSnapPoints(part, stick).find((snap) => snap.snapId === 'right_end')!;
    expect(distance(end.direction, direction)).toBeLessThan(1e-10);
    expect(distance(end.position, position)).toBeLessThan(1e-10);
  });

  it('preserves orientation at both Euler singularities', () => {
    const vector = { x: 2, y: -3, z: 4 };
    for (const y of [quarterTurn, -quarterTurn, quarterTurn - 1e-8]) {
      const original = quaternionFromEuler({ x: 0.7, y, z: -1.2 });
      const restored = quaternionFromEuler(eulerFromQuaternion(original));
      expect(distance(rotateVector(vector, original), rotateVector(vector, restored))).toBeLessThan(1e-10);
    }
  });

  it('aligns oblique vectors at and near 0 and 180 degrees', () => {
    const from = normalize({ x: 1, y: 2, z: -3 });
    for (const sign of [1, -1]) {
      for (const offset of [0, 1e-9]) {
        const to = normalize({ x: sign + offset, y: 2 * sign, z: -3 * sign });
        const rotation = quaternionFromUnitVectors(from, to);
        expect(distance(rotateVector(from, rotation), to)).toBeLessThan(1e-10);
      }
    }
  });
});

describe('Candidate selection', () => {
  it('accepts complementary sockets and universal in either order', () => {
    expect(isSocketCompatible('male', 'female')).toBe(true);
    expect(isSocketCompatible('female', 'male')).toBe(true);
    for (const type of ['male', 'female', 'universal'] as const) {
      expect(isSocketCompatible('universal', type)).toBe(true);
      expect(isSocketCompatible(type, 'universal')).toBe(true);
    }
  });

  it('rejects male-male and female-female sockets', () => {
    expect(isSocketCompatible('male', 'male')).toBe(false);
    expect(isSocketCompatible('female', 'female')).toBe(false);
  });

  it('selects the closest compatible pair regardless of traversal order', () => {
    const farther = place('farther', connector, { x: -5, y: 0, z: 0 });
    const sameSocket = place('other-stick', stick, moving.position);
    const nearer = place('nearer', connector, { x: -2, y: 0, z: 0 });
    const result = findBestSnapCandidate(moving, stick, [sameSocket, farther, nearer], catalog, []);
    expect(result).toMatchObject({
      movingSnapLocal: { id: 'left_end' },
      targetSnapWorld: { instanceId: 'nearer', snapId: 'x_socket' },
      distance: 2,
    });
  });

  it('includes the default 15 mm boundary and respects a custom radius', () => {
    const part = place('bar', stick, { x: 50, y: 0, z: 0 });
    expect(findBestSnapCandidate(part, stick, [corner], catalog, [])?.distance).toBe(15);
    expect(findBestSnapCandidate(part, stick, [corner], catalog, [], { snapRadius: 14 })).toBeNull();
  });

  const joint: JointConnection = {
    id: 'joint',
    fromInstanceId: 'moving',
    fromSnapId: 'left_end',
    toInstanceId: 'corner',
    toSnapId: 'x_socket',
  };

  it('skips an occupied target and accepts the same socket on another instance', () => {
    const other = place('other', connector, { x: 1, y: 0, z: 0 });
    const occupied = { ...joint, fromInstanceId: 'attached' };
    const result = findBestSnapCandidate(moving, stick, [corner, other], catalog, [occupied]);
    expect(result?.targetSnapWorld.instanceId).toBe('other');
  });

  it('skips an occupied moving endpoint', () => {
    const occupied = { ...joint, toInstanceId: 'attached' };
    expect(findBestSnapCandidate(moving, stick, [corner], catalog, [occupied])).toBeNull();
  });

  it('excludes the moving instance even with compatible sockets', () => {
    const motor = place('motor', servo);
    expect(findBestSnapCandidate(motor, servo, [{ ...motor }], catalog, [], { snapRadius: 50 })).toBeNull();
  });
});

describe('Snapped transforms', () => {
  it.each([
    { angle: 0, id: 'right_end' },
    { angle: 180, id: 'left_end' },
  ])('aligns normals initially $angle degrees apart', ({ id }) => {
    const local = stick.snapPoints.find((snap) => snap.id === id)!;
    const transform = computeSnappedTransform(local, target, 45, 0);
    const snaps = getWorldSnapPoints({ ...moving, ...transform }, stick);
    expectAligned(snaps.find((snap) => snap.snapId === id)!, target);
  });

  const shaft = servo.snapPoints.find((snap) => snap.id === 'shaft')!;

  it('keeps an off-centre anchor fixed during a 90 degree roll', () => {
    const transform = computeSnappedTransform(shaft, target, 90, 1);
    const motor = { ...place('motor', servo), ...transform };
    const world = getWorldSnapPoints(motor, servo).find((snap) => snap.snapId === shaft.id)!;
    expectAligned(world, target);
    expect(distance(motor.position, { x: 24.5, y: 0, z: -6 })).toBeLessThan(1e-4);
  });

  it('preserves position and opposite normals for an oblique target across roll steps', () => {
    const rotated = place('tilted', connector, { x: 3, y: -9, z: 2 }, { x: 0.6, y: -0.8, z: 1.1 });
    const [anchor] = getWorldSnapPoints(rotated, connector);
    for (const index of [-1, 0, 1, 7, 24]) {
      const transform = computeSnappedTransform(shaft, anchor, 15, index);
      const snaps = getWorldSnapPoints({ ...place('motor', servo), ...transform }, servo);
      expectAligned(snaps.find((snap) => snap.snapId === shaft.id)!, anchor);
    }
  });
});

describe('Oriented box overlap', () => {
  it('places every SERK01 tube socket at the centre of its collider end face', () => {
    for (const definition of buildFullCatalogMap(false).values()) {
      if (definition.geometrySpec?.kind !== 'connector') continue;
      const sockets = definition.snapPoints.filter(s => s.socketType === 'female');
      for (const socket of sockets) {
        const matchesFace = definition.colliders?.some(box => {
          const axis = rotateVector({ x: 1, y: 0, z: 0 }, quaternionFromEuler(box.rotation ?? origin));
          const face = add(box.center, scale(axis, box.dimensions.x / 2));
          return distance(axis, socket.localDirection) < 1e-9 && distance(face, socket.localPosition) < 1e-9;
        });
        expect(matchesFace, definition.id + '.' + socket.id).toBe(true);
      }
    }
  });

  it.each([60, 120])('detects penetration through the tilted conn_%i arm in either order', angle => {
    const hardware = buildFullCatalogMap(false);
    const elbow = hardware.get('conn_' + angle)!;
    const rod = hardware.get('stick_quarter')!;
    const fixed = place('elbow', elbow, { x: 12, y: -9, z: 23 }, { x: 0.7, y: -0.4, z: 1.2 });
    const socket = getWorldSnapPoints(fixed, elbow).find(s => s.snapId === 'socket_' + angle)!;
    const end = rod.snapPoints.find(s => s.id === 'left_end')!;
    const flush = computeSnappedTransform(end, socket);

    for (const [depth, expected] of [[0, false], [0.005, false], [0.02, true], [7, true]] as const) {
      const position = sub(flush.position, scale(socket.direction, depth));
      const probe = place('probe', rod, position, flush.rotation);
      expect(hasBasicOverlap(probe, rod, [fixed], hardware, 0.01)).toBe(expected);
      expect(hasBasicOverlap(fixed, elbow, [probe], hardware, 0.01)).toBe(expected);
    }
  });

  it('keeps the back of the conn_60 hub solid beyond the roots of both arms', () => {
    const hardware = buildFullCatalogMap(false);
    const elbow = hardware.get('conn_60')!;
    const peg = hardware.get('stick_peg')!;
    const fixed = place('elbow', elbow);
    const spec = elbow.geometrySpec;
    if (spec?.kind !== 'connector') throw new Error('Expected connector geometry');
    const socket = getWorldSnapPoints(fixed, elbow).find(s => s.snapId === 'x_socket')!;
    const hub = sub(socket.position, scale(socket.direction, spec.armLengthMm));
    // Approach from -X. Stop 0.25 mm inside the hub, short of either arm.
    const offset = peg.dimensions.x / 2 + spec.outerDiameterMm / 2 - 0.25;
    const probe = place('probe', peg, sub(hub, scale(socket.direction, offset)));
    expect(hasBasicOverlap(probe, peg, [fixed], hardware)).toBe(true);
  });

  it('distinguishes the open corner from solid material between two compound connectors', () => {
    const hardware = buildFullCatalogMap(false);
    const elbow = hardware.get('conn_90')!;
    const fixed = place('fixed', elbow);
    const offset = (distanceMm: number) => place('other', elbow, { x: distanceMm, y: distanceMm, z: 0 });
    // Parallel L shapes with overlapping outer envelopes. Their arms are 10 mm wide.
    expect(hasBasicOverlap(offset(11), elbow, [fixed], hardware)).toBe(false);
    expect(hasBasicOverlap(offset(9), elbow, [fixed], hardware)).toBe(true);
  });

  it('detects a stick inside a connector and ignores its own instance', () => {
    const embedded = place('embedded', stick);
    expect(hasBasicOverlap(embedded, stick, [corner], catalog)).toBe(true);
    expect(hasBasicOverlap(embedded, stick, [embedded], catalog)).toBe(false);
  });

  it('allows flush contact after snapping to a rotated connector', () => {
    const tilted = { ...corner, rotation: { x: 0.3, y: 0.5, z: 1.2 } };
    const [anchor] = getWorldSnapPoints(tilted, connector);
    const left = stick.snapPoints.find((snap) => snap.id === 'left_end')!;
    const snapped = { ...moving, ...computeSnappedTransform(left, anchor, 90, 1) };
    expect(hasBasicOverlap(snapped, stick, [tilted], catalog, 0)).toBe(false);
  });

  it('applies contact tolerance in millimetres', () => {
    const part = place('bar', stick, { x: 34.95, y: 0, z: 0 });
    expect(hasBasicOverlap(part, stick, [corner], catalog, 0.05)).toBe(false);
    expect(hasBasicOverlap(part, stick, [corner], catalog, 0.04)).toBe(true);
  });

  it('distinguishes parallel diagonal sticks with overlapping axis-aligned bounds', () => {
    const angle = { x: 0, y: 0, z: Math.PI / 4 };
    const first = place('first', stick, origin, angle);
    const second = place('second', stick, { x: -6, y: 6, z: 0 }, angle);
    expect(hasBasicOverlap(first, stick, [second], catalog)).toBe(false);
  });
});
