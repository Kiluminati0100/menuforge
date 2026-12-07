import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SideConfirmation } from "@/components/menuforge/side-confirmation";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MENUFORGE — Restaurant Menu, QR Ordering & Kitchen Platform",
  description: "Multi-tenant restaurant platform: branded digital menus, table QR codes, WhatsApp ordering, decimal billing, live kitchen dashboard.",
  authors: [{ name: "MENUFORGE" }],
  applicationName: "MENUFORGE",
  keywords: ["menu", "qr code", "restaurant", "whatsapp ordering", "kitchen dashboard", "digital menu"],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: ["/favicon.svg"],
  },
  appleWebApp: {
    capable: true,
    title: "MENUFORGE",
    statusBarStyle: "black-translucent",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "MENUFORGE — Restaurant Menu, QR Ordering & Kitchen Platform",
    description: "Branded digital menus, table QR codes, WhatsApp ordering, decimal billing, live kitchen dashboard.",
    type: "website",
    images: ["/icon-512.png"],
  },
  twitter: {
    card: "summary",
    title: "MENUFORGE",
    description: "Branded digital menus, table QR codes, WhatsApp ordering, decimal billing.",
    images: ["/icon-512.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1C1917",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.png" sizes="32x32" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        {children}
        <Toaster />
        <SideConfirmation />
      </body>
    </html>
  );
}