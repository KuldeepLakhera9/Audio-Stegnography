import React, { useId, useRef, useState } from 'react';
import { UploadCloud, FileAudio, FileImage, X, AlertCircle } from 'lucide-react';
import { formatBytes } from '../lib/wavUtils';

interface FileDropzoneProps {
  accept: string;
  label: string;
  subtext: string;
  iconType?: 'audio' | 'image';
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  maxSizeBytes?: number;
  metaSummary?: string;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  accept,
  label,
  subtext,
  iconType = 'audio',
  selectedFile,
  onFileSelect,
  maxSizeBytes = 50 * 1024 * 1024,
  metaSummary,
}) => {
  const inputId = useId();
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
      setError(`File exceeds maximum allowed size (${(maxSizeBytes / (1024 * 1024)).toFixed(0)} MB).`);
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
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="visually-hidden"
      />

      {selectedFile ? (
        <div className="rounded-xl p-4 flex items-center justify-between gap-3 border border-teal-200 bg-teal-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-teal-200 text-teal-700 flex items-center justify-center shrink-0 shadow-sm">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
              <p className="text-xs text-slate-600 font-mono truncate tabular-nums">
                {formatBytes(selectedFile.size)}
                {metaSummary ? ` • ${metaSummary}` : ` • ${selectedFile.type || 'audio/wav'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-800 hover:bg-teal-100/80 transition-colors"
            >
              Replace
            </button>
            <button
              type="button"
              aria-label={`Remove ${selectedFile.name}`}
              onClick={(e) => {
                e.stopPropagation();
                onFileSelect(null);
                setError(null);
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`block border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-150 ${
            isDragging
              ? 'border-teal-600 bg-teal-50/80 ring-4 ring-teal-600/10'
              : 'border-slate-300 hover:border-teal-600/60 bg-slate-50/80 hover:bg-white'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 shadow-sm mx-auto flex items-center justify-center text-teal-700 mb-3">
            <UploadCloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="block text-sm font-semibold text-slate-800">{label}</span>
          <span className="block text-xs text-slate-500 mt-1">{subtext}</span>
        </label>
      )}

      {error && (
        <div role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-rose-700 font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
