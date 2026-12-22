import type { EulerRot, JointConnection, PlacedPart, Vec3 } from '../schema/types';

export interface AssemblySnapshot {
  parts: PlacedPart[];
  joints: JointConnection[];
}

function connects(joint: JointConnection, instanceId: string): boolean {
  return joint.fromInstanceId === instanceId || joint.toInstanceId === instanceId;
}

export function addPartToSnapshot(snapshot: AssemblySnapshot, part: PlacedPart): AssemblySnapshot {
  if (snapshot.parts.some(existing => existing.instanceId === part.instanceId)) return snapshot;
  return { ...snapshot, parts: [...snapshot.parts, part] };
}

export function detachPartJoints(snapshot: AssemblySnapshot, instanceId: string): AssemblySnapshot {
  const joints = snapshot.joints.filter(joint => !connects(joint, instanceId));
  return joints.length === snapshot.joints.length ? snapshot : { ...snapshot, joints };
}

export function removePartFromSnapshot(snapshot: AssemblySnapshot, instanceId: string): AssemblySnapshot {
  const detached = detachPartJoints(snapshot, instanceId);
  const parts = snapshot.parts.filter(part => part.instanceId !== instanceId);
  return parts.length === snapshot.parts.length ? detached : { ...detached, parts };
}

function usesSocket(joint: JointConnection, instanceId: string, snapId: string): boolean {
  return (joint.fromInstanceId === instanceId && joint.fromSnapId === snapId)
    || (joint.toInstanceId === instanceId && joint.toSnapId === snapId);
}

export function updatePartTransform(
  snapshot: AssemblySnapshot,
  instanceId: string,
  transform: { position: Vec3; rotation: EulerRot },
  options: { detachExistingJoints?: boolean; newJoint?: JointConnection | null } = {},
): AssemblySnapshot {
  if (!snapshot.parts.some(part => part.instanceId === instanceId)) return snapshot;
  const parts = snapshot.parts.map(part => part.instanceId === instanceId
    ? { ...part, position: transform.position, rotation: transform.rotation }
    : part);
  const { joints } = options.detachExistingJoints ? detachPartJoints(snapshot, instanceId) : snapshot;
  const joint = options.newJoint;
  if (!joint || !connects(joint, instanceId) || joint.fromInstanceId === joint.toInstanceId) {
    return { parts, joints };
  }
  const peerId = joint.fromInstanceId === instanceId ? joint.toInstanceId : joint.fromInstanceId;
  const conflict = joints.some(existing => existing.id === joint.id
    || usesSocket(existing, joint.fromInstanceId, joint.fromSnapId)
    || usesSocket(existing, joint.toInstanceId, joint.toSnapId));
  if (conflict || !parts.some(part => part.instanceId === peerId)) return { parts, joints };
  return { parts, joints: [...joints, joint] };
}
