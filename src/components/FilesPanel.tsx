import React, { useState, useRef } from 'react';
import { useJarvis } from '../context/JarvisContext';
import { AttachedFile } from '../types';
import { FileCard } from './FileCard';
import { StatusBadge } from './StatusBadge';
import { Folder, Upload, Search, Trash2, Database, Sparkles, Layers } from 'lucide-react';

export const FilesPanel: React.FC = () => {
  const { files, uploadFiles, deleteFile } = useJarvis();
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredFiles = files.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const fileList = Array.from(e.target.files);

    const newFiles: AttachedFile[] = fileList.map((f, i) => {
      const ext = f.name.split('.').pop()?.toLowerCase() || '';
      let type: AttachedFile['type'] = 'text';
      if (['pdf'].includes(ext)) type = 'pdf';
      else if (['ts', 'tsx', 'js', 'py', 'rs', 'json', 'html', 'css'].includes(ext)) type = 'code';
      else if (['doc', 'docx'].includes(ext)) type = 'doc';
      else if (['png', 'jpg', 'webp', 'svg'].includes(ext)) type = 'image';

      return {
        id: `file-up-${Date.now()}-${i}`,
        name: f.name,
        size: `${(f.size / 1024).toFixed(1)} KB`,
        type,
        contentPreview: `File ${f.name} ingested into local RAG vector store.`,
      };
    });

    uploadFiles(newFiles);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#090b12] p-6 space-y-6 overflow-y-auto bg-halftone">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        multiple
        className="hidden"
      />

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-[#0f121d] border-3 border-black rounded-2xl comic-shadow-cyan">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-[#00F0FF] text-black border-2 border-black comic-shadow-black">
            <Folder className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black font-heading text-white uppercase tracking-wide">
                DOCUMENT & FILE LIBRARY
              </h2>
              <StatusBadge label="RAG ACTIVE" variant="magenta" size="sm" />
            </div>
            <p className="text-sm font-sans text-slate-300">
              Manage indexed documents, codebases, PDFs, and data files for local RAG retrieval.
            </p>
          </div>
        </div>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FFE600] hover:bg-[#FFD000] text-black font-black font-heading uppercase text-sm border-2 border-black comic-shadow-black hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        >
          <Upload className="w-5 h-5" />
          <span>INGEST NEW FILE</span>
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-[#121625] border-2 border-black rounded-xl comic-shadow-black flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-400 uppercase">INDEXED FILES</p>
            <p className="text-2xl font-black font-heading text-[#00F0FF]">{files.length}</p>
          </div>
          <Layers className="w-6 h-6 text-[#00F0FF]" />
        </div>

        <div className="p-4 bg-[#121625] border-2 border-black rounded-xl comic-shadow-black flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-400 uppercase">VECTOR EMBEDDINGS</p>
            <p className="text-2xl font-black font-heading text-[#FFE600]">1,420 Chunks</p>
          </div>
          <Database className="w-6 h-6 text-[#FFE600]" />
        </div>

        <div className="p-4 bg-[#121625] border-2 border-black rounded-xl comic-shadow-black flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-400 uppercase">EMBEDDING MODEL</p>
            <p className="text-lg font-bold font-heading text-[#FF007A]">nomic-embed-text</p>
          </div>
          <Sparkles className="w-6 h-6 text-[#FF007A]" />
        </div>
      </div>

      {/* Search & Action Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search indexed files by name..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#121522] border-2 border-black rounded-xl text-slate-100 placeholder-slate-500 font-sans text-sm focus:outline-none focus:border-[#00F0FF]"
          />
        </div>
      </div>

      {/* File List Grid */}
      {filteredFiles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFiles.map((file) => (
            <FileCard key={file.id} file={file} onDelete={deleteFile} />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center border-2 border-dashed border-slate-800 rounded-2xl">
          <p className="text-slate-400 font-mono text-sm">NO MATCHING FILES FOUND IN VECTOR INDEX.</p>
        </div>
      )}
    </div>
  );
};
