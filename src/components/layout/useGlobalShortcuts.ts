import { useEffect } from 'react';
import { useAssemblyStore } from '../../store';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * Global keyboard shortcuts for viewport assembly manipulation:
 * - Ctrl+Z / Cmd+Z: Undo
 * - Ctrl+Y / Ctrl+Shift+Z / Cmd+Shift+Z: Redo
 * - V: toggle drag axis mode (XZ <-> Y)
 * - Q / E: rotate selected part around Y by -step / +step
 * - Delete / Backspace: remove selected part
 * - Escape: deselect part
 *
 * Avoids conflicting with live drag Roll keys (R / Shift+R / Tab) while dragging.
 */
export function useGlobalShortcuts() {
  const {
    selectedInstanceId,
    isDragging,
    canUndo,
    canRedo,
    rotatePartByStep,
    removePart,
    selectPart,
    toggleDragAxisMode,
    undo,
    redo,
  } = useAssemblyStore();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) {
        return;
      }

      if (isDragging && (event.key === 'r' || event.key === 'R' || event.key === 'Tab')) {
        return;
      }

      const hasPrimaryModifier = event.ctrlKey || event.metaKey;
      if (hasPrimaryModifier && !event.altKey) {
        const keyLower = event.key.toLowerCase();
        if (keyLower === 'z' && !event.shiftKey) {
          event.preventDefault();
          if (canUndo) {
            undo();
          }
          return;
        }
        if ((keyLower === 'z' && event.shiftKey) || (keyLower === 'y' && !event.shiftKey)) {
          event.preventDefault();
          if (canRedo) {
            redo();
          }
          return;
        }
        return;
      }

      if (event.altKey) {
        return;
      }

      if (event.key === 'v' || event.key === 'V') {
        event.preventDefault();
        toggleDragAxisMode();
        return;
      }

      if (!selectedInstanceId) {
        return;
      }

      switch (event.key) {
        case 'q':
        case 'Q':
          event.preventDefault();
          rotatePartByStep(selectedInstanceId, 'y', -1);
          break;
        case 'e':
        case 'E':
          event.preventDefault();
          rotatePartByStep(selectedInstanceId, 'y', 1);
          break;
        case 'Delete':
        case 'Backspace':
          event.preventDefault();
          removePart(selectedInstanceId);
          break;
        case 'Escape':
          event.preventDefault();
          selectPart(null);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    selectedInstanceId,
    isDragging,
    canUndo,
    canRedo,
    rotatePartByStep,
    removePart,
    selectPart,
    toggleDragAxisMode,
    undo,
    redo,
  ]);
}
