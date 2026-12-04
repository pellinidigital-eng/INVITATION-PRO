import type { Metadata, Viewport } from "next";
import type React from "react";
import "@fontsource/playfair-display/latin-500.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/quicksand/latin-400.css";
import "@fontsource/dancing-script/latin-400.css";
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/cinzel/latin-400.css";
import "@fontsource/libre-baskerville/latin-400.css";
import "@fontsource/caveat/latin-400.css";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export const metadata: Metadata = {
  title: {
    default: "Invitation PRO",
    template: "%s | Invitation PRO"
  },
  description: "Crea inviti digitali animati e condividili con i tuoi ospiti.",
  applicationName: "Invitation PRO",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Invitation PRO",
    description: "Inviti digitali animati di PelliniDigital.",
    type: "website",
    locale: "it_IT"
  },
  icons: {
    icon: "/icon.svg"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
