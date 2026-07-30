import React, { useState } from 'react';
import { Message } from '../types';
import { CodeBlock } from './CodeBlock';
import { FileCard } from './FileCard';
import { formatModelBadge } from '../utils/modelRouter';
import { Copy, Check, RefreshCw, Cpu, User, Volume2, ExternalLink, Zap } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
  onRetry?: (content: string) => void;
}

type Part =
  | { type: 'code'; language: string; code: string }
  | { type: 'text'; content: string };

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onRetry }) => {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const isUser = message.sender === 'user';

  // Clean user display text if document context is embedded in userMessage.content
  const rawText = message.content || '';
  let displayContent = rawText;
  if (isUser && rawText.includes('--- END FILE CONTENT ---')) {
    const afterDoc = rawText.split('--- END FILE CONTENT ---').pop()?.trim() || '';
    // Show the user's actual typed text; if empty, show attached file names
    displayContent = afterDoc || (
      message.attachedFiles && message.attachedFiles.length > 0
        ? `[${message.attachedFiles.map(f => f.name).join(', ')}]`
        : rawText
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(displayContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTTS = () => {
    if ('speechSynthesis' in window) {
      if (speaking) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(displayContent.replace(/```[\s\S]*?```/g, 'Code block skipped.'));
      utterance.rate = 1.0;
      utterance.pitch = 0.9;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);

      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Inline formatting helper for bold, italic, inline code, and links
  const renderInlineText = (text: string): React.ReactNode => {
    const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);

    return tokens.map((token, i) => {
      if (token.startsWith('`') && token.endsWith('`')) {
        return (
          <code key={i} className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-900 text-[#00F0FF] border border-slate-800 select-text">
            {token.slice(1, -1)}
          </code>
        );
      }
      if (token.startsWith('**') && token.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-slate-100 select-text">
            {token.slice(2, -2)}
          </strong>
        );
      }
      if (token.startsWith('*') && token.endsWith('*') && !token.startsWith('**')) {
        return (
          <em key={i} className="italic text-slate-300 select-text">
            {token.slice(1, -1)}
          </em>
        );
      }
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={i}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00F0FF] hover:underline inline-flex items-baseline gap-0.5 select-text"
          >
            {linkMatch[1]}
            <ExternalLink className="w-3 h-3 inline" />
          </a>
        );
      }
      return token;
    });
  };

  // Parse markdown code blocks vs plain text
  const parseContent = (content: string): Part[] => {
    const parts: Part[] = [];
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;

    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.slice(lastIndex, match.index),
        });
      }

      parts.push({
        type: 'code',
        language: match[1] || 'plaintext',
        code: match[2].trim(),
      });

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push({
        type: 'text',
        content: content.slice(lastIndex),
      });
    }

    return parts;
  };

  const renderTextContent = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, lineIdx) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('# ')) {
        return (
          <h1 key={lineIdx} className="text-xl font-bold text-slate-100 my-2 pb-1 border-b border-slate-800/60 select-text">
            {renderInlineText(trimmed.slice(2))}
          </h1>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h2 key={lineIdx} className="text-lg font-semibold text-slate-100 my-1.5 select-text">
            {renderInlineText(trimmed.slice(3))}
          </h2>
        );
      }
      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={lineIdx} className="text-base font-medium text-slate-200 my-1 select-text">
            {renderInlineText(trimmed.slice(4))}
          </h3>
        );
      }

      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <li key={lineIdx} className="ml-4 list-disc text-slate-300 my-0.5 select-text">
            {renderInlineText(trimmed.slice(2))}
          </li>
        );
      }
      const numListMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numListMatch) {
        return (
          <li key={lineIdx} className="ml-4 list-decimal text-slate-300 my-0.5 select-text">
            {renderInlineText(numListMatch[2])}
          </li>
        );
      }

      if (trimmed.startsWith('> ')) {
        return (
          <blockquote key={lineIdx} className="border-l-2 border-[#00F0FF]/50 pl-3 py-1 my-1.5 text-slate-400 italic bg-[#00F0FF]/5 rounded-r select-text">
            {renderInlineText(trimmed.slice(2))}
          </blockquote>
        );
      }

      if (!trimmed) {
        return <div key={lineIdx} className="h-2" />;
      }

      return (
        <p key={lineIdx} className="my-1 text-slate-200 leading-relaxed select-text">
          {renderInlineText(line)}
        </p>
      );
    });
  };

  const parts = parseContent(displayContent);

  return (
    <div
      className={`flex flex-col my-3 transition-all duration-200 ${
        isUser ? 'items-end' : 'items-start'
      }`}
    >
      {/* Model Badge for Assistant Message */}
      {!isUser && message.model && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 mb-1.5 text-[11px] font-mono rounded-full bg-slate-900/80 border border-[#00F0FF]/20 text-[#00F0FF] shadow-sm backdrop-blur-sm">
          <Zap className="w-3 h-3 text-[#00F0FF] animate-pulse" />
          <span>Using: {formatModelBadge(message.model)}</span>
        </div>
      )}

      <div
        className={`group relative max-w-[85%] rounded-2xl p-4 shadow-lg transition-all duration-200 ${
          isUser
            ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-xs border border-cyan-400/30'
            : 'bg-slate-900/90 text-slate-200 rounded-bl-xs border border-slate-800/80 backdrop-blur-md hover:border-slate-700'
        }`}
      >
        {/* Header line for sender and timestamp */}
        <div className="flex items-center justify-between gap-3 mb-2 pb-1.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                isUser ? 'bg-white/20 text-white' : 'bg-[#00F0FF]/20 text-[#00F0FF]'
              }`}
            >
              {isUser ? <User className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
            </div>
            <span className="text-xs font-semibold tracking-wider uppercase opacity-80">
              {isUser ? 'You' : 'Jarvis'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono opacity-50">{message.timestamp}</span>

            {/* Actions for User or Assistant */}
            <div className="flex items-center gap-1">
              <button
                onClick={handleCopy}
                className="p-1 rounded hover:bg-white/10 transition-colors text-xs opacity-70 hover:opacity-100"
                title="Copy message"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>

              {!isUser && (
                <button
                  onClick={handleTTS}
                  className={`p-1 rounded hover:bg-white/10 transition-colors text-xs opacity-70 hover:opacity-100 ${
                    speaking ? 'text-[#00F0FF] animate-pulse' : ''
                  }`}
                  title="Read aloud"
                >
                  <Volume2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Attached Files display */}
        {message.attachedFiles && message.attachedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {message.attachedFiles.map((file) => (
              <FileCard key={file.id} file={file} compact />
            ))}
          </div>
        )}

        {/* Message Content */}
        {message.isThinking ? (
          <div className="flex items-center gap-2 py-2 text-slate-400 text-sm font-mono">
            <RefreshCw className="w-4 h-4 animate-spin text-[#00F0FF]" />
            <span>Jarvis is processing...</span>
          </div>
        ) : (
          <div className="space-y-2 text-sm leading-relaxed overflow-x-auto">
            {parts.map((part, idx) => {
              if (part.type === 'code') {
                return <CodeBlock key={idx} code={part.code} language={part.language} />;
              }
              return <div key={idx}>{renderTextContent(part.content)}</div>;
            })}
          </div>
        )}

        {/* Performance stats if present */}
        {message.stats && !message.isThinking && (
          <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-3 text-[10px] font-mono opacity-40">
            <span>Tokens: {message.stats.totalTokens}</span>
            <span>Speed: {message.stats.tokensPerSecond} t/s</span>
          </div>
        )}
      </div>
    </div>
  );
};
