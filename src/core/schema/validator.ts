import { sampleCatalog } from './sampleCatalog';
import type {
  AssemblyDocument,
  JointConnection,
  JsonObject,
  JsonValue,
  PartDefinition,
  PlacedPart,
  Vec3,
} from './types';

function isObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isVec3(value: unknown): value is Vec3 {
  return isObject(value) &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.z);
}

function isJsonObject(value: unknown): value is JsonObject {
  return isObject(value) && Object.values(value).every(isJsonValue);
}

function isJsonValue(value: unknown): value is JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return true;
  }
  if (isFiniteNumber(value)) return true;
  if (Array.isArray(value)) return [...value].every(isJsonValue);
  return isJsonObject(value);
}

function isPlacedPart(value: unknown): value is PlacedPart {
  return isObject(value) &&
    isId(value.instanceId) &&
    isId(value.partId) &&
    isVec3(value.position) &&
    isVec3(value.rotation) &&
    isJsonObject(value.properties);
}

function isJointConnection(value: unknown): value is JointConnection {
  return isObject(value) &&
    isId(value.id) &&
    isId(value.fromInstanceId) &&
    isId(value.fromSnapId) &&
    isId(value.toInstanceId) &&
    isId(value.toSnapId);
}

/** Validate a parsed JSON document against the part definitions in its catalog. */
export function validateAssembly(
  doc: unknown,
  catalog: readonly PartDefinition[] = sampleCatalog,
): doc is AssemblyDocument {
  if (!isObject(doc) ||
    typeof doc.version !== 'number' ||
    !Number.isSafeInteger(doc.version) ||
    doc.version < 1 ||
    !Array.isArray(doc.parts) ||
    !Array.isArray(doc.joints)
  ) {
    return false;
  }

  const snapIdsByPartId = new Map(
    catalog.map((part) => [part.id, new Set(part.snapPoints.map((snap) => snap.id))]),
  );
  const snapIdsByInstanceId = new Map<string, ReadonlySet<string>>();

  for (const part of doc.parts) {
    if (!isPlacedPart(part) || snapIdsByInstanceId.has(part.instanceId)) return false;

    const snapIds = snapIdsByPartId.get(part.partId);
    if (!snapIds) return false;
    snapIdsByInstanceId.set(part.instanceId, snapIds);
  }

  for (const joint of doc.joints) {
    if (!isJointConnection(joint) ||
      !snapIdsByInstanceId.get(joint.fromInstanceId)?.has(joint.fromSnapId) ||
      !snapIdsByInstanceId.get(joint.toInstanceId)?.has(joint.toSnapId)
    ) {
      return false;
    }
  }

  return true;
}
