/**
 * BottomDock placeholder: status bar, snap settings, and quick viewport tools.
 */
export function BottomDock() {
  return (
    <footer className="h-10 shrink-0 border-t border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between text-xs text-slate-400">
      <div className="flex items-center gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          BottomDock
        </span>
        <span className="text-slate-600">|</span>
        <span className="text-slate-400">Ready</span>
      </div>

      <div className="flex items-center gap-3 text-[11px] text-slate-500">
        <span>Grid: 1.0u</span>
        <span>Snap: Off</span>
        <span>Parts: 0</span>
      </div>
    </footer>
  );
}
