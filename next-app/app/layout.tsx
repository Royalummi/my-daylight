import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daylight — Personal assistant",
  description: "A calmer way to plan your day, study, and grow.",
  applicationName: "Daylight",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Daylight", statusBarStyle: "default" },
  icons: { icon: "/dashboard/icon.svg", apple: "/dashboard/icon.svg" }
};

export const viewport: Viewport = {
  themeColor: "#f5f6f1",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><link rel="stylesheet" href="/dashboard/styles.css" /><link rel="stylesheet" href="/dashboard/mobile.css" /></head><body>{children}</body></html>;
}

