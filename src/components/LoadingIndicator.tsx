import React from 'react';
import { Cpu } from 'lucide-react';

export const LoadingIndicator: React.FC = () => {
  return (
    <div className="flex items-start gap-3 sm:gap-4 my-6">
      <div className="shrink-0 w-9 h-9 rounded-xl border border-black bg-[#FFE600] text-black flex items-center justify-center font-bold text-xs shadow-sm">
        <Cpu className="w-4 h-4 animate-pulse" />
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#111422] p-4 text-slate-100 shadow-sm border-l-2 border-l-[#FFE600] flex items-center gap-3">
        <div className="flex space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-[#00F0FF] animate-bounce [animation-delay:-0.3s]" />
          <span className="w-2 h-2 rounded-full bg-[#FFE600] animate-bounce [animation-delay:-0.15s]" />
          <span className="w-2 h-2 rounded-full bg-[#FF007A] animate-bounce" />
        </div>
        <span className="font-sans text-sm text-slate-400 font-medium">
          Thinking...
        </span>
      </div>
    </div>
  );
};
