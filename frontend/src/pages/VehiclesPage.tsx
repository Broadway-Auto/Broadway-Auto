import { useEffect, useState } from "react";
import { getVehicles } from "../api/vehicleApi";
import { VehicleDto } from "../models/Vehicle";

export default function VehiclesPage() {
    const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getVehicles()
            .then(setVehicles)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div>Loading vehicles...</div>;
    if (error) return <div>Error: {error}</div>;

    return (
        <div>
            <h1>Vehicle Inventory</h1>

            {vehicles.map(v => (
                <div key={v.id} style={{ marginBottom: "1rem" }}>
                    <strong>{v.year} {v.make} {v.model}</strong>
                    <div>Mileage: {v.mileage.toLocaleString()}</div>
                    <div>Price: ${v.price.toLocaleString()}</div>
                    <div>{v.transmission} • {v.fuelType}</div>
                </div>
            ))}
        </div>
    );
}
