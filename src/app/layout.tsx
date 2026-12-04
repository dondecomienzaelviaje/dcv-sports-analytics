import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DCV Sports Analytics",
  description: "Plataforma de inteligencia deportiva",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
