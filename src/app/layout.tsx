import type { Metadata, Viewport } from "next";
import "./globals.css";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: `${env.brandName} · Tarjetas de sellos para negocios locales`,
  description:
    "Sistema de recompensas por visitas con Apple Wallet y Google Wallet. Tus clientes vuelven, tú no haces nada.",
  applicationName: env.brandName,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
