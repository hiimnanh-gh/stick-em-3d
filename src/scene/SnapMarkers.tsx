import { useMemo } from 'react';
import * as THREE from 'three';
import type { SnapPoint } from '../core/schema/types';

export const SOCKET_TYPE_COLORS: Record<SnapPoint['socketType'], string> = {
  male: '#C46A1A',
  female: '#1D5FA7',
  universal: '#7E3AF2',
};

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const STEM_LENGTH = 6;
const CONE_HEIGHT = 2.4;

interface SnapMarkerItemProps {
  snap: SnapPoint;
}

function SnapMarkerItem({ snap }: SnapMarkerItemProps) {
  const color = SOCKET_TYPE_COLORS[snap.socketType];

  const { quaternion } = useMemo(() => {
    const dir = new THREE.Vector3(
      snap.localDirection.x,
      snap.localDirection.y,
      snap.localDirection.z
    );
    if (dir.lengthSq() > 0) {
      dir.normalize();
    } else {
      dir.set(0, 1, 0);
    }

    const q = new THREE.Quaternion();
    q.setFromUnitVectors(UP_AXIS, dir);
    return { quaternion: q };
  }, [snap.localDirection.x, snap.localDirection.y, snap.localDirection.z]);

  return (
    <group
      position={[snap.localPosition.x, snap.localPosition.y, snap.localPosition.z]}
      quaternion={quaternion}
    >
      {/* Anchor sphere at localPosition */}
      <mesh>
        <sphereGeometry args={[1.6, 14, 14]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.22}
          roughness={0.35}
        />
      </mesh>

      {/* Normal direction stem along +Y in marker local frame */}
      <mesh position={[0, STEM_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.45, 0.45, STEM_LENGTH, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.18} />
      </mesh>

      {/* Arrowhead tip indicating outward normal */}
      <mesh position={[0, STEM_LENGTH + CONE_HEIGHT / 2, 0]}>
        <coneGeometry args={[1.15, CONE_HEIGHT, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.22} />
      </mesh>
    </group>
  );
}

interface SnapMarkersProps {
  snapPoints: readonly SnapPoint[];
}

export function SnapMarkers({ snapPoints }: SnapMarkersProps) {
  return (
    <group>
      {snapPoints.map((snap) => (
        <SnapMarkerItem key={snap.id} snap={snap} />
      ))}
    </group>
  );
}
