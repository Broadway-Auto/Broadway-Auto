import ReviewsPageClient from "./ReviewsPageClient";
import { getGooglePlaceSummary } from "../../lib/googlePlacesServer";

export default async function ReviewsPage() {
  const summary = await getGooglePlaceSummary();
  return <ReviewsPageClient summary={summary} />;
}
