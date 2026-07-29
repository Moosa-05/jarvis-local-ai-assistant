import React from 'react';
import { useJarvis } from '../context/JarvisContext';
import { StatusBadge } from './StatusBadge';
import { Settings, Sliders, Cpu, Server, Shield, Sparkles, Volume2, Save } from 'lucide-react';

export const SettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useJarvis();

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#090b12] p-6 space-y-6 overflow-y-auto bg-halftone">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-[#0f121d] border-3 border-black rounded-2xl comic-shadow-cyan">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-[#00F0FF] text-black border-2 border-black comic-shadow-black">
            <Settings className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black font-heading text-white uppercase tracking-wide">
                JARVIS CONTROL CENTER
              </h2>
              <StatusBadge label="CONFIG ENGINE" variant="yellow" size="sm" />
            </div>
            <p className="text-sm font-sans text-slate-300">
              Configure Ollama endpoints, LLM sampling parameters, RAG limits, and UI pop-art aesthetics.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: Ollama Server & API Configuration */}
        <div className="p-6 bg-[#121522] border-2 border-black rounded-2xl comic-shadow-black space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b-2 border-black">
            <Server className="w-5 h-5 text-[#00F0FF]" />
            <h3 className="font-black font-heading text-lg text-white uppercase">
              OLLAMA DAEMON CONNECTION
            </h3>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">LOCAL OLLAMA ENDPOINT</label>
            <input
              type="text"
              value={settings.ollamaEndpoint}
              onChange={(e) => updateSettings({ ollamaEndpoint: e.target.value })}
              className="w-full p-3 bg-[#0b0c13] border-2 border-black rounded-xl text-white font-mono text-sm focus:outline-none focus:border-[#00F0FF]"
            />
            <p className="text-[11px] font-mono text-slate-500 mt-1">Default local port: http://localhost:11434</p>
          </div>

          <div className="flex items-center justify-between p-3 bg-[#0b0c13] border border-slate-800 rounded-xl">
            <span className="text-xs font-mono text-slate-300">ENABLE STREAMING RESPONSES</span>
            <input
              type="checkbox"
              checked={settings.streamResponse}
              onChange={(e) => updateSettings({ streamResponse: e.target.checked })}
              className="w-5 h-5 accent-[#00F0FF] rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-[#0b0c13] border border-slate-800 rounded-xl">
            <span className="text-xs font-mono text-slate-300">AUTO-SAVE CONVERSATIONS</span>
            <input
              type="checkbox"
              checked={settings.autoSave}
              onChange={(e) => updateSettings({ autoSave: e.target.checked })}
              className="w-5 h-5 accent-[#FFE600] rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Section 2: LLM Sampling Parameters */}
        <div className="p-6 bg-[#121522] border-2 border-black rounded-2xl comic-shadow-black space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b-2 border-black">
            <Sliders className="w-5 h-5 text-[#FFE600]" />
            <h3 className="font-black font-heading text-lg text-white uppercase">
              MODEL SAMPLING PARAMETERS
            </h3>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-mono text-slate-400">TEMPERATURE (CREATIVITY vs DETERMINISM)</label>
              <span className="font-mono font-bold text-[#FFE600] text-sm">{settings.temperature}</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.5"
              step="0.05"
              value={settings.temperature}
              onChange={(e) => updateSettings({ temperature: parseFloat(e.target.value) })}
              className="w-full accent-[#FFE600] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
              <span>0.0 (Precise / Code)</span>
              <span>0.7 (Balanced)</span>
              <span>1.5 (Creative)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">GLOBAL SYSTEM PROMPT</label>
            <textarea
              value={settings.systemPrompt}
              onChange={(e) => updateSettings({ systemPrompt: e.target.value })}
              rows={3}
              className="w-full p-3 bg-[#0b0c13] border-2 border-black rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#FFE600] resize-none"
            />
          </div>
        </div>

        {/* Section 3: RAG & Vector Memory */}
        <div className="p-6 bg-[#121522] border-2 border-black rounded-2xl comic-shadow-black space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b-2 border-black">
            <Cpu className="w-5 h-5 text-[#FF007A]" />
            <h3 className="font-black font-heading text-lg text-white uppercase">
              RAG VECTOR STORE & CHUNKING
            </h3>
          </div>

          <div className="flex items-center justify-between p-3 bg-[#0b0c13] border border-slate-800 rounded-xl">
            <span className="text-xs font-mono text-slate-300">ENABLE VECTOR RAG CONTEXT</span>
            <input
              type="checkbox"
              checked={settings.ragEnabled}
              onChange={(e) => updateSettings({ ragEnabled: e.target.checked })}
              className="w-5 h-5 accent-[#FF007A] rounded cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-mono text-slate-400">TOP-K RETRIEVAL CHUNKS</label>
              <span className="font-mono font-bold text-[#FF007A] text-sm">{settings.topK}</span>
            </div>
            <input
              type="range"
              min="1"
              max="20"
              step="1"
              value={settings.topK}
              onChange={(e) => updateSettings({ topK: parseInt(e.target.value) })}
              className="w-full accent-[#FF007A] cursor-pointer"
            />
          </div>
        </div>

        {/* Section 4: UI Pop-Art Styling */}
        <div className="p-6 bg-[#121522] border-2 border-black rounded-2xl comic-shadow-black space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b-2 border-black">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <h3 className="font-black font-heading text-lg text-white uppercase">
              POP-ART UI & AUDIO FEEDBACK
            </h3>
          </div>

          <div className="flex items-center justify-between p-3 bg-[#0b0c13] border border-slate-800 rounded-xl">
            <span className="text-xs font-mono text-slate-300 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-emerald-400" /> SOUND EFFECTS & CHIPS
            </span>
            <input
              type="checkbox"
              checked={settings.soundEffects}
              onChange={(e) => updateSettings({ soundEffects: e.target.checked })}
              className="w-5 h-5 accent-emerald-400 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-[#0b0c13] border border-slate-800 rounded-xl">
            <span className="text-xs font-mono text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00F0FF]" /> HALFTONE DOT PATTERN BACKDROP
            </span>
            <input
              type="checkbox"
              checked={settings.halftoneBackground}
              onChange={(e) => updateSettings({ halftoneBackground: e.target.checked })}
              className="w-5 h-5 accent-[#00F0FF] rounded cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
