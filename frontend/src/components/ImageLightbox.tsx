"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAGNIFIER_SIZE = 240; // ~50% larger than previous 160px
const MAGNIFIER_ZOOM = 5.5; // stronger zoom so the magnified area is clearly enlarged

type ImageLightboxProps = {
  src: string;
  alt: string;
  open: boolean;
  onClose: () => void;
};

export default function ImageLightbox({ src, alt, open, onClose }: ImageLightboxProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [magnifier, setMagnifier] = useState<{ x: number; y: number; bgX: number; bgY: number } | null>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleKeyDown]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const img = imageRef.current;
      if (!img) return;
      const rect = img.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || x > rect.width || y < 0 || y > rect.height) {
        setMagnifier(null);
        return;
      }
      const fractionX = x / rect.width;
      const fractionY = y / rect.height;
      setMagnifier({
        x: e.clientX,
        y: e.clientY,
        bgX: fractionX * 100,
        bgY: fractionY * 100,
      });
    },
    []
  );

  const handleMouseLeave = useCallback(() => setMagnifier(null), []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Enlarged image with magnifier"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
        aria-label="Close"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div
        className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          className="max-w-full max-h-[85vh] w-auto h-auto object-contain select-none pointer-events-none"
          draggable={false}
        />

        {magnifier && (
          <div
            className="pointer-events-none fixed border-2 border-white/80 rounded-full shadow-xl overflow-hidden bg-neutral-900"
            style={{
              width: MAGNIFIER_SIZE,
              height: MAGNIFIER_SIZE,
              left: magnifier.x - MAGNIFIER_SIZE / 2,
              top: magnifier.y - MAGNIFIER_SIZE / 2,
            }}
          >
            <div
              className="w-full h-full"
              style={{
                backgroundImage: `url(${src})`,
                backgroundRepeat: "no-repeat",
                backgroundSize: `${100 * MAGNIFIER_ZOOM}%`,
                backgroundPosition: `${(MAGNIFIER_ZOOM * magnifier.bgX - 50) / (MAGNIFIER_ZOOM - 1)}% ${(MAGNIFIER_ZOOM * magnifier.bgY - 50) / (MAGNIFIER_ZOOM - 1)}%`,
              }}
            />
          </div>
        )}
      </div>

      <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
        Move cursor over image to magnify · Click outside or press Esc to close
      </p>
    </div>
  );
}
