import VehicleList from "../components/VehicleList";

export default function Page() {
  return (
    <main className="min-h-screen">
      <section className="bg-neutral-50 dark:bg-neutral-900/50 border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100 mb-4 tracking-tight">
            Welcome to Broadway Auto
          </h1>
          <p className="text-lg text-neutral-600 dark:text-neutral-400 max-w-2xl">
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