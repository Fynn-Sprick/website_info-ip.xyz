"use client"

import { Shield, Eye, Wifi, Monitor, Search, Zap } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import Link from "next/link"

export default function ToolsPage() {
  const tools = [
    {
      title: "DNS Leak Test",
      description: "Test if your DNS requests are leaking your real location",
      icon: Wifi,
      href: "/tools/dns-leak",
      color: "text-green-400",
    },
    {
      title: "WebRTC Leak Test",
      description: "Check if WebRTC is leaking your real IP address",
      icon: Eye,
      href: "/tools/webrtc-leak",
      color: "text-orange-400",
    },
    {
      title: "Browser Fingerprint",
      description: "Analyze your browser's unique fingerprint",
      icon: Monitor,
      href: "/tools/browser-fingerprint",
      color: "text-purple-400",
    },
    {
      title: "Proxy Detector",
      description: "Check if you're using a proxy or VPN",
      icon: Shield,
      href: "/tools/proxy-detector",
      color: "text-teal-400",
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">Privacy & Security Tools</h1>
            <p className="text-white/80 text-lg">
              Comprehensive tools to test and analyze your online privacy and security
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tools.map((tool, index) => {
              const IconComponent = tool.icon
              return (
                <Card key={index} className="bg-teal-900/30 border-teal-600/30 hover:bg-teal-900/50 transition-colors">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <IconComponent className={`w-6 h-6 mr-3 ${tool.color}`} />
                      {tool.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-white/80 text-sm">{tool.description}</p>
                    <Link href={tool.href}>
                      <Button className="w-full bg-teal-600 hover:bg-teal-700 text-white">Use Tool</Button>
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}
