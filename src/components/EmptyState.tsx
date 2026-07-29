import React from 'react';
import { useJarvis } from '../context/JarvisContext';
import { Code, FileCode, Terminal, Brain, RefreshCw, AlertTriangle, Download } from 'lucide-react';

export const EmptyState: React.FC = () => {
  const { sendMessage, availableModels, settings, isOllamaConnected, retryConnection, lastOllamaError } = useJarvis();
  const currentModelObj = availableModels.find((m) => m.id === settings.selectedModel);

  const promptSuggestions = [
    {
      title: 'Code Generation',
      icon: <Code className="w-4 h-4 text-[#00F0FF]" />,
      prompt: 'Write a full Tauri v2 Rust IPC handler and TypeScript frontend state bridge for streaming Ollama responses.',
    },
    {
      title: 'System Diagnostics',
      icon: <Terminal className="w-4 h-4 text-[#FFE600]" />,
      prompt: 'Perform a security and performance diagnostic on local model inference latency vs GPU memory bandwidth.',
    },
    {
      title: 'Document Analysis',
      icon: <FileCode className="w-4 h-4 text-[#FF007A]" />,
      prompt: 'Explain how local RAG vector embeddings work with ChromaDB and Ollama embeddings.',
    },
    {
      title: 'Creative Brainstorm',
      icon: <Brain className="w-4 h-4 text-emerald-400" />,
      prompt: 'Draft a futuristic cyberpunk sci-fi scene between Jarvis AI OS and a developer.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
      <div className="w-full max-w-4xl mx-auto space-y-8 py-8 animate-fade-in">
        {/* Compact Logo & Welcome */}
        <div className="flex flex-col items-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FFE600] border-2 border-black flex items-center justify-center font-comic font-black text-3xl text-black comic-shadow-black">
            J
          </div>

          <h1 className="text-3xl sm:text-4xl font-black font-heading text-slate-100 uppercase tracking-tight">
            How can <span className="text-[#FFE600]">Jarvis</span> help you today?
          </h1>

          {isOllamaConnected ? (
            availableModels.length > 0 ? (
              <p className="text-slate-400 text-sm max-w-lg font-sans">
                Running locally on <strong className="text-[#00F0FF]">{currentModelObj?.name || settings.selectedModel}</strong>. Zero latency, 100% private.
              </p>
            ) : (
              <div className="p-4 rounded-xl bg-amber-950/60 border border-amber-500/50 text-amber-300 max-w-md space-y-2 text-left text-sm font-sans">
                <div className="flex items-center gap-2 font-bold font-heading">
                  <Download className="w-5 h-5 text-amber-400" />
                  <span>Ollama is running, but no models are installed</span>
                </div>
                <p className="text-xs text-amber-200">
                  Please install a model using your terminal:
                </p>
                <code className="block p-2 rounded bg-black/60 font-mono text-xs text-[#00F0FF]">
                  ollama pull qwen3:8b
                </code>
              </div>
            )
          ) : (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-300 max-w-lg space-y-3 text-left text-sm font-sans">
              <div className="flex items-center gap-2 font-bold font-heading">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <span>Ollama Connection Check</span>
              </div>
              <p className="text-xs text-rose-200">
                Please verify the Ollama server is running locally (`ollama serve`) at http://127.0.0.1:11434.
              </p>
              {lastOllamaError && (
                <div className="p-2 rounded bg-black/50 border border-rose-900/60 font-mono text-[11px] text-rose-300 overflow-x-auto">
                  {lastOllamaError}
                </div>
              )}
              <button
                onClick={retryConnection}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold font-mono text-xs transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry Connection</span>
              </button>
            </div>
          )}
        </div>

        {/* Prompt Recommendation Cards Grid */}
        {isOllamaConnected && availableModels.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-left">
            {promptSuggestions.map((item, idx) => (
              <button
                key={idx}
                onClick={() => sendMessage(item.prompt)}
                className="group flex flex-col justify-between p-4 bg-[#111422] hover:bg-[#161a2b] border border-slate-800 hover:border-slate-700 rounded-xl transition-all shadow-sm hover:shadow-md"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="p-1.5 rounded-md bg-slate-900 border border-slate-800">{item.icon}</div>
                  <h4 className="font-bold font-heading text-slate-200 text-sm group-hover:text-[#00F0FF] transition-colors">
                    {item.title}
                  </h4>
                </div>

                <p className="text-xs text-slate-400 font-sans line-clamp-2">{item.prompt}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
