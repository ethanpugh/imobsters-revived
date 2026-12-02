import { lazy, Suspense, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { AppShell } from './components/AppShell';
import { CharacterCreate } from './components/CharacterCreate';
import { SplashIntro } from './components/SplashIntro';
import { HomeScreen } from './screens/HomeScreen';
import { useGameStore } from './store/gameStore';

const MissionsScreen = lazy(() =>
  import('./screens/MissionsScreen').then((m) => ({ default: m.MissionsScreen }))
);
const AttackScreen = lazy(() =>
  import('./screens/AttackScreen').then((m) => ({ default: m.AttackScreen }))
);
const EquipmentScreen = lazy(() =>
  import('./screens/EquipmentScreen').then((m) => ({ default: m.EquipmentScreen }))
);
const RealEstateScreen = lazy(() =>
  import('./screens/RealEstateScreen').then((m) => ({ default: m.RealEstateScreen }))
);
const BankScreen = lazy(() =>
  import('./screens/BankScreen').then((m) => ({ default: m.BankScreen }))
);
const HospitalScreen = lazy(() =>
  import('./screens/HospitalScreen').then((m) => ({ default: m.HospitalScreen }))
);
const GodfatherScreen = lazy(() =>
  import('./screens/GodfatherScreen').then((m) => ({ default: m.GodfatherScreen }))
);
const ProfileScreen = lazy(() =>
  import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen }))
);
const RecruitScreen = lazy(() =>
  import('./screens/RecruitScreen').then((m) => ({ default: m.RecruitScreen }))
);
const SettingsScreen = lazy(() =>
  import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen }))
);
const HelpScreen = lazy(() =>
  import('./screens/HelpScreen').then((m) => ({ default: m.HelpScreen }))
);

export default function App() {
  const { hydrated, showSplash, initialized, activeScreen, hydrate, tickNow } = useGameStore(
    useShallow((s) => ({
      hydrated: s.hydrated,
      showSplash: s.showSplash,
      initialized: s.game.initialized,
      activeScreen: s.activeScreen,
      hydrate: s.hydrate,
      tickNow: s.tickNow,
    }))
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void tickNow();
    }, 1000);
    return () => window.clearInterval(id);
  }, [tickNow]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] text-zinc-300 flex items-center justify-center text-sm">
        Loading iMobsters 1.6.3...
      </div>
    );
  }

  if (showSplash) {
    return <SplashIntro />;
  }

  if (!initialized) {
    return <CharacterCreate />;
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen />;
      case 'missions':
        return <MissionsScreen />;
      case 'attack':
        return <AttackScreen />;
      case 'equipment':
        return <EquipmentScreen />;
      case 'real_estate':
        return <RealEstateScreen />;
      case 'bank':
        return <BankScreen />;
      case 'hospital':
        return <HospitalScreen />;
      case 'godfather':
        return <GodfatherScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'recruit':
        return <RecruitScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'help':
        return <HelpScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-zinc-800 bg-black/80 p-6 text-center text-xs text-zinc-400">
            Loading view...
          </div>
        }
      >
        {renderScreen()}
      </Suspense>
    </AppShell>
  );
}
