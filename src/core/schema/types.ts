export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Euler angles about the X, Y and Z axes, in radians. */
export type EulerRot = Vec3;

export interface SnapPoint {
  id: string;
  /** Offset from the part's origin, in millimetres. */
  localPosition: Vec3;
  /** Outward unit vector in the part's local coordinates. */
  localDirection: Vec3;
  socketType: 'male' | 'female' | 'universal';
}

export type PartCategory = 'stick' | 'connector' | 'actuator' | 'sensor' | 'controller';

export type KitId = 'SERK01-CK' | 'SERK01-EK' | 'SERK01-SK' | 'LEGACY';
export type CalibrationStatus = 'measured' | 'provisional';

export type PartGeometrySpec =
  | { kind: 'stick'; diameterMm: number; lengthMm: number }
  | { kind: 'connector'; armAnglesDeg: number[]; armLengthMm: number; outerDiameterMm: number;
      style: 'tube' | 'wide_t' | 'clip_180' | 'capsule_360' }
  | { kind: 'axle'; diameterMm: number; lengthMm: number }
  | { kind: 'wheel'; diameterMm: number; thicknessMm: number; hubDiameterMm: number }
  | { kind: 'wheel_insert'; flangeDiameterMm: number; shaftDiameterMm: number; lengthMm: number }
  | { kind: 'cardboard_clip'; widthMm: number; heightMm: number; depthMm: number }
  | { kind: 'controller_esp32' }
  | { kind: 'servo_housing_red' }
  | { kind: 'power_bank' }
  | { kind: 'power_bank_holder' }
  | { kind: 'legacy_box' };

export interface LocalColliderBox {
  center: Vec3;
  dimensions: Vec3;
  rotation?: EulerRot;
}

export interface PartDefinition {
  id: string;
  name: string;
  category: PartCategory;
  /** Full extent along each local axis, in millimetres. */
  dimensions: Vec3;
  /** Local boxes inside the overall dimensions. Empty or omitted uses the whole box. */
  colliders?: LocalColliderBox[];
  snapPoints: SnapPoint[];
  kit?: KitId;
  kitQuantity?: number | null;
  kitQuantityNote?: string;
  calibrationStatus?: CalibrationStatus;
  measuredDimensions?: Vec3 | null;
  legacyIds?: string[];
  geometrySpec?: PartGeometrySpec;
  notes?: string;
}

export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;

export interface JsonObject {
  [key: string]: JsonValue;
}

export interface PlacedPart {
  instanceId: string;
  partId: string;
  /** Position in assembly coordinates, in millimetres. */
  position: Vec3;
  rotation: EulerRot;
  properties: JsonObject;
}

export interface JointConnection {
  id: string;
  fromInstanceId: string;
  fromSnapId: string;
  toInstanceId: string;
  toSnapId: string;
}

export interface AssemblyDocument {
  /** Positive integer identifying the document schema version. */
  version: number;
  parts: PlacedPart[];
  joints: JointConnection[];
}
