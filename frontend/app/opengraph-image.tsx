import { ImageResponse } from "next/og";

export const alt = "Kounta — Business & Operations Ledger";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0A0C0A",
          color: "#F2F5F2",
          padding: "64px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "18px",
              height: "18px",
              backgroundColor: "#226B22",
              borderRadius: "4px",
            }}
          />
          <div
            style={{
              fontSize: "28px",
              fontWeight: 600,
              letterSpacing: "-0.02em",
            }}
          >
            Kounta
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              maxWidth: "900px",
            }}
          >
            Business &amp; Operations Ledger
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#9BA89C",
              maxWidth: "820px",
              lineHeight: 1.4,
            }}
          >
            Daily sales, cost of production, stock logs, and receivables in one
            bound workspace.
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <div
            style={{
              width: "120px",
              height: "6px",
              backgroundColor: "#226B22",
            }}
          />
          <div
            style={{
              width: "64px",
              height: "6px",
              backgroundColor: "#66C766",
            }}
          />
          <div
            style={{
              width: "36px",
              height: "6px",
              backgroundColor: "#111411",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
