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
  Uncommon: 'text-amber-300',
  Rare: 'text-sky-300',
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
    if (!iso) return 'Belum tercatat';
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
    <div className="min-h-dvh w-full bg-[#09080d] text-stone-100 flex flex-col items-center px-4 py-5 safe-top safe-bottom">
      <div className="w-full max-w-md md:max-w-2xl space-y-4">
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              AudioSystem.playButtonClick();
              onBack();
            }}
            className="h-11 px-3 rounded-xl bg-[#121017] border border-stone-800 flex items-center gap-2 text-sm text-stone-200"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <div className="text-right">
            <h1 className="font-display text-lg font-bold text-stone-100">KITAB HANTU</h1>
            <div className="text-xs text-amber-400 font-mono-num">
              Catatan {pct}% Terbuka
            </div>
          </div>
        </header>

        {/* Active 3D Specimen Viewer */}
        <section className="rounded-3xl bg-[#121017] border border-amber-500/20 overflow-hidden">
          <div className="relative h-56 sm:h-64 w-full bg-gradient-to-b from-[#1a1622] to-[#09080d]">
            <AlienPreview3D
              alienType={selectedType}
              silhouette={!discovered}
              interactive
            />
            {!discovered && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 text-xs text-stone-400 bg-[#09080d]/85 px-2.5 py-1 rounded-lg border border-stone-800 pointer-events-none">
                <Lock className="w-3.5 h-3.5" />
                <span>Bayangan Terkunci</span>
              </div>
            )}
          </div>

          <div className="p-4 space-y-2.5 border-t border-stone-800/80">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-stone-100">
                {discovered ? species.name : '??? (Belum Disegel)'}
              </h2>
              <span className={`text-xs font-semibold ${RARITY_COLORS[species.rarity]}`}>
                {RARITY_LABELS_ID[species.rarity] ?? species.rarity}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400 font-mono-num">
              <span>Disegel: {entry?.totalCaptures ?? 0}x</span>
              <span>·</span>
              <span>Pertama Ditemukan: {formatDate(entry?.firstDiscoveredAt ?? null)}</span>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              {discovered
                ? species.description
                : 'Segel roh ini saat berburu untuk membuka catatan kisah dan wujud aslinya di dalam kitab.'}
            </p>
            {discovered && (
              <p className="text-[11px] text-amber-300/90">
                Kebiasaan: {species.habitatNote}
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
                    ? 'bg-amber-500/15 border-amber-500/70 text-stone-100'
                    : 'bg-[#121017] border-stone-800 text-stone-300 hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display font-bold text-sm truncate">
                    {isUnlocked ? sp.name : '???'}
                  </span>
                  {!isUnlocked && <Lock className="w-3.5 h-3.5 text-stone-500 shrink-0" />}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span className={RARITY_COLORS[sp.rarity]}>
                    {RARITY_LABELS_ID[sp.rarity] ?? sp.rarity}
                  </span>
                  <span className="font-mono-num text-stone-400">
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
