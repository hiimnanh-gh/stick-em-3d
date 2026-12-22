import { useCallback, useRef, type MutableRefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { getPartDefinition, useAssemblyStore, useDragPreview } from '../store';
import { SceneLighting } from './SceneLighting';
import { SceneEnvironment } from './SceneEnvironment';
import { PlacedPartObject } from './PlacedPartObject';
import { SnapGhostPreview } from './SnapGhostPreview';
import { DragAxisGuide } from './DragAxisGuide';
import type { ActiveDragRollActions } from './usePartDrag';

const POST_DRAG_MISS_GUARD_MS = 120;

interface Viewport3DProps {
  onOpenInspector?: () => void;
}

/**
 * Floating Touch Roll buttons shown on < 1024px when a dragged part is actively snapped,
 * allowing a second finger to cycle roll angles without cancelling the primary drag.
 */
function TouchSnapRollControls({
  activeRollActionsRef,
}: {
  activeRollActionsRef: MutableRefObject<ActiveDragRollActions | null>;
}) {
  const dragPreview = useDragPreview();

  if (!dragPreview || dragPreview.result.mode !== 'snapped') {
    return null;
  }

  const isInvalid = !dragPreview.result.isValidPlacement;

  return (
    <div
      data-drag-roll-control="true"
      className="lg:hidden absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-xl border border-[#A39C8E] bg-[#E6E2D9]/95 px-2.5 py-1.5 shadow-lg backdrop-blur-sm"
    >
      <button
        type="button"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          activeRollActionsRef.current?.rollSnap(1);
        }}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#A39C8E] bg-[#EFE0D6] text-xs font-semibold text-[#943B14] active:scale-[0.97] active:bg-[#C85A28] active:text-[#F5F2EC] cursor-pointer"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
        <span>Xoay khớp</span>
      </button>

      <button
        type="button"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          activeRollActionsRef.current?.findValidSnapRoll();
        }}
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-semibold active:scale-[0.97] cursor-pointer ${
          isInvalid
            ? 'border-[#1F7A5A] bg-[#1F7A5A] text-[#F5F2EC] shadow-xs'
            : 'border-[#9DC7B3] bg-[#D8EAE1] text-[#15573F]'
        }`}
      >
        <span>Góc trống</span>
      </button>
    </div>
  );
}

/**
 * Center 3D viewport hosting the React Three Fiber Canvas (1 unit = 1 mm)
 * with touch-safe surface handling, desktop/mobile hints, touch Roll buttons,
 * and a mobile quick-action bar for the selected part.
 */
export function Viewport3D({ onOpenInspector }: Viewport3DProps) {
  const {
    parts,
    joints,
    selectedInstanceId,
    selectedPart,
    showSnapPoints,
    snapEnabled,
    snapRadiusMm,
    dragAxisMode,
    angleStepDeg,
    isDragging,
    selectPart,
    setDragging,
    setDragPreview,
    setStatusMessage,
    commitPartTransform,
    rotatePartByStep,
    removePart,
  } = useAssemblyStore();

  const lastDragEndTimeRef = useRef(0);
  const activeRollActionsRef = useRef<ActiveDragRollActions | null>(null);

  const handleDragFinished = useCallback(() => {
    lastDragEndTimeRef.current = performance.now();
  }, []);

  const handlePointerMissed = useCallback(() => {
    if (performance.now() - lastDragEndTimeRef.current < POST_DRAG_MISS_GUARD_MS) {
      return;
    }
    selectPart(null);
  }, [selectPart]);

  const selectedDef = selectedPart ? getPartDefinition(selectedPart.partId) : undefined;

  return (
    <main className="flex-1 min-w-0 min-h-0 relative bg-[#B5BDC6] viewport-touch-surface">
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
              activeRollActionsRef={activeRollActionsRef}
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

      {/* Desktop mouse control hint */}
      <div className="pointer-events-none hidden lg:block absolute top-3 left-3 rounded-lg border border-[#B5AFA3] bg-[#E6E2D9]/90 px-3 py-1.5 text-[11px] font-medium text-[#2F2C27] shadow-2xs backdrop-blur-sm">
        Orbit: Left drag · Pan: Right drag · Zoom: Scroll
      </div>

      {/* Compact mobile/tablet touch hint (hidden during drag to keep view uncluttered) */}
      {!isDragging && (
        <div className="pointer-events-none lg:hidden absolute top-2.5 left-2.5 rounded-md border border-[#B5AFA3] bg-[#E6E2D9]/85 px-2.5 py-1 text-[10px] font-medium text-[#2F2C27] backdrop-blur-sm">
          1 ngón: Xoay/Kéo · 2 ngón: Zoom/Pan
        </div>
      )}

      {/* Touch Roll controls while snapping (< 1024px) */}
      <TouchSnapRollControls activeRollActionsRef={activeRollActionsRef} />

      {/* Quick floating bar for selected part on Mobile / iPad (< 1024px) */}
      {selectedPart && !isDragging && (
        <div className="lg:hidden absolute bottom-3 left-1/2 -translate-x-1/2 z-10 max-w-[calc(100%-16px)] flex items-center gap-1.5 rounded-xl border border-[#A39C8E] bg-[#E6E2D9]/95 px-2 py-1.5 shadow-lg backdrop-blur-sm">
          {selectedDef && (
            <span className="hidden sm:inline max-w-28 truncate px-1.5 text-[11px] font-semibold text-[#1E1C18]">
              {selectedDef.name}
            </span>
          )}

          <button
            type="button"
            onClick={() => rotatePartByStep(selectedPart.instanceId, 'y', -1)}
            title={`Xoay Y -${angleStepDeg}°`}
            className="h-9 px-2.5 rounded-lg border border-[#A39C8E] bg-[#E6E2D9] text-xs font-mono font-semibold text-[#1E1C18] active:scale-[0.97] hover:bg-[#EFE0D6] hover:text-[#943B14] cursor-pointer shrink-0"
          >
            -{angleStepDeg}°
          </button>

          <button
            type="button"
            onClick={() => rotatePartByStep(selectedPart.instanceId, 'y', 1)}
            title={`Xoay Y +${angleStepDeg}°`}
            className="h-9 px-2.5 rounded-lg border border-[#A39C8E] bg-[#E6E2D9] text-xs font-mono font-semibold text-[#1E1C18] active:scale-[0.97] hover:bg-[#EFE0D6] hover:text-[#943B14] cursor-pointer shrink-0"
          >
            +{angleStepDeg}°
          </button>

          {onOpenInspector && (
            <button
              type="button"
              onClick={onOpenInspector}
              className="h-9 px-2.5 rounded-lg border border-[#A0BEDD] bg-[#D7E4F1] text-xs font-semibold text-[#154A82] active:scale-[0.97] cursor-pointer shrink-0"
            >
              Thuộc tính
            </button>
          )}

          <button
            type="button"
            onClick={() => removePart(selectedPart.instanceId)}
            className="h-9 px-2.5 rounded-lg border border-[#D29894] bg-[#EED6D4] text-xs font-semibold text-[#9E221F] active:scale-[0.97] active:bg-[#B92B27] active:text-[#F5F2EC] cursor-pointer shrink-0"
          >
            Xóa
          </button>
        </div>
      )}
    </main>
  );
}
