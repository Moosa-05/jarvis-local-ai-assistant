import React, { useState, useRef, useEffect } from 'react';
import { useJarvis } from '../context/JarvisContext';
import { AttachedFile } from '../types';
import { FileCard } from './FileCard';
import { extractFile } from '../utils/fileExtractor';
import { Paperclip, Mic, Trash2, ArrowUp, AlertCircle, Loader2 } from 'lucide-react';

export const PromptInput: React.FC = () => {
  const { sendMessage } = useJarvis();
  const [input, setInput] = useState('');
  const [pendingFiles, setPendingFiles] = useState<AttachedFile[]>([]);
  const [isReadingFiles, setIsReadingFiles] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [input]);

  const handleSend = () => {
    if ((!input.trim() && pendingFiles.length === 0) || isReadingFiles) return;
    sendMessage(input, pendingFiles);
    setInput('');
    setPendingFiles([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const fileList = Array.from(e.target.files);
    setIsReadingFiles(true);

    try {
      const extractedFiles = await Promise.all(
        fileList.map((f, i) => extractFile(f, `attach-${Date.now()}-${i}`))
      );
      setPendingFiles((prev) => [...prev, ...extractedFiles]);
    } catch (err: any) {
      setSpeechError(`Error reading attached file: ${err.message || String(err)}`);
      setTimeout(() => setSpeechError(null), 4000);
    } finally {
      setIsReadingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (id: string) => {
    setPendingFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const toggleMic = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError('Speech recognition is not supported in this browser.');
      setTimeout(() => setSpeechError(null), 3000);
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error !== 'no-speech') {
          setSpeechError(`Speech recognition error: ${event.error}`);
          setTimeout(() => setSpeechError(null), 3000);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechError('Failed to start speech recognition.');
      setTimeout(() => setSpeechError(null), 3000);
    }
  };

  return (
    <div className="relative px-4 pb-5 pt-2 bg-transparent">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        multiple
        accept=".pdf,.docx,.doc,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.py,.js,.ts,.tsx,.jsx,.rs,.go,.cpp,.c,.h,.java,.cs,.kt,.html,.css,.scss,.json,.yaml,.yml,.sql,.toml,.sh"
        className="hidden"
      />

      <div className="w-full max-w-4xl mx-auto space-y-2">
        {/* Error Notification */}
        {speechError && (
          <div className="flex items-center gap-2 p-2 bg-rose-950/80 border border-rose-500/50 rounded-xl text-rose-300 text-xs font-mono">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{speechError}</span>
          </div>
        )}

        {/* Reading Files Loading State or Pending Files Preview */}
        {(pendingFiles.length > 0 || isReadingFiles) && (
          <div className="flex flex-wrap items-center gap-2 p-2 bg-[#121522] border border-slate-800 rounded-xl shadow-lg">
            {pendingFiles.map((file) => (
              <FileCard key={file.id} file={file} onDelete={handleRemoveFile} compact />
            ))}
            {isReadingFiles && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-[#00F0FF]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F0FF]" />
                <span>Extracting file contents...</span>
              </div>
            )}
          </div>
        )}

        {/* Floating Input Box */}
        <div className="relative flex flex-col bg-[#121522]/95 backdrop-blur-md border border-slate-700/80 rounded-2xl transition-all shadow-[0_8px_30px_rgb(0,0,0,0.5)] focus-within:border-[#00F0FF]/60">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? "Listening (speak now)..." : "Ask Jarvis anything..."}
            rows={1}
            className="w-full bg-transparent px-4 pt-3.5 pb-2 text-slate-100 placeholder-slate-500 font-sans text-sm sm:text-base focus:outline-none resize-none min-h-[48px] max-h-[140px]"
          />

          {/* Action Toolbar */}
          <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
            <div className="flex items-center gap-1">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isReadingFiles}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#00F0FF] hover:bg-slate-800/80 transition-colors disabled:opacity-50"
                title="Attach Files (Images, PDF, DOCX, Code, Text)"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                onClick={toggleMic}
                className={`p-1.5 rounded-lg transition-colors ${
                  isListening
                    ? 'text-[#FF007A] bg-[#FF007A]/10 animate-pulse'
                    : 'text-slate-400 hover:text-[#FFE600] hover:bg-slate-800/80'
                }`}
                title={isListening ? "Listening..." : "Voice Input (English)"}
              >
                <Mic className="w-4 h-4" />
              </button>

              {input && (
                <button
                  onClick={() => setInput('')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-colors"
                  title="Clear"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Send Button */}
            <button
              onClick={handleSend}
              disabled={(!input.trim() && pendingFiles.length === 0) || isReadingFiles}
              className={`p-2 rounded-xl transition-all ${
                (input.trim() || pendingFiles.length > 0) && !isReadingFiles
                  ? 'bg-[#FFE600] text-black hover:bg-[#FFD000] shadow-sm'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'
              }`}
              title="Send Message"
            >
              <ArrowUp className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
