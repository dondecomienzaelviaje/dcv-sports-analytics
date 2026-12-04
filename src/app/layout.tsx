import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { esES } from "@clerk/localizations";
import "./globals.css";

export const metadata: Metadata = {
  title: "DCV Sports Analytics",
  description: "Plataforma de inteligencia deportiva",
};

const clerkAppearance = {
  variables: {
    colorPrimary: "#c8a04a",
    colorPrimaryForeground: "#000000",
    colorBackground: "#0d0d0d",
    colorForeground: "#ffffff",
    colorMutedForeground: "#a3a3a3",
    colorInput: "#141414",
    colorInputForeground: "#ffffff",
    colorNeutral: "#ffffff",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider localization={esES} appearance={clerkAppearance}>
      <html lang="es">
        <body className="min-h-screen font-sans">{children}</body>
      </html>
    </ClerkProvider>
  );
}