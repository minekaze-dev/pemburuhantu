import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle } from 'lucide-react';
import { AudioSystem } from '../game/AudioSystem';
import type { SaveData } from '../types/game';

interface MissionsProps {
  saveData: SaveData;
  onBack: () => void;
}

export function Missions({ saveData, onBack }: MissionsProps) {
  const [tab, setTab] = useState<'daily' | 'hunting'>('daily');

  const missions = saveData.missions.filter((m) => m.category === tab);
  const completedCount = saveData.missions.filter((m) => m.completed).length;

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
            <h1 className="font-display text-lg font-bold text-stone-100">CATATAN MISI</h1>
            <div className="text-xs text-stone-400 font-mono-num">
              {completedCount}/{saveData.missions.length} Selesai
            </div>
          </div>
        </header>

        {/* Category Filter */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#121017] border border-stone-800 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              AudioSystem.playButtonClick();
              setTab('daily');
            }}
            className={`h-10 rounded-xl text-xs font-display font-bold tracking-wide transition-colors ${
              tab === 'daily'
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            Misi Harian
          </button>
          <button
            type="button"
            onClick={() => {
              AudioSystem.playButtonClick();
              setTab('hunting');
            }}
            className={`h-10 rounded-xl text-xs font-display font-bold tracking-wide transition-colors ${
              tab === 'hunting'
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            Misi Perburuan
          </button>
        </div>

        {/* Mission List */}
        <div className="space-y-3">
          {missions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.progress / mission.targetCount) * 100));
            return (
              <div
                key={mission.id}
                className={`rounded-2xl p-4 border transition-colors ${
                  mission.completed
                    ? 'bg-emerald-950/20 border-emerald-500/35'
                    : 'bg-[#121017] border-stone-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-base text-stone-100">
                      {mission.name}
                    </h2>
                    <p className="text-xs text-stone-400 mt-0.5">{mission.description}</p>
                  </div>
                  {mission.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-stone-600 shrink-0" />
                  )}
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono-num text-stone-300">
                      Progres: {mission.progress}/{mission.targetCount}
                    </span>
                    <span className="font-mono-num text-amber-300">
                      +{mission.rewardXp} Ilmu · +{mission.rewardCoins} Koin
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        mission.completed ? 'bg-emerald-400' : 'bg-amber-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
