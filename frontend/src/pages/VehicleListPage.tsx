import { useEffect, useState } from "react";
import { getVehicles } from "../lib/vehicleApi";
import { VehicleDto } from "../models/Vehicle";
import { Link } from "react-router-dom";

export default function VehicleListPage() {
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getVehicles()
      .then(setVehicles)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading vehicles...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h1>Vehicle Inventory</h1>

      <Link to="/create">
        <button>Add Vehicle</button>
      </Link>

      {vehicles.length === 0 && <p>No vehicles found.</p>}

      <ul>
        {vehicles.map(v => (
          <li key={v.id}>
            <strong>{v.year} {v.make} {v.model}</strong><br />
            ${v.price.toLocaleString()} — {v.mileage.toLocaleString()} miles<br />
            {v.transmission} / {v.fuelType}
          </li>
        ))}
      </ul>
    </div>
  );
}
