"use client"

import { useState, useCallback } from "react"
import { Zap, Download, Upload, Wifi, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Header } from "@/components/header"
import { measurePing } from "@/utils/speedtest"

interface SpeedTestResults {
  download: number
  upload: number
  ping: number
  jitter: number
  serverPings: { server: string; ping: number; status: string }[]
}

export default function SpeedTestPage() {
  const [testing, setTesting] = useState(false)
  const [currentTest, setCurrentTest] = useState("")
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<SpeedTestResults>({
    download: 0,
    upload: 0,
    ping: 0,
    jitter: 0,
    serverPings: [],
  })
  const [error, setError] = useState<string | null>(null)

  // Test servers for better accuracy
  const testServers = [
    { name: "Your Server", url: "http://162.55.134.240" },
    { name: "Google DNS", url: "https://dns.google" },
    { name: "Cloudflare", url: "https://1.1.1.1" },
    { name: "Google", url: "https://www.google.com" },
  ]

  // Download sizes - start smaller and scale up
  const downloadSizes = [10 * 1024 * 1024, 50 * 1024 * 1024] // 10 MB & 50 MB

  const measureDownloadSpeed = async (): Promise<number> => {
    const speeds: number[] = []
    const parallelConnections = 3 // Reduced from 4
    const testDuration = 15000 // 15 seconds max

    const runParallelDownload = async (size: number) => {
      const url = `/api/speedtest?size=${size}`
      const tasks = Array.from({ length: parallelConnections }, async (_, index) => {
        try {
          const start = performance.now()
          const res = await fetch(url, {
            cache: "no-store",
            headers: {
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
              Expires: "0",
            },
          })

          if (!res.ok) throw new Error(`HTTP ${res.status}`)

          const reader = res.body?.getReader()
          if (!reader) throw new Error("No reader available")

          let bytes = 0
          const startTime = performance.now()

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            bytes += value?.length ?? 0

            // Stop if we've been downloading for too long
            if (performance.now() - startTime > testDuration) {
              reader.cancel()
              break
            }
          }

          const totalTime = (performance.now() - start) / 1000
          if (totalTime < 0.1) return 0 // Too fast, probably cached

          const speedMbps = (bytes * 8) / (totalTime * 1_000_000)

          // Sanity check - reject unrealistic speeds
          return speedMbps > 0 && speedMbps < 2000 ? speedMbps : 0
        } catch (error) {
          console.error(`Download test ${index} failed:`, error)
          return 0
        }
      })

      const results = await Promise.all(tasks)
      return results.filter((v) => v > 0)
    }

    // Test with smaller file first
    setCurrentTest(`Testing download speed... (${(downloadSizes[0] / 1048576).toFixed(0)}MB)`)
    const speeds10MB = await runParallelDownload(downloadSizes[0])
    speeds.push(...speeds10MB)

    // Only test larger file if we got reasonable results
    if (speeds10MB.length > 0 && speeds10MB.some((s) => s > 10)) {
      setCurrentTest(`Testing download speed... (${(downloadSizes[1] / 1048576).toFixed(0)}MB)`)
      const speeds50MB = await runParallelDownload(downloadSizes[1])
      speeds.push(...speeds50MB)
    }

    if (speeds.length === 0) return 0.1

    // Use median instead of max to avoid outliers
    const sortedSpeeds = speeds.sort((a, b) => a - b)
    const median = sortedSpeeds[Math.floor(sortedSpeeds.length / 2)]
    const avg = speeds.reduce((a, b) => a + b, 0) / speeds.length

    // Return average of median and mean for more stable results
    return (median + avg) / 2
  }

  const measureUploadSpeed = async (): Promise<number> => {
    const speeds: number[] = []
    const parallelConnections = 2 // Reduced connections
    const uploadSizes = [2, 5] // 2MB and 5MB

    // Create test data with actual random content
    const createTestData = (sizeInMB: number) => {
      const size = sizeInMB * 1024 * 1024
      const chunks = []
      const chunkSize = 64 * 1024 // 64KB chunks

      for (let i = 0; i < size; i += chunkSize) {
        const remainingSize = Math.min(chunkSize, size - i)
        const chunk = new Uint8Array(remainingSize)
        crypto.getRandomValues(chunk) // Fill with actual random data
        chunks.push(chunk)
      }

      return new Blob(chunks, { type: "application/octet-stream" })
    }

    const runParallelUpload = async (dataSizeMB: number) => {
      const promises = []

      for (let i = 0; i < parallelConnections; i++) {
        promises.push(
          (async () => {
            try {
              const testData = createTestData(dataSizeMB)

              const start = performance.now()
              const response = await fetch("/api/speedtest", {
                method: "POST",
                body: testData, // Send raw blob instead of FormData
                cache: "no-cache",
                headers: {
                  "Content-Type": "application/octet-stream",
                  "Cache-Control": "no-cache",
                },
              })

              if (!response.ok) throw new Error(`Upload failed: ${response.status}`)

              const end = performance.now()
              const timeInSeconds = (end - start) / 1000

              // Ensure minimum time to avoid unrealistic speeds
              if (timeInSeconds < 0.1) return 0

              const speedMbps = (testData.size * 8) / (timeInSeconds * 1000000)

              // Sanity check for upload speeds
              return speedMbps > 0 && speedMbps < 1000 ? speedMbps : 0
            } catch (error) {
              console.error(`Upload test ${i} failed:`, error)
              return 0
            }
          })(),
        )
      }

      const results = await Promise.all(promises)
      return results.filter((speed) => speed > 0)
    }

    // Test with 2MB uploads first
    setCurrentTest(`Testing upload speed... (${uploadSizes[0]}MB)`)
    const speeds2MB = await runParallelUpload(uploadSizes[0])
    speeds.push(...speeds2MB)

    // Test with 5MB if first test was successful
    if (speeds2MB.length > 0) {
      setCurrentTest(`Testing upload speed... (${uploadSizes[1]}MB)`)
      const speeds5MB = await runParallelUpload(uploadSizes[1])
      speeds.push(...speeds5MB)
    }

    if (speeds.length === 0) return 0.1

    // Use median for more stable results
    const sortedSpeeds = speeds.sort((a, b) => a - b)
    const median = sortedSpeeds[Math.floor(sortedSpeeds.length / 2)]
    const avg = speeds.reduce((a, b) => a + b, 0) / speeds.length

    return (median + avg) / 2
  }

  const runSpeedTest = useCallback(async () => {
    setTesting(true)
    setProgress(0)
    setError(null)
    setResults({ download: 0, upload: 0, ping: 0, jitter: 0, serverPings: [] })

    try {
      // Ping test
      setCurrentTest("Measuring ping and jitter...")
      const { ping, jitter, serverPings } = await measurePing(testServers)
      setResults((prev) => ({ ...prev, ping, jitter, serverPings }))
      setProgress(25)

      // Download test
      setCurrentTest("Testing download speed...")
      const downloadSpeed = await measureDownloadSpeed()
      setResults((prev) => ({ ...prev, download: Math.round(downloadSpeed * 10) / 10 }))
      setProgress(70)

      // Upload test
      setCurrentTest("Testing upload speed...")
      const uploadSpeed = await measureUploadSpeed()
      setResults((prev) => ({ ...prev, upload: Math.round(uploadSpeed * 10) / 10 }))
      setProgress(100)

      setCurrentTest("Test completed!")
    } catch (error) {
      console.error("Speed test error:", error)
      setError("Test failed. Please check your internet connection and try again.")
    } finally {
      setTesting(false)
      setTimeout(() => setCurrentTest(""), 2000)
    }
  }, [])

  const getSpeedRating = (speed: number, type: "download" | "upload") => {
    const thresholds =
      type === "download" ? { excellent: 500, good: 100, fair: 50 } : { excellent: 100, good: 50, fair: 25 }

    if (speed >= thresholds.excellent) return { rating: "Excellent", color: "text-green-400" }
    if (speed >= thresholds.good) return { rating: "Good", color: "text-yellow-400" }
    if (speed >= thresholds.fair) return { rating: "Fair", color: "text-orange-400" }
    return { rating: "Poor", color: "text-red-400" }
  }

  const getPingRating = (ping: number) => {
    if (ping <= 50) return { rating: "Excellent", color: "text-green-400" }
    if (ping <= 100) return { rating: "Good", color: "text-yellow-400" }
    if (ping <= 200) return { rating: "Fair", color: "text-orange-400" }
    return { rating: "Poor", color: "text-red-400" }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">High-Speed Internet Test</h1>
            <p className="text-white/80 text-lg">Accurate measurement for high-speed connections</p>
          </div>

          {/* Test Control */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-8 text-center">
              <div className="space-y-6">
                <Zap className="w-20 h-20 text-yellow-400 mx-auto" />

                {error && (
                  <div className="flex items-center justify-center space-x-2 text-red-400 bg-red-900/20 p-4 rounded-lg">
                    <AlertCircle className="w-5 h-5" />
                    <span>{error}</span>
                  </div>
                )}

                {!testing && results.download === 0 && (
                  <div className="space-y-4">
                    <p className="text-white/80 text-lg">Reliable speed test with realistic measurements</p>
                    <p className="text-white/60 text-sm">
                      Tests your actual internet speed with proper data transfer validation
                    </p>
                    <Button
                      onClick={runSpeedTest}
                      size="lg"
                      className="bg-yellow-600 hover:bg-yellow-700 text-white px-12 py-4 text-lg"
                    >
                      Start Speed Test
                    </Button>
                  </div>
                )}

                {testing && (
                  <div className="space-y-4">
                    <p className="text-white text-lg">{currentTest}</p>
                    <Progress value={progress} className="w-full max-w-md mx-auto" />
                    <p className="text-white/70">{progress}% Complete</p>
                  </div>
                )}

                {!testing && results.download > 0 && (
                  <div className="space-y-4">
                    <p className="text-green-300 text-lg font-semibold">Speed Test Completed!</p>
                    <Button
                      onClick={runSpeedTest}
                      variant="outline"
                      className="border-white text-white hover:bg-white hover:text-teal-800"
                    >
                      Run Test Again
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          {results.download > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-center">
                    <Download className="w-6 h-6 mr-2 text-green-400" />
                    Download
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{results.download}</div>
                  <div className="text-white/70">Mbps</div>
                  {results.download >= 900 && <div className="text-green-400 text-sm mt-1">Gigabit Speed!</div>}
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-center">
                    <Upload className="w-6 h-6 mr-2 text-blue-400" />
                    Upload
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{results.upload}</div>
                  <div className="text-white/70">Mbps</div>
                  {results.upload >= 500 && <div className="text-blue-400 text-sm mt-1">High-Speed!</div>}
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-center">
                    <Wifi className="w-6 h-6 mr-2 text-orange-400" />
                    Ping
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{results.ping}</div>
                  <div className="text-white/70">ms</div>
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-center">
                    <Zap className="w-6 h-6 mr-2 text-purple-400" />
                    Jitter
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{results.jitter}</div>
                  <div className="text-white/70">ms</div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Server Ping Details */}
          {results.serverPings.length > 0 && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white">Server Ping Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {results.serverPings.map((server, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-teal-800/30 rounded-lg">
                      <span className="text-white font-medium">{server.server}</span>
                      <div className="text-right">
                        <span className="text-white text-lg">{server.ping}ms</span>
                        <span className={`ml-2 text-xs ${server.status === "OK" ? "text-green-400" : "text-red-400"}`}>
                          {server.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Speed Analysis */}
          {results.download > 0 && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white">Speed Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="text-white">
                      <strong>Download Speed:</strong>{" "}
                      <span className={getSpeedRating(results.download, "download").color}>
                        {getSpeedRating(results.download, "download").rating}
                      </span>
                    </div>
                    <div className="text-white">
                      <strong>Upload Speed:</strong>{" "}
                      <span className={getSpeedRating(results.upload, "upload").color}>
                        {getSpeedRating(results.upload, "upload").rating}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="text-white">
                      <strong>Ping:</strong>{" "}
                      <span className={getPingRating(results.ping).color}>{getPingRating(results.ping).rating}</span>
                    </div>
                    <div className="text-white">
                      <strong>Jitter:</strong>{" "}
                      <span
                        className={
                          results.jitter <= 10
                            ? "text-green-400"
                            : results.jitter <= 30
                              ? "text-yellow-400"
                              : "text-red-400"
                        }
                      >
                        {results.jitter <= 10 ? "Excellent" : results.jitter <= 30 ? "Good" : "Poor"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-teal-800/30 rounded-lg">
                  <h3 className="text-white font-semibold mb-2">Improved Test Features:</h3>
                  <div className="text-white/80 text-sm space-y-1">
                    <p>
                      ✅ <strong>Realistic Measurements:</strong> Proper data validation and timing
                    </p>
                    <p>
                      ✅ <strong>Multiple Test Sizes:</strong> 10MB-50MB downloads for accuracy
                    </p>
                    <p>
                      ✅ <strong>Stable Ping Tests:</strong> Multiple servers with fallback methods
                    </p>
                    <p>
                      ✅ <strong>Outlier Protection:</strong> Median-based calculations for consistency
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
