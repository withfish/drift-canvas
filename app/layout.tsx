import type { Metadata } from "next";
import { Bangers, Orbitron } from "next/font/google";
import "./globals.css";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  display: "swap",
});

const bangers = Bangers({
  variable: "--font-bangers",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://example.com"),
  title: {
    default: "Bubble Strike | Ace Mini Games",
    template: "%s | Bubble Strike",
  },
  description:
    "Bubble Strike is a browser mini game where you pilot a ship and blast splitting asteroids in a neon sticker universe.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${orbitron.variable} ${bangers.variable}`}>{children}</body>
    </html>
  );
}
