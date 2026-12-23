import { useMemo, useRef, useState } from 'react';
import type { KitId, SnapPoint } from '../../core/schema/types';
import {
  degToRad,
  getPartDefinition,
  normalizeAngleRad,
  radToDeg,
  useAssemblyStore,
  type Axis,
} from '../../store';

interface InspectorProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const SOCKET_BADGE_STYLES: Record<SnapPoint['socketType'], string> = {
  male: 'bg-[#EFE2C4] text-[#7F490E] border-[#CCA96A]',
  female: 'bg-[#D7E4F1] text-[#154A82] border-[#A0BEDD]',
  universal: 'bg-[#E6DCF0] text-[#5B21B6] border-[#C4ADD9]',
};

const KIT_BADGE_STYLES: Record<KitId, string> = {
  'SERK01-CK': 'bg-[#D7E4F1] text-[#154A82] border-[#A0BEDD]',
  'SERK01-EK': 'bg-[#EFE0D6] text-[#943B14] border-[#D4A58C]',
  'SERK01-SK': 'bg-[#D8EAE1] text-[#15573F] border-[#9DC7B3]',
  LEGACY: 'bg-[#C8C3B8] text-[#4A453D] border-[#A39C8E]',
};

const AXES: readonly { key: Axis; label: string; colorClass: string }[] = [
  { key: 'x', label: 'X', colorClass: 'text-[#9E221F]' },
  { key: 'y', label: 'Y', colorClass: 'text-[#1F7A5A]' },
  { key: 'z', label: 'Z', colorClass: 'text-[#1D5FA7]' },
];

function formatNumber(value: number): string {
  const rounded = Math.abs(value) < 1e-6 ? 0 : value;
  return rounded.toFixed(1);
}

function formatCompact(value: number): string {
  const rounded = Math.abs(value) < 1e-6 ? 0 : Number(value.toFixed(1));
  return String(rounded);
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
    <label className="flex h-9 lg:h-8 items-center gap-1 rounded-md border border-[#A39C8E] bg-[#E6E2D9] px-2 shadow-2xs transition-colors focus-within:border-[#C85A28] focus-within:ring-2 focus-within:ring-[#C85A28]/25">
      <span className={`text-[11px] font-mono font-bold ${axisColorClass}`}>{axisLabel}</span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={displayValue}
        onFocus={handleFocus}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full min-w-0 bg-transparent text-[11px] font-mono font-medium text-[#1E1C18] text-right outline-none select-text"
      />
      {suffix && <span className="text-[10px] font-mono text-[#666056]">{suffix}</span>}
    </label>
  );
}

/**
 * Inspector: responsive Nordic Matte properties panel:
 * - Desktop (>= 1024px): fixed right sidebar (`w-76`) with all controls immediately visible.
 * - iPad (768px - 1023px): floating rounded right Drawer (`w-72`, 12px inset).
 * - Phone (< 768px): compact Bottom Sheet (`max-h-[52dvh]`) with touch-first rotation/joints
 *   and collapsed "Thông số & Tọa độ chi tiết" to avoid unintended virtual keyboard popups.
 */
