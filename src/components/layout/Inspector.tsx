import { useMemo, useRef, useState } from 'react';
import type { SnapPoint } from '../../core/schema/types';
import {
  degToRad,
  getPartDefinition,
  normalizeAngleRad,
  radToDeg,
  useAssemblyStore,
  type Axis,
} from '../../store';

const SOCKET_BADGE_STYLES: Record<SnapPoint['socketType'], string> = {
  male: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  female: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  universal: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
};

const AXES: readonly { key: Axis; label: string; colorClass: string }[] = [
  { key: 'x', label: 'X', colorClass: 'text-rose-400' },
  { key: 'y', label: 'Y', colorClass: 'text-emerald-400' },
  { key: 'z', label: 'Z', colorClass: 'text-sky-400' },
];

function formatNumber(value: number): string {
  const rounded = Math.abs(value) < 1e-6 ? 0 : value;
  return rounded.toFixed(1);
}

interface NumericAxisInputProps {
  axisLabel: string;
  axisColorClass: string;
  value: number;
  suffix?: string;
  ariaLabel: string;
  onCommit: (nextValue: number) => void;
}

function NumericAxisInput({
  axisLabel,
  axisColorClass,
  value,
  suffix,
  ariaLabel,
  onCommit,
}: NumericAxisInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const cancelOnBlurRef = useRef(false);

  const displayValue = isFocused ? draft : formatNumber(value);

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    cancelOnBlurRef.current = false;
    setDraft(formatNumber(value));
    setIsFocused(true);
    event.currentTarget.select();
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (cancelOnBlurRef.current) {
      cancelOnBlurRef.current = false;
      return;
    }
    const parsed = Number.parseFloat(draft.trim());
    if (Number.isFinite(parsed) && Math.abs(parsed - value) > 1e-4) {
      onCommit(parsed);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      cancelOnBlurRef.current = true;
      setIsFocused(false);
      event.currentTarget.blur();
    }
  };

  return (
    <label className="flex items-center gap-1 rounded bg-slate-950/70 border border-slate-800 px-1.5 py-1 focus-within:border-indigo-500/70">
      <span className={`text-[11px] font-mono font-semibold ${axisColorClass}`}>{axisLabel}</span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={displayValue}
        onFocus={handleFocus}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full min-w-0 bg-transparent text-[11px] font-mono text-slate-200 text-right outline-none select-text"
      />
      {suffix && <span className="text-[10px] font-mono text-slate-500">{suffix}</span>}
    </label>
  );
}

/**
 * Inspector: right sidebar displaying selected part metadata, editable transform controls,
 * connected joints, snap points, and delete action.
 */
