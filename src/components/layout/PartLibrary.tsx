/**
 * PartLibrary placeholder: left sidebar for Stick'Em connectors, rods, and kits.
 */
export function PartLibrary() {
  const placeholderCategories = [
    { name: 'Connectors', hint: 'Hubs, angles, joints' },
    { name: 'Rods & Sticks', hint: 'Standard lengths' },
    { name: 'Special Parts', hint: 'Wheels, panels, mounts' },
  ];

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
      <div className="h-10 px-3 border-b border-slate-800 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          PartLibrary
        </span>
        <span className="text-[11px] text-slate-500">Left Sidebar</span>
      </div>

      <div className="flex-1 p-3 space-y-2.5 overflow-hidden">
        <div className="rounded-md border border-dashed border-slate-700/80 bg-slate-950/50 p-2.5 text-xs text-slate-400">
          Part catalog &amp; search placeholder
        </div>

        <div className="space-y-2">
          {placeholderCategories.map((category) => (
            <div
              key={category.name}
              className="rounded-md border border-slate-800 bg-slate-900/80 p-2.5"
            >
              <div className="text-xs font-medium text-slate-200">{category.name}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{category.hint}</div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
