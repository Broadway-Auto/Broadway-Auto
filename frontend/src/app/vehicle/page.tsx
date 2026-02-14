

interface Props {
  params: { id: string };
}

export default function VehicleDetailPage({ params }: Props) {
  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold">
        Vehicle {params.id}
      </h1>
    </main>
  );
}