import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import {
  buildFullCatalogMap,
  serk01ActiveCatalog,
  serk01LegacyAliasMap,
} from '../core/catalog/serk01Catalog';
import type {
  AssemblyDocument,
  EulerRot,
  JointConnection,
  PartDefinition,
  PlacedPart,
  Vec3,
} from '../core/schema/types';
import type { LiveDragSnapResult } from '../core/snap/liveSnapSolver';
import {
  addPartToSnapshot,
  detachPartJoints as detachPartJointsFromSnapshot,
  removePartFromSnapshot,
  updatePartTransform,
  type AssemblySnapshot,
} from '../core/state/assemblyModel';
import {
  canRedo as canRedoHistory,
  canUndo as canUndoHistory,
  createHistory,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
  type HistoryState,
} from '../core/state/history';
import { deserializeAssembly, serializeAssembly } from '../core/state/persistence';

export type AngleStepDeg = 15 | 45 | 90;
export type Axis = 'x' | 'y' | 'z';
export type DragAxisMode = 'xz' | 'y';
export type SnapRadiusMm = 15 | 25;

export interface CommitTransformOptions {
  detachExistingJoints?: boolean;
  newJoint?: JointConnection | null;
}

export interface DragPreviewState {
  instanceId: string;
  rawPosition: Vec3;
  startRotation: EulerRot;
  activeDragAxis: DragAxisMode;
  result: LiveDragSnapResult;
  rollIndex: number;
}

export type ImportAssemblyResult = { ok: true } | { ok: false; errors: string[] };

export const ANGLE_STEP_OPTIONS: readonly AngleStepDeg[] = [15, 45, 90];
export const SNAP_RADIUS_OPTIONS: readonly SnapRadiusMm[] = [15, 25];

export const activeCatalog: readonly PartDefinition[] = serk01ActiveCatalog;

export const catalogById: ReadonlyMap<string, PartDefinition> = buildFullCatalogMap(true);

export function getPartDefinition(partId: string): PartDefinition | undefined {
  return catalogById.get(partId);
}

/**
 * Normalizes an angle in radians into [-PI, PI], snapping near-zero values to 0
 * and -PI to +PI for clean UI display.
 */
export function normalizeAngleRad(angle: number): number {
  let normalized = (angle + Math.PI) % (2 * Math.PI);
  if (normalized < 0) {
    normalized += 2 * Math.PI;
  }
  normalized -= Math.PI;
  if (Math.abs(normalized) < 1e-9) {
    return 0;
  }
  if (Math.abs(normalized + Math.PI) < 1e-9) {
    return Math.PI;
  }
  return normalized;
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function radToDeg(radians: number): number {
  return (radians * 180) / Math.PI;
}

export interface AssemblyState {
  history: HistoryState<AssemblySnapshot>;
  selectedInstanceId: string | null;
  showSnapPoints: boolean;
  snapEnabled: boolean;
  snapRadiusMm: SnapRadiusMm;
  dragAxisMode: DragAxisMode;
  angleStepDeg: AngleStepDeg;
  isDragging: boolean;
  statusMessage: string | null;
  nextSequence: number;
}

type AssemblyAction =
  | { type: 'ADD_PART'; partId: string }
  | { type: 'SELECT_PART'; instanceId: string | null }
  | { type: 'REMOVE_PART'; instanceId: string }
  | { type: 'TOGGLE_SNAP_POINTS' }
  | { type: 'TOGGLE_SNAP_ENABLED' }
  | { type: 'SET_SNAP_RADIUS_MM'; radius: SnapRadiusMm }
  | { type: 'SET_DRAG_AXIS_MODE'; mode: DragAxisMode }
  | { type: 'TOGGLE_DRAG_AXIS_MODE' }
  | { type: 'SET_ANGLE_STEP_DEG'; step: AngleStepDeg }
  | { type: 'SET_DRAGGING'; dragging: boolean }
  | { type: 'SET_STATUS_MESSAGE'; message: string | null }
  | {
      type: 'COMMIT_PART_TRANSFORM';
      instanceId: string;
      position: Vec3;
      rotation: EulerRot;
      options?: CommitTransformOptions;
    }
  | {
      type: 'ROTATE_PART_BY_STEP';
      instanceId: string;
      axis: Axis;
      direction: 1 | -1;
    }
  | { type: 'DETACH_PART_JOINTS'; instanceId: string }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'LOAD_DOCUMENT'; document: AssemblyDocument };

