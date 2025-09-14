"use client"

import { useState, useEffect } from "react"
import { Shield, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Header } from "@/components/header"

export default function ProxyDetectorPage() {
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState<any>(null)

  useEffect(() => {
    runProxyDetection()
  }, [])

  const runProxyDetection = async () => {
    setTesting(true)
    setResults(null)

    try {
      // Get IP information from multiple sources
      const [ipapi, ipinfo, httpbin] = await Promise.allSettled([
        fetch("https://ipapi.co/json/").then((r) => r.json()),
        fetch("https://ipinfo.io/json").then((r) => r.json()),
        fetch("https://httpbin.org/ip").then((r) => r.json()),
      ])

      let ipapiData: any = {}
      let ipinfoData: any = {}
      let httpbinData: any = {}

      if (ipapi.status === "fulfilled") ipapiData = ipapi.value
      if (ipinfo.status === "fulfilled") ipinfoData = ipinfo.value
      if (httpbin.status === "fulfilled") httpbinData = httpbin.value

      // Check for IP consistency
      const ips = [ipapiData.ip, ipinfoData.ip, httpbinData.origin].filter(Boolean)
      const uniqueIPs = [...new Set(ips)]

      // Detect proxy indicators
      const proxyIndicators = {
        ipMismatch: uniqueIPs.length > 1,
        knownProxy: ipapiData.proxy || ipinfoData.proxy || false,
        hosting: ipapiData.hosting || ipinfoData.hosting || false,
        vpnDetected:
          ipapiData.asn &&
          (ipapiData.asn.toLowerCase().includes("vpn") ||
            ipapiData.asn.toLowerCase().includes("proxy") ||
            ipapiData.org?.toLowerCase().includes("vpn") ||
            ipapiData.org?.toLowerCase().includes("proxy")),
        suspiciousISP: ["digital ocean", "amazon", "google cloud", "microsoft azure", "linode", "vultr", "ovh"].some(
          (provider) =>
            ipapiData.org?.toLowerCase().includes(provider) || ipinfoData.org?.toLowerCase().includes(provider),
        ),
        anonymousProxy: ipapiData.anonymous || false,
        tor: ipapiData.tor || false,
      }

      // Check HTTP headers for proxy indicators
      const headerChecks = {
        xForwardedFor: false,
        xRealIp: false,
        via: false,
        xProxyConnection: false,
      }

      // Simulate header detection (in real implementation, server-side would be needed)
      try {
        const response = await fetch("https://httpbin.org/headers")
        const headerData = await response.json()
        const headers = headerData.headers

        headerChecks.xForwardedFor = !!headers["X-Forwarded-For"]
        headerChecks.xRealIp = !!headers["X-Real-Ip"]
        headerChecks.via = !!headers["Via"]
        headerChecks.xProxyConnection = !!headers["X-Proxy-Connection"]
      } catch (e) {
        // Header check failed
      }

      // Calculate risk score
      let riskScore = 0
      if (proxyIndicators.ipMismatch) riskScore += 30
      if (proxyIndicators.knownProxy) riskScore += 40
      if (proxyIndicators.hosting) riskScore += 25
      if (proxyIndicators.vpnDetected) riskScore += 35
      if (proxyIndicators.suspiciousISP) riskScore += 20
      if (proxyIndicators.anonymousProxy) riskScore += 45
      if (proxyIndicators.tor) riskScore += 50
      if (Object.values(headerChecks).some(Boolean)) riskScore += 15

      riskScore = Math.min(riskScore, 100)

      setResults({
        ips: uniqueIPs,
        mainIP: ipapiData.ip || ipinfoData.ip || "Unknown",
        location: `${ipapiData.city || ipinfoData.city || "Unknown"}, ${ipapiData.country_name || ipinfoData.country || "Unknown"}`,
        isp: ipapiData.org || ipinfoData.org || "Unknown",
        proxyIndicators,
        headerChecks,
        riskScore,
        isProxy: riskScore > 30,
        confidence: riskScore > 70 ? "High" : riskScore > 30 ? "Medium" : "Low",
      })
    } catch (error) {
      console.error("Proxy detection error:", error)
      setResults({
        error: "Detection failed. Please try again.",
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">Proxy Detector</h1>
            <p className="text-white/80 text-lg">Detect if you're using a proxy, VPN, or anonymization service</p>
          </div>

          {/* Test Control */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6 text-center">
              <div className="space-y-4">
                <Shield className="w-16 h-16 text-teal-400 mx-auto" />
                <p className="text-white/80">
                  This tool analyzes your connection to detect proxy, VPN, or anonymization services
                </p>
                <Button
                  onClick={runProxyDetection}
                  disabled={testing}
                  size="lg"
                  className="bg-teal-600 hover:bg-teal-700 text-white px-8"
                >
                  {testing ? (
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Analyzing...</span>
                    </div>
                  ) : (
                    "Run Proxy Detection"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          {results && !results.error && (
            <div className="space-y-6">
              {/* Main Result */}
              <Card
                className={`${
                  results.isProxy
                    ? results.confidence === "High"
                      ? "bg-red-900/30 border-red-600/30"
                      : "bg-orange-900/30 border-orange-600/30"
                    : "bg-green-900/30 border-green-600/30"
                }`}
              >
                <CardContent className="p-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    {results.isProxy ? (
                      <AlertTriangle
                        className={`w-8 h-8 ${results.confidence === "High" ? "text-red-400" : "text-orange-400"}`}
                      />
                    ) : (
                      <CheckCircle className="w-8 h-8 text-green-400" />
                    )}
                    <h3 className="text-white text-xl font-bold">
                      {results.isProxy ? "Proxy/VPN Detected" : "No Proxy Detected"}
                    </h3>
                  </div>
                  <div className="space-y-2">
                    <p className="text-white/80">
                      Risk Score: <span className="font-bold">{results.riskScore}/100</span>
                    </p>
                    <p className="text-white/80">
                      Confidence: <span className="font-bold">{results.confidence}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Connection Details */}
              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white">Connection Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">IP Address:</span>
                    <span className="font-mono">{results.mainIP}</span>
                  </div>
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">Location:</span>
                    <span>{results.location}</span>
                  </div>
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">ISP:</span>
                    <span className="text-right max-w-[300px] truncate">{results.isp}</span>
                  </div>
                  {results.ips.length > 1 && (
                    <div className="space-y-2">
                      <span className="text-white/70">Detected IPs:</span>
                      <div className="space-y-1">
                        {results.ips.map((ip: string, index: number) => (
                          <div key={index} className="text-white font-mono text-sm bg-black/20 p-2 rounded">
                            {ip}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Detection Details */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">Proxy Indicators</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">IP Mismatch:</span>
                      <span className={results.proxyIndicators.ipMismatch ? "text-red-400" : "text-green-400"}>
                        {results.proxyIndicators.ipMismatch ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Known Proxy:</span>
                      <span className={results.proxyIndicators.knownProxy ? "text-red-400" : "text-green-400"}>
                        {results.proxyIndicators.knownProxy ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Hosting Provider:</span>
                      <span className={results.proxyIndicators.hosting ? "text-orange-400" : "text-green-400"}>
                        {results.proxyIndicators.hosting ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">VPN Detected:</span>
                      <span className={results.proxyIndicators.vpnDetected ? "text-red-400" : "text-green-400"}>
                        {results.proxyIndicators.vpnDetected ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Suspicious ISP:</span>
                      <span className={results.proxyIndicators.suspiciousISP ? "text-orange-400" : "text-green-400"}>
                        {results.proxyIndicators.suspiciousISP ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Tor Network:</span>
                      <span className={results.proxyIndicators.tor ? "text-red-400" : "text-green-400"}>
                        {results.proxyIndicators.tor ? "Yes" : "No"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">HTTP Headers</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">X-Forwarded-For:</span>
                      <span className={results.headerChecks.xForwardedFor ? "text-red-400" : "text-green-400"}>
                        {results.headerChecks.xForwardedFor ? "Present" : "Not Present"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">X-Real-IP:</span>
                      <span className={results.headerChecks.xRealIp ? "text-red-400" : "text-green-400"}>
                        {results.headerChecks.xRealIp ? "Present" : "Not Present"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Via Header:</span>
                      <span className={results.headerChecks.via ? "text-red-400" : "text-green-400"}>
                        {results.headerChecks.via ? "Present" : "Not Present"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">X-Proxy-Connection:</span>
                      <span className={results.headerChecks.xProxyConnection ? "text-red-400" : "text-green-400"}>
                        {results.headerChecks.xProxyConnection ? "Present" : "Not Present"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Error */}
          {results?.error && (
            <Card className="bg-red-900/30 border-red-600/30">
              <CardContent className="p-4">
                <p className="text-red-300">{results.error}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
