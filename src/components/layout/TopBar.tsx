import { useRef, useState, type ChangeEvent } from 'react';
import { useAssemblyStore } from '../../store';

const DEFAULT_EXPORT_FILENAME = 'stickem-assembly.json';

/**
 * Desktop application header bar in Nordic Matte style (hidden on < 1024px where
 * MobileFloatingTopHud replaces fixed bars for edge-to-edge 3D viewing).
 */
export function TopBar() {
  const { canUndo, canRedo, undo, redo, exportAssemblyJson, importAssemblyJson } =
    useAssemblyStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const handleSaveJson = () => {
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

  const secondaryBtnClass =
    'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-xs font-medium text-[#1E1C18] shadow-2xs transition-all hover:bg-[#DDD8CE] hover:border-[#8C8579] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-[#E6E2D9] disabled:hover:border-[#A39C8E] disabled:active:scale-100 cursor-pointer';

  return (
    <>
      <header className="hidden lg:flex h-12 shrink-0 border-b border-[#BCB6AA] bg-[#E6E2D9] px-4 items-center justify-between gap-4 shadow-2xs z-10">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-md bg-[#C85A28] flex items-center justify-center text-xs font-bold text-[#F5F2EC] shadow-2xs">
            S3D
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#1E1C18]">
            Stick&apos;Em 3D
          </span>
          <span className="inline-flex items-center rounded border border-[#BCB6AA] bg-[#C8C3B8] px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#4A453D]">
            SERK01 Studio
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Undo / Redo */}
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Hoàn tác (Ctrl+Z)"
              className={secondaryBtnClass}
            >
              <svg
                className="h-3.5 w-3.5 shrink-0 text-[#4A453D]"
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
              <span>Hoàn tác</span>
            </button>

            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Làm lại (Ctrl+Y / Ctrl+Shift+Z)"
              className={secondaryBtnClass}
            >
              <svg
                className="h-3.5 w-3.5 shrink-0 text-[#4A453D]"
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
              <span>Làm lại</span>
            </button>
          </div>

          <span className="h-5 w-px bg-[#BCB6AA] mx-0.5" />

          {/* Open / Save JSON */}
          <button
            type="button"
            onClick={handleOpenJsonClick}
            title="Mở bản lắp ráp từ tệp JSON"
            className={secondaryBtnClass}
          >
            <svg
              className="h-3.5 w-3.5 shrink-0 text-[#4A453D]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 15v4c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" x2="12" y1="3" y2="15" />
            </svg>
            <span>Mở JSON</span>
          </button>

          <button
            type="button"
            onClick={handleSaveJson}
            title="Xuất bản lắp ráp ra tệp JSON"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#C85A28] bg-[#C85A28] text-xs font-medium text-[#F5F2EC] shadow-2xs transition-all hover:bg-[#AE4B1E] hover:border-[#AE4B1E] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] focus-visible:ring-offset-1 focus-visible:ring-offset-[#E6E2D9] cursor-pointer"
          >
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Lưu JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleFileChange}
          />
        </div>
      </header>

      {importErrors.length > 0 && (
        <div
          role="alert"
          className="hidden lg:block fixed top-14 right-4 z-50 max-w-md rounded-lg border border-[#D29894] bg-[#E6E2D9] p-3.5 shadow-lg"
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
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs text-[#4A453D] transition-colors hover:bg-[#EED6D4] hover:text-[#9E221F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B92B27] cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
