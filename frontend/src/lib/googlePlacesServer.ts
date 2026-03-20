import { unstable_cache } from "next/cache";
import {
  GOOGLE_BUSINESS_PROFILE,
  GOOGLE_MAPS_PLACE_LAT,
  GOOGLE_MAPS_PLACE_LNG,
  GOOGLE_REVIEW_SNIPPETS,
} from "../config/site";

export type GoogleReviewForUi = {
  author: string;
  rating: number;
  text: string;
  relativeTime?: string;
};

export type GooglePlaceSummaryForUi = {
  averageRating: number | null;
  totalReviewCount: number | null;
  reviews: GoogleReviewForUi[];
  /** Live data from Google when API key is configured and the request succeeds */
  fromLiveGoogle: boolean;
};

type PlaceDetailsJson = {
  rating?: number;
  userRatingCount?: number;
  reviews?: Array<{
    rating?: number;
    text?: { text?: string };
    relativePublishTimeDescription?: string;
    authorAttribution?: { displayName?: string };
  }>;
};

type SearchTextJson = {
  places?: Array<{ name?: string }>;
};

function normalizePlaceId(raw: string): string {
  const t = raw.trim();
  if (t.startsWith("places/")) return t.slice("places/".length);
  return t;
}

function buildFallbackSummary(): GooglePlaceSummaryForUi {
  const { averageRating, totalReviewCount } = GOOGLE_BUSINESS_PROFILE;
  const hasAgg =
    averageRating != null &&
    totalReviewCount != null &&
    totalReviewCount > 0 &&
    averageRating >= 1 &&
    averageRating <= 5;

  const reviews: GoogleReviewForUi[] = GOOGLE_REVIEW_SNIPPETS.map((r) => ({
    author: r.author,
    rating: r.rating,
    text: r.text,
    relativeTime: r.relativeTime,
  }));

  return {
    averageRating: hasAgg ? averageRating : null,
    totalReviewCount: hasAgg ? totalReviewCount : null,
    reviews,
    fromLiveGoogle: false,
  };
}

async function resolvePlaceId(apiKey: string): Promise<string | null> {
  const fromEnv = process.env.GOOGLE_PLACES_PLACE_ID?.trim();
  if (fromEnv) return normalizePlaceId(fromEnv);

  const textQuery =
    process.env.GOOGLE_PLACES_TEXT_QUERY?.trim() || "Broadway Auto";

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.name",
    },
    body: JSON.stringify({
      textQuery,
      locationBias: {
        circle: {
          center: {
            latitude: GOOGLE_MAPS_PLACE_LAT,
            longitude: GOOGLE_MAPS_PLACE_LNG,
          },
          radius: 20000,
        },
      },
    }),
  });

  if (!res.ok) {
    console.warn(
      "[googlePlaces] searchText failed:",
      res.status,
      await res.text().catch(() => "")
    );
    return null;
  }

  const data = (await res.json()) as SearchTextJson;
  const name = data.places?.[0]?.name;
  if (!name) return null;
  return normalizePlaceId(name);
}

async function fetchPlaceDetails(
  apiKey: string,
  placeId: string
): Promise<PlaceDetailsJson | null> {
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "rating,userRatingCount,reviews.authorAttribution,reviews.rating,reviews.text,reviews.relativePublishTimeDescription",
    },
  });

  if (!res.ok) {
    console.warn(
      "[googlePlaces] place details failed:",
      res.status,
      await res.text().catch(() => "")
    );
    return null;
  }

  return (await res.json()) as PlaceDetailsJson;
}

async function fetchLiveSummary(): Promise<GooglePlaceSummaryForUi | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) return null;

  const placeId = await resolvePlaceId(apiKey);
  if (!placeId) return null;

  const details = await fetchPlaceDetails(apiKey, placeId);
  if (!details) return null;

  const rating =
    typeof details.rating === "number" &&
    details.rating >= 1 &&
    details.rating <= 5
      ? details.rating
      : null;
  const total =
    typeof details.userRatingCount === "number" && details.userRatingCount > 0
      ? details.userRatingCount
      : null;

  const reviews: GoogleReviewForUi[] = (details.reviews ?? [])
    .map((r) => {
      const text = r.text?.text?.trim() ?? "";
      if (!text) return null;
      const star =
        typeof r.rating === "number"
          ? Math.min(5, Math.max(1, Math.round(r.rating)))
          : 5;
      return {
        author: r.authorAttribution?.displayName?.trim() || "Google reviewer",
        rating: star,
        text,
        relativeTime: r.relativePublishTimeDescription?.trim(),
      };
    })
    .filter((x): x is GoogleReviewForUi => x != null);

  return {
    averageRating: rating,
    totalReviewCount: total,
    reviews,
    fromLiveGoogle: true,
  };
}

async function getSummaryUncached(): Promise<GooglePlaceSummaryForUi> {
  try {
    const live = await fetchLiveSummary();
    if (live) return live;
  } catch (e) {
    console.warn("[googlePlaces] error:", e);
  }
  return buildFallbackSummary();
}

/** Cached ~6h to limit Google Places API usage; refreshes automatically on revalidation. */
export const getGooglePlaceSummary = unstable_cache(
  getSummaryUncached,
  ["google-place-summary-v1"],
  { revalidate: 21600 }
);
