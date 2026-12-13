import { RARITY_LABELS_ID } from '../storage/SaveManager';
import type { Alien, ScanResult } from '../types/game';

interface AlienInfoProps {
  alien: Alien | null;
  scanResult: ScanResult | null;
}

const STATE_LABELS: Record<string, { text: string; color: string }> = {
  IDLE: { text: 'Mengendap', color: 'text-slate-300' },
  PATROL: { text: 'Berkeliaran', color: 'text-cyan-300' },
  DETECTED: { text: 'Menyadari Anda', color: 'text-amber-300' },
  ESCAPE: { text: 'Kabur Menjauh!', color: 'text-red-400' },
  CHASE: { text: 'Berpindah Posisi', color: 'text-amber-300' },
  EXPOSED: { text: 'Siap Disegel', color: 'text-emerald-400' },
  CAPTURED: { text: 'Tersegel', color: 'text-emerald-400' },
};

export function AlienInfo({ alien, scanResult }: AlienInfoProps) {
  if (!alien) return null;

  const stateMeta = STATE_LABELS[alien.state] ?? { text: alien.state, color: 'text-slate-300' };
  const showName = alien.isScanned || scanResult !== null;
  const rarityId = RARITY_LABELS_ID[alien.species.rarity] ?? alien.species.rarity;

  return (
    <div className="w-full bg-[#100e16]/85 border border-amber-500/25 rounded-xl px-3 py-2 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-100 truncate">
          <span className="font-display tracking-wide">
            {showName ? alien.species.name : 'Sosok Tak Dikenal'}
          </span>
          <span className="text-stone-500">·</span>
          <span className="text-amber-300 font-normal">
            {showName ? rarityId : 'Tekan TERAWANG'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-stone-400 mt-0.5 truncate">
          <span className={stateMeta.color}>{stateMeta.text}</span>
          {showName && (
            <>
              <span className="text-stone-600">·</span>
              <span>Tingkat: {alien.species.difficultyLabel}</span>
            </>
          )}
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-sm font-mono-num font-bold text-emerald-400">
          {alien.distanceToPlayer.toFixed(1)}m
        </div>
        <div className="text-[10px] text-slate-400">
          {alien.distanceToPlayer <= alien.species.captureRange ? 'Dalam Jangkauan' : 'Kejar Roh'}
        </div>
      </div>
    </div>
  );
}
