import { useState } from 'react';
import { ArrowLeft, Coins, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { AudioSystem } from '../game/AudioSystem';
import { PlayerSystem } from '../game/PlayerSystem';
import { SaveManager } from '../storage/SaveManager';
import type { InventoryItem, SaveData } from '../types/game';

interface InventoryProps {
  saveData: SaveData;
  onSaveChange: (save: SaveData) => void;
  onBack: () => void;
}

export function Inventory({ saveData, onSaveChange, onBack }: InventoryProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const items = PlayerSystem.getInventoryCatalog(saveData);

  const handleBuy = (item: InventoryItem) => {
    AudioSystem.unlock();
    AudioSystem.playButtonClick();
    const res = PlayerSystem.purchaseItem(saveData, item.id);
    setFeedback(res.message);
    if (res.success) {
      SaveManager.save(res.updatedSave);
      onSaveChange(res.updatedSave);
    }
  };

  const handleToggleBeacon = () => {
    AudioSystem.playButtonClick();
    if (saveData.overlordBeacons <= 0) {
      setFeedback('Anda tidak memiliki Jimat Pemanggil Ratu Gaib. Beli terlebih dahulu di bawah.');
      return;
    }
    const nextSave: SaveData = {
      ...saveData,
      player: {
        ...saveData.player,
        equippedBeacon: !saveData.player.equippedBeacon,
      },
    };
    SaveManager.save(nextSave);
    onSaveChange(nextSave);
    setFeedback(
      nextSave.player.equippedBeacon
        ? 'Jimat Ratu Gaib diaktifkan untuk perburuan berikutnya.'
        : 'Jimat Ratu Gaib dinonaktifkan.',
    );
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

          <div className="flex items-center gap-2 bg-[#0d131d] border border-amber-500/30 rounded-xl px-3 py-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-bold text-amber-300">
              {saveData.player.coins} Koin
            </span>
          </div>
        </header>

        <div>
          <h1 className="font-display text-xl font-bold text-white">PERALATAN PEMBURU</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Tingkatkan perangkat pemburu untuk mempercepat penyegelan hantu dan memanggil Boss Ratu Gaib.
          </p>
        </div>

        {feedback && (
          <div className="rounded-xl bg-cyan-950/60 border border-cyan-500/40 px-3 py-2 text-xs text-cyan-200">
            {feedback}
          </div>
        )}

        {/* Active Overlord Beacon Toggle */}
        <div className="rounded-2xl bg-[#0d131d] border border-red-500/30 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
              <Sparkles className="w-4 h-4 text-red-400 shrink-0" />
              <span>Jimat Ratu Gaib ({saveData.overlordBeacons})</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Aktifkan untuk memanggil Boss Hantu Ratu Gaib pada perburuan AR berikutnya.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleBeacon}
            className={`h-10 px-3.5 rounded-xl text-xs font-display font-bold shrink-0 transition-colors ${
              saveData.player.equippedBeacon
                ? 'bg-red-500 text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {saveData.player.equippedBeacon ? 'AKTIF' : 'PASANG'}
          </button>
        </div>

        {/* Upgrades & Shop */}
        <div className="space-y-3">
          {items.map((item) => {
            const isMax =
              item.level !== undefined &&
              item.maxLevel !== undefined &&
              item.level >= item.maxLevel;
            const canAfford = saveData.player.coins >= item.cost;

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#0d131d] border border-white/10 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {item.type === 'upgrade_beam' ? (
                      <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                    <h2 className="font-display font-bold text-sm text-white truncate">
                      {item.name}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{item.description}</p>
                  <div className="text-[11px] font-mono-num text-cyan-300 mt-1.5">
                    {item.level !== undefined
                      ? `Level ${item.level}/${item.maxLevel}`
                      : `Dimiliki: ${item.ownedCount ?? 0}`}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isMax || !canAfford}
                  onClick={() => handleBuy(item)}
                  className={`h-11 px-3.5 rounded-xl font-display font-bold text-xs shrink-0 transition-transform active:scale-95 ${
                    isMax
                      ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                      : canAfford
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isMax ? 'MAKSIMAL' : `${item.cost} Koin`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
