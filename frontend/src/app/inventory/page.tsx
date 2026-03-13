

export default function InventoryPage() {
  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold mb-6 text-foreground">Inventory</h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="lg:col-span-1 text-muted">
          Filter panel goes here
        </aside>

        <section className="lg:col-span-3 text-muted">
          Vehicle results go here
        </section>
      </div>
    </main>
  );
}