export function Inspector() {
  const {
    parts,
    joints,
    selectedPart,
    angleStepDeg,
    removePart,
    commitPartTransform,
    rotatePartByStep,
    detachPartJoints,
  } = useAssemblyStore();
  const definition = selectedPart ? getPartDefinition(selectedPart.partId) : undefined;

  const connectedJoints = useMemo(() => {
    if (!selectedPart) {
      return [];
    }
    const partById = new Map(parts.map((p) => [p.instanceId, p]));
    return joints
      .filter(
        (joint) =>
          joint.fromInstanceId === selectedPart.instanceId ||
          joint.toInstanceId === selectedPart.instanceId
      )
      .map((joint) => {
        const isFrom = joint.fromInstanceId === selectedPart.instanceId;
        const localSnapId = isFrom ? joint.fromSnapId : joint.toSnapId;
        const peerInstanceId = isFrom ? joint.toInstanceId : joint.fromInstanceId;
        const peerSnapId = isFrom ? joint.toSnapId : joint.fromSnapId;
        const peerPart = partById.get(peerInstanceId);
        const peerDef = peerPart ? getPartDefinition(peerPart.partId) : undefined;
        return {
          id: joint.id,
          localSnapId,
          peerInstanceId,
          peerPartId: peerPart?.partId ?? peerInstanceId,
          peerName: peerDef?.name ?? peerPart?.partId ?? peerInstanceId,
          peerSnapId,
        };
      });
  }, [joints, parts, selectedPart]);

  const handlePositionAxisCommit = (axis: Axis, nextMm: number) => {
    if (!selectedPart) return;
    commitPartTransform(
      selectedPart.instanceId,
      { ...selectedPart.position, [axis]: nextMm },
      selectedPart.rotation
    );
  };

  const handleRotationAxisCommit = (axis: Axis, nextDeg: number) => {
    if (!selectedPart) return;
    commitPartTransform(selectedPart.instanceId, selectedPart.position, {
      ...selectedPart.rotation,
      [axis]: normalizeAngleRad(degToRad(nextDeg)),
    });
  };

  const handleResetRotation = () => {
    if (!selectedPart) return;
    commitPartTransform(selectedPart.instanceId, selectedPart.position, {
      x: 0,
      y: 0,
      z: 0,
    });
  };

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
              <div className="grid grid-cols-3 gap-1.5">
                {AXES.map(({ key, label, colorClass }) => (
                  <NumericAxisInput
                    key={key}
                    axisLabel={label}
                    axisColorClass={colorClass}
                    value={selectedPart.position[key]}
                    ariaLabel={`Position ${label} (mm)`}
                    onCommit={(nextVal) => handlePositionAxisCommit(key, nextVal)}
                  />
                ))}
              </div>
            </div>

            {/* Rotation (deg) */}
            <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Rotation (XYZ)
                </span>
                <button
                  type="button"
                  onClick={handleResetRotation}
                  className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 hover:border-indigo-500/60 hover:text-indigo-200 transition-colors cursor-pointer"
                >
                  Reset xoay (0°)
                </button>
              </div>

              <div className="space-y-1.5">
                {AXES.map(({ key, label, colorClass }) => (
                  <div key={key} className="grid grid-cols-[1fr_auto_auto] gap-1.5 items-center">
                    <NumericAxisInput
                      axisLabel={label}
                      axisColorClass={colorClass}
                      value={radToDeg(selectedPart.rotation[key])}
                      suffix="°"
                      ariaLabel={`Rotation ${label} (deg)`}
                      onCommit={(nextDeg) => handleRotationAxisCommit(key, nextDeg)}
                    />
                    <button
                      type="button"
                      onClick={() => rotatePartByStep(selectedPart.instanceId, key, -1)}
                      title={`Xoay ${label} -${angleStepDeg}°`}
                      className="rounded border border-slate-700/90 bg-slate-800/80 px-1.5 py-1 text-[10px] font-mono text-slate-300 hover:border-indigo-500/60 hover:bg-slate-800 hover:text-indigo-200 transition-colors cursor-pointer"
                    >
                      -{angleStepDeg}°
                    </button>
                    <button
                      type="button"
                      onClick={() => rotatePartByStep(selectedPart.instanceId, key, 1)}
                      title={`Xoay ${label} +${angleStepDeg}°`}
                      className="rounded border border-slate-700/90 bg-slate-800/80 px-1.5 py-1 text-[10px] font-mono text-slate-300 hover:border-indigo-500/60 hover:bg-slate-800 hover:text-indigo-200 transition-colors cursor-pointer"
                    >
                      +{angleStepDeg}°
                    </button>
                  </div>
                ))}
              </div>

              <div className="text-[10px] text-slate-500 pt-0.5">
                Phím tắt: <span className="font-mono text-slate-400">Q / E</span> xoay Y ·{' '}
                <span className="font-mono text-slate-400">Del</span> xóa ·{' '}
                <span className="font-mono text-slate-400">Esc</span> bỏ chọn
              </div>
            </div>

            {/* Connected Joints */}
            <div className="rounded-md border border-slate-800 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Joints
                </span>
                <span className="text-[10px] text-slate-500">{connectedJoints.length}</span>
              </div>

              {connectedJoints.length === 0 ? (
                <div className="text-[11px] text-slate-500">Chưa gắn khớp nối nào.</div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    {connectedJoints.map((joint) => (
                      <div
                        key={joint.id}
                        className="rounded border border-emerald-500/25 bg-slate-950/60 px-2 py-1.5 space-y-0.5"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
                          <span className="truncate">{joint.localSnapId}</span>
                          <span className="text-slate-500">↔</span>
                          <span className="truncate text-slate-200">{joint.peerSnapId}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {joint.peerName}{' '}
                          <span className="font-mono text-slate-500">({joint.peerInstanceId})</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => detachPartJoints(selectedPart.instanceId)}
                    className="w-full rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25 hover:border-amber-400/60 cursor-pointer"
                  >
                    Tháo hết khớp
                  </button>
                </>
              )}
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
