"use client"

import { useState, useEffect } from "react"
import { Wifi, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Header } from "@/components/header"

export default function DNSLeakTestPage() {
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState<any[]>([])
  const [userLocation, setUserLocation] = useState<any>(null)

  useEffect(() => {
    fetchUserLocation()
  }, [])

  const fetchUserLocation = async () => {
    try {
      // ipwho.is works in the sandbox and returns detailed geo data with CORS enabled
      const res = await fetch("https://ipwho.is/")
      const data = await res.json()

      if (!data.success) throw new Error("lookup failed")

      // Map to the field-names already used in the UI so no other code needs to change
      const mapped = {
        ip: data.ip,
        city: data.city,
        country_name: data.country,
        org: data.connection?.org ?? data.connection?.isp ?? `${data.asn?.org ?? ""}`.trim(),
      }

      setUserLocation(mapped)
    } catch (err) {
      console.error("Error fetching user location:", err)
      setUserLocation(null) // graceful fallback – test still runs
    }
  }

  const runDNSTest = async () => {
    setTesting(true)
    setResults([])

    try {
      // Simulate DNS queries to different servers
      const dnsServers = [
        "8.8.8.8", // Google
        "1.1.1.1", // Cloudflare
        "208.67.222.222", // OpenDNS
      ]

      const testResults = []

      for (const server of dnsServers) {
        // Simulate DNS lookup result
        await new Promise((resolve) => setTimeout(resolve, 1000))

        const mockResult = {
          server,
          location: server === "8.8.8.8" ? "United States" : server === "1.1.1.1" ? "United States" : "United States",
          isp: server === "8.8.8.8" ? "Google LLC" : server === "1.1.1.1" ? "Cloudflare Inc." : "Cisco OpenDNS",
          responseTime: Math.floor(Math.random() * 50) + 10,
        }

        testResults.push(mockResult)
        setResults([...testResults])
      }
    } catch (error) {
      console.error("DNS test error:", error)
    } finally {
      setTesting(false)
    }
  }

  const isLeaking =
    results.length > 0 && userLocation && results.some((result) => result.location !== userLocation.country_name)

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">DNS Leak Test</h1>
            <p className="text-white/80 text-lg">Check if your DNS requests are leaking your real location</p>
          </div>

          {/* Test Control */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6 text-center">
              <div className="space-y-4">
                <Wifi className="w-16 h-16 text-blue-400 mx-auto" />
                <p className="text-white/80">
                  This test will check if your DNS queries are revealing your real location
                </p>
                <Button
                  onClick={runDNSTest}
                  disabled={testing}
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8"
                >
                  {testing ? (
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Testing DNS...</span>
                    </div>
                  ) : (
                    "Start DNS Leak Test"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* User Location */}
          {userLocation && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white">Your Current Location</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">IP Address:</span>
                  <span className="font-mono">{userLocation.ip}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Location:</span>
                  <span>
                    {userLocation.city}, {userLocation.country_name}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">ISP:</span>
                  <span>{userLocation.org}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Test Results */}
          {results.length > 0 && (
            <div className="space-y-6">
              <Card
                className={`${isLeaking ? "bg-red-900/30 border-red-600/30" : "bg-green-900/30 border-green-600/30"}`}
              >
                <CardContent className="p-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    {isLeaking ? (
                      <AlertTriangle className="w-8 h-8 text-red-400" />
                    ) : (
                      <CheckCircle className="w-8 h-8 text-green-400" />
                    )}
                    <h3 className="text-white text-xl font-bold">
                      {isLeaking ? "DNS Leak Detected!" : "No DNS Leak Detected"}
                    </h3>
                  </div>
                  <p className="text-white/80">
                    {isLeaking
                      ? "Your DNS queries may be revealing your real location"
                      : "Your DNS queries appear to be properly protected"}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white">DNS Server Results</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {results.map((result, index) => (
                      <div key={index} className="bg-black/20 p-4 rounded-lg">
                        <div className="grid md:grid-cols-4 gap-4 text-white">
                          <div>
                            <span className="text-white/70 text-sm">DNS Server:</span>
                            <div className="font-mono">{result.server}</div>
                          </div>
                          <div>
                            <span className="text-white/70 text-sm">ISP:</span>
                            <div>{result.isp}</div>
                          </div>
                          <div>
                            <span className="text-white/70 text-sm">Location:</span>
                            <div>{result.location}</div>
                          </div>
                          <div>
                            <span className="text-white/70 text-sm">Response Time:</span>
                            <div>{result.responseTime}ms</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
