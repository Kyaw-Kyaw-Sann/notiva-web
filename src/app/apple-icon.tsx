import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "#5b55e7",
          color: "#ffffff",
          display: "flex",
          fontFamily: "sans-serif",
          fontSize: "102px",
          fontWeight: 700,
          height: "100%",
          justifyContent: "center",
          letterSpacing: "-0.04em",
          width: "100%",
        }}
      >
        N
      </div>
    ),
    size,
  );
}
