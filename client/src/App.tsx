import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { GuestEntryPage } from './pages/GuestEntryPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { MapSelectionPage } from './pages/MapSelectionPage';
import { CharacterSelectionPage } from './pages/CharacterSelectionPage';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { LobbyPage } from './pages/LobbyPage';
import { GameBoardPage } from './pages/GameBoardPage';
import { ProfilePage } from './pages/ProfilePage';
import { FriendsPage } from './pages/FriendsPage';
import { GameHistoryPage } from './pages/GameHistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const AppRoutes: React.FC = () => {
  const { soundPrefs, toast } = useApp();

  return (
    <MotionConfig reducedMotion={soundPrefs.reducedMotion ? 'always' : 'user'}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/play" element={<GuestEntryPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<HomeDashboardPage />} />
        <Route path="/maps" element={<MapSelectionPage />} />
        <Route path="/characters" element={<CharacterSelectionPage />} />
        <Route path="/create-room" element={<CreateRoomPage />} />
        <Route path="/join-room" element={<JoinRoomPage />} />
        <Route path="/join/:roomCode" element={<JoinRoomPage />} />
        <Route path="/lobby/:roomCode" element={<LobbyPage />} />
        <Route path="/game/:roomCode" element={<GameBoardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/history" element={<GameHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm rounded-2xl border px-4 py-3 text-sm font-bold shadow-2xl backdrop-blur-xl transition-all border-white/15 bg-[#101827]/95 text-white">
          <span
            className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${
              toast.kind === 'error' ? 'bg-rose-500' : toast.kind === 'success' ? 'bg-[#19D3AE]' : 'bg-[#FFC857]'
            }`}
          />
          {toast.text}
        </div>
      )}
    </MotionConfig>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
