import type { SnapPoint } from '../../core/schema/types';
import { getPartDefinition, useAssemblyStore } from '../../store';

const SOCKET_BADGE_STYLES: Record<SnapPoint['socketType'], string> = {
  male: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  female: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  universal: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
};

function radToDeg(radians: number): string {
  const degrees = (radians * 180) / Math.PI;
  return `${degrees.toFixed(1)}°`;
}

function formatMm(value: number): string {
  return `${value.toFixed(1)}`;
}

/**
 * Inspector: right sidebar displaying selected part metadata, transform, snap points, and delete action.
 */
export function Inspector() {
  const { selectedPart, removePart } = useAssemblyStore();
  const definition = selectedPart ? getPartDefinition(selectedPart.partId) : undefined;

  return (
    <aside className="w-72 shrink-0 border-l border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
      <div className="h-10 px-3 border-b border-slate-800 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Inspector
        </span>
        {definition && (
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            {definition.category}
          </span>
        )}
      </div>

      <div className="flex-1 p-3 space-y-3 overflow-y-auto">
        {!selectedPart || !definition ? (
          <div className="rounded-md border border-dashed border-slate-700/80 bg-slate-950/50 p-3 text-xs text-slate-400">
            Chưa chọn part nào. Click một part trong Viewport3D hoặc thêm từ PartLibrary.
          </div>
        ) : (
          <>
            {/* Identity & Dimensions */}
            <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
              <div>
                <div className="text-sm font-semibold text-slate-100">{definition.name}</div>
                <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                  {selectedPart.instanceId}
                </div>
              </div>

              <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Dimensions</span>
                <span className="font-mono text-slate-200">
                  {definition.dimensions.x} × {definition.dimensions.y} × {definition.dimensions.z}{' '}
                  mm
                </span>
              </div>
            </div>

            {/* Position (mm) */}
            <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Position
                </span>
                <span className="text-[10px] text-slate-500">mm</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1 text-slate-200">
                  <span className="text-rose-400 mr-1">X</span>
                  {formatMm(selectedPart.position.x)}
                </div>
                <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1 text-slate-200">
                  <span className="text-emerald-400 mr-1">Y</span>
                  {formatMm(selectedPart.position.y)}
                </div>
                <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1 text-slate-200">
                  <span className="text-sky-400 mr-1">Z</span>
                  {formatMm(selectedPart.position.z)}
                </div>
              </div>
            </div>

            {/* Rotation (deg) */}
            <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Rotation (XYZ)
                </span>
                <span className="text-[10px] text-slate-500">deg</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1 text-slate-200">
                  <span className="text-rose-400 mr-1">X</span>
                  {radToDeg(selectedPart.rotation.x)}
                </div>
                <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1 text-slate-200">
                  <span className="text-emerald-400 mr-1">Y</span>
                  {radToDeg(selectedPart.rotation.y)}
                </div>
                <div className="rounded bg-slate-950/70 border border-slate-800 px-2 py-1 text-slate-200">
                  <span className="text-sky-400 mr-1">Z</span>
                  {radToDeg(selectedPart.rotation.z)}
                </div>
              </div>
            </div>

            {/* Snap Points */}
            <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Snap Points
                </span>
                <span className="text-[10px] text-slate-500">{definition.snapPoints.length}</span>
              </div>

              <div className="space-y-1.5">
                {definition.snapPoints.map((snap) => (
                  <div
                    key={snap.id}
                    className="rounded border border-slate-800/90 bg-slate-950/60 px-2 py-1.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-200 truncate">
                        {snap.id}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded border capitalize ${SOCKET_BADGE_STYLES[snap.socketType]}`}
                      >
                        {snap.socketType}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 flex items-center justify-between">
                      <span>
                        pos ({snap.localPosition.x}, {snap.localPosition.y}, {snap.localPosition.z})
                      </span>
                      <span>
                        dir ({snap.localDirection.x}, {snap.localDirection.y},{' '}
                        {snap.localDirection.z})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delete Action */}
            <button
              type="button"
              onClick={() => removePart(selectedPart.instanceId)}
              className="w-full rounded-md border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/25 hover:border-rose-400/60 cursor-pointer"
            >
              Xóa part
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