const HISTORY_MAX_DEPTH = 50;
const STATUS_MESSAGE_TIMEOUT_MS = 3200;

const initialState: AssemblyState = {
  history: createHistory<AssemblySnapshot>({ parts: [], joints: [] }, HISTORY_MAX_DEPTH),
  selectedInstanceId: null,
  showSnapPoints: true,
  snapEnabled: true,
  snapRadiusMm: 25,
  dragAxisMode: 'xz',
  angleStepDeg: 45,
  isDragging: false,
  statusMessage: null,
  nextSequence: 1,
};

const SPAWN_STEP_X = 60;
const SPAWN_STEP_Z = 50;
const SPAWN_COLUMNS = 4;
const SPAWN_CLEARANCE_MM = 20;
const TRANSFORM_EPSILON = 1e-6;

function getSpawnSlotXZ(slotIndex: number): { x: number; z: number } {
  const col = slotIndex % SPAWN_COLUMNS;
  const row = Math.floor(slotIndex / SPAWN_COLUMNS);
  return {
    x: (col - (SPAWN_COLUMNS - 1) / 2) * SPAWN_STEP_X,
    z: row * SPAWN_STEP_Z,
  };
}

function isSlotOccupied(x: number, z: number, existingParts: readonly PlacedPart[]): boolean {
  return existingParts.some(
    (part) => Math.hypot(part.position.x - x, part.position.z - z) < SPAWN_CLEARANCE_MM
  );
}

/**
 * Finds the first unoccupied spawn grid slot (slotIndex = 0, 1, 2, ...) on the X/Z plane
 * so parts spawn near the origin when earlier slots are freed, resting on y = 0.
 */
function computeSpawnPosition(
  existingParts: readonly PlacedPart[],
  definition?: PartDefinition
) {
  let slotIndex = 0;
  let slot = getSpawnSlotXZ(slotIndex);

  while (isSlotOccupied(slot.x, slot.z, existingParts)) {
    slotIndex += 1;
    slot = getSpawnSlotXZ(slotIndex);
  }

  const y = definition ? definition.dimensions.y / 2 : 10;
  return { x: slot.x, y, z: slot.z };
}

function computeNextSequence(parts: readonly PlacedPart[]): number {
  let maxSuffix = 0;
  for (const part of parts) {
    const match = /(\d+)$/.exec(part.instanceId);
    if (match) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isSafeInteger(value) && value > maxSuffix) {
        maxSuffix = value;
      }
    }
  }
  return Math.max(1, maxSuffix + 1);
}

function vec3Equal(a: Vec3, b: Vec3, epsilon = TRANSFORM_EPSILON): boolean {
  return (
    Math.abs(a.x - b.x) <= epsilon &&
    Math.abs(a.y - b.y) <= epsilon &&
    Math.abs(a.z - b.z) <= epsilon
  );
}

function jointsEqual(a: readonly JointConnection[], b: readonly JointConnection[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i += 1) {
    const ja = a[i];
    const jb = b[i];
    if (
      ja.id !== jb.id ||
      ja.fromInstanceId !== jb.fromInstanceId ||
      ja.fromSnapId !== jb.fromSnapId ||
      ja.toInstanceId !== jb.toInstanceId ||
      ja.toSnapId !== jb.toSnapId
    ) {
      return false;
    }
  }
  return true;
}

