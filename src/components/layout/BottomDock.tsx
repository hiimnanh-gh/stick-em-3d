import { ANGLE_STEP_OPTIONS, useAssemblyStore } from '../../store';

/**
 * BottomDock: status bar with Snap toggle, Snap Points toggle, rotation step selector,
 * live drag/roll hints, status toast, and part/joint counters.
 */
export function BottomDock() {
  const {
    parts,
    joints,
    showSnapPoints,
    snapEnabled,
    angleStepDeg,
    statusMessage,
    toggleSnapPoints,
    toggleSnapEnabled,
    setAngleStepDeg,
    setStatusMessage,
  } = useAssemblyStore();

  return (
    <>
      {statusMessage && (
        <div
          role="status"
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-md border border-amber-500/50 bg-slate-900/95 px-3 py-1.5 text-xs text-amber-200 shadow-lg backdrop-blur-sm"
        >
          <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Đóng thông báo"
            className="rounded px-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <footer className="h-10 shrink-0 border-t border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={toggleSnapEnabled}
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
              snapEnabled
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 hover:bg-emerald-500/30'
                : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                snapEnabled ? 'bg-emerald-400' : 'bg-slate-500'
              }`}
            />
            Snap: {snapEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={toggleSnapPoints}
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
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
            <div className="hidden xl:flex items-center gap-2 text-[10px] text-slate-500 shrink-0">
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

          <span className="text-slate-700">|</span>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] text-slate-500">Bước xoay:</span>
            <div className="inline-flex rounded border border-slate-700/90 bg-slate-950/60 p-0.5">
              {ANGLE_STEP_OPTIONS.map((step) => {
                const active = angleStepDeg === step;
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setAngleStepDeg(step)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-500/30 text-indigo-200 font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {step}°
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 shrink-0">
          <span className="hidden md:inline text-slate-400">
            R/Shift+R: Roll khi snap · Tab: Góc trống
          </span>
          <span className="hidden 2xl:inline text-slate-700">|</span>
          <span className="hidden 2xl:inline text-slate-400">Shift + drag: Nâng/hạ Y</span>
          <span className="hidden md:inline text-slate-700">|</span>
          <span className="text-slate-300 font-medium">Parts: {parts.length}</span>
          <span className="text-slate-300 font-medium">Joints: {joints.length}</span>
        </div>
      </footer>
    </>
  );
}
