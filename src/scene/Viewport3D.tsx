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
 * Contextual bottom floating pill shown ONLY on < 1024px (Phone & iPad):
 * - When snapped during drag: 2 large touch Roll buttons ("Xoay khớp", "Góc trống").
 * - When a part is selected (and not snapped/dragging): single thumb-friendly action pill
 *   (XZ/Y toggle, ↺, ↻, Chi tiết with joint dot, Xóa).
 * - When idle with no selection: completely hidden (100% unobstructed canvas).
 */
function MobileContextualBottomPill({
  activeRollActionsRef,
  onOpenInspector,
}: {
  activeRollActionsRef: MutableRefObject<ActiveDragRollActions | null>;
  onOpenInspector?: () => void;
}) {
  const dragPreview = useDragPreview();
  const {
    joints,
    selectedPart,
    dragAxisMode,
    angleStepDeg,
    isDragging,
    toggleDragAxisMode,
    rotatePartByStep,
    removePart,
  } = useAssemblyStore();

  const bottomStyle = { bottom: 'calc(env(safe-area-inset-bottom) + 12px)' };

  // State 1: Actively dragging & snapped -> show ONLY 2 large Roll buttons for the other hand.
  if (dragPreview && dragPreview.result.mode === 'snapped') {
    const isInvalid = !dragPreview.result.isValidPlacement;
    return (
      <div
        data-drag-roll-control="true"
        style={bottomStyle}
        className="lg:hidden fixed left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full border border-[#A39C8E] bg-[#E6E2D9]/94 p-1.5 shadow-xl backdrop-blur-md"
      >
        <button
          type="button"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            activeRollActionsRef.current?.rollSnap(1);
          }}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#D4A58C] bg-[#EFE0D6] text-xs font-semibold text-[#943B14] active:scale-[0.96] active:bg-[#C85A28] active:text-[#F5F2EC] cursor-pointer"
        >
          <svg
            className="h-4 w-4 shrink-0"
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
          className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border text-xs font-semibold active:scale-[0.96] cursor-pointer ${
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

  // State 2: Selected part & not dragging -> single contextual thumb pill.
  if (selectedPart && !isDragging) {
    const hasJoints = joints.some(
      (j) =>
        j.fromInstanceId === selectedPart.instanceId ||
        j.toInstanceId === selectedPart.instanceId
    );
    const isYMode = dragAxisMode === 'y';

    return (
      <div
        style={bottomStyle}
        className="lg:hidden fixed left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-24px)] flex items-center gap-1 rounded-full border border-[#A39C8E] bg-[#E6E2D9]/94 p-1 shadow-xl backdrop-blur-md"
      >
        {/* XZ / Y Drag Axis Toggle */}
        <button
          type="button"
          onClick={toggleDragAxisMode}
          title="Đổi trục kéo XZ / Y"
          className={`inline-flex items-center justify-center min-h-[44px] min-w-[52px] px-3 rounded-full border text-xs font-mono font-bold transition-all active:scale-[0.96] cursor-pointer shrink-0 ${
            isYMode
              ? 'border-[#1F7A5A] bg-[#1F7A5A] text-[#F5F2EC] shadow-2xs'
              : 'border-[#A39C8E] bg-[#D6D2C9] text-[#1E1C18]'
          }`}
        >
          {isYMode ? 'Y' : 'XZ'}
        </button>

        {/* Rotate Y -step */}
        <button
          type="button"
          onClick={() => rotatePartByStep(selectedPart.instanceId, 'y', -1)}
          aria-label={`Xoay trái ${angleStepDeg} độ`}
          title={`Xoay Y -${angleStepDeg}°`}
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-[#BCB6AA] bg-[#E6E2D9] text-base font-semibold text-[#1E1C18] active:scale-[0.95] active:bg-[#EFE0D6] active:text-[#943B14] cursor-pointer shrink-0"
        >
          ↺
        </button>

        {/* Rotate Y +step */}
        <button
          type="button"
          onClick={() => rotatePartByStep(selectedPart.instanceId, 'y', 1)}
          aria-label={`Xoay phải ${angleStepDeg} độ`}
          title={`Xoay Y +${angleStepDeg}°`}
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-[#BCB6AA] bg-[#E6E2D9] text-base font-semibold text-[#1E1C18] active:scale-[0.95] active:bg-[#EFE0D6] active:text-[#943B14] cursor-pointer shrink-0"
        >
          ↻
        </button>

        {/* Chi tiết (Open Inspector) */}
        {onOpenInspector && (
          <button
            type="button"
            onClick={onOpenInspector}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full border border-[#A0BEDD] bg-[#D7E4F1] text-xs font-semibold text-[#154A82] active:scale-[0.96] cursor-pointer shrink-0"
          >
            <span>Chi tiết</span>
            {hasJoints && (
              <span
                aria-label="Linh kiện đang gắn khớp"
                className="h-2 w-2 rounded-full bg-[#1F7A5A] shrink-0"
              />
            )}
          </button>
        )}

        {/* Xóa (Trash icon) */}
        <button
          type="button"
          onClick={() => removePart(selectedPart.instanceId)}
          aria-label="Xóa linh kiện"
          title="Xóa linh kiện"
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-[#D29894] bg-[#EED6D4] text-[#9E221F] active:scale-[0.95] active:bg-[#B92B27] active:text-[#F5F2EC] cursor-pointer shrink-0"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          </svg>
        </button>
      </div>
    );
  }

  // State 3: No part selected & not snapped -> empty bottom (100% clear viewport).
  return null;
}

/**
 * Center 3D viewport hosting the React Three Fiber Canvas (1 unit = 1 mm)
 * with touch-safe surface handling, desktop control hint, and minimalist
 * mobile/iPad contextual bottom pill.
 */
export function Viewport3D({ onOpenInspector }: Viewport3DProps) {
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

      {/* Desktop mouse control hint ONLY (no clutter hints on < 1024px) */}
      <div className="pointer-events-none hidden lg:block absolute top-3 left-3 rounded-lg border border-[#B5AFA3] bg-[#E6E2D9]/90 px-3 py-1.5 text-[11px] font-medium text-[#2F2C27] shadow-2xs backdrop-blur-sm">
        Orbit: Left drag · Pan: Right drag · Zoom: Scroll
      </div>

      {/* Contextual bottom pill on Phone & iPad (< 1024px) */}
      <MobileContextualBottomPill
        activeRollActionsRef={activeRollActionsRef}
        onOpenInspector={onOpenInspector}
      />
    </main>
  );
}
