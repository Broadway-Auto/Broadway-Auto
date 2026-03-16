"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAGNIFIER_SIZE = 240; // ~50% larger than previous 160px
const ZOOM_MIN = 1.5;
const ZOOM_MAX = 150;
const ZOOM_DEFAULT = 5.5;
const ZOOM_WHEEL_STEP = 0.4;
const INDICATOR_OFFSET = 12; // gap between circle edge and indicator at 270° (above)

type ImageLightboxProps = {
  src: string;
  alt: string;
  open: boolean;
  onClose: () => void;
};

export default function ImageLightbox({ src, alt, open, onClose }: ImageLightboxProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [magnifier, setMagnifier] = useState<{ x: number; y: number; bgX: number; bgY: number } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(ZOOM_DEFAULT);

  useEffect(() => {
    if (open) setZoomLevel(ZOOM_DEFAULT);
  }, [open]);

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

  const containerRef = useRef<HTMLDivElement>(null);
  const handleWheel = useCallback((e: WheelEvent) => {
    const el = containerRef.current;
    if (!el || !el.contains(e.target as Node)) return;
    e.preventDefault();
    setZoomLevel((z) => {
      const delta = e.deltaY > 0 ? -ZOOM_WHEEL_STEP : ZOOM_WHEEL_STEP;
      return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z + delta));
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [open, handleWheel]);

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
        ref={containerRef}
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
          <>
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
                  backgroundSize: `${100 * zoomLevel}%`,
                  backgroundPosition: `${(zoomLevel * magnifier.bgX - 50) / (zoomLevel - 1)}% ${(zoomLevel * magnifier.bgY - 50) / (zoomLevel - 1)}%`,
                }}
              />
            </div>
            <div
              className="pointer-events-none fixed rounded-md bg-white/90 px-2.5 py-1.5 text-sm font-medium text-neutral-900 shadow-lg -translate-x-1/2 -translate-y-full"
              style={{
                left: magnifier.x,
                top: magnifier.y - MAGNIFIER_SIZE / 2 - INDICATOR_OFFSET,
              }}
              aria-hidden
            >
              {zoomLevel.toFixed(1)}x
            </div>
          </>
        )}

        <div
          className="absolute bottom-4 right-4 flex items-center gap-1 rounded-lg bg-black/50 backdrop-blur-sm px-2 py-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(ZOOM_MIN, z - ZOOM_WHEEL_STEP))}
            className="rounded p-1.5 text-white hover:bg-white/20 transition-colors disabled:opacity-40 disabled:pointer-events-none"
            disabled={zoomLevel <= ZOOM_MIN}
            aria-label="Zoom out"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
            </svg>
          </button>
          <span className="min-w-[3rem] text-center text-sm font-medium text-white tabular-nums" aria-live="polite">
            {zoomLevel.toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(ZOOM_MAX, z + ZOOM_WHEEL_STEP))}
            className="rounded p-1.5 text-white hover:bg-white/20 transition-colors disabled:opacity-40 disabled:pointer-events-none"
            disabled={zoomLevel >= ZOOM_MAX}
            aria-label="Zoom in"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(ZOOM_DEFAULT)}
            className="rounded px-2 py-1.5 text-sm text-white hover:bg-white/20 transition-colors"
            aria-label="Reset zoom"
          >
            Reset
          </button>
        </div>
      </div>

      <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
        Move cursor over image to magnify · Scroll to zoom in/out · Click outside or press Esc to close
      </p>
    </div>
  );
}
