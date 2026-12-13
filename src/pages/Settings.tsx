import { useEffect, useState } from 'react';
import { ArrowLeft, Camera, Trash2 } from 'lucide-react';
import { ARManager, type ARCapabilities } from '../ar/ARManager';
import { AudioSystem } from '../game/AudioSystem';
import { SaveManager } from '../storage/SaveManager';
import type { GraphicsQuality, SaveData } from '../types/game';

interface SettingsProps {
  saveData: SaveData;
  onSaveChange: (save: SaveData) => void;
  onBack: () => void;
}

const QUALITY_LABELS: Record<GraphicsQuality, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
};

export function Settings({ saveData, onSaveChange, onBack }: SettingsProps) {
  const [caps, setCaps] = useState<ARCapabilities | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    void ARManager.probeCapabilities().then(setCaps);
  }, []);

  const updateSettings = (patch: Partial<SaveData['settings']>) => {
    AudioSystem.unlock();
    const next: SaveData = {
      ...saveData,
      settings: {
        ...saveData.settings,
        ...patch,
      },
    };
    AudioSystem.configure(next.settings);
    AudioSystem.playButtonClick();
    SaveManager.save(next);
    onSaveChange(next);
  };

  const requestCameraPermissionTest = async () => {
    AudioSystem.playButtonClick();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      stream.getTracks().forEach((t) => t.stop());
      setStatusMessage('Izin kamera berhasil diberikan.');
    } catch {
      setStatusMessage('Izin kamera ditolak atau tidak tersedia pada perangkat.');
    }
    const updated = await ARManager.probeCapabilities();
    setCaps(updated);
  };

  const handleReset = () => {
    AudioSystem.playButtonClick();
    const fresh = SaveManager.reset();
    AudioSystem.configure(fresh.settings);
    onSaveChange(fresh);
    setConfirmReset(false);
    setStatusMessage('Seluruh data permainan berhasil dihapus dan dimulai ulang.');
  };

  const { settings } = saveData;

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
          <h1 className="font-display text-lg font-bold text-white">PENGATURAN</h1>
        </header>

        {statusMessage && (
          <div className="rounded-xl bg-cyan-950/60 border border-cyan-500/40 px-3 py-2 text-xs text-cyan-200">
            {statusMessage}
          </div>
        )}

        {/* Audio & Haptic Controls */}
        <section className="rounded-2xl bg-[#0d131d] border border-white/10 divide-y divide-white/5">
          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">Efek Suara</div>
              <div className="text-xs text-slate-400">Suara pemindai EMF, sinar penangkap, dan hantu</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`h-10 px-4 rounded-xl text-xs font-display font-bold ${
                settings.soundEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.soundEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">Musik Latar</div>
              <div className="text-xs text-slate-400">Suasana mistis saat menjelajah</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
              className={`h-10 px-4 rounded-xl text-xs font-display font-bold ${
                settings.musicEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.musicEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">Getaran Perangkat</div>
              <div className="text-xs text-slate-400">Getaran haptik saat mengunci hantu</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ vibrationEnabled: !settings.vibrationEnabled })}
              className={`h-10 px-4 rounded-xl text-xs font-display font-bold ${
                settings.vibrationEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.vibrationEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-4 space-y-2.5">
            <div>
              <div className="text-sm font-medium text-white">Kualitas Grafis 3D</div>
              <div className="text-xs text-slate-400">Sesuaikan detail visual dengan performa HP</div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => updateSettings({ graphicsQuality: q })}
                  className={`h-10 rounded-xl text-xs font-display font-bold uppercase ${
                    settings.graphicsQuality === q
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {QUALITY_LABELS[q]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* System Diagnostics */}
        <section className="rounded-2xl bg-[#0d131d] border border-white/10 p-4 space-y-3">
          <h2 className="font-display text-sm font-bold text-cyan-300">
            STATUS PERANGKAT & IZIN
          </h2>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Status Izin Kamera</span>
            <span className="font-mono-num text-white">
              {caps
                ? caps.cameraPermission === 'granted'
                  ? 'Diizinkan'
                  : caps.cameraPermission === 'denied'
                    ? 'Ditolak'
                    : 'Perlu Izin'
                : 'Memeriksa...'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Dukungan WebXR AR</span>
            <span
              className={`font-mono-num ${
                caps?.webXRSupported ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {caps ? (caps.webXRSupported ? 'Didukung' : 'Mode Kamera') : 'Memeriksa...'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Koneksi Aman HTTPS</span>
            <span
              className={`font-mono-num ${caps?.isHttps ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {caps ? (caps.isHttps ? 'Aktif' : 'Non-HTTPS') : 'Memeriksa...'}
            </span>
          </div>

          <button
            type="button"
            onClick={requestCameraPermissionTest}
            className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 text-xs font-medium flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Uji & Minta Izin Kamera</span>
          </button>
        </section>

        {/* Danger Zone: Reset Data */}
        <section className="rounded-2xl bg-[#0d131d] border border-red-500/30 p-4">
          <button
            type="button"
            onClick={() => {
              AudioSystem.playButtonClick();
              setConfirmReset(true);
            }}
            className="w-full h-11 rounded-xl bg-red-950/70 hover:bg-red-900/70 border border-red-500/40 text-red-200 text-xs font-display font-bold flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>HAPUS & RESET DATA GAME</span>
          </button>
        </section>
      </div>

      {/* Confirmation Modal */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#0d131d] border border-red-500/40 rounded-3xl p-5 space-y-4 text-center">
            <h3 className="font-display text-lg font-bold text-white">Reset Seluruh Progres?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Level, XP, Koin, Koleksi Hantu, dan seluruh progres misi akan dihapus secara permanen dari perangkat ini.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-11 rounded-xl bg-slate-800 text-slate-200 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="h-11 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-display font-bold"
              >
                Ya, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
