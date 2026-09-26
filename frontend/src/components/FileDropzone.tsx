import React, { useRef, useState } from 'react';
import { UploadCloud, FileAudio, FileImage, X } from 'lucide-react';

interface FileDropzoneProps {
  accept: string;
  label: string;
  subtext: string;
  iconType?: 'audio' | 'image';
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  maxSizeBytes?: number;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  accept,
  label,
  subtext,
  iconType = 'audio',
  selectedFile,
  onFileSelect,
  maxSizeBytes = 50 * 1024 * 1024,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  };

  const validateAndSet = (file: File) => {
    setError(null);
    if (maxSizeBytes && file.size > maxSizeBytes) {
      setError(`File exceeds max size (${(maxSizeBytes / (1024 * 1024)).toFixed(0)}MB)`);
      return;
    }
    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSet(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSet(e.target.files[0]);
    }
  };

  const Icon = iconType === 'image' ? FileImage : FileAudio;

  return (
    <div className="w-full">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />

      {selectedFile ? (
        <div className="glass-card p-4 flex items-center justify-between border-cyan-500/40 bg-cyan-950/20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{selectedFile.name}</p>
              <p className="text-xs text-slate-400 font-mono">
                {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type || 'audio/wav'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFileSelect(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
            isDragging
              ? 'border-cyan-400 bg-cyan-950/30 scale-[1.01]'
              : 'border-slate-800 hover:border-slate-700 bg-dark-900/50 hover:bg-dark-900'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-dark-800 border border-slate-700 mx-auto flex items-center justify-center text-slate-400 group-hover:text-cyan-400 mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-slate-200">{label}</p>
          <p className="text-xs text-slate-500 mt-1">{subtext}</p>
          {error && <p className="text-xs text-rose-400 mt-2 font-medium">{error}</p>}
        </div>
      )}
    </div>
  );
};
