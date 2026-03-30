"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import ImageLightbox from "./ImageLightbox";
import { toSameOriginImageUrl } from "../lib/imageUrl";

const SWIPE_THRESHOLD_PX = 50;
/** Preload this many images on each side of current index so nav/dots feel instant */
const PRELOAD_RADIUS = 10;
/** After idle, preload remaining images so any dot click is instant */
const IDLE_PRELOAD_DELAY_MS = 300;
/** Duration of the center image slide animation */
const SLIDE_DURATION_MS = 320;

type VehicleImageCarouselProps = {
  imageUrls: string[];
  alt: string;
  lightboxOpen?: boolean;
  onLightboxOpenChange?: (open: boolean) => void;
};

export default function VehicleImageCarousel({
  imageUrls,
  alt,
  lightboxOpen: controlledLightboxOpen,
  onLightboxOpenChange,
}: VehicleImageCarouselProps) {
  const [index, setIndex] = useState(0);
  const [internalLightboxOpen, setInternalLightboxOpen] = useState(false);
  const isControlled = onLightboxOpenChange != null;
  const lightboxOpen = isControlled ? (controlledLightboxOpen ?? false) : internalLightboxOpen;
  const setLightboxOpen = isControlled ? onLightboxOpenChange! : setInternalLightboxOpen;
  const [failedIndices, setFailedIndices] = useState<Set<number>>(new Set());
  const touchStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);
  const count = imageUrls.length;
  const hasMultiple = count > 1;

  const markFailed = useCallback((i: number) => {
    setFailedIndices((prev) => new Set(prev).add(i));
  }, []);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % count);
  }, [count]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
    didSwipe.current = false;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!hasMultiple || touchStartX.current === null) return;
      const endX = e.changedTouches[0].clientX;
      const deltaX = endX - touchStartX.current;
      touchStartX.current = null;
      if (deltaX < -SWIPE_THRESHOLD_PX) {
        didSwipe.current = true;
        goNext();
      } else if (deltaX > SWIPE_THRESHOLD_PX) {
        didSwipe.current = true;
        goPrev();
      }
    },
    [hasMultiple, goNext, goPrev]
  );

  const handleCenterClick = useCallback(() => {
    if (didSwipe.current) {
      didSwipe.current = false;
      return;
    }
    if (failedIndices.has(index)) return;
    setLightboxOpen(true);
  }, [index, failedIndices, setLightboxOpen]);

  const prevIndex = (index - 1 + count) % count;
  const nextIndex = (index + 1) % count;

  // Preload adjacent and nearby images so next/prev and dot navigation feel instant
  useEffect(() => {
    if (!count) return;
    const indicesToPreload = new Set<number>();
    for (let d = -PRELOAD_RADIUS; d <= PRELOAD_RADIUS; d++) {
      indicesToPreload.add((index + d + count) % count);
    }
    indicesToPreload.forEach((i) => {
      const url = toSameOriginImageUrl(imageUrls[i]);
      if (!url || failedIndices.has(i)) return;
      const img = new Image();
      img.src = url;
    });

    // When browser is idle, preload the rest so any dot click is instant
    const preloadRest = () => {
      for (let i = 0; i < count; i++) {
        if (indicesToPreload.has(i)) continue;
        const url = toSameOriginImageUrl(imageUrls[i]);
        if (!url || failedIndices.has(i)) continue;
        const img = new Image();
        img.src = url;
      }
    };
    const id =
      typeof requestIdleCallback !== "undefined"
        ? requestIdleCallback(preloadRest, { timeout: IDLE_PRELOAD_DELAY_MS + 1000 })
        : window.setTimeout(preloadRest, IDLE_PRELOAD_DELAY_MS);
    const cancel =
      typeof cancelIdleCallback !== "undefined" ? cancelIdleCallback : clearTimeout;
    return () => cancel(id);
  }, [index, count, imageUrls, failedIndices]);

  if (!imageUrls.length) {
    return (
      <div className="w-full">
        <div className="relative flex items-center justify-center gap-0 mx-auto max-w-4xl">
          <div className="flex items-center justify-center gap-1 w-full">
            {/* Spacers so center matches width of carousel when side panels are present */}
            <div className="hidden sm:block w-[18%] max-w-[140px] flex-shrink-0" aria-hidden />
            <div className="flex-1 min-w-0 max-w-2xl rounded-2xl overflow-hidden border border-border shadow-lg bg-surface">
              <div className="aspect-[75/64] flex items-center justify-center text-neutral-400 dark:text-neutral-500 select-none pointer-events-none">
                No image
              </div>
            </div>
            <div className="hidden sm:block w-[18%] max-w-[140px] flex-shrink-0" aria-hidden />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="relative flex items-center justify-center gap-0 mx-auto max-w-4xl">
        {/* Left: partial previous image */}
        {hasMultiple && (
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-0 z-10 flex items-center justify-center w-12 h-12 rounded-full bg-card/90 shadow-lg border border-border hover:bg-surface-hover active:scale-95 transition-[transform,colors] -translate-x-2 md:left-2 md:translate-x-0"
            aria-label="Previous image"
          >
            <svg className="w-6 h-6 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        <div className="flex items-center justify-center gap-1 w-full">
          {/* Left: full previous image scaled to fit */}
          {hasMultiple && (
            <div
              className="hidden sm:flex w-[18%] max-w-[140px] overflow-hidden rounded-xl border border-border opacity-80 cursor-pointer hover:opacity-100 active:scale-[0.98] transition-[opacity,transform] bg-surface items-center justify-center"
              onClick={goPrev}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && goPrev()}
              aria-label="View previous image"
            >
              <div className="aspect-[14/32] relative w-full overflow-hidden">
                {failedIndices.has(prevIndex) ? (
                  <div className="absolute inset-0 flex items-center justify-center text-neutral-400 dark:text-neutral-500 text-sm select-none pointer-events-none">No image</div>
                ) : (
                  <img
                    src={toSameOriginImageUrl(imageUrls[prevIndex])}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover object-center"
                    loading="eager"
                    decoding="async"
                    onError={() => markFailed(prevIndex)}
                  />
                )}
              </div>
            </div>
          )}

          {/* Center: main image — sliding strip when multiple, single image otherwise; click to enlarge */}
          <div
            className={`flex-1 min-w-0 max-w-2xl rounded-2xl overflow-hidden border border-border shadow-lg bg-surface touch-pan-y ${failedIndices.has(index) ? "cursor-default" : "cursor-zoom-in"}`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={handleCenterClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && !failedIndices.has(index) && setLightboxOpen(true)}
            aria-label="View enlarged image"
          >
            <div className="aspect-[75/64] relative overflow-hidden [contain:paint]">
              {hasMultiple ? (
                <div
                  className="absolute inset-0 flex transition-transform ease-out pointer-events-none"
                  style={{
                    width: `${count * 100}%`,
                    transform: `translateX(-${(index / count) * 100}%)`,
                    transitionDuration: `${SLIDE_DURATION_MS}ms`,
                  }}
                >
                  {imageUrls.map((_, i) => (
                    <div
                      key={i}
                      className="relative flex-shrink-0 h-full"
                      style={{ width: `${100 / count}%` }}
                    >
                      {failedIndices.has(i) ? (
                        <div className="absolute inset-0 flex items-center justify-center text-neutral-400 dark:text-neutral-500 select-none pointer-events-none">No image</div>
                      ) : (
                        <img
                          src={toSameOriginImageUrl(imageUrls[i])}
                          alt={i === index ? alt : ""}
                          className="absolute inset-0 w-full h-full object-cover object-center select-none"
                          draggable={false}
                          loading="eager"
                          fetchPriority={i === index ? "high" : undefined}
                          decoding="async"
                          onError={() => markFailed(i)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {failedIndices.has(0) ? (
                    <div className="absolute inset-0 flex items-center justify-center text-neutral-400 dark:text-neutral-500 select-none pointer-events-none">No image</div>
                  ) : (
                    <img
                      src={toSameOriginImageUrl(imageUrls[0])}
                      alt={alt}
                      className="absolute inset-0 w-full h-full object-cover object-center select-none"
                      draggable={false}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      onError={() => markFailed(0)}
                    />
                  )}
                </>
              )}
            </div>
          </div>

          <ImageLightbox
            src={failedIndices.has(index) ? "" : toSameOriginImageUrl(imageUrls[index])}
            alt={alt}
            open={lightboxOpen}
            onClose={() => setLightboxOpen(false)}
          />

          {/* Right: full next image scaled to fit */}
          {hasMultiple && (
            <div
              className="hidden sm:flex w-[18%] max-w-[140px] overflow-hidden rounded-xl border border-border opacity-80 cursor-pointer hover:opacity-100 active:scale-[0.98] transition-[opacity,transform] bg-surface items-center justify-center"
              onClick={goNext}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && goNext()}
              aria-label="View next image"
            >
              <div className="aspect-[14/32] relative w-full overflow-hidden">
{failedIndices.has(nextIndex) ? (
                <div className="absolute inset-0 flex items-center justify-center text-neutral-400 dark:text-neutral-500 text-sm select-none pointer-events-none">No image</div>
              ) : (
                  <img
                    src={toSameOriginImageUrl(imageUrls[nextIndex])}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover object-center"
                    loading="eager"
                    decoding="async"
                    onError={() => markFailed(nextIndex)}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right nav button */}
        {hasMultiple && (
          <button
            type="button"
            onClick={goNext}
            className="absolute right-0 z-10 flex items-center justify-center w-12 h-12 rounded-full bg-card/90 shadow-lg border border-border hover:bg-surface-hover active:scale-95 transition-[transform,colors] translate-x-2 md:right-2 md:translate-x-0"
            aria-label="Next image"
          >
            <svg className="w-6 h-6 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      {hasMultiple && (
        <div className="flex justify-center mt-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-1.5 py-1 shadow-md backdrop-blur-sm dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
            {imageUrls.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className={`rounded-full transition-all duration-200 ease-out active:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                  i === index
                    ? "bg-primary w-5 h-2 shadow-[0_0_0_1px_rgba(0,0,0,0.12)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
                    : "w-2 h-2 bg-muted ring-1 ring-foreground/20 hover:bg-foreground/50"
                }`}
                aria-label={`Go to image ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
