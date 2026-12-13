import { useEffect, useState } from 'react';
import { AudioSystem } from './game/AudioSystem';
import { Collection } from './pages/Collection';
import { GameScreen } from './pages/GameScreen';
import { Inventory } from './pages/Inventory';
import { MainMenu } from './pages/MainMenu';
import { Missions } from './pages/Missions';
import { Settings } from './pages/Settings';
import { SaveManager } from './storage/SaveManager';
import type { PageRoute, SaveData } from './types/game';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => SaveManager.load());
  const [route, setRoute] = useState<PageRoute>('menu');

  useEffect(() => {
    AudioSystem.configure(saveData.settings);
  }, [saveData.settings]);

  const handleSaveChange = (nextSave: SaveData) => {
    setSaveData(nextSave);
    SaveManager.save(nextSave);
  };

  if (route === 'game') {
    return (
      <GameScreen
        saveData={saveData}
        onSaveChange={handleSaveChange}
        onExitToMenu={() => setRoute('menu')}
      />
    );
  }

  if (route === 'missions') {
    return <Missions saveData={saveData} onBack={() => setRoute('menu')} />;
  }

  if (route === 'collection') {
    return <Collection saveData={saveData} onBack={() => setRoute('menu')} />;
  }

  if (route === 'inventory') {
    return (
      <Inventory
        saveData={saveData}
        onSaveChange={handleSaveChange}
        onBack={() => setRoute('menu')}
      />
    );
  }

  if (route === 'settings') {
    return (
      <Settings
        saveData={saveData}
        onSaveChange={handleSaveChange}
        onBack={() => setRoute('menu')}
      />
    );
  }

  return <MainMenu saveData={saveData} onNavigate={setRoute} />;
}
