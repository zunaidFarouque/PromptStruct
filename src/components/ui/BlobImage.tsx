import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ImageIcon } from 'lucide-react';

interface BlobImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  blob: Blob | null | undefined;
  alt: string;
  className?: string;
}

export function BlobImage({ blob, alt, className, ...props }: BlobImageProps) {
  const [url, setUrl] = useState<string>('');
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!blob) {
      setUrl('');
      return;
    }

    setHasError(false);
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  if (!blob || hasError) {
    return (
      <div className={cn('bg-zinc-900 flex items-center justify-center text-zinc-600', className)}>
        <ImageIcon className="w-5 h-5 opacity-40" />
      </div>
    );
  }

  if (!url) {
    return <div className={cn('bg-zinc-900/80 animate-pulse', className)} />;
  }

  return (
    <img
      src={url}
      alt={alt}
      onError={() => setHasError(true)}
      className={className}
      {...props}
    />
  );
}
