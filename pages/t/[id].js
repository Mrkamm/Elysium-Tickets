import { useRouter } from "next/router";
import QRCode from "react-qr-code";

export default function Ticket() {
  const router = useRouter();
  const { id } = router.query;

  if (!id) return null;

  return (
    <div style={{ maxWidth: 420, margin: "40px auto", padding: 16, fontFamily: "system-ui", textAlign: "center" }}>
      <h1>Your Ticket</h1>
      <p>Show this QR at the door.</p>

      <div style={{ background: "white", padding: 16, display: "inline-block" }}>
        <QRCode value={String(id)} size={220} />
      </div>

      <p style={{ marginTop: 12, fontSize: 12, opacity: 0.8 }}>Ticket ID: {String(id)}</p>
    </div>
  );
}