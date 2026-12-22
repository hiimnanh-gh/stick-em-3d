import { expect, it } from 'vitest';
import { dot, length } from '../snap/math3d';
import { deserializeAssembly } from '../state/persistence';
import { buildFullCatalogMap, SERK01_DEFERRED_ITEMS, serk01ActiveCatalog, serk01LegacyAliasMap } from './serk01Catalog';

const active = buildFullCatalogMap(false);

it('activates exactly the CK and EK rigid parts', () => {
  const ids = (kit: string) => serk01ActiveCatalog.filter(part => part.kit === kit).map(part => part.id).sort();
  expect(ids('SERK01-CK')).toEqual([
    'stick_peg', 'stick_quarter', 'stick_half', 'stick_full', 'conn_60', 'conn_90', 'conn_120',
    'conn_60t', 'conn_90t', 'conn_120t', 'conn_180t', 'conn_cross', 'conn_180_clip', 'conn_360',
    'axle', 'wheel', 'wheel_insert', 'cardboard_clip',
  ].sort());
  expect(ids('SERK01-EK')).toEqual(['controller_esp32', 'power_bank', 'power_bank_holder', 'servo_micro']);
  expect(active.size).toBe(22);
  expect(serk01ActiveCatalog).toHaveLength(active.size);
  for (const item of SERK01_DEFERRED_ITEMS) expect(active.has(item.id)).toBe(false);
});

it.each(serk01ActiveCatalog)('$id has provisional geometry and unique unit-normal anchors inside its OBB', part => {
  expect(part.measuredDimensions).toBeNull();
  expect(part.calibrationStatus).toBe('provisional');
  expect(part.geometrySpec).toBeDefined();
  for (const extent of Object.values(part.dimensions)) {
    expect(Number.isFinite(extent) && extent > 0).toBe(true);
  }
  expect(new Set(part.snapPoints.map(s => s.id)).size).toBe(part.snapPoints.length);
  for (const socket of part.snapPoints) {
    expect(Math.abs(length(socket.localDirection) - 1)).toBeLessThan(1e-6);
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(Math.abs(socket.localPosition[axis])).toBeLessThanOrEqual(part.dimensions[axis] / 2 + 1e-10);
    }
  }
});

it.each([
  { id: 'conn_60', angles: [60] }, { id: 'conn_90', angles: [90] }, { id: 'conn_120', angles: [120] },
  { id: 'conn_120t', angles: [120, 120, 120] }, { id: 'conn_cross', angles: [90, 180, 90, 90, 180, 90] },
])('$id has the specified pairwise arm angles', ({ id, angles }) => {
  const sockets = active.get(id)!.snapPoints;
  const products = sockets.flatMap((a, i) => sockets.slice(i + 1).map(b => dot(a.localDirection, b.localDirection)));
  expect(products).toHaveLength(angles.length);
  angles.forEach((degrees, i) => {
    expect(Math.abs(products[i] - Math.cos(degrees * Math.PI / 180))).toBeLessThan(1e-6);
  });
});

it('centres the connector envelope including the projected rims of angled tubes', () => {
  for (const part of active.values()) {
    const spec = part.geometrySpec;
    if (spec?.kind !== 'connector') continue;
    const sockets = part.snapPoints.filter(s => s.socketType === 'female');
    const radius = spec.outerDiameterMm / 2;
    for (const axis of ['x', 'y', 'z'] as const) {
      const hub = sockets[0].localPosition[axis] - spec.armLengthMm * sockets[0].localDirection[axis];
      const limits = [hub - radius, hub + radius];
      for (const socket of sockets) {
        const direction = socket.localDirection[axis];
        expect(socket.localPosition[axis] - spec.armLengthMm * direction).toBeCloseTo(hub, 10);
        const rim = radius * Math.sqrt(1 - direction ** 2);
        limits.push(socket.localPosition[axis] - rim, socket.localPosition[axis] + rim);
      }
      expect(Math.min(...limits)).toBeCloseTo(-part.dimensions[axis] / 2, 10);
      expect(Math.max(...limits)).toBeCloseTo(part.dimensions[axis] / 2, 10);
    }
  }
});

it.each(['stick_short', 'short_stick'])('migrates %s and connector_90 while preserving joint references', oldStick => {
  const origin = { x: 0, y: 0, z: 0 };
  const parts = [oldStick, 'connector_90'].map((partId, index) => ({
    instanceId: String(index), partId, position: origin, rotation: origin, properties: {},
  }));
  const joint = { id: 'j', fromInstanceId: '0', fromSnapId: 'right_end', toInstanceId: '1', toSnapId: 'y_socket' };
  const text = JSON.stringify({ version: 1, parts, joints: [joint] });
  expect(deserializeAssembly(text, active).ok).toBe(false);
  expect(deserializeAssembly(text, active, serk01LegacyAliasMap)).toEqual({
    ok: true, document: { version: 1, parts: [
      { ...parts[0], partId: 'stick_quarter' }, { ...parts[1], partId: 'conn_90' },
    ], joints: [joint] },
  });
});

it('includes the legacy sensor on request and retains the active red servo housing', () => {
  expect(active.has('sensor_ultrasonic')).toBe(false);
  const full = buildFullCatalogMap(true);
  expect(full.get('sensor_ultrasonic')?.id).toBe('sensor_ultrasonic');
  expect(full.get('servo_micro')?.geometrySpec?.kind).toBe('servo_housing_red');
});
