'use client';

import { useCallback, useRef, useState } from 'react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  label?: string;
  hint?: string;
}

export function FileUpload({
  onFileSelect,
  accept = '.pdf',
  maxSize = 5242880, // 5MB
  label = 'Seu Currículo (PDF)',
  hint = 'Máximo 5MB',
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const validateFile = useCallback(async (file: File): Promise<boolean> => {
    if (file.size > maxSize) {
      setError(`Arquivo muito grande. Máximo ${maxSize / 1024 / 1024}MB.`);
      return false;
    }
    // Check PDF magic bytes (%PDF-) instead of trusting file.type
    try {
      const slice = await file.slice(0, 5).arrayBuffer();
      const header = new Uint8Array(slice);
      const isPdf =
        header[0] === 0x25 && // %
        header[1] === 0x50 && // P
        header[2] === 0x44 && // D
        header[3] === 0x46 && // F
        header[4] === 0x2d;   // -
      if (!isPdf) {
        setError('Por favor, selecione um arquivo PDF válido.');
        return false;
      }
    } catch {
      setError('Não foi possível validar o arquivo. Tente novamente.');
      return false;
    }
    setError(null);
    return true;
  }, [maxSize]);

  const handleDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        if (await validateFile(file)) {
          setSelectedFile(file);
          onFileSelect(file);
        }
      }
    },
    [onFileSelect, validateFile]
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.currentTarget.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (await validateFile(file)) {
          setSelectedFile(file);
          onFileSelect(file);
        }
      }
    },
    [onFileSelect, validateFile]
  );

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-2">
      {label && <label className="block font-semibold text-dark">{label}</label>}

      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed p-8 rounded-md text-center cursor-pointer transition-colors duration-200 ${
          isDragging
            ? 'border-coral bg-coral bg-opacity-5'
            : 'border-border hover:border-coral hover:bg-coral hover:bg-opacity-5'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileSelect}
          className="hidden"
          aria-label="Upload file"
        />

        {selectedFile ? (
          <div className="flex items-center justify-center gap-2 text-sage">
            <span className="text-xl">✓</span>
            <span className="font-semibold">{selectedFile.name}</span>
          </div>
        ) : (
          <>
            <p className="font-semibold mb-1">📁 Clique ou arraste seu PDF aqui</p>
            <p className="text-sm text-gray-500">{hint}</p>
          </>
        )}
      </div>

      {error && <p className="text-coral text-sm font-semibold">{error}</p>}
    </div>
  );
}
