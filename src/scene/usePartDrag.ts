import { useCallback, useEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import type { EulerRot, JointConnection, PlacedPart, Vec3 } from '../core/schema/types';
import {
  evaluateLiveDragSnap,
  findNextValidRollIndex,
  normalizeRollIndex,
  type LiveDragSnapResult,
} from '../core/snap/liveSnapSolver';
import {
  catalogById,
  type AngleStepDeg,
  type CommitTransformOptions,
  type DragAxisMode,
  type DragPreviewState,
  type SnapRadiusMm,
} from '../store';
import {
  DRAG_THRESHOLD_PX,
  hasPositionChanged,
  intersectHorizontalPlane,
  intersectVerticalCameraPlane,
  setRayFromClientPoint,
  type DragMode,
} from './dragPlane';

const TOUCH_SELECTED_DRAG_THRESHOLD_PX = 6;
const TOUCH_TAP_SELECT_MAX_MOVE_PX = 10;
const INVALID_SNAP_WARNING =
  'Không thể snap: vị trí bị va chạm — nhấn R/Tab hoặc nút Xoay khớp để tìm góc trống';
const NO_VALID_ROLL_WARNING = 'Không tìm thấy góc roll trống cho khớp snap này';

function resolveEffectiveDragAxis(baseMode: DragAxisMode, shiftKey: boolean): DragMode {
  if (!shiftKey) {
    return baseMode;
  }
  return baseMode === 'xz' ? 'y' : 'xz';
}

export interface DragVisualState {
  isSnapped: boolean;
  isFreeOverlap: boolean;
}

export interface ActiveDragRollActions {
  rollSnap: (direction: 1 | -1) => void;
  findValidSnapRoll: () => void;
}

interface DragSession {
  pointerId: number;
  thresholdPx: number;
  startClientX: number;
  startClientY: number;
  startTransform: { position: Vec3; rotation: EulerRot };
  /** Raw raycast position on the drag plane; NEVER overwritten by snapped transform. */
  lastRawPosition: Vec3;
  mode: DragMode;
  hasExceededThreshold: boolean;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  rollIndex: number;
  lastSnapResult: LiveDragSnapResult | null;
  hasActivePreview: boolean;
}

interface UsePartDragParams {
  part: PlacedPart;
  parts: readonly PlacedPart[];
  joints: readonly JointConnection[];
  selected: boolean;
  snapEnabled: boolean;
  snapRadiusMm: SnapRadiusMm;
  dragAxisMode: DragAxisMode;
  angleStepDeg: AngleStepDeg;
  groupRef: RefObject<THREE.Group | null>;
  activeRollActionsRef?: MutableRefObject<ActiveDragRollActions | null>;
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
  onDragFinished?: () => void;
}

interface OrbitControlsLike {
  enabled: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function isRollControlElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  return target.closest('[data-drag-roll-control="true"]') !== null;
}

export function usePartDrag({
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
}: UsePartDragParams) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const controls = useThree((state) => state.controls as OrbitControlsLike | null);

  const [dragVisual, setDragVisual] = useState<DragVisualState>({
    isSnapped: false,
    isFreeOverlap: false,
  });

  const sessionRef = useRef<DragSession | null>(null);
  const activePointersRef = useRef<Set<number>>(new Set());
  const raycasterRef = useRef(new THREE.Raycaster());
  const hitTargetRef = useRef(new THREE.Vector3());
  const cleanupListenersRef = useRef<(() => void) | null>(null);
  const cleanupTapListenersRef = useRef<(() => void) | null>(null);

  const latestRef = useRef({
    part,
    parts,
    joints,
    selected,
    snapEnabled,
    snapRadiusMm,
    dragAxisMode,
    angleStepDeg,
  });

  useEffect(() => {
    latestRef.current = {
      part,
      parts,
      joints,
      selected,
      snapEnabled,
      snapRadiusMm,
      dragAxisMode,
      angleStepDeg,
    };
  }, [part, parts, joints, selected, snapEnabled, snapRadiusMm, dragAxisMode, angleStepDeg]);

  const setControlsEnabled = useCallback(
    (enabled: boolean) => {
      if (controls && typeof controls.enabled === 'boolean') {
        controls.enabled = enabled;
      }
    },
    [controls]
  );

  const updateDragVisual = useCallback((isSnapped: boolean, isFreeOverlap: boolean) => {
    setDragVisual((prev) =>
      prev.isSnapped === isSnapped && prev.isFreeOverlap === isFreeOverlap
        ? prev
        : { isSnapped, isFreeOverlap }
    );
  }, []);

  const anchorDragOffset = useCallback(
    (session: DragSession, mode: DragMode, clientX: number, clientY: number) => {
      const ray = setRayFromClientPoint(
        raycasterRef.current,
        clientX,
        clientY,
        gl.domElement,
        camera
      );
      if (!ray) {
        return;
      }

      if (mode === 'xz') {
        const hit = intersectHorizontalPlane(
          ray,
          session.lastRawPosition.y,
          hitTargetRef.current
        );
        if (hit) {
          session.offsetX = session.lastRawPosition.x - hit.x;
          session.offsetZ = session.lastRawPosition.z - hit.z;
        }
      } else {
        const hit = intersectVerticalCameraPlane(
          ray,
          session.lastRawPosition,
          camera,
          hitTargetRef.current
        );
        if (hit) {
          session.offsetY = session.lastRawPosition.y - hit.y;
        }
      }
    },
    [camera, gl.domElement]
  );

  const evaluateAndApplySnap = useCallback(
    (session: DragSession) => {
      const latest = latestRef.current;
      const rawDraggedPart: PlacedPart = {
        ...latest.part,
        position: session.lastRawPosition,
        rotation: session.startTransform.rotation,
      };

      const result = evaluateLiveDragSnap(
        rawDraggedPart,
        latest.parts,
        latest.joints,
        catalogById,
        {
          snapEnabled: latest.snapEnabled,
          snapRadius: latest.snapRadiusMm,
          rollStepDeg: latest.angleStepDeg,
          rollIndex: session.rollIndex,
        }
      );

      session.lastSnapResult = result;

      const needsPreview = result.mode === 'snapped' || session.mode === 'y';
      if (needsPreview) {
        session.hasActivePreview = true;
        setDragPreview({
          instanceId: latest.part.instanceId,
          rawPosition: session.lastRawPosition,
          startRotation: session.startTransform.rotation,
          activeDragAxis: session.mode,
          result,
          rollIndex: session.rollIndex,
        });
      } else if (session.hasActivePreview) {
        session.hasActivePreview = false;
        setDragPreview(null);
      }

      if (result.mode === 'snapped') {
        updateDragVisual(true, false);
      } else {
        updateDragVisual(false, result.hasOverlap);
      }
    },
    [setDragPreview, updateDragVisual]
  );

  const rollSnap = useCallback(
    (direction: 1 | -1) => {
      const active = sessionRef.current;
      if (!active || !active.hasExceededThreshold) {
        return;
      }
      const latest = latestRef.current;
      active.rollIndex = normalizeRollIndex(active.rollIndex + direction, latest.angleStepDeg);
      evaluateAndApplySnap(active);
    },
    [evaluateAndApplySnap]
  );

  const findValidSnapRoll = useCallback(() => {
    const active = sessionRef.current;
    if (!active || !active.hasExceededThreshold) {
      return;
    }
    const candidate = active.lastSnapResult?.candidate;
    if (!candidate) {
      return;
    }
    const latest = latestRef.current;
    const rawDraggedPart: PlacedPart = {
      ...latest.part,
      position: active.lastRawPosition,
      rotation: active.startTransform.rotation,
    };
    const nextValidRoll = findNextValidRollIndex(
      rawDraggedPart,
      candidate,
      latest.parts,
      catalogById,
      latest.angleStepDeg,
      active.rollIndex,
      1
    );
    if (nextValidRoll !== null) {
      active.rollIndex = nextValidRoll;
      evaluateAndApplySnap(active);
    } else {
      setStatusMessage(NO_VALID_ROLL_WARNING);
    }
  }, [evaluateAndApplySnap, setStatusMessage]);

  const restoreStartVisual = useCallback(
    (session: DragSession) => {
      if (groupRef.current) {
        groupRef.current.position.set(
          session.startTransform.position.x,
          session.startTransform.position.y,
          session.startTransform.position.z
        );
        groupRef.current.rotation.set(
          session.startTransform.rotation.x,
          session.startTransform.rotation.y,
          session.startTransform.rotation.z
        );
      }
    },
    [groupRef]
  );

  const finishDrag = useCallback(
    (outcome: 'commit' | 'cancel') => {
      const session = sessionRef.current;
      if (!session) {
        return;
      }

      sessionRef.current = null;
      activePointersRef.current.clear();

      if (activeRollActionsRef) {
        activeRollActionsRef.current = null;
      }

      if (cleanupListenersRef.current) {
        cleanupListenersRef.current();
        cleanupListenersRef.current = null;
      }

      setControlsEnabled(true);
      gl.domElement.style.cursor = 'auto';
      setDragPreview(null);
      updateDragVisual(false, false);

      if (!session.hasExceededThreshold) {
        return;
      }

      setDragging(false);
      onDragFinished?.();

      if (outcome === 'cancel') {
        restoreStartVisual(session);
        return;
      }

      const snapResult = session.lastSnapResult;

      if (snapResult && snapResult.mode === 'snapped') {
        if (snapResult.isValidPlacement && snapResult.proposedJoint) {
          const { position, rotation } = snapResult.transform;
          if (groupRef.current) {
            groupRef.current.position.set(position.x, position.y, position.z);
            groupRef.current.rotation.set(rotation.x, rotation.y, rotation.z);
          }
          commitPartTransform(part.instanceId, position, rotation, {
            detachExistingJoints: true,
            newJoint: snapResult.proposedJoint,
          });
        } else {
          restoreStartVisual(session);
          setStatusMessage(INVALID_SNAP_WARNING);
        }
        return;
      }

      if (hasPositionChanged(session.startTransform.position, session.lastRawPosition)) {
        commitPartTransform(
          part.instanceId,
          session.lastRawPosition,
          session.startTransform.rotation,
          {
            detachExistingJoints: true,
            newJoint: null,
          }
        );
      } else {
        restoreStartVisual(session);
      }
    },
    [
      activeRollActionsRef,
      commitPartTransform,
      gl.domElement,
      groupRef,
      onDragFinished,
      part.instanceId,
      restoreStartVisual,
      setControlsEnabled,
      setDragPreview,
      setDragging,
      setStatusMessage,
      updateDragVisual,
    ]
  );

  useEffect(() => {
    return () => {
      if (cleanupTapListenersRef.current) {
        cleanupTapListenersRef.current();
        cleanupTapListenersRef.current = null;
      }
      if (sessionRef.current) {
        finishDrag('cancel');
      }
    };
  }, [finishDrag]);

  useFrame(() => {
    const session = sessionRef.current;
    if (session?.hasExceededThreshold && groupRef.current) {
      groupRef.current.position.set(
        session.lastRawPosition.x,
        session.lastRawPosition.y,
        session.lastRawPosition.z
      );
    }
  });

  const handlePointerDown = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      // Only primary pointer / left mouse button may interact.
      if (event.button !== 0 || !event.nativeEvent.isPrimary) {
        return;
      }

      const isTouch = event.nativeEvent.pointerType === 'touch';

      // Touch UX: Tap-to-select, Drag-selected.
      // Touching an unselected part leaves OrbitControls unlocked so 1-finger camera orbit
      // works anywhere on screen; a clean short tap (< 10px, 1 finger) selects the part.
      if (isTouch && !latestRef.current.selected) {
        event.stopPropagation();

        if (cleanupTapListenersRef.current) {
          cleanupTapListenersRef.current();
          cleanupTapListenersRef.current = null;
        }

        const tapPointerId = event.nativeEvent.pointerId;
        const startX = event.nativeEvent.clientX;
        const startY = event.nativeEvent.clientY;
        let cancelled = false;

        const cleanupTap = () => {
          window.removeEventListener('pointerdown', onTapSecondFinger);
          window.removeEventListener('pointermove', onTapMove);
          window.removeEventListener('pointerup', onTapUp);
          window.removeEventListener('pointercancel', onTapCancel);
          window.removeEventListener('blur', onTapCancel);
          cleanupTapListenersRef.current = null;
        };

        const onTapSecondFinger = (downEvent: PointerEvent) => {
          if (downEvent.pointerId !== tapPointerId) {
            cancelled = true;
            cleanupTap();
          }
        };

        const onTapMove = (moveEvent: PointerEvent) => {
          if (moveEvent.pointerId !== tapPointerId) {
            return;
          }
          if (
            Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) >=
            TOUCH_TAP_SELECT_MAX_MOVE_PX
          ) {
            cancelled = true;
            cleanupTap();
          }
        };

        const onTapUp = (upEvent: PointerEvent) => {
          if (upEvent.pointerId !== tapPointerId) {
            return;
          }
          cleanupTap();
          if (!cancelled) {
            onSelect(part.instanceId);
          }
        };

        const onTapCancel = () => {
          cancelled = true;
          cleanupTap();
        };

        window.addEventListener('pointerdown', onTapSecondFinger);
        window.addEventListener('pointermove', onTapMove);
        window.addEventListener('pointerup', onTapUp);
        window.addEventListener('pointercancel', onTapCancel);
        window.addEventListener('blur', onTapCancel);
        cleanupTapListenersRef.current = cleanupTap;
        return;
      }

      // Mouse/pen OR touching an ALREADY-SELECTED part -> lock OrbitControls & prepare drag.
      event.stopPropagation();
      if (!latestRef.current.selected) {
        onSelect(part.instanceId);
      }

      setControlsEnabled(false);

      const initialMode = resolveEffectiveDragAxis(
        latestRef.current.dragAxisMode,
        event.nativeEvent.shiftKey
      );
      const thresholdPx = isTouch ? TOUCH_SELECTED_DRAG_THRESHOLD_PX : DRAG_THRESHOLD_PX;

      const startPos: Vec3 = {
        x: part.position.x,
        y: part.position.y,
        z: part.position.z,
      };
      const startRot: EulerRot = {
        x: part.rotation.x,
        y: part.rotation.y,
        z: part.rotation.z,
      };
      const session: DragSession = {
        pointerId: event.nativeEvent.pointerId,
        thresholdPx,
        startClientX: event.nativeEvent.clientX,
        startClientY: event.nativeEvent.clientY,
        startTransform: { position: startPos, rotation: startRot },
        lastRawPosition: { ...startPos },
        mode: initialMode,
        hasExceededThreshold: false,
        offsetX: 0,
        offsetY: 0,
        offsetZ: 0,
        rollIndex: 0,
        lastSnapResult: null,
        hasActivePreview: false,
      };

      activePointersRef.current.clear();
      activePointersRef.current.add(session.pointerId);

      anchorDragOffset(session, initialMode, session.startClientX, session.startClientY);
      sessionRef.current = session;

      const handleWindowPointerDown = (downEvent: PointerEvent) => {
        const active = sessionRef.current;
        if (!active || downEvent.pointerId === active.pointerId) {
          return;
        }
        // Allow second finger to tap floating Touch Roll controls without cancelling drag.
        if (isRollControlElement(downEvent.target)) {
          return;
        }
        activePointersRef.current.add(downEvent.pointerId);
        if (activePointersRef.current.size >= 2) {
          // Second finger touched canvas (pinch zoom / 2-finger pan) -> cancel drag cleanly.
          finishDrag('cancel');
        }
      };

      const handleWindowPointerMove = (moveEvent: PointerEvent) => {
        const active = sessionRef.current;
        if (!active || moveEvent.pointerId !== active.pointerId) {
          return;
        }

        if (!active.hasExceededThreshold) {
          const movedPx = Math.hypot(
            moveEvent.clientX - active.startClientX,
            moveEvent.clientY - active.startClientY
          );
          if (movedPx < active.thresholdPx) {
            return;
          }
          active.hasExceededThreshold = true;
          setDragging(true);
          gl.domElement.style.cursor = 'grabbing';
          if (activeRollActionsRef) {
            activeRollActionsRef.current = { rollSnap, findValidSnapRoll };
          }
        }

        const nextMode = resolveEffectiveDragAxis(
          latestRef.current.dragAxisMode,
          moveEvent.shiftKey
        );
        if (nextMode !== active.mode) {
          anchorDragOffset(active, nextMode, moveEvent.clientX, moveEvent.clientY);
          active.mode = nextMode;
        }

        const ray = setRayFromClientPoint(
          raycasterRef.current,
          moveEvent.clientX,
          moveEvent.clientY,
          gl.domElement,
          camera
        );
        if (!ray) {
          return;
        }

        if (active.mode === 'xz') {
          const hit = intersectHorizontalPlane(
            ray,
            active.lastRawPosition.y,
            hitTargetRef.current
          );
          if (hit) {
            active.lastRawPosition = {
              x: hit.x + active.offsetX,
              y: active.lastRawPosition.y,
              z: hit.z + active.offsetZ,
            };
          }
        } else {
          const hit = intersectVerticalCameraPlane(
            ray,
            active.lastRawPosition,
            camera,
            hitTargetRef.current
          );
          if (hit) {
            active.lastRawPosition = {
              x: active.lastRawPosition.x,
              y: hit.y + active.offsetY,
              z: active.lastRawPosition.z,
            };
          }
        }

        if (groupRef.current) {
          groupRef.current.position.set(
            active.lastRawPosition.x,
            active.lastRawPosition.y,
            active.lastRawPosition.z
          );
        }

        evaluateAndApplySnap(active);
      };

      const handleWindowKeyDown = (keyEvent: KeyboardEvent) => {
        const active = sessionRef.current;
        if (!active || !active.hasExceededThreshold) {
          return;
        }
        if (keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey) {
          return;
        }
        if (isEditableElement(keyEvent.target) || isEditableElement(document.activeElement)) {
          return;
        }

        if (keyEvent.key === 'r' || keyEvent.key === 'R') {
          keyEvent.preventDefault();
          rollSnap(keyEvent.shiftKey ? -1 : 1);
          return;
        }

        if (keyEvent.key === 'Tab') {
          keyEvent.preventDefault();
          findValidSnapRoll();
        }
      };

      const handleWindowPointerUp = (upEvent: PointerEvent) => {
        activePointersRef.current.delete(upEvent.pointerId);
        const active = sessionRef.current;
        if (!active || upEvent.pointerId !== active.pointerId) {
          return;
        }
        finishDrag('commit');
      };

      const handleWindowCancel = (cancelEvent: PointerEvent) => {
        activePointersRef.current.delete(cancelEvent.pointerId);
        const active = sessionRef.current;
        if (!active || cancelEvent.pointerId !== active.pointerId) {
          return;
        }
        finishDrag('cancel');
      };

      const handleWindowBlur = () => {
        finishDrag('cancel');
      };

      const handleVisibilityChange = () => {
        if (document.hidden) {
          finishDrag('cancel');
        }
      };

      window.addEventListener('pointerdown', handleWindowPointerDown);
      window.addEventListener('pointermove', handleWindowPointerMove);
      window.addEventListener('keydown', handleWindowKeyDown);
      window.addEventListener('pointerup', handleWindowPointerUp);
      window.addEventListener('pointercancel', handleWindowCancel);
      window.addEventListener('blur', handleWindowBlur);
      document.addEventListener('visibilitychange', handleVisibilityChange);

      cleanupListenersRef.current = () => {
        window.removeEventListener('pointerdown', handleWindowPointerDown);
        window.removeEventListener('pointermove', handleWindowPointerMove);
        window.removeEventListener('keydown', handleWindowKeyDown);
        window.removeEventListener('pointerup', handleWindowPointerUp);
        window.removeEventListener('pointercancel', handleWindowCancel);
        window.removeEventListener('blur', handleWindowBlur);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    },
    [
      activeRollActionsRef,
      anchorDragOffset,
      camera,
      evaluateAndApplySnap,
      findValidSnapRoll,
      finishDrag,
      gl.domElement,
      groupRef,
      onSelect,
      part.instanceId,
      part.position.x,
      part.position.y,
      part.position.z,
      part.rotation.x,
      part.rotation.y,
      part.rotation.z,
      rollSnap,
      setControlsEnabled,
      setDragging,
    ]
  );

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      if (!sessionRef.current?.hasExceededThreshold) {
        gl.domElement.style.cursor = 'grab';
      }
    },
    [gl.domElement]
  );

  const handlePointerOut = useCallback(() => {
    if (!sessionRef.current?.hasExceededThreshold) {
      gl.domElement.style.cursor = 'auto';
    }
  }, [gl.domElement]);

  return {
    dragVisual,
    handlePointerDown,
    handlePointerOver,
    handlePointerOut,
  };
}
