import React, { useState } from 'react';
import { useJarvis } from '../context/JarvisContext';
import { ModelSelectorModal } from './ModelSelectorModal';
import { Cpu, Settings, ChevronDown, RefreshCw, AlertTriangle } from 'lucide-react';

export const Topbar: React.FC = () => {
  const {
    settings,
    isOllamaConnected,
    availableModels,
    setActiveTab,
    createNewConversation,
    retryConnection,
  } = useJarvis();
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);

  return (
    <>
      <header className="h-14 px-5 bg-[#0b0d14]/90 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between z-10 select-none">
        {/* Left: Jarvis Logo */}
        <div className="flex items-center gap-3">
          <div
            onClick={createNewConversation}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FFE600] border-2 border-black flex items-center justify-center font-comic font-black text-lg text-black comic-shadow-black group-hover:scale-105 transition-transform">
              J
            </div>
            <span className="font-comic font-black text-lg text-white tracking-wider group-hover:text-[#FFE600] transition-colors">
              JARVIS
            </span>
          </div>

          {/* Connection Status Pill & Offline Retry */}
          {isOllamaConnected ? (
            availableModels.length > 0 ? (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] font-mono">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span className="text-slate-300">Ollama Connected</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/80 border border-amber-500/50 text-[11px] font-mono text-amber-300">
                <AlertTriangle className="w-3 h-3 text-amber-400" />
                <span>No models installed</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-950/80 border border-rose-500/50 text-[11px] font-mono text-rose-300">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Ollama is not running</span>
              <button
                onClick={retryConnection}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 text-white font-bold text-[10px] transition-colors ml-1"
                title="Retry Ollama Connection"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Model Selector & Settings */}
        <div className="flex items-center gap-2.5">
          {/* Current Model Selector */}
          <button
            onClick={() => setIsModelModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#141824] hover:bg-[#1a2030] border border-slate-700/80 text-xs font-mono text-slate-200 hover:text-white transition-all shadow-sm"
          >
            <Cpu className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span className="font-bold text-[#FFE600]">
              {settings.selectedModel || (availableModels.length > 0 ? availableModels[0].name : 'No Model')}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {/* Settings Shortcut */}
          <button
            onClick={() => setActiveTab('settings')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Model Selection Modal */}
      <ModelSelectorModal
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
      />
    </>
  );
};
