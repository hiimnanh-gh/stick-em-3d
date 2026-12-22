import { useMemo, useState } from 'react';
import type { PartCategory, PartDefinition } from '../../core/schema/types';
import { activeCatalog, useAssemblyStore } from '../../store';

type KitFilter = 'ALL' | 'SERK01-CK' | 'SERK01-EK';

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

function formatDim(value: number): string {
  const rounded = Math.abs(value) < 1e-6 ? 0 : Number(value.toFixed(1));
  return String(rounded);
}

function isProvisionalPart(part: PartDefinition): boolean {
  return part.calibrationStatus !== 'measured' || part.measuredDimensions === null;
}

/**
 * PartLibrary: left sidebar listing SERK01 catalog parts with kit filter tabs,
 * live search, category grouping, and provisional calibration badges.
 */
export function PartLibrary() {
  const { addPart } = useAssemblyStore();
  const [kitFilter, setKitFilter] = useState<KitFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const kitCounts = useMemo(() => {
    let ck = 0;
    let ek = 0;
    for (const part of activeCatalog) {
      if (part.kit === 'SERK01-CK') ck += 1;
      else if (part.kit === 'SERK01-EK') ek += 1;
    }
    return { all: activeCatalog.length, ck, ek };
  }, []);

  const filteredParts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeCatalog.filter((part) => {
      if (kitFilter !== 'ALL' && part.kit !== kitFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        part.name.toLowerCase().includes(query) ||
        part.id.toLowerCase().includes(query) ||
        part.category.toLowerCase().includes(query)
      );
    });
  }, [kitFilter, searchQuery]);

  const groupedCatalog = useMemo(() => {
    const groups = new Map<PartCategory, PartDefinition[]>();
    for (const part of filteredParts) {
      const list = groups.get(part.category) ?? [];
      list.push(part);
      groups.set(part.category, list);
    }
    return CATEGORY_ORDER.map((category) => ({
      category,
      parts: groups.get(category) ?? [],
    })).filter((group) => group.parts.length > 0);
  }, [filteredParts]);

  const tabs: readonly { id: KitFilter; label: string; count: number; title: string }[] = [
    { id: 'ALL', label: 'Tất cả', count: kitCounts.all, title: 'Tất cả linh kiện SERK01 đang bật' },
    { id: 'SERK01-CK', label: 'CK', count: kitCounts.ck, title: 'SERK01-CK (Connector Kit)' },
    { id: 'SERK01-EK', label: 'EK', count: kitCounts.ek, title: 'SERK01-EK (Electronics Kit)' },
  ];

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-10 px-3 border-b border-slate-800 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          PartLibrary
        </span>
        <span className="text-[11px] text-slate-500">
          {filteredParts.length}/{activeCatalog.length}
        </span>
      </div>

      {/* Kit Filter Tabs & Search */}
      <div className="p-2.5 border-b border-slate-800/90 space-y-2 shrink-0 bg-slate-900/40">
        <div className="grid grid-cols-3 gap-1 rounded-md border border-slate-800 bg-slate-950/70 p-0.5">
          {tabs.map((tab) => {
            const active = kitFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                title={tab.title}
                onClick={() => setKitFilter(tab.id)}
                className={`rounded px-1.5 py-1 text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                  active
                    ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] font-mono opacity-75">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative flex items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm tên, id, category..."
            aria-label="Tìm linh kiện trong PartLibrary"
            className="w-full rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 pr-7 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-indigo-500/70 select-text"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-1.5 rounded px-1 py-0.5 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Part List */}
      <div className="flex-1 min-h-0 p-3 space-y-4 overflow-y-auto">
        {groupedCatalog.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-700/80 bg-slate-950/50 p-3 text-center text-xs text-slate-400">
            Không tìm thấy linh kiện phù hợp.
          </div>
        ) : (
          groupedCatalog.map(({ category, parts }) => (
            <section key={category} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${CATEGORY_ACCENT[category]}`} />
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {CATEGORY_LABELS[category]}
                  </h2>
                </div>
                <span className="text-[10px] font-mono text-slate-600">{parts.length}</span>
              </div>

              <div className="space-y-1.5">
                {parts.map((part) => {
                  const provisional = isProvisionalPart(part);
                  return (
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
                        <span className="text-[10px] font-medium text-indigo-300 shrink-0">
                          + Add
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1.5 text-[11px] text-slate-500">
                        <span className="font-mono text-[10px] truncate">
                          {formatDim(part.dimensions.x)} × {formatDim(part.dimensions.y)} ×{' '}
                          {formatDim(part.dimensions.z)} mm
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {provisional && (
                            <span
                              title="Kích thước dựng tạm — chưa đo thước kẹp"
                              className="rounded border border-amber-500/35 bg-amber-500/10 px-1 py-px text-[9px] font-mono text-amber-300"
                            >
                              ~mm
                            </span>
                          )}
                          <span className="text-[10px]">{part.snapPoints.length} snaps</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Scope Footnote */}
      <div className="shrink-0 border-t border-slate-800/90 bg-slate-950/60 px-3 py-2 text-[10px] leading-snug text-slate-500">
        Chưa kích hoạt: SERK01-SK (Cảm biến) · Dây mềm &amp; dây thun ở Sprint sau.
      </div>
    </aside>
  );
}
