import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { PartDefinition, PlacedPart } from '../core/schema/types';
import { PartMesh } from './PartMesh';
import { SnapMarkers } from './SnapMarkers';

interface PlacedPartObjectProps {
  part: PlacedPart;
  definition: PartDefinition;
  selected: boolean;
  showSnapPoints: boolean;
  onSelect: (instanceId: string) => void;
}

/**
 * Renders a single PlacedPart in the 3D scene using exact mm coordinates
 * and radian 'XYZ' Euler rotation directly from state.
 */
export function PlacedPartObject({
  part,
  definition,
  selected,
  showSnapPoints,
  onSelect,
}: PlacedPartObjectProps) {
  const outlineGeometry = useMemo(() => {
    const pad = 0.8;
    const box = new THREE.BoxGeometry(
      definition.dimensions.x + pad,
      definition.dimensions.y + pad,
      definition.dimensions.z + pad
    );
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [definition.dimensions.x, definition.dimensions.y, definition.dimensions.z]);

  useEffect(() => {
    return () => {
      outlineGeometry.dispose();
    };
  }, [outlineGeometry]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(part.instanceId);
  };

  return (
    <group
      position={[part.position.x, part.position.y, part.position.z]}
      rotation={[part.rotation.x, part.rotation.y, part.rotation.z]}
      onClick={handleClick}
    >
      <PartMesh definition={definition} selected={selected} />

      {selected && (
        <lineSegments geometry={outlineGeometry}>
          <lineBasicMaterial color="#38bdf8" />
        </lineSegments>
      )}

      {showSnapPoints && <SnapMarkers snapPoints={definition.snapPoints} />}
    </group>
  );
}
