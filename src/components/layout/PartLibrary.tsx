import { useMemo, useState } from 'react';
import type { PartCategory, PartDefinition } from '../../core/schema/types';
import { activeCatalog, useAssemblyStore } from '../../store';

type KitFilter = 'ALL' | 'SERK01-CK' | 'SERK01-EK';

interface PartLibraryProps {
  isOpen?: boolean;
  onClose?: () => void;
  onPartAdded?: () => void;
}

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
  stick: 'bg-[#C85A28]',
  connector: 'bg-[#666056]',
  actuator: 'bg-[#B92B27]',
  sensor: 'bg-[#1D5FA7]',
  controller: 'bg-[#1F7A5A]',
};

function formatDim(value: number): string {
  const rounded = Math.abs(value) < 1e-6 ? 0 : Number(value.toFixed(1));
  return String(rounded);
}

function isProvisionalPart(part: PartDefinition): boolean {
  return part.calibrationStatus !== 'measured' || part.measuredDimensions === null;
}

/**
 * PartLibrary: responsive Nordic Matte catalog panel:
 * - Desktop (>= 1024px): fixed left sidebar (`w-68`).
 * - iPad (768px - 1023px): overlay left Drawer (`w-72`).
 * - Phone (< 768px): Bottom Sheet (`max-h-[62dvh]`, rounded top corners).
 */
export function PartLibrary({ isOpen = false, onClose, onPartAdded }: PartLibraryProps) {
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

  const handleAddPart = (partId: string) => {
    addPart(partId);
    onPartAdded?.();
  };

  return (
    <aside
      className={`${
        isOpen ? 'flex' : 'hidden lg:flex'
      } flex-col overflow-hidden bg-[#D6D2C9] shrink-0
        absolute inset-x-0 bottom-0 z-30 max-h-[62dvh] rounded-t-2xl border-t border-[#A39C8E] shadow-2xl
        md:inset-y-0 md:left-0 md:right-auto md:bottom-0 md:w-72 md:max-h-none md:rounded-none md:border-t-0 md:border-r md:border-[#BCB6AA]
        lg:static lg:z-auto lg:w-68 lg:shadow-none`}
    >
      {/* Mobile Bottom Sheet drag handle */}
      <div className="md:hidden flex justify-center pt-2 pb-1 bg-[#E6E2D9] shrink-0">
        <span className="h-1 w-10 rounded-full bg-[#A39C8E]" />
      </div>

      {/* Header */}
      <div className="h-10 px-3 border-b border-[#BCB6AA] bg-[#E6E2D9] flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#1E1C18]">
          Thư viện linh kiện
        </span>
        <div className="flex items-center gap-1.5">
          <span className="rounded-md border border-[#BCB6AA] bg-[#C8C3B8] px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#4A453D]">
            {filteredParts.length}/{activeCatalog.length}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thư viện linh kiện"
              className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-xs font-semibold text-[#4A453D] hover:bg-[#DDD8CE] hover:text-[#1E1C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Kit Filter Segmented Control & Search */}
      <div className="p-2.5 border-b border-[#BCB6AA] space-y-2 shrink-0 bg-[#D6D2C9]">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#C8C3B8] p-0.5">
          {tabs.map((tab) => {
            const active = kitFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                title={tab.title}
                onClick={() => setKitFilter(tab.id)}
                className={`h-8 lg:h-7 rounded-md px-1.5 text-[11px] font-medium transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer flex items-center justify-center gap-1 ${
                  active
                    ? 'bg-[#E6E2D9] text-[#943B14] font-semibold border border-[#A39C8E] shadow-2xs'
                    : 'text-[#4A453D] hover:text-[#1E1C18] border border-transparent'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono ${
                    active ? 'text-[#C85A28]' : 'text-[#666056]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative flex items-center">
          <svg
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#666056]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm tên, id, category..."
            aria-label="Tìm linh kiện trong thư viện"
            className="h-9 lg:h-8 w-full rounded-md border border-[#A39C8E] bg-[#E6E2D9] pl-8 pr-7 text-xs text-[#1E1C18] placeholder:text-[#666056] shadow-2xs outline-none transition-colors focus:border-[#C85A28] focus:ring-2 focus:ring-[#C85A28]/25 select-text"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-1 inline-flex h-7 w-7 items-center justify-center rounded text-xs text-[#4A453D] transition-colors hover:bg-[#C8C3B8] hover:text-[#1E1C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Part List */}
      <div className="flex-1 min-h-0 p-2.5 space-y-4 overflow-y-auto cad-scroll">
        {groupedCatalog.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#A39C8E] bg-[#E6E2D9] p-4 text-center text-xs text-[#4A453D]">
            Không tìm thấy linh kiện phù hợp.
          </div>
        ) : (
          groupedCatalog.map(({ category, parts }) => (
            <section key={category} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${CATEGORY_ACCENT[category]}`} />
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    {CATEGORY_LABELS[category]}
                  </h2>
                </div>
                <span className="text-[10px] font-mono text-[#666056]">{parts.length}</span>
              </div>

              <div className="space-y-1.5">
                {parts.map((part) => {
                  const provisional = isProvisionalPart(part);
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => handleAddPart(part.id)}
                      className="group w-full text-left rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-2.5 shadow-2xs transition-all hover:border-[#C85A28] hover:bg-[#DDD8CE] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1E1C18] truncate">
                          {part.name}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-[#D4A58C] bg-[#EFE0D6] px-2.5 py-1 lg:px-2 lg:py-0.5 text-[10px] font-semibold text-[#943B14] transition-colors group-hover:border-[#C85A28] group-hover:bg-[#C85A28] group-hover:text-[#F5F2EC] shrink-0">
                          + Thêm
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-1.5 text-[10px]">
                        <span className="font-mono text-[#4A453D] truncate">
                          {formatDim(part.dimensions.x)} × {formatDim(part.dimensions.y)} ×{' '}
                          {formatDim(part.dimensions.z)} mm
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {provisional && (
                            <span
                              title="Kích thước dựng tạm — chưa đo thước kẹp"
                              className="rounded border border-[#CCA96A] bg-[#EFE2C4] px-1 py-px text-[9px] font-mono font-medium text-[#7F490E]"
                            >
                              ~mm
                            </span>
                          )}
                          <span className="text-[#666056]">{part.snapPoints.length} snaps</span>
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
      <div className="shrink-0 border-t border-[#BCB6AA] bg-[#E6E2D9] px-3 py-2 text-[10px] leading-snug text-[#666056]">
        Chưa kích hoạt: SERK01-SK (Cảm biến) · Dây mềm &amp; dây thun ở Sprint sau.
      </div>
    </aside>
  );
}
