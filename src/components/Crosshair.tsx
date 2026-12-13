interface CrosshairProps {
  isLocked: boolean;
  inRange: boolean;
  isCapturing: boolean;
  captureProgress: number;
}

export function Crosshair({
  isLocked,
  inRange,
  isCapturing,
  captureProgress,
}: CrosshairProps) {
  const ringColor = isCapturing
    ? 'border-emerald-400'
    : isLocked && inRange
      ? 'border-emerald-400'
      : isLocked
        ? 'border-amber-400'
        : 'border-cyan-400/70';

  const cornerColor = isLocked && inRange ? 'border-emerald-400' : 'border-cyan-300/80';

  return (
    <div className="pointer-events-none select-none flex flex-col items-center justify-center">
      <div
        className={`relative w-20 h-20 rounded-full border ${ringColor} flex items-center justify-center transition-transform duration-150 ${
          isLocked ? 'scale-105' : 'scale-100'
        }`}
      >
        {/* Corner targeting brackets */}
        <span
          className={`absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 ${cornerColor}`}
        />
        <span
          className={`absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 ${cornerColor}`}
        />
        <span
          className={`absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 ${cornerColor}`}
        />
        <span
          className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 ${cornerColor}`}
        />

        {/* Center dot */}
        <div
          className={`w-2 h-2 rounded-full transition-colors ${
            isLocked && inRange
              ? 'bg-emerald-400'
              : isLocked
                ? 'bg-amber-400'
                : 'bg-cyan-300/80'
          }`}
        />

        {/* Progress arc */}
        {captureProgress > 0 && (
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              stroke="rgba(34, 197, 94, 0.9)"
              strokeWidth="3.5"
              strokeDasharray={2 * Math.PI * 36}
              strokeDashoffset={2 * Math.PI * 36 * (1 - captureProgress)}
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      {/* Aim guidance text */}
      <div className="mt-2 px-2.5 py-0.5 rounded bg-[#070b12]/80 border border-white/10 text-[11px] font-medium tracking-wide text-slate-200">
        {isCapturing
          ? `MENYEGEL ${Math.round(captureProgress * 100)}%`
          : isLocked && inRange
            ? 'ROH TERKUNCI · TAHAN TANGKAP'
            : isLocked
              ? 'DEKATI HANTU (< 5.5m)'
              : 'ARAHKAN BIDIKAN KE HANTU'}
      </div>
    </div>
  );
}
