import React from 'react';
import { useJarvis } from '../context/JarvisContext';
import { NavTab } from '../types';
import {
  MessageSquare,
  Folder,
  Brain,
  History,
  Settings,
  Plus,
  Pin,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Cpu,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    conversations,
    activeConversationId,
    selectConversation,
    createNewConversation,
    deleteConversation,
    togglePinConversation,
    activeTab,
    setActiveTab,
    sidebarCollapsed,
    toggleSidebar,
    settings,
  } = useJarvis();

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'chat', label: 'Conversations', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'files', label: 'Files Library', icon: <Folder className="w-4 h-4" /> },
    { id: 'memory', label: 'Memory', icon: <Brain className="w-4 h-4" /> },
    { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <aside
      className={`relative flex flex-col h-full bg-[#0d0f17] border-r border-slate-800/80 transition-all duration-300 z-20 select-none ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Header: Collapse Toggle & App Title */}
      <div className="p-3 border-b border-slate-800/80 flex items-center justify-between">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2 px-1">
            <span className="font-comic font-black text-sm text-[#FFE600] tracking-wider">
              JARVIS OS
            </span>
          </div>
        )}

        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors ml-auto"
          title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* New Chat Button */}
      <div className="p-3">
        <button
          onClick={createNewConversation}
          className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FFE600] hover:bg-[#FFD000] text-black font-bold font-heading uppercase text-xs border border-black comic-shadow-black hover:translate-y-[-1px] transition-all ${
            sidebarCollapsed ? 'px-0' : ''
          }`}
          title="New Chat"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          {!sidebarCollapsed && <span>New Chat</span>}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="px-2 py-1 space-y-0.5 border-b border-slate-800/60">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-sans transition-all ${
                isActive
                  ? 'bg-[#151a29] text-[#00F0FF] font-semibold border-l-2 border-l-[#00F0FF]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
              title={item.label}
            >
              <span className={isActive ? 'text-[#00F0FF]' : 'text-slate-400'}>{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Conversations Stream List */}
      {!sidebarCollapsed && (
        <div className="flex-1 flex flex-col min-h-0 p-2 space-y-1 overflow-hidden">
          <div className="px-2 py-1 text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider">
            Recent Chats
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {conversations.map((conv) => {
              const isActive = activeConversationId === conv.id && activeTab === 'chat';

              return (
                <div
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={`group relative flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#141928] border-slate-700 text-white font-medium shadow-sm'
                      : 'bg-transparent border-transparent hover:bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <MessageSquare
                      className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#00F0FF]' : 'text-slate-500'}`}
                    />
                    <span className="text-xs truncate leading-snug">{conv.title}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinConversation(conv.id);
                      }}
                      className={`p-1 rounded hover:bg-slate-800 ${
                        conv.isPinned ? 'text-[#FFE600]' : 'text-slate-500'
                      }`}
                      title={conv.isPinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className="w-3 h-3" />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConversation(conv.id);
                      }}
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sidebar Footer */}
      {!sidebarCollapsed && (
        <div className="p-3 border-t border-slate-800/80 bg-[#0b0c13]">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Cpu className="w-3.5 h-3.5 text-[#00F0FF]" /> {settings.selectedModel}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
