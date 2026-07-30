import React from 'react';
import { AttachedFile } from '../types';
import { FileText, Code, FileSpreadsheet, Image as ImageIcon, X } from 'lucide-react';

interface FileCardProps {
  file: AttachedFile;
  onDelete?: (id: string) => void;
  compact?: boolean;
}

export const FileCard: React.FC<FileCardProps> = ({ file, onDelete, compact = false }) => {
  const getIcon = () => {
    switch (file.type) {
      case 'pdf':
        return <FileText className="w-4 h-4 text-[#FF007A]" />;
      case 'code':
        return <Code className="w-4 h-4 text-[#00F0FF]" />;
      case 'doc':
        return <FileSpreadsheet className="w-4 h-4 text-[#FFE600]" />;
      case 'image':
        return <ImageIcon className="w-4 h-4 text-emerald-400" />;
      default:
        return <FileText className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-2.5 rounded-lg border-2 border-black bg-[#151926] transition-all comic-shadow-black ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'p-3 text-sm'
      }`}
    >
      <div className="p-1.5 rounded-md bg-slate-900 border border-slate-700">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-100 truncate">{file.name}</p>
        {!compact && <p className="text-[10px] font-mono text-slate-400">{file.size} • {file.contentPreview ? 'Contents Extracted' : 'Image / Binary'}</p>}
      </div>

      {onDelete && (
        <button
          onClick={() => onDelete(file.id)}
          className="opacity-80 hover:opacity-100 p-1 rounded hover:bg-rose-500/20 text-rose-400 transition-colors"
          title="Remove file"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
