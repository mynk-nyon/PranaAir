import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PranaAirProvider } from "@/hooks/usePranaAir";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PranaAir — AI-Powered Urban Air Quality & Environmental Intelligence",
  description:
    "Breathe Better. Live Healthier. Make Every Breath Count. Real-time Indian urban air quality intelligence, daily action planning, smart commute advisor, indoor air optimization, and sustainability impact tracking.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <PranaAirProvider>{children}</PranaAirProvider>
      </body>
    </html>
  );
}
