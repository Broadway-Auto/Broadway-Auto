

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://localhost:5001/api";

export async function fetchVehicles() {
   const res = await fetch(`${API_BASE_URL}/vehicles`);
   if (!res.ok) {
     throw new Error("Failed to fetch vehicles");
   }
   return res.json();
}
