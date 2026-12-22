import { sampleCatalog } from '../schema/sampleCatalog';
import type { PartDefinition, PartGeometrySpec, SnapPoint, Vec3 } from '../schema/types';
import { add, scale, sub } from '../snap/math3d';
import { SERK01_PROVISIONAL_CALIBRATION } from './serk01Calibration';

const { ck, ek } = SERK01_PROVISIONAL_CALIBRATION;
const X = { x: 1, y: 0, z: 0 };
const Y = { x: 0, y: 1, z: 0 };
const Z = { x: 0, y: 0, z: 1 };
const CK = 'SERK01-CK';
const EK = 'SERK01-EK';

function snap(id: string, localPosition: Vec3, localDirection: Vec3, socketType: SnapPoint['socketType']): SnapPoint {
  return { id, localPosition, localDirection, socketType };
}

function ends(length: number, axis: Vec3, left: SnapPoint['socketType'], right = left) {
  return [
    snap('left_end', scale(axis, -length / 2), scale(axis, -1), left),
    snap('right_end', scale(axis, length / 2), axis, right),
  ];
}

function part(kit: typeof CK | typeof EK, id: string, name: string, category: PartDefinition['category'],
  geometrySpec: PartGeometrySpec, dimensions: Vec3, snapPoints: SnapPoint[]): PartDefinition {
  return { kit, id, name, category, geometrySpec, dimensions, snapPoints,
    calibrationStatus: 'provisional', measuredDimensions: null, kitQuantity: null };
}

type ConnectorStyle = Extract<PartGeometrySpec, { kind: 'connector' }>['style'];

// Geometry convention for mesh consumers: a spherical hub and flat-ended tubes in XY.
// The hub is the common root reconstructed as socketPosition - direction * armLength.
function connector(id: string, armAnglesDeg: number[], style: ConnectorStyle = 'tube'): PartDefinition {
  const armLengthMm = style === 'wide_t' ? ck.wideArmLengthMm : ck.connectorArmLengthMm;
  const outerDiameterMm = ck.connectorOuterDiameterMm;
  const radius = outerDiameterMm / 2;
  let minX = -radius, maxX = radius, minY = -radius, maxY = radius;
  const sockets = armAnglesDeg.map(angle => {
    const radians = angle * Math.PI / 180;
    const direction = { x: Math.cos(radians), y: Math.sin(radians), z: 0 };
    const tip = scale(direction, armLengthMm);
    // Project the circular end face onto each axis, including oblique tube rims.
    const dx = radius * Math.abs(direction.y);
    const dy = radius * Math.abs(direction.x);
    minX = Math.min(minX, tip.x - dx);
    maxX = Math.max(maxX, tip.x + dx);
    minY = Math.min(minY, tip.y - dy);
    maxY = Math.max(maxY, tip.y + dy);
    const socketId = angle === 0 ? 'x_socket' : angle === 90 ? 'y_socket' : 'socket_' + angle;
    return snap(socketId, tip, direction, 'female');
  });
  if (style === 'clip_180') sockets.push(snap('side_clip', scale(Z, radius), Z, 'universal'));
  const center = { x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: 0 };
  const definition = part(CK, id, id.replace('conn_', 'Connector '), 'connector',
    { kind: 'connector', armAnglesDeg, armLengthMm, outerDiameterMm, style },
    { x: maxX - minX, y: maxY - minY, z: outerDiameterMm },
    sockets.map(socket => ({ ...socket, localPosition: sub(socket.localPosition, center) })));
  const hubCenter = scale(center, -1);
  definition.colliders = armAnglesDeg.map((angle, index) => ({
    center: add(hubCenter, scale(sockets[index].localDirection, armLengthMm / 2)),
    dimensions: { x: armLengthMm, y: outerDiameterMm, z: outerDiameterMm },
    rotation: { x: 0, y: 0, z: angle * Math.PI / 180 },
  }));
  // Opposing X arms already enclose the hub. Cover the back of the hub on elbows.
  if (!armAnglesDeg.includes(180)) {
    definition.colliders.push({
      center: hubCenter,
      dimensions: { x: outerDiameterMm, y: outerDiameterMm, z: outerDiameterMm },
    });
  }
  if (id === 'conn_90') definition.legacyIds = ['connector_90'];
  if (id === 'conn_360') definition.notes = 'Verify the printed 360 vs 180 label on the physical part.';
  return definition;
}

const sticks = Object.entries(ck.stickLengthsMm).map(([size, lengthMm]) => {
  const diameterMm = ck.stickDiameterMm;
  const stick = part(CK, 'stick_' + size, 'Wooden stick (' + size + ')', 'stick',
    { kind: 'stick', lengthMm, diameterMm }, { x: lengthMm, y: diameterMm, z: diameterMm },
    ends(lengthMm, X, 'male'));
  if (size === 'quarter') stick.legacyIds = ['stick_short', 'short_stick'];
  return stick;
});

const clip = ck.cardboardClipSize;
const mountPitch = ek.powerMountSpacingMm;

