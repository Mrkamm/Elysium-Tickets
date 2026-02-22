import { supabaseAdmin } from "../../lib/supabase";
import { getTwilio } from "../../lib/twilio";

function normalizePhoneUS(input) {
  // Very basic normalization. You can tighten later.
  // Accepts: 2405551234, (240) 555-1234, +12405551234
  const digits = String(input).replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (String(input).startsWith("+") && digits.length >= 10) return `+${digits}`;
  throw new Error("Invalid phone number");
}

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    const { name, phone, eventId } = req.body || {};
    if (!name || !phone || !eventId) return res.status(400).json({ error: "Missing name, phone, or eventId" });

    const phoneE164 = normalizePhoneUS(phone);

    // 1) Upsert contact (your contact list)
    const upsert = await supabaseAdmin
      .from("contacts")
      .upsert(
        {
          name,
          phone_e164: phoneE164,
          consent: true,
          consented_at: new Date().toISOString(),
          last_seen_at: new Date().toISOString(),
          first_seen_at: new Date().toISOString(),
          source: "door_qr",
        },
        { onConflict: "phone_e164" }
      );

    if (upsert.error) throw upsert.error;

    // 2) Enforce 1 ticket per phone per event (reuse if already exists)
    const existing = await supabaseAdmin
      .from("tickets")
      .select("id,status")
      .eq("event_id", eventId)
      .eq("contact_phone_e164", phoneE164)
      .order("created_at", { ascending: false })
      .limit(1);

    if (existing.error) throw existing.error;

    let ticketId;
    if (existing.data && existing.data.length > 0) {
      ticketId = existing.data[0].id;
    } else {
      const created = await supabaseAdmin
        .from("tickets")
        .insert({
          event_id: eventId,
          contact_phone_e164: phoneE164,
          contact_name: name,
          status: "issued",
        })
        .select("id")
        .single();

      if (created.error) throw created.error;
      ticketId = created.data.id;
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    const ticketUrl = `${baseUrl}/t/${ticketId}`;

    // 3) Send SMS ticket link
    const client = getTwilio();
    await client.messages.create({
      from: process.env.TWILIO_FROM_NUMBER,
      to: phoneE164,
      body: `Your ticket is ready 🎟️ Show this at the door: ${ticketUrl}`,
    });

    return res.status(200).json({ ok: true, ticketId, ticketUrl });
  } catch (e) {
    return res.status(400).json({ ok: false, error: e.message || "Unknown error" });
  }
}