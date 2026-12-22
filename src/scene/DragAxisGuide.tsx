import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { useDragPreview } from '../store';

const GUIDE_COLOR = '#1F7A5A';
const GUIDE_DOT_COLOR = '#2A926D';
const FLOOR_Y = 0.2;

/**
 * Renders a vertical green guide line from the floor (y = 0) through the dragged part's
 * rawPosition center, plus a floor projection ring at y = 0.2 when dragging along the Y axis.
 */
export function DragAxisGuide() {
  const dragPreview = useDragPreview();

  if (!dragPreview || dragPreview.activeDragAxis !== 'y') {
    return null;
  }

  const { x, y, z } = dragPreview.rawPosition;
  const lineStartY = Math.min(0, y);
  const lineEndY = Math.max(y, 0) + (Math.abs(y) < 1 ? 12 : 0);

  return (
    <group>
      {/* Vertical guide line passing through part center */}
      <Line
        points={[
          [x, lineStartY, z],
          [x, lineEndY, z],
        ]}
        color={GUIDE_COLOR}
        lineWidth={2}
      />

      {/* Center marker at rawPosition */}
      <mesh position={[x, y, z]}>
        <sphereGeometry args={[1.4, 14, 14]} />
        <meshBasicMaterial color={GUIDE_DOT_COLOR} />
      </mesh>

      {/* Floor projection ring & center dot at y = 0.2 */}
      <mesh position={[x, FLOOR_Y, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 4.8, 28]} />
        <meshBasicMaterial
          color={GUIDE_COLOR}
          transparent
          opacity={0.85}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[x, FLOOR_Y + 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 18]} />
        <meshBasicMaterial
          color={GUIDE_DOT_COLOR}
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
