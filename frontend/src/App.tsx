import { Routes, Route, Link } from "react-router-dom"; 
import VehiclesPage from "./pages/VehiclesPage";
import CreateVehiclePage from "./pages/CreateVehiclePage";
import VehicleListPage from "./pages/VehicleListPage";  

export default function App() {
  return (
    <div style={{ padding: "20px" }}>
      <nav style={{ marginBottom: "20px" }}>
        <Link to="/">Vehicles</Link> |{" "}
        <Link to="/create">Add Vehicle</Link>
      </nav>

      <Routes>
        <Route path="/" element={<VehiclesPage />} />
        <Route path="/create" element={<CreateVehiclePage />} />
        <Route path="/" element={<VehicleListPage />} />
      </Routes>
    </div>
  );
}
