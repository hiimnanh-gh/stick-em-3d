import { useMemo } from 'react';
import { sampleCatalog } from '../../core/schema/sampleCatalog';
import type { PartCategory, PartDefinition } from '../../core/schema/types';
import { useAssemblyStore } from '../../store';

const CATEGORY_ORDER: readonly PartCategory[] = [
  'stick',
  'connector',
  'actuator',
  'sensor',
  'controller',
];

const CATEGORY_LABELS: Record<PartCategory, string> = {
  stick: 'Sticks',
  connector: 'Connectors',
  actuator: 'Actuators',
  sensor: 'Sensors',
  controller: 'Controllers',
};

const CATEGORY_ACCENT: Record<PartCategory, string> = {
  stick: 'bg-amber-400',
  connector: 'bg-orange-500',
  actuator: 'bg-blue-500',
  sensor: 'bg-sky-400',
  controller: 'bg-emerald-500',
};

/**
 * PartLibrary: left sidebar listing catalog parts grouped by category.
 * Clicking a part spawns an instance into Viewport3D.
 */
export function PartLibrary() {
  const { addPart } = useAssemblyStore();

  const groupedCatalog = useMemo(() => {
    const groups = new Map<PartCategory, PartDefinition[]>();
    for (const part of sampleCatalog) {
      const list = groups.get(part.category) ?? [];
      list.push(part);
      groups.set(part.category, list);
    }
    return CATEGORY_ORDER.map((category) => ({
      category,
      parts: groups.get(category) ?? [],
    })).filter((group) => group.parts.length > 0);
  }, []);

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
      <div className="h-10 px-3 border-b border-slate-800 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          PartLibrary
        </span>
        <span className="text-[11px] text-slate-500">{sampleCatalog.length} parts</span>
      </div>

      <div className="flex-1 p-3 space-y-4 overflow-y-auto">
        {groupedCatalog.map(({ category, parts }) => (
          <section key={category} className="space-y-1.5">
            <div className="flex items-center gap-2 px-1">
              <span className={`h-2 w-2 rounded-full ${CATEGORY_ACCENT[category]}`} />
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {CATEGORY_LABELS[category]}
              </h2>
            </div>

            <div className="space-y-1.5">
              {parts.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => addPart(part.id)}
                  className="w-full text-left rounded-md border border-slate-800 bg-slate-900/80 px-2.5 py-2 transition-colors hover:border-indigo-500/60 hover:bg-slate-800/80 active:bg-slate-800 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-100 truncate">
                      {part.name}
                    </span>
                    <span className="text-[10px] font-medium text-indigo-300 shrink-0">+ Add</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {part.dimensions.x} × {part.dimensions.y} × {part.dimensions.z} mm
                    </span>
                    <span>{part.snapPoints.length} snaps</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
