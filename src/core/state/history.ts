export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  maxDepth: number;
}

export function createHistory<T>(initial: T, maxDepth = 50): HistoryState<T> {
  if (!Number.isSafeInteger(maxDepth) || maxDepth < 0) {
    throw new RangeError('maxDepth must be a non-negative integer');
  }
  return { past: [], present: initial, future: [], maxDepth };
}

export function pushHistory<T>(history: HistoryState<T>, nextPresent: T): HistoryState<T> {
  const past = [...history.past, history.present];
  return {
    ...history,
    past: past.slice(Math.max(0, past.length - history.maxDepth)),
    present: nextPresent,
    future: [],
  };
}

export function canUndo<T>(history: HistoryState<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: HistoryState<T>): boolean {
  return history.future.length > 0;
}

export function undoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (!canUndo(history)) return history;
  return {
    ...history,
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  };
}

export function redoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (!canRedo(history)) return history;
  return {
    ...history,
    past: [...history.past, history.present],
    present: history.future[0],
    future: history.future.slice(1),
  };
}

export function resetHistory<T>(history: HistoryState<T>, nextPresent: T): HistoryState<T> {
  return createHistory(nextPresent, history.maxDepth);
}
