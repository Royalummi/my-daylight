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
  themeColor: "#f8f7fa",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" /><link rel="stylesheet" href="/dashboard/styles.css" /><link rel="stylesheet" href="/dashboard/mobile.css" /><link rel="stylesheet" href="/dashboard/juice.css" /><link rel="stylesheet" href="/dashboard/daylight.css" /><link rel="stylesheet" href="/dashboard/juice-cleaner.css" /></head><body>{children}</body></html>;
}
