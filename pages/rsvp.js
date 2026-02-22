import { useState } from "react";

export default function RSVP() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const eventId =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("event") || "elysium-tonight"
      : "elysium-tonight";

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    try {
      const r = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, eventId }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed");
      setMsg("✅ Ticket sent by text. Check your SMS.");
      setName("");
      setPhone("");
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1>RSVP / Get Ticket</h1>
      <p>Enter your name + phone to receive your ticket by text.</p>

      <form onSubmit={onSubmit}>
        <label>Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ width: "100%", padding: 10, margin: "6px 0 14px" }}
        />

        <label>Phone</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          placeholder="(240) 555-1234"
          style={{ width: "100%", padding: 10, margin: "6px 0 14px" }}
        />

        <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 14 }}>
          <input type="checkbox" defaultChecked required />
          <span>I agree to receive texts about entry and future events. Reply STOP to opt out.</span>
        </label>

        <button disabled={loading} style={{ width: "100%", padding: 12 }}>
          {loading ? "Sending..." : "Send my ticket"}
        </button>
      </form>

      {msg && <p style={{ marginTop: 14 }}>{msg}</p>}
      <p style={{ marginTop: 20, fontSize: 12, opacity: 0.8 }}>
        If you don’t receive the text, verify your number and try again.
      </p>
    </div>
  );
}