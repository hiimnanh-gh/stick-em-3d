import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { getPartDefinition, useAssemblyStore, useDragPreview } from '../store';
import { PartMesh } from './PartMesh';

/**
 * Renders the translucent Ghost Preview when a dragged part is snapped to a target socket:
 * - Emerald/cyan tint + glowing connector line when placement is valid (no OBB overlap).
 * - Red tint + warning outline when placement overlaps another part's OBB.
 */
export function SnapGhostPreview() {
  const dragPreview = useDragPreview();
  const { parts } = useAssemblyStore();

  const draggedPart = dragPreview
    ? parts.find((p) => p.instanceId === dragPreview.instanceId)
    : undefined;
  const definition = draggedPart ? getPartDefinition(draggedPart.partId) : undefined;

  const outlineGeometry = useMemo(() => {
    if (!definition) {
      return null;
    }
    const pad = 1.0;
    const box = new THREE.BoxGeometry(
      definition.dimensions.x + pad,
      definition.dimensions.y + pad,
      definition.dimensions.z + pad
    );
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [definition]);

  useEffect(() => {
    return () => {
      outlineGeometry?.dispose();
    };
  }, [outlineGeometry]);

  const snapLinkPoints = useMemo<[THREE.Vector3, THREE.Vector3] | null>(() => {
    if (!dragPreview || !dragPreview.result.candidate) {
      return null;
    }
    const { movingSnapLocal, targetSnapWorld } = dragPreview.result.candidate;
    const { rawPosition, startRotation } = dragPreview;

    const movingPos = new THREE.Vector3(
      movingSnapLocal.localPosition.x,
      movingSnapLocal.localPosition.y,
      movingSnapLocal.localPosition.z
    )
      .applyEuler(new THREE.Euler(startRotation.x, startRotation.y, startRotation.z, 'XYZ'))
      .add(new THREE.Vector3(rawPosition.x, rawPosition.y, rawPosition.z));

    const targetPos = new THREE.Vector3(
      targetSnapWorld.position.x,
      targetSnapWorld.position.y,
      targetSnapWorld.position.z
    );

    return [movingPos, targetPos];
  }, [dragPreview]);

  if (!dragPreview || !definition || dragPreview.result.mode !== 'snapped') {
    return null;
  }

  const { transform, isValidPlacement } = dragPreview.result;
  const accentColor = isValidPlacement ? '#1F7A5A' : '#C53030';

  return (
    <group>
      {/* Translucent ghost mesh at snapped target transform */}
      <group
        position={[transform.position.x, transform.position.y, transform.position.z]}
        rotation={[transform.rotation.x, transform.rotation.y, transform.rotation.z]}
      >
        <PartMesh
          definition={definition}
          selected={false}
          ghostMode={isValidPlacement ? 'valid' : 'invalid'}
        />

        {outlineGeometry && (
          <lineSegments geometry={outlineGeometry}>
            <lineBasicMaterial color={accentColor} />
          </lineSegments>
        )}
      </group>

      {/* Connector line & endpoint highlights between movingSnap and targetSnap */}
      {snapLinkPoints && (
        <group>
          <Line
            points={[
              [snapLinkPoints[0].x, snapLinkPoints[0].y, snapLinkPoints[0].z],
              [snapLinkPoints[1].x, snapLinkPoints[1].y, snapLinkPoints[1].z],
            ]}
            color={accentColor}
            lineWidth={2.5}
          />
          <mesh position={snapLinkPoints[0]}>
            <sphereGeometry args={[2.1, 14, 14]} />
            <meshBasicMaterial color={accentColor} />
          </mesh>
          <mesh position={snapLinkPoints[1]}>
            <sphereGeometry args={[2.4, 14, 14]} />
            <meshBasicMaterial color={accentColor} />
          </mesh>
        </group>
      )}
    </group>
  );
}
