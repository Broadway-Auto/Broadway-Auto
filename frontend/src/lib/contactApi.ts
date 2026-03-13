import { API_BASE } from "../config/api";

export type ContactInquiryPayload = {
  vehicleId: string;
  vehicleTitle: string;
  name?: string;
  contactMethod: string;
  phone?: string;
  email?: string;
  timeframe: string;
  message?: string;
};

/**
 * Submit a contact inquiry about a vehicle. The backend stores it in the database
 * for staff to follow up (and optionally email notifications can be added later).
 */
export async function submitContactInquiry(payload: ContactInquiryPayload): Promise<void> {
  const res = await fetch(`${API_BASE}/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      vehicleId: payload.vehicleId,
      vehicleTitle: payload.vehicleTitle,
      name: payload.name?.trim() || undefined,
      contactMethod: payload.contactMethod,
      phone: payload.phone?.trim() || undefined,
      email: payload.email?.trim() || undefined,
      timeframe: payload.timeframe,
      message: payload.message?.trim() || undefined,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to send your message. Please try again.");
  }
}
