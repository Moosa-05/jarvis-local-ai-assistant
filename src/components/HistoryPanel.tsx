import React from 'react';
import { useJarvis } from '../context/JarvisContext';
import { StatusBadge } from './StatusBadge';
import { History, Clock, MessageSquare, Cpu, BarChart3 } from 'lucide-react';

export const HistoryPanel: React.FC = () => {
  const { conversations, selectConversation } = useJarvis();

  const totalMessages = conversations.reduce((acc, c) => acc + c.messages.length, 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#090b12] p-6 space-y-6 overflow-y-auto bg-halftone">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-[#0f121d] border-2 border-black rounded-2xl comic-shadow-magenta">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-[#FF007A] text-white border-2 border-black comic-shadow-black">
            <History className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black font-heading text-white uppercase tracking-wide">
                SESSION HISTORY & AUDIT LOG
              </h2>
              <StatusBadge label="LOCAL TIMELINE" variant="yellow" size="sm" />
            </div>
            <p className="text-sm font-sans text-slate-300">
              Audit log of past conversations and local session records.
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-[#121625] border-2 border-black rounded-xl comic-shadow-black flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-400 uppercase">TOTAL SESSIONS</p>
            <p className="text-2xl font-black font-heading text-[#FF007A]">{conversations.length}</p>
          </div>
          <MessageSquare className="w-6 h-6 text-[#FF007A]" />
        </div>

        <div className="p-4 bg-[#121625] border-2 border-black rounded-xl comic-shadow-black flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-400 uppercase">TOTAL MESSAGES EXCHANGED</p>
            <p className="text-2xl font-black font-heading text-[#00F0FF]">{totalMessages}</p>
          </div>
          <Cpu className="w-6 h-6 text-[#00F0FF]" />
        </div>
      </div>

      {/* Timeline List */}
      <div className="space-y-3">
        <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#00F0FF]" /> TIMELINE RECORD
        </h3>

        {conversations.length > 0 ? (
          <div className="space-y-3">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => selectConversation(conv.id)}
                className="flex items-center justify-between p-4 bg-[#121522] hover:bg-[#181d2e] border-2 border-black rounded-xl comic-shadow-black transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-[#FFE600] group-hover:bg-[#FFE600] group-hover:text-black transition-colors">
                    <Clock className="w-4 h-4" />
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold font-heading text-slate-100 text-sm truncate group-hover:text-[#00F0FF] transition-colors">
                      {conv.title}
                    </h4>
                    <p className="text-xs font-mono text-slate-400">
                      {conv.messages.length} messages • Created {conv.createdAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge label={conv.model || 'Model'} variant="cyan" size="sm" dotPulse={false} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-[#121522] border-2 border-dashed border-slate-800 rounded-xl text-slate-400 font-mono text-xs">
            NO CONVERSATION SESSIONS RECORDED YET.
          </div>
        )}
      </div>
    </div>
  );
};