function assemblyReducer(state: AssemblyState, action: AssemblyAction): AssemblyState {
  switch (action.type) {
    case 'ADD_PART': {
      const definition = getPartDefinition(action.partId);
      const seq = state.nextSequence;
      const instanceId = `${action.partId}_${seq}`;
      const newPart: PlacedPart = {
        instanceId,
        partId: action.partId,
        position: computeSpawnPosition(state.history.present.parts, definition),
        rotation: { x: 0, y: 0, z: 0 },
        properties: {},
      };
      const nextSnapshot = addPartToSnapshot(state.history.present, newPart);

      return {
        ...state,
        history: pushHistory(state.history, nextSnapshot),
        selectedInstanceId: instanceId,
        statusMessage: null,
        nextSequence: seq + 1,
      };
    }

    case 'SELECT_PART': {
      if (state.selectedInstanceId === action.instanceId) {
        return state;
      }
      return {
        ...state,
        selectedInstanceId: action.instanceId,
      };
    }

    case 'REMOVE_PART': {
      const nextSnapshot = removePartFromSnapshot(state.history.present, action.instanceId);
      if (nextSnapshot === state.history.present) {
        return state;
      }
      return {
        ...state,
        history: pushHistory(state.history, nextSnapshot),
        selectedInstanceId:
          state.selectedInstanceId === action.instanceId ? null : state.selectedInstanceId,
        statusMessage: null,
      };
    }

    case 'TOGGLE_SNAP_POINTS': {
      return {
        ...state,
        showSnapPoints: !state.showSnapPoints,
      };
    }

    case 'TOGGLE_SNAP_ENABLED': {
      return {
        ...state,
        snapEnabled: !state.snapEnabled,
      };
    }

    case 'SET_SNAP_RADIUS_MM': {
      if (state.snapRadiusMm === action.radius) {
        return state;
      }
      return {
        ...state,
        snapRadiusMm: action.radius,
      };
    }

    case 'SET_DRAG_AXIS_MODE': {
      if (state.dragAxisMode === action.mode) {
        return state;
      }
      return {
        ...state,
        dragAxisMode: action.mode,
      };
    }

    case 'TOGGLE_DRAG_AXIS_MODE': {
      return {
        ...state,
        dragAxisMode: state.dragAxisMode === 'xz' ? 'y' : 'xz',
      };
    }

    case 'SET_ANGLE_STEP_DEG': {
      if (state.angleStepDeg === action.step) {
        return state;
      }
      return {
        ...state,
        angleStepDeg: action.step,
      };
    }

    case 'SET_DRAGGING': {
      if (state.isDragging === action.dragging) {
        return state;
      }
      return {
        ...state,
        isDragging: action.dragging,
        statusMessage: action.dragging ? null : state.statusMessage,
      };
    }

    case 'SET_STATUS_MESSAGE': {
      if (state.statusMessage === action.message) {
        return state;
      }
      return {
        ...state,
        statusMessage: action.message,
      };
    }

    case 'COMMIT_PART_TRANSFORM': {
      const present = state.history.present;
      const target = present.parts.find((p) => p.instanceId === action.instanceId);
      if (!target) {
        return state;
      }

      const nextPosition: Vec3 = {
        x: action.position.x,
        y: action.position.y,
        z: action.position.z,
      };
      const normalizedRotation: EulerRot = {
        x: normalizeAngleRad(action.rotation.x),
        y: normalizeAngleRad(action.rotation.y),
        z: normalizeAngleRad(action.rotation.z),
      };
      const detachExistingJoints = action.options?.detachExistingJoints ?? true;
      const newJoint = action.options?.newJoint;

      const nextSnapshot = updatePartTransform(
        present,
        action.instanceId,
        { position: nextPosition, rotation: normalizedRotation },
        { detachExistingJoints, newJoint }
      );

      const unchanged =
        vec3Equal(target.position, nextPosition) &&
        vec3Equal(target.rotation, normalizedRotation) &&
        jointsEqual(present.joints, nextSnapshot.joints);
      if (unchanged) {
        return state;
      }

      return {
        ...state,
        history: pushHistory(state.history, nextSnapshot),
        statusMessage: null,
      };
    }

    case 'ROTATE_PART_BY_STEP': {
      const present = state.history.present;
      const target = present.parts.find((p) => p.instanceId === action.instanceId);
      if (!target) {
        return state;
      }

      const deltaRad = degToRad(state.angleStepDeg) * action.direction;
      const nextRotation: EulerRot = {
        ...target.rotation,
        [action.axis]: normalizeAngleRad(target.rotation[action.axis] + deltaRad),
      };

      const nextSnapshot = updatePartTransform(
        present,
        action.instanceId,
        { position: target.position, rotation: nextRotation },
        { detachExistingJoints: true }
      );

      return {
        ...state,
        history: pushHistory(state.history, nextSnapshot),
        statusMessage: null,
      };
    }

    case 'DETACH_PART_JOINTS': {
      const nextSnapshot = detachPartJointsFromSnapshot(state.history.present, action.instanceId);
      if (nextSnapshot === state.history.present) {
        return state;
      }
      return {
        ...state,
        history: pushHistory(state.history, nextSnapshot),
        statusMessage: null,
      };
    }

    case 'UNDO': {
      const nextHistory = undoHistory(state.history);
      if (nextHistory === state.history) {
        return state;
      }
      const selectionStillExists =
        state.selectedInstanceId !== null &&
        nextHistory.present.parts.some((p) => p.instanceId === state.selectedInstanceId);
      return {
        ...state,
        history: nextHistory,
        selectedInstanceId: selectionStillExists ? state.selectedInstanceId : null,
        statusMessage: null,
      };
    }

    case 'REDO': {
      const nextHistory = redoHistory(state.history);
      if (nextHistory === state.history) {
        return state;
      }
      const selectionStillExists =
        state.selectedInstanceId !== null &&
        nextHistory.present.parts.some((p) => p.instanceId === state.selectedInstanceId);
      return {
        ...state,
        history: nextHistory,
        selectedInstanceId: selectionStillExists ? state.selectedInstanceId : null,
        statusMessage: null,
      };
    }

    case 'LOAD_DOCUMENT': {
      const nextSnapshot: AssemblySnapshot = {
        parts: action.document.parts,
        joints: action.document.joints,
      };
      return {
        ...state,
        history: resetHistory(state.history, nextSnapshot),
        selectedInstanceId: null,
        statusMessage: null,
        nextSequence: computeNextSequence(action.document.parts),
      };
    }

    default:
      return state;
  }
}

