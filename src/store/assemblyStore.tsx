import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { sampleCatalog } from '../core/schema/sampleCatalog';
import type { PartDefinition, PlacedPart } from '../core/schema/types';

export const catalogById: ReadonlyMap<string, PartDefinition> = new Map(
  sampleCatalog.map((def) => [def.id, def])
);

export function getPartDefinition(partId: string): PartDefinition | undefined {
  return catalogById.get(partId);
}

export interface AssemblyState {
  parts: PlacedPart[];
  selectedInstanceId: string | null;
  showSnapPoints: boolean;
  nextSequence: number;
}

type AssemblyAction =
  | { type: 'ADD_PART'; partId: string }
  | { type: 'SELECT_PART'; instanceId: string | null }
  | { type: 'REMOVE_PART'; instanceId: string }
  | { type: 'TOGGLE_SNAP_POINTS' };

const initialState: AssemblyState = {
  parts: [],
  selectedInstanceId: null,
  showSnapPoints: true,
  nextSequence: 1,
};

/**
 * Computes a deterministic non-overlapping spawn position (in mm) on the X/Z plane,
 * resting the part's bottom face on y = 0 while its local mesh stays centered at (0,0,0).
 */
function computeSpawnPosition(sequenceIndex: number, definition?: PartDefinition) {
  const stepX = 60;
  const stepZ = 50;
  const columns = 4;
  const col = (sequenceIndex - 1) % columns;
  const row = Math.floor((sequenceIndex - 1) / columns);

  const offsetX = (col - (columns - 1) / 2) * stepX;
  const offsetZ = row * stepZ;
  const y = definition ? definition.dimensions.y / 2 : 10;

  return { x: offsetX, y, z: offsetZ };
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
        position: computeSpawnPosition(seq, definition),
        rotation: { x: 0, y: 0, z: 0 },
        properties: {},
      };

      return {
        ...state,
        parts: [...state.parts, newPart],
        selectedInstanceId: instanceId,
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
      const remaining = state.parts.filter((p) => p.instanceId !== action.instanceId);
      return {
        ...state,
        parts: remaining,
        selectedInstanceId:
          state.selectedInstanceId === action.instanceId ? null : state.selectedInstanceId,
      };
    }

    case 'TOGGLE_SNAP_POINTS': {
      return {
        ...state,
        showSnapPoints: !state.showSnapPoints,
      };
    }

    default:
      return state;
  }
}

export interface AssemblyContextValue {
  parts: PlacedPart[];
  selectedInstanceId: string | null;
  selectedPart: PlacedPart | null;
  showSnapPoints: boolean;
  addPart: (partId: string) => void;
  selectPart: (instanceId: string | null) => void;
  removePart: (instanceId: string) => void;
  toggleSnapPoints: () => void;
}

const AssemblyContext = createContext<AssemblyContextValue | null>(null);

export function AssemblyProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(assemblyReducer, initialState);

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

  const selectedPart = useMemo(
    () => state.parts.find((p) => p.instanceId === state.selectedInstanceId) ?? null,
    [state.parts, state.selectedInstanceId]
  );

  const value = useMemo<AssemblyContextValue>(
    () => ({
      parts: state.parts,
      selectedInstanceId: state.selectedInstanceId,
      selectedPart,
      showSnapPoints: state.showSnapPoints,
      addPart,
      selectPart,
      removePart,
      toggleSnapPoints,
    }),
    [
      state.parts,
      state.selectedInstanceId,
      selectedPart,
      state.showSnapPoints,
      addPart,
      selectPart,
      removePart,
      toggleSnapPoints,
    ]
  );

  return <AssemblyContext.Provider value={value}>{children}</AssemblyContext.Provider>;
}

export function useAssemblyStore(): AssemblyContextValue {
  const context = useContext(AssemblyContext);
  if (!context) {
    throw new Error('useAssemblyStore must be used within an AssemblyProvider');
  }
  return context;
}
