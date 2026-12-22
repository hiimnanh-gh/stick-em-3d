import { useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { getPartDefinition, useAssemblyStore } from '../store';
import { SceneLighting } from './SceneLighting';
import { SceneEnvironment } from './SceneEnvironment';
import { PlacedPartObject } from './PlacedPartObject';
import { SnapGhostPreview } from './SnapGhostPreview';
import { DragAxisGuide } from './DragAxisGuide';

const POST_DRAG_MISS_GUARD_MS = 120;

/**
 * Center 3D viewport hosting the React Three Fiber Canvas (1 unit = 1 mm).
 */
export function Viewport3D() {
  const {
    parts,
    joints,
    selectedInstanceId,
    showSnapPoints,
    snapEnabled,
    snapRadiusMm,
    dragAxisMode,
    angleStepDeg,
    selectPart,
    setDragging,
    setDragPreview,
    setStatusMessage,
    commitPartTransform,
  } = useAssemblyStore();

  const lastDragEndTimeRef = useRef(0);

  const handleDragFinished = useCallback(() => {
    lastDragEndTimeRef.current = performance.now();
  }, []);

  const handlePointerMissed = useCallback(() => {
    if (performance.now() - lastDragEndTimeRef.current < POST_DRAG_MISS_GUARD_MS) {
      return;
    }
    selectPart(null);
  }, [selectPart]);

  return (
    <main className="flex-1 min-w-0 min-h-0 relative bg-[#B5BDC6]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [180, 140, 180], fov: 45, near: 1, far: 5000 }}
        onPointerMissed={handlePointerMissed}
      >
        <color attach="background" args={['#B5BDC6']} />
        <SceneLighting />
        <SceneEnvironment />

        {parts.map((part) => {
          const definition = getPartDefinition(part.partId);
          if (!definition) return null;
          return (
            <PlacedPartObject
              key={part.instanceId}
              part={part}
              parts={parts}
              joints={joints}
              definition={definition}
              selected={part.instanceId === selectedInstanceId}
              showSnapPoints={showSnapPoints}
              snapEnabled={snapEnabled}
              snapRadiusMm={snapRadiusMm}
              dragAxisMode={dragAxisMode}
              angleStepDeg={angleStepDeg}
              onSelect={selectPart}
              setDragging={setDragging}
              setDragPreview={setDragPreview}
              setStatusMessage={setStatusMessage}
              commitPartTransform={commitPartTransform}
              onDragFinished={handleDragFinished}
            />
          );
        })}

        <SnapGhostPreview />
        <DragAxisGuide />
      </Canvas>

      <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-[#B5AFA3] bg-[#E6E2D9]/90 px-3 py-1.5 text-[11px] font-medium text-[#2F2C27] shadow-2xs backdrop-blur-sm">
        Orbit: Left drag · Pan: Right drag · Zoom: Scroll
      </div>
    </main>
  );
}
