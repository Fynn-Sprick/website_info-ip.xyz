"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { ChevronDown, Shield, Eye, Wifi, Monitor, Search, Zap } from "lucide-react"

export function Header() {
  const pathname = usePathname()
  const [isToolsOpen, setIsToolsOpen] = useState(false)

  const isActive = (path: string) => pathname === path
  const isToolsActive = pathname.startsWith("/tools")

  const tools = [
    {
      title: "DNS Leak Test",
      href: "/tools/dns-leak",
      icon: Wifi,
    },
    {
      title: "WebRTC Leak Test",
      href: "/tools/webrtc-leak",
      icon: Eye,
    },
    {
      title: "Browser Fingerprint",
      href: "/tools/browser-fingerprint",
      icon: Monitor,
    },
    {
      title: "Proxy Detector",
      href: "/tools/proxy-detector",
      icon: Shield,
    },
  ]

  return (
    <header className="bg-gray-900 px-4 py-4 md:px-6">
      <nav className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center space-x-8">
          <Link href="/" className="text-white text-2xl font-bold">
            info-ip.xyz
          </Link>
          <div className="hidden md:flex items-center space-x-6 text-white/90">
            <Link
              href="/my-ip"
              className={`hover:text-white transition-colors ${
                isActive("/my-ip") ? "text-white font-semibold" : "text-white/90"
              }`}
            >
              My IP
            </Link>

            {/* Tools Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsToolsOpen(true)}
              onMouseLeave={() => {
                // Verzögerung hinzufügen damit User zum Dropdown navigieren kann
                setTimeout(() => setIsToolsOpen(false), 150)
              }}
            >
              <Link
                href="/tools"
                className={`flex items-center space-x-1 hover:text-white transition-colors ${
                  isToolsActive ? "text-white font-semibold" : "text-white/90"
                }`}
              >
                <span>Tools</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${isToolsOpen ? "rotate-180" : ""}`} />
              </Link>

              {/* Dropdown Menu */}
              {isToolsOpen && (
                <div
                  className="absolute top-full left-0 mt-2 w-64 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50"
                  onMouseEnter={() => setIsToolsOpen(true)}
                  onMouseLeave={() => setIsToolsOpen(false)}
                >
                  <div className="py-2">
                    <Link
                      href="/tools"
                      className="block px-4 py-2 text-white/90 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-5 h-5 bg-teal-500 rounded flex items-center justify-center">
                          <span className="text-xs font-bold">All</span>
                        </div>
                        <span>All Tools</span>
                      </div>
                    </Link>
                    <div className="border-t border-gray-700 my-1"></div>
                    {tools.map((tool, index) => {
                      const IconComponent = tool.icon
                      return (
                        <Link
                          key={index}
                          href={tool.href}
                          className="block px-4 py-2 text-white/90 hover:bg-gray-700 hover:text-white transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <IconComponent className="w-5 h-5 text-teal-400" />
                            <span>{tool.title}</span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/whois"
              className={`hover:text-white transition-colors ${
                isActive("/whois") ? "text-white font-semibold" : "text-white/90"
              }`}
            >
              Whois
            </Link>
            <Link
              href="/dns-lookup"
              className={`hover:text-white transition-colors ${
                isActive("/dns-lookup") ? "text-white font-semibold" : "text-white/90"
              }`}
            >
              DNS Lookup
            </Link>
            <Link
              href="/email-test"
              className={`hover:text-white transition-colors ${
                isActive("/email-test") ? "text-white font-semibold" : "text-white/90"
              }`}
            >
              Email Test
            </Link>
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Header
