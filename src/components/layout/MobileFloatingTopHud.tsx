import { useRef, useState, type ChangeEvent } from 'react';
import { ANGLE_STEP_OPTIONS, SNAP_RADIUS_OPTIONS, useAssemblyStore } from '../../store';
import type { MobilePanel } from './AppShell';

const DEFAULT_EXPORT_FILENAME = 'stickem-assembly.json';

interface MobileFloatingTopHudProps {
  activePanel: MobilePanel;
  onToggleLibrary: () => void;
}

/**
 * Minimalist touch-first floating top pills shown ONLY on < 1024px (Phone & iPad):
 * - Top-left: "+ Linh kiện" accent pill to open/close PartLibrary.
 * - Top-right: single compact pill with Undo | Redo | Menu (•••) popover.
 */
export function MobileFloatingTopHud({
  activePanel,
  onToggleLibrary,
}: MobileFloatingTopHudProps) {
  const {
    parts,
    joints,
    showSnapPoints,
    snapEnabled,
    snapRadiusMm,
    angleStepDeg,
    canUndo,
    canRedo,
    undo,
    redo,
    toggleSnapEnabled,
    toggleSnapPoints,
    setSnapRadiusMm,
    setAngleStepDeg,
    exportAssemblyJson,
    importAssemblyJson,
  } = useAssemblyStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isLibraryOpen = activePanel === 'library';

  const handleSaveJson = () => {
    setMenuOpen(false);
    const jsonText = exportAssemblyJson();
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = DEFAULT_EXPORT_FILENAME;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleOpenJsonClick = () => {
    setMenuOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const result = importAssemblyJson(text);
      if (result.ok) {
        setImportErrors([]);
      } else {
        setImportErrors(result.errors);
      }
    } catch (error) {
      setImportErrors([`Không thể đọc tệp JSON: ${String(error)}`]);
    }
  };

  return (
    <>
      {/* Top Floating Bar (< 1024px) */}
      <div
        className="lg:hidden pointer-events-none fixed inset-x-3 z-20 flex items-center justify-between gap-2"
        style={{ top: 'calc(env(safe-area-inset-top) + 12px)' }}
      >
        {/* Top-left: + Linh kiện */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            onToggleLibrary();
          }}
          aria-expanded={isLibraryOpen}
          className={`pointer-events-auto inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border text-xs font-semibold shadow-md transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer ${
            isLibraryOpen
              ? 'border-[#943B14] bg-[#AE4B1E] text-[#F5F2EC]'
              : 'border-[#AE4B1E] bg-[#C85A28] text-[#F5F2EC] hover:bg-[#AE4B1E]'
          }`}
        >
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
          <span>Linh kiện</span>
        </button>

        {/* Top-right: Undo | Redo | Menu (•••) */}
        <div className="pointer-events-auto inline-flex items-center rounded-full border border-[#A39C8E] bg-[#E6E2D9]/92 p-0.5 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            aria-label="Hoàn tác"
            title="Hoàn tác"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#1E1C18] transition-all hover:bg-[#DDD8CE] active:scale-[0.95] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
          </button>

          <span className="h-5 w-px bg-[#BCB6AA]" />

          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            aria-label="Làm lại"
            title="Làm lại"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#1E1C18] transition-all hover:bg-[#DDD8CE] active:scale-[0.95] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 14 5-5-5-5" />
              <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
            </svg>
          </button>

          <span className="h-5 w-px bg-[#BCB6AA]" />

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Mở menu tùy chọn"
            title="Tùy chọn"
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-[0.95] cursor-pointer ${
              menuOpen
                ? 'bg-[#C85A28] text-[#F5F2EC]'
                : 'text-[#1E1C18] hover:bg-[#DDD8CE]'
            }`}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </button>
        </div>
      </div>

      {/* Menu Popover (•••) */}
      {menuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-30"
          />
          <div
            role="menu"
            className="lg:hidden fixed right-3 z-40 w-72 rounded-2xl border border-[#A39C8E] bg-[#E6E2D9]/96 p-3 shadow-2xl backdrop-blur-md space-y-3 text-xs text-[#1E1C18]"
            style={{ top: 'calc(env(safe-area-inset-top) + 64px)' }}
          >
            {/* Group 1: File + Stats */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#666056]">
                  Tệp lắp ráp
                </span>
                <span className="font-mono text-[10px] text-[#4A453D]">
                  {parts.length} Parts · {joints.length} Joints
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveJson}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#C85A28] bg-[#C85A28] px-2.5 text-xs font-semibold text-[#F5F2EC] active:scale-[0.98] cursor-pointer"
                >
                  <span>Lưu JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenJsonClick}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#A39C8E] bg-[#D6D2C9] px-2.5 text-xs font-semibold text-[#1E1C18] active:scale-[0.98] cursor-pointer"
                >
                  <span>Mở JSON</span>
                </button>
              </div>
            </div>

            <div className="h-px bg-[#BCB6AA]" />

            {/* Group 2: Assembly Settings */}
            <div className="space-y-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#666056] px-0.5">
                Lắp ráp
              </div>

              {/* Snap toggle */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1E1C18]">Bắt dính (Snap)</span>
                <button
                  type="button"
                  onClick={toggleSnapEnabled}
                  className={`inline-flex h-8 min-w-[64px] items-center justify-center rounded-full border px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                    snapEnabled
                      ? 'border-[#1F7A5A] bg-[#1F7A5A] text-[#F5F2EC]'
                      : 'border-[#A39C8E] bg-[#D6D2C9] text-[#4A453D]'
                  }`}
                >
                  {snapEnabled ? 'BẬT' : 'TẮT'}
                </button>
              </div>

              {/* Snap points visibility */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1E1C18]">Điểm Snap</span>
                <button
                  type="button"
                  onClick={toggleSnapPoints}
                  className={`inline-flex h-8 min-w-[64px] items-center justify-center rounded-full border px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                    showSnapPoints
                      ? 'border-[#1D5FA7] bg-[#1D5FA7] text-[#F5F2EC]'
                      : 'border-[#A39C8E] bg-[#D6D2C9] text-[#4A453D]'
                  }`}
                >
                  {showSnapPoints ? 'HIỆN' : 'ẨN'}
                </button>
              </div>

              {/* Snap radius */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1E1C18]">Tầm hút</span>
                <div className="inline-flex rounded-lg bg-[#C8C3B8] p-0.5">
                  {SNAP_RADIUS_OPTIONS.map((radius) => {
                    const active = snapRadiusMm === radius;
                    return (
                      <button
                        key={radius}
                        type="button"
                        onClick={() => setSnapRadiusMm(radius)}
                        className={`h-8 px-2.5 rounded-md text-[11px] font-mono transition-all cursor-pointer ${
                          active
                            ? 'bg-[#E6E2D9] text-[#15573F] font-semibold border border-[#A39C8E]'
                            : 'text-[#4A453D] border border-transparent'
                        }`}
                      >
                        {radius}mm
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rotation step */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1E1C18]">Bước xoay</span>
                <div className="inline-flex rounded-lg bg-[#C8C3B8] p-0.5">
                  {ANGLE_STEP_OPTIONS.map((step) => {
                    const active = angleStepDeg === step;
                    return (
                      <button
                        key={step}
                        type="button"
                        onClick={() => setAngleStepDeg(step)}
                        className={`h-8 px-2 rounded-md text-[11px] font-mono transition-all cursor-pointer ${
                          active
                            ? 'bg-[#E6E2D9] text-[#943B14] font-semibold border border-[#A39C8E]'
                            : 'text-[#4A453D] border border-transparent'
                        }`}
                      >
                        {step}°
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleFileChange}
      />

      {importErrors.length > 0 && (
        <div
          role="alert"
          className="lg:hidden fixed inset-x-3 z-50 rounded-xl border border-[#D29894] bg-[#E6E2D9] p-3.5 shadow-lg"
          style={{ top: 'calc(env(safe-area-inset-top) + 64px)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9E221F]">
                <span className="h-2 w-2 rounded-full bg-[#B92B27] shrink-0" />
                Không thể nạp tệp JSON (giữ nguyên mô hình hiện tại)
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4A453D]">
                {importErrors.map((err, idx) => (
                  <li key={`${idx}-${err}`} className="break-words">
                    {err}
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setImportErrors([])}
              aria-label="Đóng thông báo lỗi"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-xs text-[#4A453D] hover:bg-[#EED6D4] hover:text-[#9E221F] cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
