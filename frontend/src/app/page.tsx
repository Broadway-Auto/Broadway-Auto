import VehicleList from "../components/VehicleList";
// import { CreateVehiclePage } from "../pages/CreateVehiclePage";


export default function Page() {
  return <VehicleList />;
}

export function Home() {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-4xl font-bold mb-4">
        Welcome to Our Inventory
      </h1>

      <p className="text-lg text-gray-600 max-w-2xl">
        We specialize in quality vehicles, transparently priced and
        carefully inspected. Browse our inventory to find your next ride.
      </p>
    </main>
  );
}