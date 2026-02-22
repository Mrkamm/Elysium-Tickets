import { supabaseAdmin } from "../../lib/supabase";

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    const { ticketId } = req.body || {};
    if (!ticketId) return res.status(400).json({ error: "Missing ticketId" });

    const ticket = await supabaseAdmin
      .from("tickets")
      .select("id,status")
      .eq("id", ticketId)
      .single();

    if (ticket.error || !ticket.data) {
      // optional audit
      await supabaseAdmin.from("checkins").insert({ ticket_id: ticketId, result: "invalid" }).catch(() => {});
      return res.status(404).json({ ok: false, result: "invalid" });
    }

    if (ticket.data.status === "checked_in") {
      await supabaseAdmin.from("checkins").insert({ ticket_id: ticketId, result: "already_used" });
      return res.status(200).json({ ok: false, result: "already_used" });
    }

    const now = new Date().toISOString();
    const upd = await supabaseAdmin
      .from("tickets")
      .update({ status: "checked_in", checked_in_at: now })
      .eq("id", ticketId);

    if (upd.error) throw upd.error;

    await supabaseAdmin.from("checkins").insert({ ticket_id: ticketId, result: "valid" });

    return res.status(200).json({ ok: true, result: "valid" });
  } catch (e) {
    return res.status(400).json({ ok: false, error: e.message || "Unknown error" });
  }
}