export interface AssemblyContextValue {
  parts: PlacedPart[];
  joints: JointConnection[];
  selectedInstanceId: string | null;
  selectedPart: PlacedPart | null;
  showSnapPoints: boolean;
  snapEnabled: boolean;
  snapRadiusMm: SnapRadiusMm;
  dragAxisMode: DragAxisMode;
  angleStepDeg: AngleStepDeg;
  isDragging: boolean;
  statusMessage: string | null;
  canUndo: boolean;
  canRedo: boolean;
  addPart: (partId: string) => void;
  selectPart: (instanceId: string | null) => void;
  removePart: (instanceId: string) => void;
  toggleSnapPoints: () => void;
  toggleSnapEnabled: () => void;
  setSnapRadiusMm: (radius: SnapRadiusMm) => void;
  setDragAxisMode: (mode: DragAxisMode) => void;
  toggleDragAxisMode: () => void;
  setAngleStepDeg: (step: AngleStepDeg) => void;
  setDragging: (dragging: boolean) => void;
  setStatusMessage: (message: string | null) => void;
  setDragPreview: (preview: DragPreviewState | null) => void;
  commitPartTransform: (
    instanceId: string,
    position: Vec3,
    rotation: EulerRot,
    options?: CommitTransformOptions
  ) => void;
  rotatePartByStep: (instanceId: string, axis: Axis, direction: 1 | -1) => void;
  detachPartJoints: (instanceId: string) => void;
  undo: () => void;
  redo: () => void;
  exportAssemblyJson: () => string;
  importAssemblyJson: (jsonText: string) => ImportAssemblyResult;
}

const AssemblyContext = createContext<AssemblyContextValue | null>(null);
const DragPreviewContext = createContext<DragPreviewState | null>(null);

