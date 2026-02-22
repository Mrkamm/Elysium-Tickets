import { useEffect, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

export default function Scan() {
  const [status, setStatus] = useState("Ready");

  useEffect(() => {
    const readerId = "reader";
    const qrcode = new Html5Qrcode(readerId);

    qrcode
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 240 },
        async (decodedText) => {
          setStatus("Checking...");
          try {
            const r = await fetch("/api/checkin", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ticketId: decodedText }),
            });
            const j = await r.json();

            if (j.result === "valid") setStatus("✅ VALID — checked in");
            else if (j.result === "already_used") setStatus("❌ ALREADY USED");
            else setStatus("❌ INVALID");
          } catch {
            setStatus("❌ ERROR");
          }
        },
        () => {}
      )
      .catch(() => setStatus("❌ Camera permission blocked"));

    return () => {
      qrcode.stop().catch(() => {});
      qrcode.clear().catch(() => {});
    };
  }, []);

  return (
    <div style={{ maxWidth: 520, margin: "20px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1>Door Scanner</h1>
      <p>
        Status: <b>{status}</b>
      </p>
      <div id="reader" style={{ width: "100%" }} />
      <p style={{ marginTop: 12, fontSize: 12, opacity: 0.8 }}>
        Open this on a staff phone. Allow camera permissions.
      </p>
    </div>
  );
}