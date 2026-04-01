import type { Metadata } from "next";
import { Bangers, Noto_Sans_SC, Orbitron } from "next/font/google";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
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

const notoSansSc = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://example.com"),
  title: {
    default: "Code Drift Portrait | Ace Mini Games",
    template: "%s | Code Drift Portrait",
  },
  description:
    "Code Drift Portrait is a browser experience that shapes code tokens into quiet, mask-driven Canvas 2D silhouettes with live tuning controls.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${orbitron.variable} ${bangers.variable} ${notoSansSc.variable}`}
      >
        <LanguageSwitcher />
        {children}
      </body>
    </html>
  );
}
