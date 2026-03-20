import { API_BASE } from "../config/api";
import { authHeaders, clearStoredTokenAndNotify, SESSION_EXPIRED_MESSAGE } from "./authApi";
import { AboutSiteDto } from "../models/AboutSite";

export function parseAboutSiteResponse(data: unknown): AboutSiteDto {
  if (!data || typeof data !== "object") return getDefaultAboutSite();
  return mapAboutJson(data as Record<string, unknown>);
}

function mapAboutJson(data: Record<string, unknown>): AboutSiteDto {
  const paragraphs = data.introParagraphs;
  const list = Array.isArray(paragraphs)
    ? (paragraphs as unknown[]).map((p) => (typeof p === "string" ? p : String(p)))
    : [];
  return {
    tagline: typeof data.tagline === "string" ? data.tagline : "",
    introParagraphs: list,
    googleLinkLead: typeof data.googleLinkLead === "string" ? data.googleLinkLead : "Find us on Google",
    googleLinkTail: typeof data.googleLinkTail === "string" ? data.googleLinkTail : " for directions, hours, and more.",
  };
}

/** Public: no auth. */
export async function getAboutSite(): Promise<AboutSiteDto> {
  const res = await fetch(`${API_BASE}/site/about`, { cache: "no-store" });
  if (!res.ok) {
    return getDefaultAboutSite();
  }
  const data = await res.json();
  return parseAboutSiteResponse(data);
}

export function getDefaultAboutSite(): AboutSiteDto {
  return {
    tagline: "Learn more about Broadway Auto.",
    introParagraphs: [
      "Broadway Auto is your trusted source for quality pre-owned vehicles. We focus on transparent pricing, thorough inspections, and a straightforward buying experience.",
      "Browse our inventory, save your favorites, and reach out when you're ready to find your next ride.",
    ],
    googleLinkLead: "Find us on Google",
    googleLinkTail: " for directions, hours, and more.",
  };
}

export async function updateAboutSite(body: AboutSiteDto): Promise<AboutSiteDto> {
  const res = await fetch(`${API_BASE}/site/about`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({
      tagline: body.tagline,
      introParagraphs: body.introParagraphs,
      googleLinkLead: body.googleLinkLead,
      googleLinkTail: body.googleLinkTail,
    }),
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to save About page");
  }
  const data = await res.json();
  return parseAboutSiteResponse(data);
}
