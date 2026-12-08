import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Daylight — Personal assistant",
    short_name: "Daylight",
    description: "A calmer way to plan your day, study, and grow.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8f7fa",
    theme_color: "#f8f7fa",
    icons: [{ src: "/dashboard/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }]
  };
}

