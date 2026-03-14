import VehicleList from "../components/VehicleList";

export default function Page() {
  return (
    <main className="min-h-screen">
      <section className="bg-surface/50 border-b border-border" style={{ visibility: "hidden" }} aria-hidden>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-4xl font-bold text-foreground mb-4 tracking-tight">
            Welcome to Broadway Auto
          </h1>
          <p className="text-lg text-muted max-w-2xl">
            We specialize in quality vehicles, transparently priced and
            carefully inspected. Browse our inventory to find your next ride.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <VehicleList />
      </section>
    </main>
  );
}