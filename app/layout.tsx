import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Footer } from "@/components/footer"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "info-ip.xyz - Check your IP address and anonymity",
  description: "Check your IP address, location, browser information and anonymity level with info-ip.xyz",
  keywords: [
    "IP address",
    "anonymity",
    "privacy",
    "security",
    "DNS leak test",
    "WebRTC leak test",
    "browser fingerprint",
    "WHOIS lookup",
    "DNS lookup",
    "email test",
    "IPv6 test",
    "what is my ip",
    "check ip",
    "ip location",
    "internet security",
  ],
  openGraph: {
    title: "info-ip.xyz - Check your IP address and anonymity",
    description: "Check your IP address, location, browser information and anonymity level with info-ip.xyz",
    url: "https://info-ip.xyz",
    siteName: "info-ip.xyz",
    images: [
      {
        url: "https://info-ip.xyz/og.png", // Replace with your actual OG image
        width: 1200,
        height: 630,
        alt: "info-ip.xyz - Check your IP address and anonymity",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": "large",
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  twitter: {
    card: "summary_large_image",
    title: "info-ip.xyz - Check your IP address and anonymity",
    description: "Check your IP address, location, browser information and anonymity level with info-ip.xyz",
    images: ["https://info-ip.xyz/twitter.png"], // Replace with your actual Twitter image
    creator: "@yourTwitterHandle", // Replace with your Twitter handle
  },
  verification: {
    google: "google", // Replace with your Google Search Console verification code
    yandex: "yandex", // Replace with your Yandex Webmaster verification code
    other: {
      me: ["mail@example.com", "https://example.com"],
    },
  },
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  )
}
