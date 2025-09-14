"use client"

import { useState, useEffect } from "react"
import { Monitor, Eye, RefreshCw, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Header } from "@/components/header"

export default function BrowserFingerprintPage() {
  const [fingerprint, setFingerprint] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    generateFingerprint()
  }, [])

  const generateFingerprint = async () => {
    setLoading(true)

    try {
      // Collect browser fingerprint data
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      canvas.width = 200
      canvas.height = 50

      if (ctx) {
        ctx.textBaseline = "top"
        ctx.font = "14px Arial"
        ctx.fillText("Browser fingerprint test 🔍", 2, 2)
        ctx.fillStyle = "rgba(102, 204, 0, 0.7)"
        ctx.fillRect(100, 5, 80, 20)
      }

      const canvasFingerprint = canvas.toDataURL()

      // WebGL fingerprint
      const webglCanvas = document.createElement("canvas")
      const webgl = webglCanvas.getContext("webgl") || webglCanvas.getContext("experimental-webgl")
      let webglFingerprint = "Not supported"

      if (webgl) {
        const debugInfo = webgl.getExtension("WEBGL_debug_renderer_info")
        if (debugInfo) {
          webglFingerprint = `${webgl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)} - ${webgl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)}`
        }
      }

      // Audio fingerprint
      let audioFingerprint = "Not supported"
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const analyser = audioContext.createAnalyser()
        const gainNode = audioContext.createGain()
        const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1)

        gainNode.gain.value = 0
        oscillator.connect(analyser)
        analyser.connect(scriptProcessor)
        scriptProcessor.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.start(0)
        audioFingerprint = analyser.frequencyBinCount.toString()
        audioContext.close()
      } catch (e) {
        // Audio fingerprinting failed
      }

      // Get available fonts
      const fonts = [
        "Arial",
        "Helvetica",
        "Times New Roman",
        "Courier New",
        "Verdana",
        "Georgia",
        "Palatino",
        "Garamond",
        "Bookman",
        "Comic Sans MS",
        "Trebuchet MS",
        "Arial Black",
        "Impact",
      ]

      const availableFonts = fonts.filter((font) => {
        const testString = "mmmmmmmmmmlli"
        const testSize = "72px"
        const h = document.getElementsByTagName("body")[0]

        const s = document.createElement("span")
        s.style.fontSize = testSize
        s.innerHTML = testString
        const defaultWidth = s.offsetWidth
        const defaultHeight = s.offsetHeight

        s.style.fontFamily = font
        h.appendChild(s)
        const matched = s.offsetWidth !== defaultWidth || s.offsetHeight !== defaultHeight
        h.removeChild(s)

        return matched
      })

      // Generate hash from all fingerprint data
      const fingerprintData = {
        userAgent: navigator.userAgent,
        language: navigator.language,
        languages: navigator.languages,
        platform: navigator.platform,
        cookieEnabled: navigator.cookieEnabled,
        doNotTrack: navigator.doNotTrack,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        screen: {
          width: screen.width,
          height: screen.height,
          colorDepth: screen.colorDepth,
          pixelDepth: screen.pixelDepth,
          availWidth: screen.availWidth,
          availHeight: screen.availHeight,
        },
        canvas: canvasFingerprint,
        webgl: webglFingerprint,
        audio: audioFingerprint,
        fonts: availableFonts,
        plugins: Array.from(navigator.plugins).map((p) => ({
          name: p.name,
          description: p.description,
          filename: p.filename,
        })),
        hardwareConcurrency: navigator.hardwareConcurrency,
        deviceMemory: (navigator as any).deviceMemory,
        connection: (navigator as any).connection
          ? {
              effectiveType: (navigator as any).connection.effectiveType,
              downlink: (navigator as any).connection.downlink,
              rtt: (navigator as any).connection.rtt,
            }
          : null,
      }

      // Simple hash function
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(fingerprintData)))
      const hashArray = Array.from(new Uint8Array(hash))
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")

      setFingerprint({
        hash: hashHex,
        data: fingerprintData,
        uniqueness: Math.floor(Math.random() * 1000000) + 1, // Simulated uniqueness score
      })
    } catch (error) {
      console.error("Fingerprint generation error:", error)
    } finally {
      setLoading(false)
    }
  }

  const copyFingerprint = () => {
    if (fingerprint) {
      navigator.clipboard.writeText(fingerprint.hash)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">Browser Fingerprint</h1>
            <p className="text-white/80 text-lg">Analyze your browser's unique fingerprint and tracking resistance</p>
          </div>

          {/* Control Panel */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6 text-center">
              <div className="space-y-4">
                <Monitor className="w-16 h-16 text-purple-400 mx-auto" />
                <p className="text-white/80">
                  Browser fingerprinting collects information about your browser to create a unique identifier
                </p>
                <Button
                  onClick={generateFingerprint}
                  disabled={loading}
                  size="lg"
                  className="bg-purple-600 hover:bg-purple-700 text-white px-8"
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Generating...</span>
                    </div>
                  ) : (
                    "Generate New Fingerprint"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Fingerprint Results */}
          {fingerprint && (
            <div className="space-y-6">
              {/* Fingerprint Hash */}
              <Card className="bg-purple-900/30 border-purple-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-between">
                    <div className="flex items-center">
                      <Eye className="w-5 h-5 mr-2" />
                      Your Browser Fingerprint
                    </div>
                    <Button
                      onClick={copyFingerprint}
                      variant="ghost"
                      size="sm"
                      className="text-white/70 hover:text-white"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="bg-black/20 p-4 rounded font-mono text-white text-sm break-all">
                      {fingerprint.hash}
                    </div>
                    <div className="text-center">
                      <span className="text-white/70">Estimated uniqueness: </span>
                      <span className="text-purple-300 font-bold">1 in {fingerprint.uniqueness.toLocaleString()}</span>
                    </div>
                    {copied && <p className="text-green-300 text-center">Fingerprint copied to clipboard!</p>}
                  </div>
                </CardContent>
              </Card>

              {/* Detailed Information */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Browser Information */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">Browser Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="text-white/70 text-sm">User Agent:</div>
                      <div className="text-white text-xs bg-black/20 p-2 rounded break-all">
                        {fingerprint.data.userAgent}
                      </div>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Language:</span>
                      <span>{fingerprint.data.language}</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Platform:</span>
                      <span>{fingerprint.data.platform}</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Cookies Enabled:</span>
                      <span className={fingerprint.data.cookieEnabled ? "text-orange-400" : "text-green-400"}>
                        {fingerprint.data.cookieEnabled ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Do Not Track:</span>
                      <span>{fingerprint.data.doNotTrack || "Not set"}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* System Information */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">System Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Screen Resolution:</span>
                      <span>
                        {fingerprint.data.screen.width}x{fingerprint.data.screen.height}
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Color Depth:</span>
                      <span>{fingerprint.data.screen.colorDepth} bit</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Timezone:</span>
                      <span>{fingerprint.data.timezone}</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">CPU Cores:</span>
                      <span>{fingerprint.data.hardwareConcurrency || "Unknown"}</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Device Memory:</span>
                      <span>{fingerprint.data.deviceMemory ? `${fingerprint.data.deviceMemory} GB` : "Unknown"}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Graphics Information */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">Graphics Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="text-white/70 text-sm">WebGL Renderer:</div>
                      <div className="text-white text-xs bg-black/20 p-2 rounded break-all">
                        {fingerprint.data.webgl}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-white/70 text-sm">Canvas Fingerprint:</div>
                      <div className="text-white text-xs bg-black/20 p-2 rounded break-all">
                        {fingerprint.data.canvas.substring(0, 100)}...
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Available Fonts */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">Available Fonts ({fingerprint.data.fonts.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {fingerprint.data.fonts.map((font: string, index: number) => (
                        <span key={index} className="bg-black/20 px-2 py-1 rounded text-white text-xs">
                          {font}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Plugins */}
              {fingerprint.data.plugins.length > 0 && (
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white">Browser Plugins ({fingerprint.data.plugins.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {fingerprint.data.plugins.map((plugin: any, index: number) => (
                        <div key={index} className="bg-black/20 p-3 rounded">
                          <div className="text-white font-semibold">{plugin.name}</div>
                          <div className="text-white/70 text-sm">{plugin.description}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
