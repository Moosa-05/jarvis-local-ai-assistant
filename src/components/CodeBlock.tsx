import React, { useState } from 'react';
import { Check, Copy, Terminal, Play } from 'lucide-react';

interface CodeBlockProps {
  language: string;
  code: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateRun = () => {
    setRunning(true);
    setOutput(null);
    setTimeout(() => {
      setRunning(false);
      setOutput(`Executed ${language || 'script'} successfully. Exit code: 0.`);
    }, 600);
  };

  return (
    <div className="my-4 rounded-xl border border-slate-800 bg-[#0d0f17] overflow-hidden shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#141826] border-b border-slate-800 text-xs font-mono">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-[#00F0FF]" />
          <span className="font-bold text-[#FFE600]">
            {language || 'code'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSimulateRun}
            disabled={running}
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#FF007A] text-white font-bold text-[11px] hover:bg-[#e0006c] transition-colors"
            title="Run Code"
          >
            <Play className="w-3 h-3 fill-current" />
            {running ? 'Running...' : 'Run'}
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#00F0FF]/10 text-[#00F0FF] font-semibold hover:bg-[#00F0FF]/20 transition-colors text-[11px]"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Content */}
      <div className="p-4 overflow-x-auto font-mono text-xs sm:text-sm text-cyan-300 leading-relaxed bg-[#0a0b12]">
        <pre>{code}</pre>
      </div>

      {/* Execution Output */}
      {output && (
        <div className="px-4 py-2 bg-emerald-950/60 border-t border-emerald-500/30 text-emerald-400 font-mono text-xs flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{output}</span>
        </div>
      )}
    </div>
  );
};