export function Inspector({ isOpen = false, onClose }: InspectorProps) {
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
  const [mobileDetailsExpanded, setMobileDetailsExpanded] = useState(false);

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

  const kitId: KitId = definition?.kit ?? 'LEGACY';
  const isMeasured =
    definition?.calibrationStatus === 'measured' && definition.measuredDimensions !== null;

  return (
    <aside
      className={`${
        isOpen ? 'flex' : 'hidden lg:flex'
      } flex-col overflow-hidden bg-[#D6D2C9] shrink-0
        absolute inset-x-0 bottom-0 z-30 max-h-[52dvh] rounded-t-2xl border-t border-[#A39C8E] shadow-2xl
        md:inset-y-3 md:right-3 md:left-auto md:w-72 md:max-h-none md:rounded-2xl md:border md:border-[#A39C8E]
        lg:static lg:inset-auto lg:z-auto lg:w-76 lg:rounded-none lg:border-0 lg:border-l lg:border-[#BCB6AA] lg:shadow-none`}
    >
      {/* Mobile Bottom Sheet drag handle */}
      <div className="md:hidden flex justify-center pt-2 pb-1 bg-[#E6E2D9] shrink-0">
        <span className="h-1 w-10 rounded-full bg-[#A39C8E]" />
      </div>

      {/* Header */}
      <div className="h-11 lg:h-10 px-3 border-b border-[#BCB6AA] bg-[#E6E2D9] flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#1E1C18]">
          Thuộc tính
        </span>
        <div className="flex items-center gap-1.5 min-w-0">
          {definition && (
            <div className="flex items-center gap-1 min-w-0">
              <span
                className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0 ${KIT_BADGE_STYLES[kitId]}`}
              >
                {kitId}
              </span>
              <span className="hidden lg:inline-block text-[10px] uppercase tracking-wider font-medium px-1.5 py-0.5 rounded bg-[#C8C3B8] text-[#4A453D] border border-[#BCB6AA] truncate">
                {definition.category}
              </span>
            </div>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng thuộc tính"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#A39C8E] bg-[#E6E2D9] text-sm font-semibold text-[#4A453D] hover:bg-[#DDD8CE] hover:text-[#1E1C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer shrink-0"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 p-3 space-y-3 overflow-y-auto cad-scroll safe-bottom lg:pb-3">
        {!selectedPart || !definition ? (
          <div className="rounded-lg border border-dashed border-[#A39C8E] bg-[#E6E2D9] p-3.5 text-xs leading-relaxed text-[#4A453D]">
            Chưa chọn linh kiện nào. Chạm một khối trong khung nhìn 3D hoặc bấm{' '}
            <span className="font-semibold text-[#943B14]">+ Linh kiện</span>.
          </div>
        ) : (
          <>
            {/* ========== MOBILE / IPAD COMPACT TOUCH VIEW (< 1024px) ========== */}
            <div className="lg:hidden space-y-3">
              {/* Identity header */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#1E1C18] truncate">
                    {definition.name}
                  </div>
                  <div className="text-[11px] font-mono text-[#666056] truncate">
                    {selectedPart.instanceId}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0 ${KIT_BADGE_STYLES[kitId]}`}
                >
                  {kitId}
                </span>
              </div>

              {/* Quick X / Y / Z Touch Rotation Controls */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    Xoay nhanh ({angleStepDeg}°)
                  </span>
                  <button
                    type="button"
                    onClick={handleResetRotation}
                    className="h-8 px-2.5 rounded-md border border-[#A39C8E] bg-[#D6D2C9] text-[11px] font-medium text-[#1E1C18] active:scale-[0.97] cursor-pointer"
                  >
                    Reset 0°
                  </button>
                </div>

                <div className="space-y-1.5">
                  {AXES.map(({ key, label, colorClass }) => (
                    <div
                      key={key}
                      className="grid grid-cols-[auto_1fr_1fr] items-center gap-2"
                    >
                      <div className="w-14 flex items-center justify-between rounded-md border border-[#BCB6AA] bg-[#D6D2C9]/70 px-2 h-9">
                        <span className={`text-xs font-mono font-bold ${colorClass}`}>{label}</span>
                        <span className="text-[10px] font-mono text-[#4A453D]">
                          {formatCompact(radToDeg(selectedPart.rotation[key]))}°
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => rotatePartByStep(selectedPart.instanceId, key, -1)}
                        className="h-9 rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-xs font-mono font-semibold text-[#1E1C18] active:scale-[0.97] active:bg-[#EFE0D6] active:text-[#943B14] cursor-pointer"
                      >
                        -{angleStepDeg}°
                      </button>
                      <button
                        type="button"
                        onClick={() => rotatePartByStep(selectedPart.instanceId, key, 1)}
                        className="h-9 rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-xs font-mono font-semibold text-[#1E1C18] active:scale-[0.97] active:bg-[#EFE0D6] active:text-[#943B14] cursor-pointer"
                      >
                        +{angleStepDeg}°
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Connected Joints + Detach */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    Khớp nối (Joints)
                  </span>
                  <span className="rounded bg-[#C8C3B8] px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#4A453D]">
                    {connectedJoints.length}
                  </span>
                </div>

                {connectedJoints.length === 0 ? (
                  <div className="text-[11px] text-[#666056]">Chưa gắn khớp nối nào.</div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      {connectedJoints.map((joint) => (
                        <div
                          key={joint.id}
                          className="rounded-md border border-[#9DC7B3] bg-[#D8EAE1] px-2.5 py-1.5 space-y-0.5"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#15573F]">
                            <span className="truncate">{joint.localSnapId}</span>
                            <span className="text-[#1F7A5A]">↔</span>
                            <span className="truncate text-[#1E1C18]">{joint.peerSnapId}</span>
                          </div>
                          <div className="text-[10px] text-[#4A453D] truncate">
                            {joint.peerName}{' '}
                            <span className="font-mono text-[#666056]">
                              ({joint.peerInstanceId})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => detachPartJoints(selectedPart.instanceId)}
                      className="w-full h-10 rounded-md border border-[#CCA96A] bg-[#EFE2C4] px-3 text-xs font-semibold text-[#7F490E] active:scale-[0.98] active:bg-[#7F490E] active:text-[#F5F2EC] cursor-pointer"
                    >
                      Tháo hết khớp
                    </button>
                  </>
                )}
              </div>

              {/* Collapsible Technical Specs & Coordinates (closed by default on < 1024px) */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileDetailsExpanded((prev) => !prev)}
                  aria-expanded={mobileDetailsExpanded}
                  className="w-full h-11 px-3 flex items-center justify-between text-xs font-semibold text-[#4A453D] hover:bg-[#DDD8CE] cursor-pointer"
                >
                  <span>Thông số &amp; Tọa độ chi tiết</span>
                  <span className="text-[11px] font-mono text-[#666056]">
                    {mobileDetailsExpanded ? '▲' : '▼'}
                  </span>
                </button>

                {mobileDetailsExpanded && (
                  <div className="p-3 pt-1 border-t border-[#C8C3B8] space-y-3">
                    {/* Position mm */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#666056]">
                        <span>Position</span>
                        <span className="font-mono">mm</span>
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

                    {/* Rotation deg */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#666056]">
                        <span>Rotation (XYZ)</span>
                        <span className="font-mono">deg</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {AXES.map(({ key, label, colorClass }) => (
                          <NumericAxisInput
                            key={key}
                            axisLabel={label}
                            axisColorClass={colorClass}
                            value={radToDeg(selectedPart.rotation[key])}
                            suffix="°"
                            ariaLabel={`Rotation ${label} (deg)`}
                            onCommit={(nextDeg) => handleRotationAxisCommit(key, nextDeg)}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Dimensions & Calibration */}
                    <div className="pt-2 border-t border-[#C8C3B8] space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#4A453D]">Kích thước</span>
                        <span className="font-mono text-[#1E1C18]">
                          {formatCompact(definition.dimensions.x)} ×{' '}
                          {formatCompact(definition.dimensions.y)} ×{' '}
                          {formatCompact(definition.dimensions.z)} mm
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#4A453D]">Hiệu chuẩn</span>
                        {isMeasured ? (
                          <span className="rounded border border-[#9DC7B3] bg-[#D8EAE1] px-1.5 py-0.5 text-[10px] font-semibold text-[#15573F]">
                            Đã đo thước kẹp
                          </span>
                        ) : (
                          <span className="rounded border border-[#CCA96A] bg-[#EFE2C4] px-1.5 py-0.5 text-[10px] font-semibold text-[#7F490E]">
                            Chờ đo (Provisional)
                          </span>
                        )}
                      </div>
                    </div>

                    {definition.notes && (
                      <div className="rounded-md border border-[#A0BEDD] bg-[#D7E4F1] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#1E1C18]">
                        <span className="font-semibold text-[#154A82] mr-1">Ghi chú:</span>
                        {definition.notes}
                      </div>
                    )}

                    {/* Snap Points */}
                    <div className="pt-2 border-t border-[#C8C3B8] space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#666056]">
                        <span>Điểm Snap</span>
                        <span className="font-mono">{definition.snapPoints.length}</span>
                      </div>
                      <div className="space-y-1">
                        {definition.snapPoints.map((snap) => (
                          <div
                            key={snap.id}
                            className="rounded border border-[#BCB6AA] bg-[#D6D2C9]/70 px-2 py-1 flex items-center justify-between gap-2 text-[10px]"
                          >
                            <span className="font-mono text-[#1E1C18] truncate">{snap.id}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded border font-medium capitalize shrink-0 ${SOCKET_BADGE_STYLES[snap.socketType]}`}
                            >
                              {snap.socketType}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ========== DESKTOP FULL VIEW (>= 1024px, UNCHANGED) ========== */}
            <div className="hidden lg:block space-y-3">
              {/* Identity, Dimensions, Calibration Status & Notes */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 shadow-2xs space-y-2.5">
                <div>
                  <div className="text-sm font-semibold text-[#1E1C18]">{definition.name}</div>
                  <div className="text-[11px] font-mono text-[#666056] mt-0.5">
                    {selectedPart.instanceId}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#C8C3B8] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#4A453D]">Kích thước</span>
                    <span className="font-mono font-medium text-[#1E1C18]">
                      {formatCompact(definition.dimensions.x)} ×{' '}
                      {formatCompact(definition.dimensions.y)} ×{' '}
                      {formatCompact(definition.dimensions.z)} mm
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#4A453D]">Hiệu chuẩn</span>
                      {isMeasured ? (
                        <span className="rounded border border-[#9DC7B3] bg-[#D8EAE1] px-1.5 py-0.5 text-[10px] font-semibold text-[#15573F]">
                          Đã đo thước kẹp
                        </span>
                      ) : (
                        <span className="rounded border border-[#CCA96A] bg-[#EFE2C4] px-1.5 py-0.5 text-[10px] font-semibold text-[#7F490E]">
                          Chờ đo (Provisional)
                        </span>
                      )}
                    </div>
                    {!isMeasured && (
                      <div className="text-[10px] text-[#666056]">
                        Thông số dựng tạm trong{' '}
                        <span className="font-mono text-[#4A453D]">serk01Calibration.ts</span>
                      </div>
                    )}
                  </div>
                </div>

                {definition.notes && (
                  <div className="rounded-md border border-[#A0BEDD] bg-[#D7E4F1] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#1E1C18]">
                    <span className="font-semibold text-[#154A82] mr-1">Ghi chú:</span>
                    {definition.notes}
                  </div>
                )}
              </div>

              {/* Position (mm) */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    Vị trí (Position)
                  </span>
                  <span className="text-[10px] font-mono text-[#666056]">mm</span>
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
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 shadow-2xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    Góc xoay (XYZ)
                  </span>
                  <button
                    type="button"
                    onClick={handleResetRotation}
                    className="h-7 px-2 rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-[10px] font-medium text-[#1E1C18] shadow-2xs transition-all hover:bg-[#DDD8CE] hover:border-[#8C8579] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer"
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
                        className="h-8 px-2 rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-[11px] font-mono font-medium text-[#1E1C18] shadow-2xs transition-all hover:border-[#D4A58C] hover:bg-[#EFE0D6] hover:text-[#943B14] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer"
                      >
                        -{angleStepDeg}°
                      </button>
                      <button
                        type="button"
                        onClick={() => rotatePartByStep(selectedPart.instanceId, key, 1)}
                        title={`Xoay ${label} +${angleStepDeg}°`}
                        className="h-8 px-2 rounded-md border border-[#A39C8E] bg-[#E6E2D9] text-[11px] font-mono font-medium text-[#1E1C18] shadow-2xs transition-all hover:border-[#D4A58C] hover:bg-[#EFE0D6] hover:text-[#943B14] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A28] cursor-pointer"
                      >
                        +{angleStepDeg}°
                      </button>
                    </div>
                  ))}
                </div>

                <div className="text-[10px] text-[#666056] pt-0.5">
                  Phím tắt: <span className="font-mono font-medium text-[#4A453D]">Q / E</span> xoay
                  Y · <span className="font-mono font-medium text-[#4A453D]">Del</span> xóa ·{' '}
                  <span className="font-mono font-medium text-[#4A453D]">Esc</span> bỏ chọn
                </div>
              </div>

              {/* Connected Joints */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    Khớp nối (Joints)
                  </span>
                  <span className="rounded bg-[#C8C3B8] px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#4A453D]">
                    {connectedJoints.length}
                  </span>
                </div>

                {connectedJoints.length === 0 ? (
                  <div className="text-[11px] text-[#666056]">Chưa gắn khớp nối nào.</div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      {connectedJoints.map((joint) => (
                        <div
                          key={joint.id}
                          className="rounded-md border border-[#9DC7B3] bg-[#D8EAE1] px-2.5 py-1.5 space-y-0.5"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#15573F]">
                            <span className="truncate">{joint.localSnapId}</span>
                            <span className="text-[#1F7A5A]">↔</span>
                            <span className="truncate text-[#1E1C18]">{joint.peerSnapId}</span>
                          </div>
                          <div className="text-[10px] text-[#4A453D] truncate">
                            {joint.peerName}{' '}
                            <span className="font-mono text-[#666056]">
                              ({joint.peerInstanceId})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => detachPartJoints(selectedPart.instanceId)}
                      className="w-full h-8 rounded-md border border-[#CCA96A] bg-[#EFE2C4] px-3 text-xs font-semibold text-[#7F490E] shadow-2xs transition-all hover:bg-[#7F490E] hover:text-[#F5F2EC] hover:border-[#7F490E] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7F490E] cursor-pointer"
                    >
                      Tháo hết khớp
                    </button>
                  </>
                )}
              </div>

              {/* Snap Points */}
              <div className="rounded-lg border border-[#BCB6AA] bg-[#E6E2D9] p-3 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A453D]">
                    Điểm Snap
                  </span>
                  <span className="rounded bg-[#C8C3B8] px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#4A453D]">
                    {definition.snapPoints.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {definition.snapPoints.map((snap) => (
                    <div
                      key={snap.id}
                      className="rounded-md border border-[#BCB6AA] bg-[#D6D2C9]/70 px-2.5 py-1.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-medium text-[#1E1C18] truncate">
                          {snap.id}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-medium capitalize ${SOCKET_BADGE_STYLES[snap.socketType]}`}
                        >
                          {snap.socketType}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-[#666056] flex items-center justify-between">
                        <span>
                          pos ({formatCompact(snap.localPosition.x)},{' '}
                          {formatCompact(snap.localPosition.y)},{' '}
                          {formatCompact(snap.localPosition.z)})
                        </span>
                        <span>
                          dir ({formatCompact(snap.localDirection.x)},{' '}
                          {formatCompact(snap.localDirection.y)},{' '}
                          {formatCompact(snap.localDirection.z)})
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
                className="w-full h-9 rounded-md border border-[#D29894] bg-[#EED6D4] px-3 text-xs font-semibold text-[#9E221F] shadow-2xs transition-all hover:bg-[#B92B27] hover:text-[#F5F2EC] hover:border-[#B92B27] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B92B27] cursor-pointer"
              >
                Xóa part
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
