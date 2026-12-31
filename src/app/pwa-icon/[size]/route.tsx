import { ImageResponse } from "next/og";

const ALLOWED_SIZES = new Set([192, 512]);

export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }];
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ size: string }> },
) {
  const { size: rawSize } = await context.params;
  const parsed = Number(rawSize);
  const dimension = ALLOWED_SIZES.has(parsed) ? parsed : 192;
  const radius = Math.round(dimension * 0.22);
  const fontSize = Math.round(dimension * 0.56);

  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "#5b55e7",
          borderRadius: `${radius}px`,
          color: "#ffffff",
          display: "flex",
          fontFamily: "sans-serif",
          fontSize: `${fontSize}px`,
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
    {
      width: dimension,
      height: dimension,
    },
  );
}
