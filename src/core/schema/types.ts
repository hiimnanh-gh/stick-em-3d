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

export interface PartDefinition {
  id: string;
  name: string;
  category: PartCategory;
  /** Full extent along each local axis, in millimetres. */
  dimensions: Vec3;
  snapPoints: SnapPoint[];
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
