import { Eye } from 'lucide-react';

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
          ? 'bg-stone-950/85 border-stone-700 text-stone-500 cursor-not-allowed'
          : 'bg-amber-600/20 border-amber-500/80 text-amber-200 hover:bg-amber-600/30'
      }`}
      aria-label="Terawang keberadaan hantu di sekitar"
    >
      {onCooldown && (
        <div
          className="absolute inset-x-0 bottom-0 bg-amber-500/20 pointer-events-none"
          style={{ height: `${ratio * 100}%` }}
        />
      )}
      <Eye className="w-5 h-5 relative z-10" />
      <span className="text-[10px] font-display font-bold tracking-wide mt-0.5 relative z-10 font-mono-num">
        {onCooldown ? `${Math.ceil(cooldownRemaining)}d` : 'TERAWANG'}
      </span>
    </button>
  );
}
