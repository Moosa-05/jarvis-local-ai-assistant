import React, { useState } from 'react';
import { Message } from '../types';
import { CodeBlock } from './CodeBlock';
import { FileCard } from './FileCard';
import { Copy, Check, RefreshCw, Cpu, User, Volume2, ExternalLink } from 'lucide-react';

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

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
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

      const utterance = new SpeechSynthesisUtterance(message.content.replace(/```[\s\S]*?```/g, 'Code block skipped.'));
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
        return <strong key={i} className="font-bold text-white select-text">{token.slice(2, -2)}</strong>;
      }
      if (token.startsWith('*') && token.endsWith('*')) {
        return <em key={i} className="italic text-slate-200 select-text">{token.slice(1, -1)}</em>;
      }
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={i}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00F0FF] underline hover:text-[#FFE600] inline-flex items-center gap-0.5 select-text"
          >
            {linkMatch[1]}
            <ExternalLink className="w-3 h-3 inline" />
          </a>
        );
      }
      return <span key={i} className="select-text">{token}</span>;
    });
  };

  // Markdown Code Splitter
  const parseMarkdown = (content: string): Part[] => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts: Part[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1] || 'text';
      const code = match[2] || '';
      const textBefore = content.slice(lastIndex, match.index);

      if (textBefore) {
        parts.push({ type: 'text', content: textBefore });
      }

      parts.push({ type: 'code', language, code });
      lastIndex = match.index + match[0].length;
    }

    const remainingText = content.slice(lastIndex);
    if (remainingText) {
      parts.push({ type: 'text', content: remainingText });
    }

    return parts;
  };

  // Markdown Table helper renderer
  const renderMarkdownTable = (lines: string[], startIndex: number): { element: React.ReactNode; nextIndex: number } | null => {
    const headerLine = lines[startIndex];
    const dividerLine = lines[startIndex + 1];

    if (!headerLine || !dividerLine || !dividerLine.includes('---')) return null;

    const parseRow = (line: string) => line.split('|').map((cell) => cell.trim()).filter((cell) => cell.length > 0);
    const headers = parseRow(headerLine);
    if (headers.length === 0) return null;

    const rows: string[][] = [];
    let idx = startIndex + 2;
    while (idx < lines.length && lines[idx].includes('|')) {
      const row = parseRow(lines[idx]);
      if (row.length > 0) rows.push(row);
      idx++;
    }

    const element = (
      <div key={`table-${startIndex}`} className="my-4 overflow-x-auto rounded-lg border border-slate-800">
        <table className="min-w-full text-sm font-sans text-left border-collapse">
          <thead className="bg-[#141826] text-[#00F0FF] font-mono text-xs uppercase border-b border-slate-800">
            <tr>
              {headers.map((h, i) => (
                <th key={i} className="px-4 py-2.5 font-bold border-r border-slate-800 last:border-r-0 select-text">
                  {renderInlineText(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 bg-[#0d0f17]">
            {rows.map((r, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-900/50">
                {r.map((cell, cIdx) => (
                  <td key={cIdx} className="px-4 py-2 text-slate-200 border-r border-slate-800/60 last:border-r-0 select-text">
                    {renderInlineText(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    return { element, nextIndex: idx };
  };

  const renderContentParts = (content: string) => {
    const parts = parseMarkdown(content);

    return parts.map((part, index) => {
      if (part.type === 'code') {
        return <CodeBlock key={index} language={part.language} code={part.code} />;
      }

      const lines = part.content.split('\n');
      const renderedLines: React.ReactNode[] = [];
      let i = 0;

      while (i < lines.length) {
        const line = lines[i];

        // Markdown Table Check
        if (line.includes('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
          const tableResult = renderMarkdownTable(lines, i);
          if (tableResult) {
            renderedLines.push(tableResult.element);
            i = tableResult.nextIndex;
            continue;
          }
        }

        // Headings
        if (line.startsWith('# ')) {
          renderedLines.push(
            <h1 key={i} className="text-2xl font-bold font-heading text-[#FFE600] mt-4 mb-2 select-text">
              {renderInlineText(line.replace('# ', ''))}
            </h1>
          );
          i++;
          continue;
        }
        if (line.startsWith('## ')) {
          renderedLines.push(
            <h2 key={i} className="text-xl font-bold font-heading text-[#00F0FF] mt-3 mb-2 select-text">
              {renderInlineText(line.replace('## ', ''))}
            </h2>
          );
          i++;
          continue;
        }
        if (line.startsWith('### ')) {
          renderedLines.push(
            <h3 key={i} className="text-lg font-bold font-heading text-[#FF007A] mt-3 mb-1 select-text">
              {renderInlineText(line.replace('### ', ''))}
            </h3>
          );
          i++;
          continue;
        }
        if (line.startsWith('#### ')) {
          renderedLines.push(
            <h4 key={i} className="text-base font-bold font-heading text-slate-200 mt-2 mb-1 select-text">
              {renderInlineText(line.replace('#### ', ''))}
            </h4>
          );
          i++;
          continue;
        }

        // Blockquotes
        if (line.startsWith('> ')) {
          renderedLines.push(
            <blockquote key={i} className="my-2 p-3 bg-slate-900/80 border-l-3 border-[#FF007A] rounded-r-lg text-slate-300 italic font-mono text-sm select-text">
              {renderInlineText(line.replace('> ', ''))}
            </blockquote>
          );
          i++;
          continue;
        }

        // Bullet lists
        if (line.startsWith('- ') || line.startsWith('* ')) {
          renderedLines.push(
            <li key={i} className="ml-4 list-disc text-slate-200 select-text">
              {renderInlineText(line.replace(/^[-*]\s+/, ''))}
            </li>
          );
          i++;
          continue;
        }

        // Numbered lists
        const numMatch = line.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          renderedLines.push(
            <li key={i} className="ml-4 list-decimal text-slate-200 select-text">
              {renderInlineText(numMatch[2])}
            </li>
          );
          i++;
          continue;
        }

        if (!line.trim()) {
          renderedLines.push(<div key={i} className="h-1" />);
        } else {
          renderedLines.push(<p key={i} className="select-text">{renderInlineText(line)}</p>);
        }

        i++;
      }

      return (
        <div key={index} className="space-y-2 text-slate-100 leading-relaxed font-sans text-base select-text">
          {renderedLines}
        </div>
      );
    });
  };

  return (
    <div className={`flex items-start gap-3 sm:gap-4 my-6 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`shrink-0 w-9 h-9 rounded-xl border border-black flex items-center justify-center font-bold text-xs shadow-sm select-none ${
          isUser ? 'bg-[#FF007A] text-white' : 'bg-[#FFE600] text-black'
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
      </div>

      {/* Bubble Container */}
      <div className={`flex flex-col max-w-[85%] sm:max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Header line */}
        <div className="flex items-center gap-2 mb-1 px-1 select-none">
          <span className="font-mono text-xs font-semibold text-slate-400">
            {isUser ? 'You' : 'Jarvis'}
          </span>
          <span className="text-[10px] font-mono text-slate-500">{message.timestamp}</span>
        </div>

        {/* Message Card */}
        <div
          className={`rounded-2xl p-4 sm:p-5 border transition-all ${
            isUser
              ? 'bg-[#182035] text-slate-100 border-[#00F0FF]/30 shadow-md'
              : 'bg-[#111422] text-slate-100 border-slate-800 shadow-sm border-l-2 border-l-[#FFE600]'
          }`}
        >
          {/* Attached Files */}
          {message.attachedFiles && message.attachedFiles.length > 0 && (
            <div className="mb-3 space-y-2 select-none">
              <p className="text-xs font-mono font-bold text-[#00F0FF]">
                Attached Files ({message.attachedFiles.length}):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {message.attachedFiles.map((file) => (
                  <FileCard key={file.id} file={file} compact />
                ))}
              </div>
            </div>
          )}

          {/* Formatted Content */}
          <div className="prose prose-invert max-w-none select-text whitespace-pre-wrap">{renderContentParts(message.content)}</div>

          {/* Footer Bar for User Messages */}
          {isUser && (
            <div className="mt-2.5 pt-2 border-t border-slate-700/40 flex items-center justify-end text-xs font-mono text-slate-400 select-none">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition-colors"
                title="Copy user prompt"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[11px] text-emerald-400 font-bold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[11px] font-mono">Copy Prompt</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Footer Bar for Assistant Messages */}
          {!isUser && (
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs font-mono text-slate-400 select-none">
              {message.stats ? (
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span>{message.stats.totalTokens} tokens</span>
                  <span>•</span>
                  <span className="text-[#00F0FF]">{message.stats.tokensPerSecond} t/s</span>
                </div>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleTTS}
                  className={`p-1 rounded hover:bg-slate-800 transition-colors ${
                    speaking ? 'text-[#FF007A]' : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Listen"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleCopy}
                  className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1"
                  title="Copy response"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-[11px] text-emerald-400 font-bold font-mono">Copied!</span>
                    </>
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>

                {onRetry && (
                  <button
                    onClick={() => onRetry(message.content)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                    title="Retry"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
