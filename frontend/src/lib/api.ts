

// const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";
export const API_BASE = "https://localhost:7216/api/v1";

export async function fetchVehicles() {
  //  const res = await fetch(`${API_BASE_URL}/vehicles`);
   const res = await fetch(`${API_BASE}/vehicles`);
   if (!res.ok) {
     throw new Error("Failed to fetch vehicles");
   }
   return res.json();
}
