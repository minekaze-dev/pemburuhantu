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
    setStatusMessage('Seluruh catatan permainan berhasil dihapus dan dimulai ulang.');
  };

  const { settings } = saveData;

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
          <h1 className="font-display text-lg font-bold text-stone-100">PENGATURAN</h1>
        </header>

        {statusMessage && (
          <div className="rounded-xl bg-amber-950/50 border border-amber-500/35 px-3 py-2 text-xs text-amber-100">
            {statusMessage}
          </div>
        )}

        {/* Audio & Haptic Controls */}
        <section className="rounded-2xl bg-[#121017] border border-stone-800 divide-y divide-stone-800/80">
          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-stone-100">Efek Suara</div>
              <div className="text-xs text-stone-400">Suara terawang, penyegelan, dan suara hantu</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`h-10 px-4 rounded-xl text-xs font-display font-bold ${
                settings.soundEnabled
                  ? 'bg-amber-600 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              {settings.soundEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-stone-100">Suasana Malam</div>
              <div className="text-xs text-stone-400">Alunan sunyi pengiring perburuan</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
              className={`h-10 px-4 rounded-xl text-xs font-display font-bold ${
                settings.musicEnabled
                  ? 'bg-amber-600 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              {settings.musicEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-stone-100">Getaran Perangkat</div>
              <div className="text-xs text-stone-400">Getaran saat menyegel makhluk halus</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ vibrationEnabled: !settings.vibrationEnabled })}
              className={`h-10 px-4 rounded-xl text-xs font-display font-bold ${
                settings.vibrationEnabled
                  ? 'bg-amber-600 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              {settings.vibrationEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-4 space-y-2.5">
            <div>
              <div className="text-sm font-medium text-stone-100">Kualitas Tampilan</div>
              <div className="text-xs text-stone-400">Sesuaikan detail visual dengan kemampuan HP</div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => updateSettings({ graphicsQuality: q })}
                  className={`h-10 rounded-xl text-xs font-display font-bold uppercase ${
                    settings.graphicsQuality === q
                      ? 'bg-amber-600 text-stone-950'
                      : 'bg-stone-800 text-stone-300'
                  }`}
                >
                  {QUALITY_LABELS[q]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* System Permissions */}
        <section className="rounded-2xl bg-[#121017] border border-stone-800 p-4 space-y-3">
          <h2 className="font-display text-sm font-bold text-amber-300">
            IZIN KAMERA & DUKUNGAN AR
          </h2>

          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-300">Izin Kamera</span>
            <span className="font-mono-num text-stone-100">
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
            <span className="text-stone-300">Mode AR Spasial (WebXR)</span>
            <span
              className={`font-mono-num ${
                caps?.webXRSupported ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {caps ? (caps.webXRSupported ? 'Didukung' : 'Mode Kamera') : 'Memeriksa...'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-300">Koneksi Aman (HTTPS)</span>
            <span
              className={`font-mono-num ${caps?.isHttps ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {caps ? (caps.isHttps ? 'Aktif' : 'Non-HTTPS') : 'Memeriksa...'}
            </span>
          </div>

          <button
            type="button"
            onClick={requestCameraPermissionTest}
            className="w-full h-11 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-200 text-xs font-medium flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Uji & Minta Izin Kamera</span>
          </button>
        </section>

        {/* Danger Zone */}
        <section className="rounded-2xl bg-[#121017] border border-red-500/30 p-4">
          <button
            type="button"
            onClick={() => {
              AudioSystem.playButtonClick();
              setConfirmReset(true);
            }}
            className="w-full h-11 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-500/35 text-red-200 text-xs font-display font-bold flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>HAPUS & ULANGI CATATAN GAME</span>
          </button>
        </section>
      </div>

      {/* Confirmation Modal */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#121017] border border-red-500/40 rounded-3xl p-5 space-y-4 text-center">
            <h3 className="font-display text-lg font-bold text-stone-100">Hapus Seluruh Progres?</h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              Tingkat, Ilmu, Koin, Kitab Hantu, dan seluruh catatan misi akan dihapus secara permanen dari perangkat ini.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-11 rounded-xl bg-stone-800 text-stone-200 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="h-11 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-display font-bold"
              >
                Ya, Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
