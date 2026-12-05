import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pixel Cartera",
  description: "Tu cartera personal con estilo de consola retro.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/art/gamepad.png" },
};
export const viewport: Viewport = { themeColor: "#1c1927" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-MX"><body>{children}</body></html>;
}
