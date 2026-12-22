import { ANGLE_STEP_OPTIONS, SNAP_RADIUS_OPTIONS, useAssemblyStore } from '../../store';

/**
 * BottomDock: responsive Nordic Matte status & control bar.
 * Prioritizes touch controls on the left and scrolls horizontally on narrow screens.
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
          className="fixed bottom-16 lg:bottom-13 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-24px)] flex items-center gap-2.5 rounded-lg border border-[#CCA96A] bg-[#EFE2C4] px-3.5 py-2 text-xs font-medium text-[#7F490E] shadow-md"
        >
          <span className="h-2 w-2 rounded-full bg-[#C85A28] shrink-0" />
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Đóng thông báo"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-[#7F490E] transition-colors hover:bg-[#CCA96A]/45 hover:text-[#1E1C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7F490E] cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      <footer className="safe-bottom shrink-0 border-t border-[#BCB6AA] bg-[#E6E2D9] z-10">
        <div className="h-12 lg:h-11 px-2.5 sm:px-3 flex items-center justify-between gap-2.5 overflow-x-auto no-scrollbar whitespace-nowrap text-xs text-[#4A453D]">
          {/* Touch-first prioritized controls on the left */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 1. Drag Axis Mode: XZ | Y */}
            <div
              className="flex items-center gap-1.5 shrink-0"
              title="Chuyển trục kéo XZ / Y (Phím V hoặc giữ Shift khi kéo)"
            >
              <span className="text-[11px] font-medium text-[#4A453D]">Kéo:</span>
              <div className="inline-flex rounded-md bg-[#C8C3B8] p-0.5">
                <button
                  type="button"
                  onClick={() => setDragAxisMode('xz')}
                  title="Kéo ngang mặt phẳng XZ (Phím V để đảo · giữ Shift để nâng/hạ Y)"
                  className={`h-8 lg:h-7 px-2.5 lg:px-2 rounded text-[11px] font-mono transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer ${
                    dragAxisMode === 'xz'
                      ? 'bg-[#E6E2D9] text-[#943B14] font-semibold border border-[#A39C8E] shadow-2xs'
                      : 'text-[#4A453D] hover:text-[#1E1C18] border border-transparent'
                  }`}
                >
                  XZ
                </button>
                <button
                  type="button"
                  onClick={() => setDragAxisMode('y')}
                  title="Kéo dọc trục Y (Phím V để đảo · giữ Shift để kéo XZ)"
                  className={`h-8 lg:h-7 px-2.5 lg:px-2 rounded text-[11px] font-mono transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A5A] cursor-pointer ${
                    dragAxisMode === 'y'
                      ? 'bg-[#1F7A5A] text-[#F5F2EC] font-semibold border border-[#1F7A5A] shadow-2xs'
                      : 'text-[#4A453D] hover:text-[#1E1C18] border border-transparent'
                  }`}
                >
                  Y
                </button>
              </div>
            </div>

            <span className="h-5 w-px bg-[#BCB6AA] shrink-0" />

            {/* 2. Snap ON/OFF */}
            <button
              type="button"
              onClick={toggleSnapEnabled}
              className={`inline-flex items-center gap-1.5 h-9 lg:h-8 px-2.5 rounded-md text-[11px] font-semibold border transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A5A] cursor-pointer shrink-0 ${
                snapEnabled
                  ? 'bg-[#1F7A5A] text-[#F5F2EC] border-[#1F7A5A] hover:bg-[#186349] shadow-2xs'
                  : 'bg-[#E6E2D9] text-[#4A453D] border-[#A39C8E] hover:bg-[#DDD8CE] hover:border-[#8C8579] hover:text-[#1E1C18] shadow-2xs'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  snapEnabled ? 'bg-[#9DC7B3]' : 'bg-[#666056]'
                }`}
              />
              Snap: {snapEnabled ? 'ON' : 'OFF'}
            </button>

            {/* 3. Snap Range: Tầm hút 15mm | 25mm */}
            <div
              className={`flex items-center gap-1.5 shrink-0 transition-opacity ${
                snapEnabled ? 'opacity-100' : 'opacity-50'
              }`}
              title="Bán kính bắt dính nam châm Snap (mm)"
            >
              <span className="text-[11px] font-medium text-[#4A453D]">Tầm hút:</span>
              <div className="inline-flex rounded-md bg-[#C8C3B8] p-0.5">
                {SNAP_RADIUS_OPTIONS.map((radius) => {
                  const active = snapRadiusMm === radius;
                  return (
                    <button
                      key={radius}
                      type="button"
                      onClick={() => setSnapRadiusMm(radius)}
                      className={`h-8 lg:h-7 px-2 rounded text-[11px] font-mono transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A5A] cursor-pointer ${
                        active
                          ? 'bg-[#E6E2D9] text-[#15573F] font-semibold border border-[#A39C8E] shadow-2xs'
                          : 'text-[#4A453D] hover:text-[#1E1C18] border border-transparent'
                      }`}
                    >
                      {radius}mm
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="h-5 w-px bg-[#BCB6AA] shrink-0" />

            {/* 4. Rotation Step: 15° | 45° | 90° */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-medium text-[#4A453D]">Bước xoay:</span>
              <div className="inline-flex rounded-md bg-[#C8C3B8] p-0.5">
                {ANGLE_STEP_OPTIONS.map((step) => {
                  const active = angleStepDeg === step;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setAngleStepDeg(step)}
                      className={`h-8 lg:h-7 px-2 rounded text-[11px] font-mono transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer ${
                        active
                          ? 'bg-[#E6E2D9] text-[#943B14] font-semibold border border-[#A39C8E] shadow-2xs'
                          : 'text-[#4A453D] hover:text-[#1E1C18] border border-transparent'
                      }`}
                    >
                      {step}°
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="h-5 w-px bg-[#BCB6AA] shrink-0" />

            {/* 5. Snap Points visibility */}
            <button
              type="button"
              onClick={toggleSnapPoints}
              className={`inline-flex items-center gap-1.5 h-9 lg:h-8 px-2.5 rounded-md text-[11px] font-semibold border transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FA7] cursor-pointer shrink-0 ${
                showSnapPoints
                  ? 'bg-[#1D5FA7] text-[#F5F2EC] border-[#1D5FA7] hover:bg-[#174E8A] shadow-2xs'
                  : 'bg-[#E6E2D9] text-[#4A453D] border-[#A39C8E] hover:bg-[#DDD8CE] hover:border-[#8C8579] hover:text-[#1E1C18] shadow-2xs'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  showSnapPoints ? 'bg-[#A0BEDD]' : 'bg-[#666056]'
                }`}
              />
              Snap Points: {showSnapPoints ? 'ON' : 'OFF'}
            </button>

            {showSnapPoints && (
              <div className="hidden 2xl:flex items-center gap-2 text-[10px] font-medium text-[#4A453D] shrink-0">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#C46A1A]" />
                  male
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#1D5FA7]" />
                  female
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#7E3AF2]" />
                  universal
                </span>
              </div>
            )}
          </div>

          {/* Right: Desktop keyboard hint + Parts/Joints counters */}
          <div className="flex items-center gap-2 text-[11px] text-[#666056] shrink-0">
            <span className="hidden xl:inline text-[#4A453D]">
              V: Đổi XZ/Y · R/Shift+R: Roll · Tab: Góc trống
            </span>
            <span className="hidden xl:inline h-4 w-px bg-[#BCB6AA]" />
            <span className="rounded-md border border-[#BCB6AA] bg-[#C8C3B8] px-2 py-0.5 font-medium text-[#1E1C18]">
              Parts: <span className="font-mono font-semibold">{parts.length}</span>
            </span>
            <span className="rounded-md border border-[#BCB6AA] bg-[#C8C3B8] px-2 py-0.5 font-medium text-[#1E1C18]">
              Joints: <span className="font-mono font-semibold">{joints.length}</span>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
