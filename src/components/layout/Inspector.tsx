/**
 * Inspector placeholder: right sidebar for selected part properties and transforms.
 */
export function Inspector() {
  return (
    <aside className="w-72 shrink-0 border-l border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
      <div className="h-10 px-3 border-b border-slate-800 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Inspector
        </span>
        <span className="text-[11px] text-slate-500">Right Sidebar</span>
      </div>

      <div className="flex-1 p-3 space-y-3 overflow-hidden">
        <div className="rounded-md border border-dashed border-slate-700/80 bg-slate-950/50 p-3 text-xs text-slate-400">
          No part selected. Select an object in Viewport3D to inspect properties.
        </div>

        <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Transform
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[11px] text-slate-500">
            <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1">X: —</div>
            <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1">Y: —</div>
            <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1">Z: —</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
