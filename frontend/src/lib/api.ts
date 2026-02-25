

import { API_BASE } from "../config/api";

export async function fetchVehicles() {
  //  const res = await fetch(`${API_BASE_URL}/vehicles`);
   const res = await fetch(`${API_BASE}/vehicles`);
   if (!res.ok) {
     throw new Error("Failed to fetch vehicles");
   }
   return res.json();
}
