"use client"

import type React from "react"

import { useState } from "react"
import { Search, Shield, AlertTriangle, CheckCircle, Clock, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Header } from "@/components/header"

interface PortResult {
  port: number
  status: "open" | "closed" | "filtered" | "timeout"
  service?: string
  responseTime?: number
  method?: string
  error?: string
}

export default function PortScannerPage() {
  const [target, setTarget] = useState("")
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<PortResult[]>([])
  const [scanType, setScanType] = useState<"quick" | "common" | "web" | "custom">("quick")
  const [customPorts, setCustomPorts] = useState("")

  const quickPorts = [
    { port: 80, service: "HTTP" },
    { port: 443, service: "HTTPS" },
    { port: 22, service: "SSH" },
    { port: 21, service: "FTP" },
    { port: 25, service: "SMTP" },
  ]

  const commonPorts = [
    { port: 21, service: "FTP" },
    { port: 22, service: "SSH" },
    { port: 23, service: "Telnet" },
    { port: 25, service: "SMTP" },
    { port: 53, service: "DNS" },
    { port: 80, service: "HTTP" },
    { port: 110, service: "POP3" },
    { port: 143, service: "IMAP" },
    { port: 443, service: "HTTPS" },
    { port: 993, service: "IMAPS" },
    { port: 995, service: "POP3S" },
    { port: 3389, service: "RDP" },
    { port: 5432, service: "PostgreSQL" },
    { port: 3306, service: "MySQL" },
    { port: 1433, service: "MSSQL" },
    { port: 27017, service: "MongoDB" },
  ]

  const webPorts = [
    { port: 80, service: "HTTP" },
    { port: 443, service: "HTTPS" },
    { port: 8080, service: "HTTP-Alt" },
    { port: 8443, service: "HTTPS-Alt" },
    { port: 8000, service: "HTTP-Dev" },
    { port: 3000, service: "Node.js" },
    { port: 5000, service: "Flask" },
    { port: 8888, service: "HTTP-Alt" },
    { port: 9000, service: "HTTP-Alt" },
    { port: 8081, service: "HTTP-Alt" },
  ]

  // Real port testing function
  const testPort = async (host: string, port: number): Promise<PortResult> => {
    const startTime = Date.now()
    let status: "open" | "closed" | "filtered" | "timeout" = "closed"
    let method = "Connection Test"
    let responseTime = 0
    let error = ""

    try {
      // Test HTTP/HTTPS ports with actual requests
      if ([80, 443, 8080, 8443, 8000, 3000, 5000, 8888, 9000, 8081].includes(port)) {
        const protocol = [443, 8443].includes(port) ? "https" : "http"
        const url = `${protocol}://${host}:${port}`

        try {
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 5000)

          const response = await fetch(url, {
            method: "HEAD",
            mode: "no-cors",
            signal: controller.signal,
          })

          clearTimeout(timeoutId)
          responseTime = Date.now() - startTime
          status = "open"
          method = "HTTP Request"
        } catch (fetchError: any) {
          responseTime = Date.now() - startTime

          if (fetchError.name === "AbortError") {
            status = "timeout"
            method = "HTTP Timeout"
            error = "Request timed out"
          } else if (fetchError.message.includes("Failed to fetch")) {
            // This usually means CORS blocked it, but the port responded
            if (responseTime < 1000) {
              status = "open"
              method = "HTTP (CORS)"
              error = "CORS policy blocked request, but port is accessible"
            } else {
              status = "filtered"
              method = "HTTP Filtered"
              error = "Connection filtered or blocked"
            }
          } else {
            status = "closed"
            method = "HTTP Refused"
            error = "Connection refused"
          }
        }
      }

      // Test with image loading for HTTP ports as fallback
      if ((status === "closed" || status === "filtered") && [80, 8080, 8000, 3000, 5000].includes(port)) {
        try {
          await new Promise((resolve, reject) => {
            const img = new Image()
            const timeout = setTimeout(() => {
              reject(new Error("Image load timeout"))
            }, 3000)

            img.onload = img.onerror = () => {
              clearTimeout(timeout)
              resolve(true)
            }

            img.src = `http://${host}:${port}/favicon.ico?t=${Date.now()}`
          })

          responseTime = Date.now() - startTime
          status = "open"
          method = "Image Test"
          error = "Service detected via image request"
        } catch (imgError) {
          // Keep previous status
        }
      }

      // Test with WebSocket for non-HTTP ports
      if (status === "closed" && ![80, 443, 8080, 8443, 8000, 3000, 5000, 8888, 9000, 8081].includes(port)) {
        try {
          await new Promise((resolve, reject) => {
            const ws = new WebSocket(`ws://${host}:${port}`)
            const timeout = setTimeout(() => {
              ws.close()
              reject(new Error("WebSocket timeout"))
            }, 3000)

            ws.onopen = () => {
              clearTimeout(timeout)
              ws.close()
              resolve(true)
            }

            ws.onerror = (wsError) => {
              clearTimeout(timeout)
              reject(wsError)
            }
          })

          responseTime = Date.now() - startTime
          status = "open"
          method = "WebSocket"
          error = "TCP service detected"
        } catch (wsError: any) {
          responseTime = Date.now() - startTime

          if (wsError.message.includes("timeout")) {
            status = "timeout"
            method = "WebSocket Timeout"
            error = "Connection timed out"
          } else {
            status = "closed"
            method = "WebSocket Refused"
            error = "Connection refused"
          }
        }
      }
    } catch (generalError: any) {
      responseTime = Date.now() - startTime
      status = "timeout"
      method = "Network Error"
      error = generalError.message || "Unknown network error"
    }

    return {
      port,
      status,
      service: getServiceName(port),
      responseTime,
      method,
      error: error || undefined,
    }
  }

  const getServiceName = (port: number): string => {
    const services: { [key: number]: string } = {
      21: "FTP",
      22: "SSH",
      23: "Telnet",
      25: "SMTP",
      53: "DNS",
      80: "HTTP",
      110: "POP3",
      143: "IMAP",
      443: "HTTPS",
      993: "IMAPS",
      995: "POP3S",
      3389: "RDP",
      5432: "PostgreSQL",
      3306: "MySQL",
      1433: "MSSQL",
      27017: "MongoDB",
      8080: "HTTP-Alt",
      8443: "HTTPS-Alt",
      8000: "HTTP-Dev",
      3000: "Node.js",
      5000: "Flask",
      8888: "HTTP-Alt",
      9000: "HTTP-Alt",
      8081: "HTTP-Alt",
    }
    return services[port] || "Unknown"
  }

  const scanPorts = async () => {
    if (!target.trim()) return

    setScanning(true)
    setProgress(0)
    setResults([])

    try {
      let portsToScan: { port: number; service?: string }[] = []

      switch (scanType) {
        case "quick":
          portsToScan = quickPorts
          break
        case "common":
          portsToScan = commonPorts
          break
        case "web":
          portsToScan = webPorts
          break
        case "custom":
          const customPortList = customPorts
            .split(",")
            .map((p) => Number.parseInt(p.trim()))
            .filter((p) => !isNaN(p) && p > 0 && p <= 65535)
          portsToScan = customPortList.map((port) => ({ port }))
          break
      }

      if (portsToScan.length === 0) {
        throw new Error("No valid ports to scan")
      }

      // Resolve hostname to IP if needed
      let resolvedHost = target
      if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(target)) {
        try {
          const dnsResponse = await fetch(`https://dns.google/resolve?name=${target}&type=A`)
          const dnsData = await dnsResponse.json()
          if (dnsData.Status === 0 && dnsData.Answer && dnsData.Answer.length > 0) {
            resolvedHost = dnsData.Answer[0].data
          }
        } catch (e) {
          console.log("DNS resolution failed, using hostname directly")
        }
      }

      const scanResults: PortResult[] = []

      // Scan ports sequentially to avoid overwhelming the browser
      for (let i = 0; i < portsToScan.length; i++) {
        const { port } = portsToScan[i]

        try {
          const result = await testPort(resolvedHost, port)
          scanResults.push(result)
          setResults([...scanResults])
          setProgress(((i + 1) / portsToScan.length) * 100)
        } catch (error) {
          console.error(`Error scanning port ${port}:`, error)
          scanResults.push({
            port,
            status: "timeout",
            service: getServiceName(port),
            method: "Error",
            error: "Scan failed",
          })
        }

        // Small delay between scans
        if (i < portsToScan.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }
    } catch (error) {
      console.error("Port scan error:", error)
    } finally {
      setScanning(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    scanPorts()
  }

  const openPorts = results.filter((r) => r.status === "open")
  const closedPorts = results.filter((r) => r.status === "closed")
  const filteredPorts = results.filter((r) => r.status === "filtered")
  const timeoutPorts = results.filter((r) => r.status === "timeout")

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">Port Scanner</h1>
            <p className="text-white/80 text-lg">Real-time port accessibility testing</p>
          </div>

          {/* Important Notice */}
          <Card className="bg-blue-900/30 border-blue-600/30">
            <CardContent className="p-4">
              <div className="flex items-start space-x-3">
                <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="text-white/90 text-sm">
                  <strong>Browser-based Port Scanner:</strong> This tool uses browser APIs (fetch, WebSocket, image
                  loading) to test port accessibility. Results may be limited by CORS policies and browser security
                  restrictions. For comprehensive port scanning, use dedicated tools like Nmap.
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Scan Configuration */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-white/70 text-sm mb-2 block">Target (IP or Domain)</label>
                    <Input
                      type="text"
                      placeholder="e.g., google.com or 8.8.8.8"
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                  <div>
                    <label className="text-white/70 text-sm mb-2 block">Scan Type</label>
                    <select
                      value={scanType}
                      onChange={(e) => setScanType(e.target.value as "quick" | "common" | "web" | "custom")}
                      className="w-full bg-white/10 border border-white/20 text-white rounded-md px-3 py-2"
                    >
                      <option value="quick">Quick Scan (5 ports)</option>
                      <option value="common">Common Ports (16 ports)</option>
                      <option value="web">Web Ports (10 ports)</option>
                      <option value="custom">Custom Ports</option>
                    </select>
                  </div>
                </div>

                {scanType === "custom" && (
                  <div>
                    <label className="text-white/70 text-sm mb-2 block">Custom Ports (comma-separated)</label>
                    <Input
                      type="text"
                      placeholder="e.g., 80,443,22,21,25"
                      value={customPorts}
                      onChange={(e) => setCustomPorts(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={scanning || !target.trim() || (scanType === "custom" && !customPorts.trim())}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  {scanning ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Scanning...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Search className="w-4 h-4" />
                      <span>Start Port Scan</span>
                    </div>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Scan Progress */}
          {scanning && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between text-white">
                    <span>Scanning {target}...</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                  <div className="text-white/70 text-sm">
                    Scanned {results.length} ports - {openPorts.length} open, {filteredPorts.length} filtered,{" "}
                    {timeoutPorts.length} timeout
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results Summary */}
          {results.length > 0 && !scanning && (
            <div className="grid md:grid-cols-4 gap-4">
              <Card className="bg-green-900/30 border-green-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <CheckCircle className="w-5 h-5 mr-2 text-green-400" />
                    Open
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-400 mb-2">{openPorts.length}</div>
                  <div className="text-white/70 text-sm">Services accessible</div>
                </CardContent>
              </Card>

              <Card className="bg-red-900/30 border-red-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Shield className="w-5 h-5 mr-2 text-red-400" />
                    Closed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-red-400 mb-2">{closedPorts.length}</div>
                  <div className="text-white/70 text-sm">Connection refused</div>
                </CardContent>
              </Card>

              <Card className="bg-yellow-900/30 border-yellow-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <AlertTriangle className="w-5 h-5 mr-2 text-yellow-400" />
                    Filtered
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-yellow-400 mb-2">{filteredPorts.length}</div>
                  <div className="text-white/70 text-sm">Blocked by firewall</div>
                </CardContent>
              </Card>

              <Card className="bg-gray-900/30 border-gray-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Clock className="w-5 h-5 mr-2 text-gray-400" />
                    Timeout
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-400 mb-2">{timeoutPorts.length}</div>
                  <div className="text-white/70 text-sm">No response</div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Detailed Results */}
          {results.length > 0 && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white">Scan Results for {target}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {results
                    .sort((a, b) => {
                      // Sort by status (open first), then by port number
                      const statusOrder = { open: 0, filtered: 1, timeout: 2, closed: 3 }
                      const statusDiff = statusOrder[a.status] - statusOrder[b.status]
                      return statusDiff !== 0 ? statusDiff : a.port - b.port
                    })
                    .map((result, index) => (
                      <div
                        key={index}
                        className={`p-4 rounded-lg ${
                          result.status === "open"
                            ? "bg-green-900/30 border border-green-600/30"
                            : result.status === "closed"
                              ? "bg-red-900/30 border border-red-600/30"
                              : result.status === "filtered"
                                ? "bg-yellow-900/30 border border-yellow-600/30"
                                : "bg-gray-900/30 border border-gray-600/30"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-3">
                              <span className="text-white font-mono text-lg">Port {result.port}</span>
                              {result.service && (
                                <span className="text-white/70 text-sm bg-black/20 px-2 py-1 rounded">
                                  {result.service}
                                </span>
                              )}
                              <span
                                className={`px-2 py-1 rounded text-xs font-semibold ${
                                  result.status === "open"
                                    ? "bg-green-600 text-white"
                                    : result.status === "closed"
                                      ? "bg-red-600 text-white"
                                      : result.status === "filtered"
                                        ? "bg-yellow-600 text-white"
                                        : "bg-gray-600 text-white"
                                }`}
                              >
                                {result.status.toUpperCase()}
                              </span>
                            </div>
                            {result.error && <div className="text-white/80 text-sm italic">"{result.error}"</div>}
                          </div>
                          <div className="text-right space-y-1">
                            {result.responseTime && (
                              <div className="text-white/70 text-sm font-mono">{result.responseTime}ms</div>
                            )}
                            {result.method && (
                              <div className="text-white/50 text-xs bg-black/20 px-2 py-1 rounded">{result.method}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
