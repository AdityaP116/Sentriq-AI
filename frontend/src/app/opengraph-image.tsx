import { ImageResponse } from "next/og";

export const alt = "AI Scam Shield — Detect, Explain & Prevent Digital Scams";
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
          backgroundColor: "#041562",
          color: "#FFFFFF",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              backgroundColor: "#11468F",
              border: "2px solid #FFFFFF",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            S
          </div>
          <span
            style={{
              fontSize: "28px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            AI Scam Shield
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              alignSelf: "flex-start",
              backgroundColor: "#11468F",
              borderRadius: "999px",
              padding: "8px 20px",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            Explainable Scam Detection for India
          </div>
          <div
            style={{
              fontSize: "56px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Detect Scams Before They Cost You.
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#EEEEEE",
              maxWidth: "900px",
              lineHeight: 1.4,
            }}
          >
            Analyze suspicious messages and links with rule indicators, URL
            checks, and clear safety actions in English, Hindi, and Marathi.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #11468F",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#EEEEEE",
          }}
        >
          <span>Messages &amp; URLs • Multilingual • Privacy-First</span>
          <span
            style={{
              backgroundColor: "#DA1212",
              color: "#FFFFFF",
              padding: "6px 16px",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "18px",
            }}
          >
            High-Risk Evidence Highlighting
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
