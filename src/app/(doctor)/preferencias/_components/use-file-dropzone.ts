'use client';

import { useCallback, useState, type DragEvent } from 'react';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

interface Options {
  onFile: (file: File) => void;
  onError?: (message: string) => void;
}

/**
 * Hook que devolve handlers `getDropzoneProps()` pra anexar em qualquer
 * elemento e transformá-lo em zona de drop pra imagem (jpg/png/webp 5MB).
 * Estado `isOver` indica visualmente o highlight.
 */
export function useFileDropzone({ onFile, onError }: Options) {
  const [isOver, setIsOver] = useState(false);

  const handleDragEnter = useCallback((e: DragEvent<HTMLElement>) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    setIsOver(true);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLElement>) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLElement>) => {
    // só remove highlight se sair do elemento (não ao entrar em filho)
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      setIsOver(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (!ALLOWED_TYPES.has(file.type)) {
        onError?.('Formato não permitido (use jpg, png ou webp)');
        return;
      }
      if (file.size > MAX_BYTES) {
        onError?.('Arquivo maior que 5 MB');
        return;
      }
      onFile(file);
    },
    [onFile, onError],
  );

  const getDropzoneProps = useCallback(
    () => ({
      onDragEnter: handleDragEnter,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop,
    }),
    [handleDragEnter, handleDragOver, handleDragLeave, handleDrop],
  );

  return { isOver, getDropzoneProps };
}
