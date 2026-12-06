import { ImageResponse } from "next/og";

// Generated share image (1200x630). Code-generated instead of a PNG file so
// the repository stays fully text-based and clone-buildable.
export const alt = "ExactPay — exact-amount invoice payments on Aevum";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 55%, #047857 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
          padding: "72px 80px",
        }}
      >
        <svg width="290" height="290" viewBox="0 0 512 512">
          <rect width="512" height="512" rx="112" fill="#ffffff" />
          <rect x="128" y="92" width="256" height="328" rx="26" fill="#065f46" />
          <path
            d="M176 274 L244 342 L360 190"
            fill="none"
            stroke="#ffffff"
            strokeWidth="54"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="162" y="368" width="58" height="13" rx="6.5" fill="#ffffff" />
          <rect x="292" y="368" width="58" height="13" rx="6.5" fill="#ffffff" />
          <rect x="162" y="394" width="188" height="13" rx="6.5" fill="#ffffff" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 60, width: 620 }}>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -2 }}>ExactPay</div>
          <div style={{ fontSize: 38, marginTop: 16, color: "#a7f3d0" }}>
            Exact-amount invoice payments
          </div>
          <div style={{ fontSize: 38, color: "#a7f3d0" }}>on Aevum testnet</div>
          <div style={{ fontSize: 28, marginTop: 32, color: "#ecfdf5", lineHeight: 1.35 }}>
            The amount is fixed on-chain at creation — a dust payment can never mark an invoice
            paid.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
