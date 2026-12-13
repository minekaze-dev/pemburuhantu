import { useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { AlienPreview3D } from '../components/AlienPreview3D';
import { AudioSystem } from '../game/AudioSystem';
import { PlayerSystem } from '../game/PlayerSystem';
import { ALIEN_ORDER, ALIEN_SPECIES, RARITY_LABELS_ID } from '../storage/SaveManager';
import type { AlienType, SaveData } from '../types/game';

interface CollectionProps {
  saveData: SaveData;
  onBack: () => void;
}

const RARITY_COLORS: Record<string, string> = {
  Common: 'text-emerald-400',
  Uncommon: 'text-cyan-300',
  Rare: 'text-sky-400',
  Epic: 'text-purple-400',
  Legendary: 'text-red-400',
};

export function Collection({ saveData, onBack }: CollectionProps) {
  const [selectedType, setSelectedType] = useState<AlienType>('ZIPPY');
  const pct = PlayerSystem.getCollectionPercentage(saveData);

  const entry = saveData.collection[selectedType];
  const species = ALIEN_SPECIES[selectedType];
  const discovered = entry?.discovered ?? false;

  const formatDate = (iso: string | null) => {
    if (!iso) return 'Belum ditemukan';
    try {
      return new Date(iso).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#07090d] text-slate-100 flex flex-col items-center px-4 py-5 safe-top safe-bottom">
      <div className="w-full max-w-md md:max-w-2xl space-y-4">
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              AudioSystem.playButtonClick();
              onBack();
            }}
            className="h-11 px-3 rounded-xl bg-[#0d131d] border border-white/10 flex items-center gap-2 text-sm text-slate-200"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <div className="text-right">
            <h1 className="font-display text-lg font-bold text-white">KOLEKSI HANTU</h1>
            <div className="text-xs text-emerald-400 font-mono-num">
              Koleksi {pct}% Lengkap
            </div>
          </div>
        </header>

        {/* Active 3D Specimen Viewer */}
        <section className="rounded-3xl bg-[#0d131d] border border-cyan-500/25 overflow-hidden">
          <div className="relative h-56 sm:h-64 w-full bg-gradient-to-b from-slate-900/60 to-[#07090d]">
            <AlienPreview3D
              alienType={selectedType}
              silhouette={!discovered}
              interactive
            />
            {!discovered && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 text-xs text-slate-400 bg-[#07090d]/85 px-2.5 py-1 rounded-lg border border-white/10 pointer-events-none">
                <Lock className="w-3.5 h-3.5" />
                <span>Siluet Terkunci</span>
              </div>
            )}
          </div>

          <div className="p-4 space-y-2.5 border-t border-white/5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white">
                {discovered ? species.name : '??? (Belum Disegel)'}
              </h2>
              <span className={`text-xs font-semibold ${RARITY_COLORS[species.rarity]}`}>
                {RARITY_LABELS_ID[species.rarity] ?? species.rarity}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-num">
              <span>Tertangkap: {entry?.totalCaptures ?? 0}x</span>
              <span>·</span>
              <span>Pertama Ditemukan: {formatDate(entry?.firstDiscoveredAt ?? null)}</span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {discovered
                ? species.description
                : 'Segel hantu ini dalam perburuan AR untuk membuka catatan gaib dan model 3D penuh.'}
            </p>
            {discovered && (
              <p className="text-[11px] text-cyan-300/90">
                Catatan Perilaku: {species.habitatNote}
              </p>
            )}
          </div>
        </section>

        {/* Species Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {ALIEN_ORDER.map((type) => {
            const sp = ALIEN_SPECIES[type];
            const itemEntry = saveData.collection[type];
            const isUnlocked = itemEntry?.discovered ?? false;
            const active = selectedType === type;

            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  AudioSystem.playButtonClick();
                  setSelectedType(type);
                }}
                className={`text-left p-3 rounded-2xl border transition-colors ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400 text-white'
                    : 'bg-[#0d131d] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display font-bold text-sm truncate">
                    {isUnlocked ? sp.name : '???'}
                  </span>
                  {!isUnlocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span className={RARITY_COLORS[sp.rarity]}>
                    {RARITY_LABELS_ID[sp.rarity] ?? sp.rarity}
                  </span>
                  <span className="font-mono-num text-slate-400">
                    {itemEntry?.totalCaptures ?? 0}x
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
