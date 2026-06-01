import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { AuthProvider } from "@/components/auth/auth-provider";

const geist = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Zoe | Personal LifeOS",
    template: "%s | Zoe"
  },
  description: "A beautiful, modern personal dashboard to centralize your daily life tracking: finances, fitness, goals, and smart calendar scheduling.",
  keywords: ["LifeOS", "Personal Dashboard", "Finance Tracker", "Fitness Log", "Goal Setting", "Productivity", "Open Source"],
  authors: [{ name: "rootedetc" }],
  openGraph: {
    title: "Zoe | Personal LifeOS",
    description: "Manage finances, fitness, goals, and calendars with AI-driven insights in one unified dashboard.",
    type: "website",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Zoe",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode,
}>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} h-full antialiased font-sans`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Providers>
          <AuthProvider>{children}</AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
