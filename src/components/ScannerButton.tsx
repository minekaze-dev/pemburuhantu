import { Radar as RadarIcon } from 'lucide-react';

interface ScannerButtonProps {
  cooldownRemaining: number;
  maxCooldown: number;
  disabled: boolean;
  onScan: () => void;
}

export function ScannerButton({
  cooldownRemaining,
  maxCooldown,
  disabled,
  onScan,
}: ScannerButtonProps) {
  const onCooldown = cooldownRemaining > 0.05;
  const ratio = onCooldown ? Math.min(1, cooldownRemaining / maxCooldown) : 0;

  return (
    <button
      type="button"
      disabled={disabled || onCooldown}
      onClick={onScan}
      className={`relative w-16 h-16 rounded-2xl flex flex-col items-center justify-center select-none transition-transform active:scale-95 overflow-hidden border ${
        onCooldown || disabled
          ? 'bg-slate-900/80 border-slate-700 text-slate-400 cursor-not-allowed'
          : 'bg-cyan-500/20 border-cyan-400 text-cyan-200 hover:bg-cyan-500/30'
      }`}
      aria-label="Pindai area sekitar"
    >
      {onCooldown && (
        <div
          className="absolute inset-x-0 bottom-0 bg-cyan-500/20 pointer-events-none"
          style={{ height: `${ratio * 100}%` }}
        />
      )}
      <RadarIcon className="w-5 h-5 relative z-10" />
      <span className="text-[11px] font-display font-bold tracking-wide mt-0.5 relative z-10 font-mono-num">
        {onCooldown ? `${Math.ceil(cooldownRemaining)}s` : 'PINDAI'}
      </span>
    </button>
  );
}
