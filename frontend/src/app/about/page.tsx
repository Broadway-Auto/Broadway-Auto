import { headers } from "next/headers";
import AboutPageClient from "./AboutPageClient";
import { getDefaultAboutSite, parseAboutSiteResponse } from "../../lib/siteContentApi";

export default async function AboutPage() {
  const headersList = await headers();
  const host = headersList.get("x-forwarded-host") ?? headersList.get("host") ?? "localhost:3000";
  const proto = headersList.get("x-forwarded-proto") ?? "http";
  const url = `${proto}://${host}/api/v1/site/about`;

  let content = getDefaultAboutSite();
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      content = parseAboutSiteResponse(await res.json());
    }
  } catch {
    // use default
  }

  return <AboutPageClient content={content} />;
}