export const serk01ActiveCatalog: PartDefinition[] = [
  ...sticks,
  connector('conn_60', [0, 60]),
  connector('conn_90', [0, 90]),
  connector('conn_120', [0, 120]),
  connector('conn_60t', [0, 60, 180]),
  connector('conn_90t', [0, 90, 180]),
  connector('conn_120t', [0, 120, 240]),
  connector('conn_180t', [0, 90, 180], 'wide_t'),
  connector('conn_cross', [0, 90, 180, 270]),
  connector('conn_180_clip', [0, 180], 'clip_180'),
  connector('conn_360', [0, 180], 'capsule_360'),
  part(CK, 'axle', 'Axle', 'stick',
    { kind: 'axle', diameterMm: ck.axleDiameterMm, lengthMm: ck.axleLengthMm },
    { x: ck.axleLengthMm, y: ck.axleDiameterMm, z: ck.axleDiameterMm }, ends(ck.axleLengthMm, X, 'male')),
  part(CK, 'wheel', 'Wheel', 'connector',
    { kind: 'wheel', diameterMm: ck.wheelDiameterMm, thicknessMm: ck.wheelThicknessMm, hubDiameterMm: ck.wheelHubDiameterMm },
    { x: ck.wheelThicknessMm, y: ck.wheelDiameterMm, z: ck.wheelDiameterMm }, ends(ck.wheelThicknessMm, X, 'female')),
  part(CK, 'wheel_insert', 'Wheel insert', 'connector',
    { kind: 'wheel_insert', flangeDiameterMm: ck.insertFlangeDiameterMm, shaftDiameterMm: ck.insertShaftDiameterMm,
      lengthMm: ck.wheelInsertLengthMm },
    { x: ck.wheelInsertLengthMm, y: ck.insertFlangeDiameterMm, z: ck.insertFlangeDiameterMm },
    ends(ck.wheelInsertLengthMm, X, 'universal', 'male')),
  part(CK, 'cardboard_clip', 'Cardboard clip', 'connector',
    { kind: 'cardboard_clip', widthMm: clip.x, heightMm: clip.y, depthMm: clip.z }, clip,
    [snap('stick_socket', scale(X, -clip.x / 2), scale(X, -1), 'female'),
      snap('jaw', scale(Z, clip.z / 2), Z, 'universal')]),
  part(EK, 'controller_esp32', 'ESP32 controller (headers up)', 'controller', { kind: 'controller_esp32' },
    ek.controllerSize, [-1, 1].map(side => snap(side < 0 ? 'left_mount' : 'right_mount',
      { x: side * ek.controllerMountSpacingMm / 2, y: -ek.controllerSize.y / 2, z: -ek.controllerSize.z / 2 },
      scale(Z, -1), 'universal'))),
  part(EK, 'servo_micro', 'Micro servo (red housing)', 'actuator', { kind: 'servo_housing_red' }, ek.servoSize,
    [snap('shaft', { x: ek.shaftOffsetXMm, y: ek.servoSize.y / 2, z: 0 }, Y, 'male'),
      snap('left_mount', scale(X, -ek.servoSize.x / 2), scale(X, -1), 'female'),
      snap('right_mount', scale(X, ek.servoSize.x / 2), X, 'female')]),
  part(EK, 'power_bank', 'Power bank', 'controller', { kind: 'power_bank' }, ek.powerBankSize,
    [-1, 1].map(side => snap(side < 0 ? 'left_mount' : 'right_mount',
      { x: side * mountPitch / 2, y: -ek.powerBankSize.y / 2, z: 0 }, scale(Y, -1), side < 0 ? 'male' : 'universal'))),
  part(EK, 'power_bank_holder', 'Power bank holder', 'connector', { kind: 'power_bank_holder' }, ek.holderSize,
    [snap('left_clip', { x: -mountPitch / 2, y: ek.holderSize.y / 2, z: 0 }, Y, 'universal'),
      snap('right_clip', { x: mountPitch / 2, y: ek.holderSize.y / 2, z: 0 }, Y, 'universal'),
      snap('stick_socket', scale(X, -ek.holderSize.x / 2), scale(X, -1), 'female')]),
];

export const SERK01_DEFERRED_ITEMS = [
  { id: 'usb_c_cable', reason: 'flexible cable' },
  { id: 'rubber_band', reason: 'elastic item' },
  { id: 'SERK01-SK', reason: 'inactive kit' },
] as const;

export const serk01LegacyAliasMap: ReadonlyMap<string, string> = new Map(
  serk01ActiveCatalog.flatMap(part => (part.legacyIds ?? []).map(alias => [alias, part.id] as const)),
);

export function buildFullCatalogMap(includeLegacy = true): Map<string, PartDefinition> {
  const map = new Map(serk01ActiveCatalog.map(part => [part.id, part]));
  if (includeLegacy) {
    for (const part of sampleCatalog) {
      if (!map.has(part.id)) map.set(part.id, part);
    }
  }
  return map;
}
