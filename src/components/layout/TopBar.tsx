/**
 * TopBar placeholder: application header, project title, and global action controls.
 */
export function TopBar() {
  return (
    <header className="h-12 shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-7 w-7 rounded-md bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-xs font-bold text-indigo-300">
          S3D
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold tracking-tight text-slate-100">
            Stick&apos;Em 3D
          </span>
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            TopBar
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span className="px-2.5 py-1 rounded bg-slate-800/80 border border-slate-700/80">
          Scene: Untitled Assembly
        </span>
        <span className="px-2.5 py-1 rounded bg-slate-800/40 border border-slate-800 text-slate-500">
          Mode: Assemble
        </span>
      </div>
    </header>
  );
}
