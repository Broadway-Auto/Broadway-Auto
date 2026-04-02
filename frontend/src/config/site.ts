/**
 * Site-wide links and business info.
 * Google Search link uses Broadway Auto's Knowledge Graph ID for findability.
 */
export const GOOGLE_SEARCH_URL =
  "https://www.google.com/search?kgmid=%2Fg%2F11yxk82x4k&hl=en-US&q=Broadway%20Auto&shndl=30&source=sh%2Fx%2Floc%2Fosrp%2Fm5%2F2&kgs=bfa7cca4cf331a8a";

/**
 * Canonical Google Maps place link for Broadway Auto (Utah).
 * Tracking query params (e.g. g_ep) removed.
 */
export const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/place/Broadway+Auto/@40.3214733,-111.7051057,17z/data=!4m6!3m5!1s0x874d857b22a1cd53:0xdd2f6d87b5bb6424!8m2!3d40.3214733!4d-111.7051057!16s%2Fg%2F11yxk82x4k?entry=ttu";

/** Official Facebook page (share link). */
export const FACEBOOK_PAGE_URL = "https://www.facebook.com/share/19cuAibC3d/";

/**
 * Optional Facebook Page rating shown on /reviews. Meta does not offer a stable public API for
 * live ratings like Google Places—set these from your Page when you want stars here, or leave null.
 * Typical range is 1–5; `recommendationCount` is “X recommend this” (or similar) from your Page insights.
 */
export const FACEBOOK_PAGE_RATING: number | null = null;
export const FACEBOOK_PAGE_RECOMMENDATION_COUNT: number | null = null;

/** Display name for captions (matches Google Maps listing). */
export const GOOGLE_MAPS_PLACE_NAME = "Broadway Auto";

/** Coordinates from your Google Maps listing (used for the embedded map). */
export const GOOGLE_MAPS_PLACE_LAT = 40.3214733;
export const GOOGLE_MAPS_PLACE_LNG = -111.7051057;

/** iframe src for map embed (no API key) — pins to GOOGLE_MAPS_PLACE_LAT/LNG. */
export function googleMapsEmbedSrc(): string {
  return `https://maps.google.com/maps?q=${GOOGLE_MAPS_PLACE_LAT},${GOOGLE_MAPS_PLACE_LNG}&hl=en&z=17&output=embed`;
}

/**
 * Fallback when `GOOGLE_PLACES_API_KEY` is not set (or the Places request fails).
 * Prefer enabling the Places API — see `.env.local.example`.
 */
export const GOOGLE_BUSINESS_PROFILE: {
  averageRating: number | null;
  totalReviewCount: number | null;
} = {
  averageRating: null,
  totalReviewCount: null,
};

export type GoogleReviewSnippet = {
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  relativeTime?: string;
};

/** Optional fallback review lines when the Google Places API is not configured. */
export const GOOGLE_REVIEW_SNIPPETS: readonly GoogleReviewSnippet[] = [];
