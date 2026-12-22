import { useAssemblyStore } from '../../store';

/**
 * BottomDock: status bar with Snap Points visibility toggle and live part count.
 */
export function BottomDock() {
  const { parts, showSnapPoints, toggleSnapPoints } = useAssemblyStore();

  return (
    <footer className="h-10 shrink-0 border-t border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between text-xs text-slate-400">
      <div className="flex items-center gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          BottomDock
        </span>
        <span className="text-slate-600">|</span>
        <button
          type="button"
          onClick={toggleSnapPoints}
          className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${
            showSnapPoints
              ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50 hover:bg-indigo-500/30'
              : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              showSnapPoints ? 'bg-indigo-400' : 'bg-slate-500'
            }`}
          />
          Snap Points: {showSnapPoints ? 'ON' : 'OFF'}
        </button>

        {showSnapPoints && (
          <div className="hidden sm:flex items-center gap-2.5 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              male
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              female
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
              universal
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 text-[11px] text-slate-500">
        <span>Scale: 1u = 1mm</span>
        <span>Grid: 10mm / 50mm</span>
        <span className="text-slate-300 font-medium">Parts: {parts.length}</span>
      </div>
    </footer>
  );
}
