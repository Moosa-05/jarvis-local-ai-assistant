import React from 'react';
import { useJarvis } from '../context/JarvisContext';
import { StatusBadge } from './StatusBadge';
import { X, Cpu, Check, Zap, HardDrive, Download } from 'lucide-react';

interface ModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModelSelectorModal: React.FC<ModelSelectorModalProps> = ({ isOpen, onClose }) => {
  const { availableModels, settings, setSelectedModel, isOllamaConnected } = useJarvis();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl bg-[#0e111a] border-3 border-black rounded-2xl comic-shadow-magenta overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#161b2a] border-b-2 border-black">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#FFE600] text-black border border-black comic-shadow-black">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black font-heading text-lg text-white uppercase tracking-wider">
                INSTALLED OLLAMA MODELS
              </h3>
              <p className="text-xs font-mono text-slate-400">
                Models detected dynamically from GET http://127.0.0.1:11434/api/tags
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-black transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Model List */}
        <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
          {availableModels.length > 0 ? (
            availableModels.map((model) => {
              const isSelected = settings.selectedModel === model.id;

              return (
                <div
                  key={model.id}
                  onClick={() => {
                    setSelectedModel(model.id);
                    onClose();
                  }}
                  className={`relative flex items-start justify-between p-4 rounded-xl border-2 border-black transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#182035] border-[#00F0FF] comic-shadow-cyan'
                      : 'bg-[#121522] hover:bg-[#161a2b] comic-shadow-black'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-1 p-2 rounded-lg border border-black ${
                        isSelected ? 'bg-[#00F0FF] text-black' : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      <Zap className="w-4 h-4" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold font-heading text-base text-slate-100">{model.name}</h4>
                        <StatusBadge label={model.parameterSize} variant="yellow" size="sm" dotPulse={false} />
                      </div>
                      <p className="text-xs text-slate-400 font-sans mb-2">{model.description}</p>

                      <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
                        <span className="flex items-center gap-1">
                          <HardDrive className="w-3 h-3 text-[#FF007A]" /> Size: {model.size}
                        </span>
                        <span>Family: {model.family.toUpperCase()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isSelected ? (
                      <span className="flex items-center gap-1 px-3 py-1 rounded-md bg-[#00F0FF] text-black font-black font-mono text-xs border border-black">
                        <Check className="w-4 h-4" /> ACTIVE
                      </span>
                    ) : (
                      <button className="px-3 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200 font-mono text-xs border border-black">
                        SELECT
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center bg-[#121522] border-2 border-dashed border-slate-800 rounded-xl space-y-3">
              <Download className="w-8 h-8 text-amber-400 mx-auto" />
              <h4 className="font-bold font-heading text-slate-200">
                {isOllamaConnected ? 'No installed models detected' : 'Ollama is not running'}
              </h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {isOllamaConnected
                  ? 'Run `ollama pull qwen3:8b` (or your preferred model) in your terminal to download a model.'
                  : 'Start Ollama locally (`ollama serve`) at http://127.0.0.1:11434.'}
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-[#111420] border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span>
            ENDPOINT: <strong className="text-[#FFE600]">{settings.ollamaEndpoint}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#FFE600] text-black font-black font-heading uppercase border border-black comic-shadow-black hover:bg-[#FFD000]"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
