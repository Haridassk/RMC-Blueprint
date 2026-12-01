import { useState } from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        viewBox="0 0 220 155"
        className={compact ? 'h-9 w-auto shrink-0' : 'h-16 w-auto shrink-0'}
        aria-label="Concrete OEM"
      >
        <g fill="#2D3748">
          <polygon points="105,12 105,27 52,65 39,58" />
          <polygon points="115,12 181,58 168,65 115,27" />
          <polygon points="184,68 162,137 148,130 169,72" />
          <polygon points="154,145 66,145 73,132 147,132" />
          <polygon points="58,137 36,68 51,72 72,130" />
        </g>
        <polygon points="110,41 157,75 139,124 81,124 63,75" fill="#155E75" />
      </svg>
    );
  }

  return (
    <img
      src="/assets/aistudio/LOGO_f3f8f608.png"
      alt="Concrete OEM logo"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={
        compact
          ? 'h-10 w-10 object-contain rounded-md bg-white shrink-0'
          : 'h-20 w-auto object-contain mx-auto'
      }
    />
  );
}