export function AssemblyProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(assemblyReducer, initialState);
  const [dragPreview, setDragPreview] = useState<DragPreviewState | null>(null);

  useEffect(() => {
    if (!state.statusMessage) {
      return;
    }
    const timerId = window.setTimeout(() => {
      dispatch({ type: 'SET_STATUS_MESSAGE', message: null });
    }, STATUS_MESSAGE_TIMEOUT_MS);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [state.statusMessage]);

  const addPart = useCallback((partId: string) => {
    dispatch({ type: 'ADD_PART', partId });
  }, []);

  const selectPart = useCallback((instanceId: string | null) => {
    dispatch({ type: 'SELECT_PART', instanceId });
  }, []);

  const removePart = useCallback((instanceId: string) => {
    dispatch({ type: 'REMOVE_PART', instanceId });
  }, []);

  const toggleSnapPoints = useCallback(() => {
    dispatch({ type: 'TOGGLE_SNAP_POINTS' });
  }, []);

  const toggleSnapEnabled = useCallback(() => {
    dispatch({ type: 'TOGGLE_SNAP_ENABLED' });
  }, []);

  const setSnapRadiusMm = useCallback((radius: SnapRadiusMm) => {
    dispatch({ type: 'SET_SNAP_RADIUS_MM', radius });
  }, []);

  const setDragAxisMode = useCallback((mode: DragAxisMode) => {
    dispatch({ type: 'SET_DRAG_AXIS_MODE', mode });
  }, []);

  const toggleDragAxisMode = useCallback(() => {
    dispatch({ type: 'TOGGLE_DRAG_AXIS_MODE' });
  }, []);

  const setAngleStepDeg = useCallback((step: AngleStepDeg) => {
    dispatch({ type: 'SET_ANGLE_STEP_DEG', step });
  }, []);

  const setDragging = useCallback((dragging: boolean) => {
    dispatch({ type: 'SET_DRAGGING', dragging });
  }, []);

  const setStatusMessage = useCallback((message: string | null) => {
    dispatch({ type: 'SET_STATUS_MESSAGE', message });
  }, []);

  const commitPartTransform = useCallback(
    (
      instanceId: string,
      position: Vec3,
      rotation: EulerRot,
      options?: CommitTransformOptions
    ) => {
      dispatch({ type: 'COMMIT_PART_TRANSFORM', instanceId, position, rotation, options });
    },
    []
  );

  const rotatePartByStep = useCallback(
    (instanceId: string, axis: Axis, direction: 1 | -1) => {
      dispatch({ type: 'ROTATE_PART_BY_STEP', instanceId, axis, direction });
    },
    []
  );

  const detachPartJoints = useCallback((instanceId: string) => {
    dispatch({ type: 'DETACH_PART_JOINTS', instanceId });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, []);

  const present = state.history.present;

  const exportAssemblyJson = useCallback(() => {
    return serializeAssembly(present);
  }, [present]);

  const importAssemblyJson = useCallback((jsonText: string): ImportAssemblyResult => {
    const result = deserializeAssembly(jsonText, catalogById, serk01LegacyAliasMap);
    if (!result.ok) {
      return { ok: false, errors: result.errors };
    }
    dispatch({ type: 'LOAD_DOCUMENT', document: result.document });
    return { ok: true };
  }, []);

  const selectedPart = useMemo(
    () => present.parts.find((p) => p.instanceId === state.selectedInstanceId) ?? null,
    [present.parts, state.selectedInstanceId]
  );

  const canUndo = canUndoHistory(state.history);
  const canRedo = canRedoHistory(state.history);

  const value = useMemo<AssemblyContextValue>(
    () => ({
      parts: present.parts,
      joints: present.joints,
      selectedInstanceId: state.selectedInstanceId,
      selectedPart,
      showSnapPoints: state.showSnapPoints,
      snapEnabled: state.snapEnabled,
      snapRadiusMm: state.snapRadiusMm,
      dragAxisMode: state.dragAxisMode,
      angleStepDeg: state.angleStepDeg,
      isDragging: state.isDragging,
      statusMessage: state.statusMessage,
      canUndo,
      canRedo,
      addPart,
      selectPart,
      removePart,
      toggleSnapPoints,
      toggleSnapEnabled,
      setSnapRadiusMm,
      setDragAxisMode,
      toggleDragAxisMode,
      setAngleStepDeg,
      setDragging,
      setStatusMessage,
      setDragPreview,
      commitPartTransform,
      rotatePartByStep,
      detachPartJoints,
      undo,
      redo,
      exportAssemblyJson,
      importAssemblyJson,
    }),
    [
      present.parts,
      present.joints,
      state.selectedInstanceId,
      selectedPart,
      state.showSnapPoints,
      state.snapEnabled,
      state.snapRadiusMm,
      state.dragAxisMode,
      state.angleStepDeg,
      state.isDragging,
      state.statusMessage,
      canUndo,
      canRedo,
      addPart,
      selectPart,
      removePart,
      toggleSnapPoints,
      toggleSnapEnabled,
      setSnapRadiusMm,
      setDragAxisMode,
      toggleDragAxisMode,
      setAngleStepDeg,
      setDragging,
      setStatusMessage,
      commitPartTransform,
      rotatePartByStep,
      detachPartJoints,
      undo,
      redo,
      exportAssemblyJson,
      importAssemblyJson,
    ]
  );

  return (
    <AssemblyContext.Provider value={value}>
      <DragPreviewContext.Provider value={dragPreview}>{children}</DragPreviewContext.Provider>
    </AssemblyContext.Provider>
  );
}

export function useAssemblyStore(): AssemblyContextValue {
  const context = useContext(AssemblyContext);
  if (!context) {
    throw new Error('useAssemblyStore must be used within an AssemblyProvider');
  }
  return context;
}

export function useDragPreview(): DragPreviewState | null {
  return useContext(DragPreviewContext);
}
