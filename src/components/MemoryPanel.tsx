import React, { useState } from 'react';
import { useJarvis } from '../context/JarvisContext';
import { StatusBadge } from './StatusBadge';
import { Brain, Plus, Trash2, ShieldCheck, Sparkles, Check } from 'lucide-react';

export const MemoryPanel: React.FC = () => {
  const { memories, addMemoryNode, deleteMemoryNode } = useJarvis();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newCategory, setNewCategory] = useState<'user_preference' | 'system_fact' | 'code_snippet' | 'project_context'>('user_preference');

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim()) return;

    addMemoryNode({
      key: newKey.trim(),
      value: newValue.trim(),
      category: newCategory,
      confidence: 0.99,
    });

    setNewKey('');
    setNewValue('');
    setShowAddModal(false);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#090b12] p-6 space-y-6 overflow-y-auto bg-halftone">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-[#0f121d] border-3 border-black rounded-2xl comic-shadow-yellow">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-[#FFE600] text-black border-2 border-black comic-shadow-black">
            <Brain className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black font-heading text-white uppercase tracking-wide">
                NEURAL MEMORY MATRIX
              </h2>
              <StatusBadge label="LONG-TERM RECALL ACTIVE" variant="cyan" size="sm" />
            </div>
            <p className="text-sm font-sans text-slate-300">
              Personalized user preferences, coding habits, and persistent facts injected into LLM context.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D2FF] text-black font-black font-heading uppercase text-sm border-2 border-black comic-shadow-black hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        >
          <Plus className="w-5 h-5" />
          <span>INJECT MEMORY NODE</span>
        </button>
      </div>

      {/* Memory Nodes List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {memories.map((mem) => (
          <div
            key={mem.id}
            className="p-5 bg-[#121625] border-2 border-black rounded-xl comic-shadow-black space-y-3 relative group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase text-[#FFE600] px-2.5 py-0.5 rounded bg-black/60 border border-black">
                {mem.category.replace('_', ' ')}
              </span>
              <button
                onClick={() => deleteMemoryNode(mem.id)}
                className="opacity-60 hover:opacity-100 p-1.5 rounded hover:bg-rose-500/20 text-rose-400 transition-all"
                title="Forget memory"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h4 className="font-bold font-heading text-slate-100 text-base mb-1">{mem.key}</h4>
              <p className="text-sm text-cyan-300 font-mono bg-[#0b0d14] p-3 rounded-lg border border-slate-800">
                {mem.value}
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60">
              <span className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Confidence: {(mem.confidence * 100).toFixed(0)}%
              </span>
              <span>Updated: {mem.lastUpdated}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal to Add Memory Node */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <form
            onSubmit={handleAddMemory}
            className="w-full max-w-lg bg-[#0e111a] border-3 border-black rounded-2xl comic-shadow-yellow p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <h3 className="font-black font-heading text-lg text-white uppercase flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FFE600]" /> INJECT MEMORY NODE
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">MEMORY TITLE / KEY</label>
                <input
                  type="text"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="e.g. Primary Deployment Target"
                  className="w-full p-3 bg-[#131724] border-2 border-black rounded-xl text-white font-sans text-sm focus:outline-none focus:border-[#FFE600]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">FACT / PREFERENCE VALUE</label>
                <textarea
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder="e.g. Always generate Docker Compose v3 configurations with health check scripts."
                  rows={3}
                  className="w-full p-3 bg-[#131724] border-2 border-black rounded-xl text-white font-sans text-sm focus:outline-none focus:border-[#FFE600] resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">CATEGORY</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full p-3 bg-[#131724] border-2 border-black rounded-xl text-white font-sans text-sm focus:outline-none focus:border-[#FFE600]"
                >
                  <option value="user_preference">User Preference</option>
                  <option value="system_fact">System Fact</option>
                  <option value="code_snippet">Code Pattern</option>
                  <option value="project_context">Project Context</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-slate-300 font-mono text-xs border border-black"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#FFE600] text-black font-black font-heading text-sm border-2 border-black comic-shadow-black"
              >
                <Check className="w-4 h-4" /> SAVE TO VECTOR STORE
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
