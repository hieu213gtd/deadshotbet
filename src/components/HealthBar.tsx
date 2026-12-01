import { memo, useEffect, useState } from 'react';

interface HealthBarProps {
  current: number;
  max: number;
  variant: 'player' | 'boss';
  compactLandscape?: boolean;
}

export const HealthBar = memo(function HealthBar({
  current,
  max,
  variant,
  compactLandscape = false,
}: HealthBarProps) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, current));
  const [ghostHp, setGhostHp] = useState(clamped);

  useEffect(() => {
    if (clamped > ghostHp) {
      setGhostHp(clamped);
      return;
    }
    if (clamped < ghostHp) {
      const timer = window.setTimeout(() => {
        setGhostHp(clamped);
      }, 340);
      return () => window.clearTimeout(timer);
    }
  }, [clamped, ghostHp]);

  const mainPct = (clamped / safeMax) * 100;
  const ghostPct = (ghostHp / safeMax) * 100;

  const isPlayer = variant === 'player';
  const fillGradient = isPlayer
    ? 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.7)]'
    : 'bg-gradient-to-r from-red-700 via-red-500 to-rose-400 shadow-[0_0_14px_rgba(239,68,68,0.7)]';
  const labelColor = isPlayer ? 'text-emerald-400' : 'text-red-400';
  const barWidth = compactLandscape
    ? isPlayer
      ? 'w-32'
      : 'w-28'
    : isPlayer
    ? 'w-40'
    : 'w-36';

  return (
    <div className="flex items-center gap-2">
      <span
        className={`font-mono tabular-nums font-extrabold ${labelColor} ${
          compactLandscape ? 'text-sm' : 'text-xs'
        }`}
      >
        {clamped}/{safeMax}
      </span>

      <div
        className={`relative ${compactLandscape ? 'h-4' : 'h-3.5'} ${barWidth} rounded-md bg-black/70 ring-1 ring-white/15 overflow-hidden shadow-inner`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
      >
        <div
          style={{ width: `${ghostPct}%` }}
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-200 via-white to-amber-300 shadow-[0_0_12px_rgba(255,255,255,0.85)] transition-[width] duration-700 ease-out"
        />

        <div
          style={{ width: `${mainPct}%` }}
          className={`relative h-full ${fillGradient} transition-[width] duration-150 ease-out`}
        />

        <div className="absolute inset-0 flex pointer-events-none">
          {Array.from({ length: safeMax }).map((_, idx) => (
            <div
              key={idx}
              className={`flex-1 h-full ${
                idx < safeMax - 1 ? 'border-r border-black/60' : ''
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
});
