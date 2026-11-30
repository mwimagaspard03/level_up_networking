'use client';

import { useState } from 'react';

type CreatorPhotoProps = {
  className: string;
  variant: 'profile' | 'footer';
};

export default function CreatorPhoto({ className, variant }: CreatorPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`${className} nl-creator__photo--fallback`} aria-hidden="true">
        <span>MG</span>
      </div>
    );
  }

  return (
    <img
      src="/creator-gaspard.jpg"
      alt="Mwima Mupila Gaspard"
      className={className}
      width={variant === 'profile' ? 168 : 56}
      height={variant === 'profile' ? 168 : 56}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
