"use client"

import { useState } from "react"
import { Globe, Wifi, CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Header } from "@/components/header"

interface IPv6TestResult {
  test: string
  status: "success" | "failed" | "partial" | "testing"
  message: string
  details?: string
  responseTime?: number
}

export default function IPv6TestPage() {
  const [testing, setTesting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<IPv6TestResult[]>([])
  const [ipv6Address, setIPv6Address] = useState("")
  const [ipv4Address, setIPv4Address] = useState("")
  const [overallScore, setOverallScore] = useState(0)

  const runIPv6Test = async () => {
    setTesting(true)
    setProgress(0)
    setResults([])

    const tests: IPv6TestResult[] = [
      { test: "IPv6 Address Detection", status: "testing", message: "Detecting IPv6 address..." },
      { test: "IPv6 Connectivity", status: "testing", message: "Testing IPv6 connectivity..." },
      { test: "IPv6 DNS Resolution", status: "testing", message: "Testing IPv6 DNS..." },
      { test: "IPv6 vs IPv4 Performance", status: "testing", message: "Comparing performance..." },
      { test: "IPv6 Reachability", status: "testing", message: "Testing external IPv6 services..." },
    ]

    setResults([...tests])

    try {
      // Test 1: IPv6 Address Detection
      setProgress(20)
      let ipv6 = ""
      let ipv4 = ""

      try {
        const [ipv6Response, ipv4Response] = await Promise.allSettled([
          fetch("https://api64.ipify.org?format=json"),
          fetch("https://api.ipify.org?format=json"),
        ])

        if (ipv6Response.status === "fulfilled") {
          const data = await ipv6Response.value.json()
          ipv6 = data.ip
          setIPv6Address(ipv6)
        }

        if (ipv4Response.status === "fulfilled") {
          const data = await ipv4Response.value.json()
          ipv4 = data.ip
          setIPv4Address(ipv4)
        }

        tests[0] = {
          test: "IPv6 Address Detection",
          status: ipv6 ? "success" : "failed",
          message: ipv6 ? `IPv6 address detected: ${ipv6}` : "No IPv6 address detected",
          details: ipv4 ? `IPv4 fallback: ${ipv4}` : "No IPv4 address either",
        }
      } catch (error) {
        tests[0] = {
          test: "IPv6 Address Detection",
          status: "failed",
          message: "Failed to detect IP addresses",
          details: "Network connectivity issues",
        }
      }

      // Test 2: IPv6 Connectivity Test
      setProgress(40)
      const connectivityStart = Date.now()
      try {
        const response = await fetch("https://ipv6.google.com/", {
          method: "HEAD",
          signal: AbortSignal.timeout(5000),
        })
        const responseTime = Date.now() - connectivityStart

        tests[1] = {
          test: "IPv6 Connectivity",
          status: response.ok ? "success" : "partial",
          message: response.ok ? "IPv6 connectivity working" : "Limited IPv6 connectivity",
          details: `Response time: ${responseTime}ms`,
          responseTime,
        }
      } catch (error) {
        tests[1] = {
          test: "IPv6 Connectivity",
          status: "failed",
          message: "IPv6 connectivity failed",
          details: "Cannot reach IPv6-only services",
        }
      }

      // Test 3: IPv6 DNS Resolution
      setProgress(60)
      try {
        const dnsStart = Date.now()
        const response = await fetch("https://dns.google/resolve?name=ipv6.google.com&type=AAAA")
        const dnsTime = Date.now() - dnsStart
        const data = await response.json()

        const hasAAAA = data.Answer && data.Answer.some((record: any) => record.type === 28)

        tests[2] = {
          test: "IPv6 DNS Resolution",
          status: hasAAAA ? "success" : "partial",
          message: hasAAAA ? "IPv6 DNS resolution working" : "Limited IPv6 DNS support",
          details: `DNS query time: ${dnsTime}ms`,
          responseTime: dnsTime,
        }
      } catch (error) {
        tests[2] = {
          test: "IPv6 DNS Resolution",
          status: "failed",
          message: "IPv6 DNS resolution failed",
          details: "Cannot resolve AAAA records",
        }
      }

      // Test 4: Performance Comparison
      setProgress(80)
      try {
        const [ipv6Time, ipv4Time] = await Promise.allSettled([
          measureResponseTime("https://ipv6.google.com/"),
          measureResponseTime("https://ipv4.google.com/"),
        ])

        let performanceMessage = "Performance comparison completed"
        let performanceDetails = ""
        let performanceStatus: "success" | "partial" | "failed" = "partial"

        if (ipv6Time.status === "fulfilled" && ipv4Time.status === "fulfilled") {
          const ipv6Ms = ipv6Time.value
          const ipv4Ms = ipv4Time.value
          const difference = ipv6Ms - ipv4Ms

          if (Math.abs(difference) < 50) {
            performanceStatus = "success"
            performanceMessage = "IPv6 and IPv4 performance similar"
          } else if (ipv6Ms < ipv4Ms) {
            performanceStatus = "success"
            performanceMessage = "IPv6 faster than IPv4"
          } else {
            performanceStatus = "partial"
            performanceMessage = "IPv4 faster than IPv6"
          }

          performanceDetails = `IPv6: ${ipv6Ms}ms, IPv4: ${ipv4Ms}ms`
        } else if (ipv6Time.status === "rejected") {
          performanceStatus = "failed"
          performanceMessage = "IPv6 performance test failed"
          performanceDetails = "IPv6 connectivity issues"
        }

        tests[3] = {
          test: "IPv6 vs IPv4 Performance",
          status: performanceStatus,
          message: performanceMessage,
          details: performanceDetails,
        }
      } catch (error) {
        tests[3] = {
          test: "IPv6 vs IPv4 Performance",
          status: "failed",
          message: "Performance comparison failed",
          details: "Network connectivity issues",
        }
      }

      // Test 5: IPv6 Service Reachability
      setProgress(100)
      const services = [
        { name: "Google", url: "https://ipv6.google.com/" },
        { name: "Cloudflare", url: "https://[2606:4700:4700::1111]/" },
        { name: "Facebook", url: "https://ipv6.facebook.com/" },
      ]

      const serviceResults = await Promise.allSettled(
        services.map((service) =>
          fetch(service.url, { method: "HEAD", signal: AbortSignal.timeout(3000) })
            .then((response) => ({ name: service.name, success: response.ok }))
            .catch(() => ({ name: service.name, success: false })),
        ),
      )

      const successfulServices = serviceResults
        .filter((result) => result.status === "fulfilled" && result.value.success)
        .map((result) => (result.status === "fulfilled" ? result.value.name : ""))
        .filter(Boolean)

      const reachabilityStatus =
        successfulServices.length === services.length ? "success" : successfulServices.length > 0 ? "partial" : "failed"

      tests[4] = {
        test: "IPv6 Reachability",
        status: reachabilityStatus,
        message: `${successfulServices.length}/${services.length} IPv6 services reachable`,
        details:
          successfulServices.length > 0 ? `Reachable: ${successfulServices.join(", ")}` : "No IPv6 services reachable",
      }

      // Calculate overall score
      const successCount = tests.filter((t) => t.status === "success").length
      const partialCount = tests.filter((t) => t.status === "partial").length
      const score = Math.round((successCount * 100 + partialCount * 50) / tests.length)
      setOverallScore(score)

      setResults([...tests])
    } catch (error) {
      console.error("IPv6 test error:", error)
    } finally {
      setTesting(false)
    }
  }

  const measureResponseTime = async (url: string): Promise<number> => {
    const start = Date.now()
    await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) })
    return Date.now() - start
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case "partial":
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />
      case "failed":
        return <XCircle className="w-5 h-5 text-red-400" />
      case "testing":
        return <RefreshCw className="w-5 h-5 text-blue-400 animate-spin" />
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-400"
    if (score >= 60) return "text-yellow-400"
    if (score >= 40) return "text-orange-400"
    return "text-red-400"
  }

  const getScoreMessage = (score: number) => {
    if (score >= 90) return "Excellent IPv6 Support"
    if (score >= 70) return "Good IPv6 Support"
    if (score >= 50) return "Limited IPv6 Support"
    if (score >= 30) return "Poor IPv6 Support"
    return "No IPv6 Support"
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">IPv6 Connectivity Test</h1>
            <p className="text-white/80 text-lg">Test your IPv6 connectivity and performance</p>
          </div>

          {/* Test Control */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6 text-center">
              <div className="space-y-4">
                <Globe className="w-16 h-16 text-blue-400 mx-auto" />
                <p className="text-white/80">
                  IPv6 is the next generation internet protocol. Test if your connection supports it.
                </p>
                <Button
                  onClick={runIPv6Test}
                  disabled={testing}
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8"
                >
                  {testing ? (
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Testing IPv6...</span>
                    </div>
                  ) : (
                    "Start IPv6 Test"
                  )}
                </Button>
                {testing && (
                  <div className="mt-4">
                    <Progress value={progress} className="w-full" />
                    <p className="text-white/60 text-sm mt-2">{progress}% complete</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* IP Addresses */}
          {(ipv6Address || ipv4Address) && (
            <div className="grid md:grid-cols-2 gap-4">
              {ipv6Address && (
                <Card className="bg-green-900/30 border-green-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Globe className="w-5 h-5" />
                      <span>IPv6 Address</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-white font-mono text-sm break-all">{ipv6Address}</div>
                  </CardContent>
                </Card>
              )}

              {ipv4Address && (
                <Card className="bg-blue-900/30 border-blue-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center space-x-2">
                      <Wifi className="w-5 h-5" />
                      <span>IPv4 Address</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-white font-mono text-lg">{ipv4Address}</div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Overall Score */}
          {!testing && results.length > 0 && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardContent className="p-6 text-center">
                <div className="space-y-4">
                  <h3 className="text-white text-xl font-semibold">IPv6 Support Score</h3>
                  <div className={`text-4xl font-bold ${getScoreColor(overallScore)}`}>{overallScore}/100</div>
                  <div className="text-white/80">{getScoreMessage(overallScore)}</div>
                  <Progress value={overallScore} className="w-full max-w-md mx-auto" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Test Results */}
          {results.length > 0 && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white">Test Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {results.map((result, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-black/20 rounded">
                      {getStatusIcon(result.status)}
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-white font-medium">{result.test}</h4>
                          <Badge variant="outline" className="text-xs">
                            {result.status.toUpperCase()}
                          </Badge>
                          {result.responseTime && (
                            <Badge variant="outline" className="text-xs">
                              {result.responseTime}ms
                            </Badge>
                          )}
                        </div>
                        <p className="text-white/80 text-sm mt-1">{result.message}</p>
                        {result.details && <p className="text-white/60 text-xs mt-1">{result.details}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {!testing && results.length > 0 && (
            <Card className="bg-yellow-900/30 border-yellow-600/30">
              <CardHeader>
                <CardTitle className="text-white">Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-white/80 space-y-2">
                  {overallScore < 50 && <p>• Contact your ISP to enable IPv6 support</p>}
                  {!ipv6Address && <p>• Your connection doesn't have an IPv6 address assigned</p>}
                  {results.some((r) => r.test === "IPv6 DNS Resolution" && r.status === "failed") && (
                    <p>• Consider using IPv6-capable DNS servers (e.g., 2001:4860:4860::8888)</p>
                  )}
                  {overallScore >= 70 && <p>• Great! Your IPv6 connectivity is working well</p>}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
