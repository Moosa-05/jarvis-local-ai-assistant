import React from 'react';
import { JarvisProvider, useJarvis } from './context/JarvisContext';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { ChatWindow } from './components/ChatWindow';
import { PromptInput } from './components/PromptInput';
import { FilesPanel } from './components/FilesPanel';
import { MemoryPanel } from './components/MemoryPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { HalftoneBackground } from './components/HalftoneBackground';

const MainAppContent: React.FC = () => {
  const { activeTab } = useJarvis();

  return (
    <div className="relative flex h-screen w-screen bg-[#08090d] text-slate-100 overflow-hidden font-sans select-none">
      {/* Background Graphic Patterns */}
      <HalftoneBackground />

      {/* Left Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative z-10">
        {/* Top Header Bar */}
        <Topbar />

        {/* Tab-based View Switcher */}
        <main className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
          {activeTab === 'chat' && (
            <>
              <ChatWindow />
              <PromptInput />
            </>
          )}

          {activeTab === 'files' && <FilesPanel />}
          {activeTab === 'memory' && <MemoryPanel />}
          {activeTab === 'history' && <HistoryPanel />}
          {activeTab === 'settings' && <SettingsPanel />}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <JarvisProvider>
      <MainAppContent />
    </JarvisProvider>
  );
}
