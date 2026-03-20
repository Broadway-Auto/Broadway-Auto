import Link from "next/link";
import { GOOGLE_SEARCH_URL } from "../../config/site";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-foreground mb-2">About Us</h1>
      <p className="text-muted mb-8">
        Learn more about Broadway Auto.
      </p>

      <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
        <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6 space-y-4">
          <p className="text-foreground">
            Broadway Auto is your trusted source for quality pre-owned vehicles. We focus on transparent pricing,
            thorough inspections, and a straightforward buying experience.
          </p>
          <p className="text-foreground">
            Browse our inventory, save your favorites, and reach out when you&apos;re ready to find your next ride.
          </p>
          <p className="text-foreground">
            <a href={GOOGLE_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              Find us on Google
            </a>
            {" "}for directions, hours, and more.
          </p>
        </div>
      </div>

      <p className="mt-8 text-sm text-muted">
        <Link href="/" className="text-primary hover:underline">← Back to home</Link>
      </p>
    </main>
  );
}
