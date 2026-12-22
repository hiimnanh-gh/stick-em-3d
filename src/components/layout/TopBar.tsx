import { useRef, useState, type ChangeEvent } from 'react';
import { useAssemblyStore } from '../../store';

const DEFAULT_EXPORT_FILENAME = 'stickem-assembly.json';

/**
 * Application header bar with branding, Undo/Redo controls, and JSON save/load actions.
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

  return (
    <>
      <header className="h-12 shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-7 w-7 rounded-md bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-xs font-bold text-indigo-300">
            S3D
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-100">
            Stick&apos;Em 3D
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {/* Undo / Redo */}
          <div className="inline-flex items-center rounded-md border border-slate-700/90 bg-slate-950/60 p-0.5">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="px-2.5 py-1 rounded text-[11px] font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer"
            >
              Undo
            </button>
            <span className="h-3.5 w-px bg-slate-800" />
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
              className="px-2.5 py-1 rounded text-[11px] font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer"
            >
              Redo
            </button>
          </div>

          <span className="h-4 w-px bg-slate-800" />

          {/* Save / Open JSON */}
          <button
            type="button"
            onClick={handleSaveJson}
            className="px-2.5 py-1 rounded-md border border-slate-700/90 bg-slate-800/80 text-[11px] font-medium text-slate-200 transition-colors hover:border-indigo-500/60 hover:bg-slate-800 hover:text-indigo-200 cursor-pointer"
          >
            Lưu JSON
          </button>

          <button
            type="button"
            onClick={handleOpenJsonClick}
            className="px-2.5 py-1 rounded-md border border-slate-700/90 bg-slate-800/80 text-[11px] font-medium text-slate-200 transition-colors hover:border-indigo-500/60 hover:bg-slate-800 hover:text-indigo-200 cursor-pointer"
          >
            Mở JSON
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
          className="fixed top-14 right-4 z-50 max-w-md rounded-md border border-rose-500/50 bg-slate-900/95 p-3 shadow-xl backdrop-blur-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-rose-300">
                Không thể nạp tệp JSON (giữ nguyên mô hình hiện tại)
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-300">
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
              className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
