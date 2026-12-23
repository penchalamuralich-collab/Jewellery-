import { useState } from 'react';
import { Gem } from 'lucide-react';

interface JewelImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

export function JewelImage({ src, alt, className = '', imgClassName = '' }: JewelImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F1EAE0] via-[#FAF7F2] to-[#E6DDD0] text-[#5C111E] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Gem className="w-8 h-8 text-[#B08332] mb-2" strokeWidth={1.5} />
        <span className="font-display text-sm font-semibold text-[#5C111E] line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F1EAE0] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
