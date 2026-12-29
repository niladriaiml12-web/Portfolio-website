import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { profile } from "@/content/profile";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${profile.name}, ${profile.role}`, template: `%s, ${profile.name}` },
  description: `${profile.headline} ${profile.intro}`,
  metadataBase: profile.siteUrl ? new URL(profile.siteUrl) : undefined,
  openGraph: { title: profile.name, description: profile.headline, images: ["/video/poster.jpg"] },
};

export const viewport: Viewport = { themeColor: "#070606", width: "device-width", initialScale: 1 };

// Turns the film on before the first paint. Without 3D, or when someone asked for less motion, the site stays a normal page.
const film = `try{if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&(innerHeight>480||innerHeight>innerWidth)&&document.createElement('canvas').getContext('webgl2'))document.documentElement.classList.add('film')}catch(e){}`;

export default function Layout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: film }} />
        <link rel="preload" href="/fonts/BarlowSemiCondensed700.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        {children}
        {modal}
      </body>
    </html>
  );
}
