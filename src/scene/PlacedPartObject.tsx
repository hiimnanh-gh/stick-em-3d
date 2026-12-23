import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type {
  EulerRot,
  JointConnection,
  PartDefinition,
  PlacedPart,
  Vec3,
} from '../core/schema/types';
import type {
  AngleStepDeg,
  CommitTransformOptions,
  DragAxisMode,
  DragPreviewState,
  SnapRadiusMm,
} from '../store';
import { PartMesh } from './PartMesh';
import { SnapMarkers } from './SnapMarkers';
import { usePartDrag, type ActiveDragRollActions } from './usePartDrag';

interface PlacedPartObjectProps {
  part: PlacedPart;
  parts: readonly PlacedPart[];
  joints: readonly JointConnection[];
  definition: PartDefinition;
  selected: boolean;
  showSnapPoints: boolean;
  snapEnabled: boolean;
  snapRadiusMm: SnapRadiusMm;
  dragAxisMode: DragAxisMode;
  angleStepDeg: AngleStepDeg;
  activeRollActionsRef: MutableRefObject<ActiveDragRollActions | null>;
  onSelect: (instanceId: string) => void;
  setDragging: (dragging: boolean) => void;
  setDragPreview: (preview: DragPreviewState | null) => void;
  setStatusMessage: (message: string | null) => void;
  commitPartTransform: (
    instanceId: string,
    position: Vec3,
    rotation: EulerRot,
    options?: CommitTransformOptions
  ) => void;
  onDragFinished: () => void;
}

/**
 * Renders a single PlacedPart in the 3D scene using exact mm coordinates
 * and radian 'XYZ' Euler rotation directly from state.
 */
export function PlacedPartObject({
  part,
  parts,
  joints,
  definition,
  selected,
  showSnapPoints,
  snapEnabled,
  snapRadiusMm,
  dragAxisMode,
  angleStepDeg,
  activeRollActionsRef,
  onSelect,
  setDragging,
  setDragPreview,
  setStatusMessage,
  commitPartTransform,
  onDragFinished,
}: PlacedPartObjectProps) {
  const groupRef = useRef<THREE.Group | null>(null);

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

  const { dragVisual, handlePointerDown, handlePointerOver, handlePointerOut } = usePartDrag({
    part,
    parts,
    joints,
    selected,
    snapEnabled,
    snapRadiusMm,
    dragAxisMode,
    angleStepDeg,
    groupRef,
    activeRollActionsRef,
    onSelect,
    setDragging,
    setDragPreview,
    setStatusMessage,
    commitPartTransform,
    onDragFinished,
  });

  const showOutline = selected || dragVisual.isFreeOverlap;
  const outlineColor = dragVisual.isFreeOverlap ? '#C53030' : '#1D5FA7';

  return (
    <group
      ref={groupRef}
      position={[part.position.x, part.position.y, part.position.z]}
      rotation={[part.rotation.x, part.rotation.y, part.rotation.z]}
      onPointerDown={handlePointerDown}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <PartMesh
        definition={definition}
        selected={selected}
        ghostMode={dragVisual.isSnapped ? 'dimmed' : undefined}
      />

      {showOutline && (
        <lineSegments geometry={outlineGeometry}>
          <lineBasicMaterial color={outlineColor} />
        </lineSegments>
      )}

      {showSnapPoints && <SnapMarkers snapPoints={definition.snapPoints} />}
    </group>
  );
}
