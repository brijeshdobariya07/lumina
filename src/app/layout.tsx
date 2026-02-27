import type {Metadata, Viewport} from "next";

import "@/styles/globals.css";
import {Providers} from "./providers";

export const metadata: Metadata = {
  title: {
    default: "Lumina",
    template: "%s | Lumina"
  },
  description: "AI-powered 3D product configurator. Customize and visualize products in real-time using natural language.",
  keywords: ["3D configurator", "product customization", "AI", "visualization"],
  authors: [{name: "Lumina"}],
  icons: {
    icon: "/favicon.ico"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>)
{
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground antialiased">
        <div
          id="app-root"
          className="relative flex min-h-screen flex-col"
        >
          <Providers>
            {children}
          </Providers>
        </div>
      </body>
    </html>
  );
}
