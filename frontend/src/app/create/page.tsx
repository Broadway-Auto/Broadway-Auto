import VehicleForm from "../../components/VehicleForm";
import VehicleList from "../../components/VehicleList";

export default function CreatePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <VehicleForm />
      <VehicleList showAddLink={false} title="Current vehicles" />
    </div>
  );
}
