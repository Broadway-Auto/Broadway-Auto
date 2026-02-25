import VehicleForm from "../../components/VehicleForm";
import VehicleList from "../../components/VehicleList";

export default function CreatePage() {
  return (
    <div>
      <VehicleForm />
      <VehicleList showAddLink={false} title="Current vehicles" />
    </div>
  );
}
