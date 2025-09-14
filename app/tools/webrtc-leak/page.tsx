"use client"

import { useState } from "react"
import { Eye, AlertTriangle, CheckCircle, RefreshCw, Globe, Wifi } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Header } from "@/components/header"

interface DetectedIP {
  address: string
  type: "ipv4" | "ipv6"
  category: "public" | "local" | "leaked"
}

export default function WebRTCLeakTestPage() {
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState<DetectedIP[]>([])
  const [publicIPv4, setPublicIPv4] = useState("")
  const [publicIPv6, setPublicIPv6] = useState("")

  const categorizeIP = (ip: string, publicIPv4: string, publicIPv6: string): "public" | "local" | "leaked" => {
    // Check if it matches our known public IPs
    if (ip === publicIPv4 || ip === publicIPv6) {
      return "public"
    }

    // IPv4 private ranges
    if (
      ip.match(/^192\.168\./) ||
      ip.match(/^10\./) ||
      ip.match(/^172\.(1[6-9]|2[0-9]|3[01])\./) ||
      ip === "127.0.0.1"
    ) {
      return "local"
    }

    // IPv6 local addresses
    if (ip.match(/^fe80:/) || ip.match(/^::1$/) || ip.match(/^fc00:/) || ip.match(/^fd00:/)) {
      return "local"
    }

    // If it's not local and not our known public IP, it might be leaked
    return "leaked"
  }

  const runWebRTCTest = async () => {
    setTesting(true)
    setResults([])

    try {
      // Get public IPv4
      let ipv4 = ""
      try {
        const response = await fetch("https://api.ipify.org?format=json")
        const data = (await response.json()) as { ip: string }
        ipv4 = data.ip
        setPublicIPv4(ipv4)
      } catch {
        try {
          const resp = await fetch("https://ipv4.icanhazip.com/")
          ipv4 = (await resp.text()).trim()
          setPublicIPv4(ipv4)
        } catch (error) {
          console.log("Could not fetch IPv4:", error)
        }
      }

      // Get public IPv6
      let ipv6 = ""
      try {
        const response = await fetch("https://api64.ipify.org?format=json")
        const data = (await response.json()) as { ip: string }
        ipv6 = data.ip
        setPublicIPv6(ipv6)
      } catch {
        try {
          const resp = await fetch("https://ipv6.icanhazip.com/")
          ipv6 = (await resp.text()).trim()
          setPublicIPv6(ipv6)
        } catch (error) {
          console.log("Could not fetch IPv6:", error)
        }
      }

      // WebRTC IP detection
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }],
      })

      const detectedIPs = new Map<string, DetectedIP>()

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          const candidate = event.candidate.candidate

          // IPv4 pattern
          const ipv4Match = candidate.match(/(\d+\.\d+\.\d+\.\d+)/)
          if (ipv4Match) {
            const ip = ipv4Match[1]
            if (!detectedIPs.has(ip)) {
              detectedIPs.set(ip, {
                address: ip,
                type: "ipv4",
                category: categorizeIP(ip, ipv4, ipv6),
              })
            }
          }

          // IPv6 pattern - matches various IPv6 formats
          const ipv6Match = candidate.match(/([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}/)
          if (ipv6Match) {
            const ip = ipv6Match[0]
            // Filter out invalid matches and ensure it's a proper IPv6
            if (ip.includes(":") && ip.length > 2 && !detectedIPs.has(ip)) {
              detectedIPs.set(ip, {
                address: ip,
                type: "ipv6",
                category: categorizeIP(ip, ipv4, ipv6),
              })
            }
          }

          setResults(Array.from(detectedIPs.values()))
        }
      }

      // Create data channel to trigger ICE gathering
      pc.createDataChannel("test")
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      // Wait for ICE gathering
      setTimeout(() => {
        pc.close()
        setTesting(false)
      }, 5000) // Increased timeout for IPv6
    } catch (error) {
      console.error("WebRTC test error:", error)
      setTesting(false)
    }
  }

  const hasLeak = results.some((ip) => ip.category === "leaked")
  const ipv4Results = results.filter((ip) => ip.type === "ipv4")
  const ipv6Results = results.filter((ip) => ip.type === "ipv6")

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "public":
        return "bg-blue-600 text-white"
      case "local":
        return "bg-gray-600 text-white"
      case "leaked":
        return "bg-red-600 text-white"
      default:
        return "bg-gray-600 text-white"
    }
  }

  const getCategoryIcon = (type: "ipv4" | "ipv6") => {
    return type === "ipv6" ? <Globe className="w-4 h-4" /> : <Wifi className="w-4 h-4" />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">WebRTC Leak Test</h1>
            <p className="text-white/80 text-lg">Check if WebRTC is leaking your real IPv4 and IPv6 addresses</p>
          </div>

          {/* Test Control */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6 text-center">
              <div className="space-y-4">
                <Eye className="w-16 h-16 text-orange-400 mx-auto" />
                <p className="text-white/80">WebRTC can reveal your real IP addresses even when using a VPN or proxy</p>
                <Button
                  onClick={runWebRTCTest}
                  disabled={testing}
                  size="lg"
                  className="bg-orange-600 hover:bg-orange-700 text-white px-8"
                >
                  {testing ? (
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Testing WebRTC...</span>
                    </div>
                  ) : (
                    "Start WebRTC Test"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Public IPs */}
          {(publicIPv4 || publicIPv6) && (
            <div className="grid md:grid-cols-2 gap-4">
              {publicIPv4 && (
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Wifi className="w-5 h-5" />
                      <span>Your Public IPv4</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-white font-mono text-lg">{publicIPv4}</div>
                  </CardContent>
                </Card>
              )}

              {publicIPv6 && (
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Globe className="w-5 h-5" />
                      <span>Your Public IPv6</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-white font-mono text-sm break-all">{publicIPv6}</div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Test Results */}
          {!testing && results.length > 0 && (
            <div className="space-y-6">
              <Card
                className={`${hasLeak ? "bg-red-900/30 border-red-600/30" : "bg-green-900/30 border-green-600/30"}`}
              >
                <CardContent className="p-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    {hasLeak ? (
                      <AlertTriangle className="w-8 h-8 text-red-400" />
                    ) : (
                      <CheckCircle className="w-8 h-8 text-green-400" />
                    )}
                    <h3 className="text-white text-xl font-bold">
                      {hasLeak ? "WebRTC Leak Detected!" : "No WebRTC Leak Detected"}
                    </h3>
                  </div>
                  <p className="text-white/80">
                    {hasLeak
                      ? "WebRTC is revealing additional IP addresses"
                      : "WebRTC is not leaking your IP addresses"}
                  </p>
                  <div className="flex justify-center space-x-4 mt-4">
                    <Badge variant="outline" className="text-white border-white/30">
                      IPv4: {ipv4Results.length} detected
                    </Badge>
                    <Badge variant="outline" className="text-white border-white/30">
                      IPv6: {ipv6Results.length} detected
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white">Detected IP Addresses</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {results.map((ip, index) => (
                      <div key={index} className="flex justify-between items-center bg-black/20 p-3 rounded">
                        <div className="flex items-center space-x-3">
                          {getCategoryIcon(ip.type)}
                          <span className="text-white font-mono text-sm break-all">{ip.address}</span>
                          <Badge variant="outline" className="text-xs">
                            {ip.type.toUpperCase()}
                          </Badge>
                        </div>
                        <span className={`text-sm px-2 py-1 rounded ${getCategoryColor(ip.category)}`}>
                          {ip.category === "public" ? "Public" : ip.category === "local" ? "Local" : "Leaked"}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {!testing && results.length === 0 && (publicIPv4 || publicIPv6) && (
            <Card className="bg-yellow-900/30 border-yellow-600/30">
              <CardContent className="p-6 text-center">
                <p className="text-yellow-300">
                  No WebRTC IPs detected. This could mean WebRTC is disabled or blocked.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
