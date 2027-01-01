import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Notiva",
    short_name: "Notiva",
    description: "Private note-taking workspace with rich-text editing, organization, and AI assistance.",
    start_url: "/notes",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f9f9fb",
    theme_color: "#5b55e7",
    categories: ["productivity", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
