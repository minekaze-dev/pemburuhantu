import { Crosshair as TargetIcon } from 'lucide-react';

interface CaptureButtonProps {
  disabled: boolean;
  isLocked: boolean;
  inRange: boolean;
  isCapturing: boolean;
  progress: number;
  onHoldStart: () => void;
  onHoldEnd: () => void;
}

export function CaptureButton({
  disabled,
  isLocked,
  inRange,
  isCapturing,
  progress,
  onHoldStart,
  onHoldEnd,
}: CaptureButtonProps) {
  const ready = !disabled && isLocked && inRange;
  const ringRadius = 35;
  const circumference = 2 * Math.PI * ringRadius;

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        onHoldStart();
      }}
      onPointerUp={onHoldEnd}
      onPointerCancel={onHoldEnd}
      onLostPointerCapture={onHoldEnd}
      className={`relative w-20 h-20 rounded-full flex flex-col items-center justify-center select-none touch-none transition-transform active:scale-95 ${
        isCapturing
          ? 'bg-emerald-500 text-slate-950 shadow-[0_0_24px_rgba(34,197,94,0.6)]'
          : ready
            ? 'bg-emerald-500/25 border-2 border-emerald-400 text-emerald-200 shadow-[0_0_16px_rgba(34,197,94,0.35)]'
            : inRange
              ? 'bg-slate-900/85 border-2 border-cyan-500/60 text-cyan-200'
              : 'bg-slate-900/75 border-2 border-slate-700 text-slate-400'
      }`}
      aria-label="Tahan untuk menangkap hantu"
    >
      <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r={ringRadius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="4"
        />
        {progress > 0 && (
          <circle
            cx="40"
            cy="40"
            r={ringRadius}
            fill="none"
            stroke="#4ade80"
            strokeWidth="4.5"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
          />
        )}
      </svg>
      <TargetIcon className="w-6 h-6" />
      <span className="text-[10px] font-display font-bold tracking-wider mt-0.5">
        {isCapturing ? `${Math.round(progress * 100)}%` : 'TANGKAP'}
      </span>
    </button>
  );
}
