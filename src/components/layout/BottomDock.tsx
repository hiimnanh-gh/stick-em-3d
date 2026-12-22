import { ANGLE_STEP_OPTIONS, SNAP_RADIUS_OPTIONS, useAssemblyStore } from '../../store';

/**
 * BottomDock: status bar with drag axis selector (XZ/Y), Snap toggle + radius (15mm/25mm),
 * Snap Points toggle, rotation step selector, live hints, status toast, and part/joint counters.
 */
export function BottomDock() {
  const {
    parts,
    joints,
    showSnapPoints,
    snapEnabled,
    snapRadiusMm,
    dragAxisMode,
    angleStepDeg,
    statusMessage,
    toggleSnapPoints,
    toggleSnapEnabled,
    setSnapRadiusMm,
    setDragAxisMode,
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
        <div className="flex items-center gap-2 min-w-0">
          {/* Drag Axis Mode: XZ | Y */}
          <div
            className="flex items-center gap-1.5 shrink-0"
            title="Chuyển trục kéo XZ / Y (Phím V hoặc giữ Shift khi kéo)"
          >
            <span className="text-[11px] text-slate-500">Kéo:</span>
            <div className="inline-flex rounded border border-slate-700/90 bg-slate-950/60 p-0.5">
              <button
                type="button"
                onClick={() => setDragAxisMode('xz')}
                title="Kéo ngang mặt phẳng XZ (Phím V để đảo · giữ Shift để nâng/hạ Y)"
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                  dragAxisMode === 'xz'
                    ? 'bg-indigo-500/30 text-indigo-200 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                XZ
              </button>
              <button
                type="button"
                onClick={() => setDragAxisMode('y')}
                title="Kéo dọc trục Y (Phím V để đảo · giữ Shift để kéo XZ)"
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                  dragAxisMode === 'y'
                    ? 'bg-emerald-500/30 text-emerald-200 font-semibold ring-1 ring-emerald-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Y
              </button>
            </div>
          </div>

          <span className="text-slate-700">|</span>

          {/* Snap ON/OFF + Snap Radius 15mm | 25mm */}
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

          <div
            className={`flex items-center gap-1 shrink-0 transition-opacity ${
              snapEnabled ? 'opacity-100' : 'opacity-50'
            }`}
            title="Bán kính hút nam châm Snap (mm)"
          >
            <span className="text-[11px] text-slate-500">R:</span>
            <div className="inline-flex rounded border border-slate-700/90 bg-slate-950/60 p-0.5">
              {SNAP_RADIUS_OPTIONS.map((radius) => {
                const active = snapRadiusMm === radius;
                return (
                  <button
                    key={radius}
                    type="button"
                    onClick={() => setSnapRadiusMm(radius)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/25 text-emerald-200 font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {radius}mm
                  </button>
                );
              })}
            </div>
          </div>

          <span className="text-slate-700">|</span>

          {/* Snap Points visibility */}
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
            <div className="hidden 2xl:flex items-center gap-2 text-[10px] text-slate-500 shrink-0">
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

          {/* Rotation step */}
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
          <span className="hidden xl:inline text-slate-400">
            V: Đổi XZ/Y · R/Shift+R: Roll · Tab: Góc trống
          </span>
          <span className="hidden xl:inline text-slate-700">|</span>
          <span className="text-slate-300 font-medium">Parts: {parts.length}</span>
          <span className="text-slate-300 font-medium">Joints: {joints.length}</span>
        </div>
      </footer>
    </>
  );
}
