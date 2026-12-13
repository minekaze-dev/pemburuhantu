import type { RadarTarget } from '../types/game';

interface RadarProps {
  target: RadarTarget | null;
  maxRange?: number;
}

export function Radar({ target, maxRange = 12 }: RadarProps) {
  let dotColor = '#22c55e';
  let ringBorder = 'border-emerald-400/50';
  let statusText = 'Aman';

  if (target) {
    if (target.distance <= 3.8) {
      dotColor = '#ef4444';
      ringBorder = 'border-red-500/75';
      statusText = 'Sangat Dekat';
    } else if (target.distance <= 6.8) {
      dotColor = '#f59e0b';
      ringBorder = 'border-amber-400/70';
      statusText = 'Mendekat';
    }
  }

  // Convert bearing & distance to radar circle coords (radius ~36px)
  const normDist = target ? Math.min(0.88, Math.max(0.12, target.distance / maxRange)) : 0;
  const radiusPx = 38 * normDist;
  const dotX = target ? Math.sin(target.bearingRad) * radiusPx : 0;
  const dotY = target ? -Math.cos(target.bearingRad) * radiusPx : 0;

  return (
    <div className="flex flex-col items-center gap-1 select-none pointer-events-none">
      <div
        className={`relative w-24 h-24 rounded-full bg-[#070b12]/80 border-2 ${ringBorder} shadow-lg overflow-hidden`}
      >
        {/* Concentric range rings */}
        <div className="absolute inset-3 rounded-full border border-cyan-500/25" />
        <div className="absolute inset-7 rounded-full border border-cyan-500/20" />
        {/* Cross axes */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-cyan-500/20" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-cyan-500/20" />

        {/* Radar sweep cone */}
        <div
          className="absolute inset-0 animate-radar-sweep"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(6, 182, 212, 0.34) 0deg, rgba(6, 182, 212, 0.04) 55deg, transparent 70deg)',
          }}
        />

        {/* Player center marker */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-cyan-300" />

        {/* Alien target blip */}
        {target && (
          <div
            className="absolute left-1/2 top-1/2 w-3 h-3 rounded-full shadow-md transition-transform duration-100"
            style={{
              backgroundColor: dotColor,
              boxShadow: `0 0 10px ${dotColor}`,
              transform: `translate(calc(-50% + ${dotX.toFixed(1)}px), calc(-50% + ${dotY.toFixed(
                1,
              )}px))`,
            }}
          />
        )}
      </div>

      <div className="flex items-center gap-1.5 text-[11px] font-mono-num text-cyan-200 bg-[#070b12]/80 px-2 py-0.5 rounded border border-cyan-500/25">
        <span>{target ? `${target.distance.toFixed(1)}m` : '--m'}</span>
        <span className="text-slate-500">·</span>
        <span
          className={
            target && target.distance <= 3.8
              ? 'text-red-400'
              : target && target.distance <= 6.8
                ? 'text-amber-300'
                : 'text-emerald-400'
          }
        >
          {target ? statusText : 'Memindai'}
        </span>
      </div>
    </div>
  );
}
