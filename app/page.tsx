"use client"

import { useState, useEffect } from "react"
import { Copy, Shield, Globe, Monitor, Smartphone, Eye, EyeOff, Wifi, Search, Clock, Server } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import { Header } from "@/components/header"

export default function Component() {
  const [ipData, setIpData] = useState({
    ip: "Loading...",
    location: "Detecting location...",
    country: "",
    countryCode: "",
    isp: "Detecting...",
    hostname: "Detecting...",
    browser: "Detecting...",
    browserVersion: "",
    os: "Detecting...",
    dns: "Detecting...",
    proxy: "Checking...",
    anonymizer: "Checking...",
    blacklist: "Checking...",
    disguiseScore: 0,
    timezone: "Detecting...",
    language: "Detecting...",
    userAgent: "",
    screenResolution: "Detecting...",
    colorDepth: "Detecting...",
    cookiesEnabled: "Checking...",
    javaEnabled: "Checking...",
    flashEnabled: "Checking...",
    webrtcEnabled: "Checking...",
    doNotTrack: "Checking...",
    connectionType: "Detecting...",
    hardwareConcurrency: 0,
    deviceMemory: 0,
    platform: "Detecting...",
    languages: [] as string[],
    onlineStatus: false,
    pixelRatio: 0,
    touchSupport: false,
    webglSupported: false,
    localStorageEnabled: false,
    sessionStorageEnabled: false,
    indexedDBEnabled: false,
    geolocationEnabled: false,
    notificationsEnabled: false,
    vpn: false,
    tor: false,
    hosting: false,
    mobile: false,
    threat: false,
  })

  const [performanceData, setPerformanceData] = useState({
    loadTime: 0,
    domContentLoaded: 0,
    firstPaint: 0,
    firstContentfulPaint: 0,
    connectionRTT: 0,
    connectionDownlink: 0,
    effectiveType: "Unknown",
  })

  const [securityScore, setSecurityScore] = useState(0)
  const [privacyScore, setPrivacyScore] = useState(0)
  const [fingerprintScore, setFingerprintScore] = useState(0)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    detectSystemInfo()
    detectPerformanceMetrics()
    fetchIPInfo()
  }, [])

  const detectSystemInfo = () => {
    // Detect browser info
    const ua = navigator.userAgent
    let browserName = "Unknown"
    let browserVersion = "Unknown"

    if (ua.includes("Chrome")) {
      browserName = "Chrome"
      browserVersion = ua.match(/Chrome\/([0-9.]+)/)?.[1] || "Unknown"
    } else if (ua.includes("Firefox")) {
      browserName = "Firefox"
      browserVersion = ua.match(/Firefox\/([0-9.]+)/)?.[1] || "Unknown"
    } else if (ua.includes("Safari")) {
      browserName = "Safari"
      browserVersion = ua.match(/Version\/([0-9.]+)/)?.[1] || "Unknown"
    } else if (ua.includes("Edge")) {
      browserName = "Edge"
      browserVersion = ua.match(/Edge\/([0-9.]+)/)?.[1] || "Unknown"
    }

    // Detect OS
    let osName = "Unknown"
    if (ua.includes("Windows")) osName = "Windows"
    else if (ua.includes("Mac")) osName = "macOS"
    else if (ua.includes("Linux")) osName = "Linux"
    else if (ua.includes("Android")) osName = "Android"
    else if (ua.includes("iOS")) osName = "iOS"

    // Feature detection
    const webglSupported = !!document.createElement("canvas").getContext("webgl")
    const touchSupport = "ontouchstart" in window || navigator.maxTouchPoints > 0
    const localStorageEnabled = (() => {
      try {
        localStorage.setItem("test", "test")
        localStorage.removeItem("test")
        return true
      } catch {
        return false
      }
    })()
    const sessionStorageEnabled = (() => {
      try {
        sessionStorage.setItem("test", "test")
        sessionStorage.removeItem("test")
        return true
      } catch {
        return false
      }
    })()
    const indexedDBEnabled = !!window.indexedDB
    const geolocationEnabled = !!navigator.geolocation
    const notificationsEnabled = "Notification" in window

    // Connection info
    const connection = (navigator as any).connection
    const connectionType = connection?.type || "Unknown"

    setIpData((prev) => ({
      ...prev,
      browser: `${browserName} ${browserVersion}`,
      browserVersion,
      os: osName,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
      languages: Array.from(navigator.languages || [navigator.language]),
      userAgent: ua,
      screenResolution: `${screen.width}x${screen.height}`,
      colorDepth: `${screen.colorDepth} bit`,
      cookiesEnabled: navigator.cookieEnabled ? "Yes" : "No",
      javaEnabled: "No", // Java is deprecated
      flashEnabled: "No", // Flash is deprecated
      webrtcEnabled: "RTCPeerConnection" in window ? "Yes" : "No",
      doNotTrack: navigator.doNotTrack === "1" ? "Yes" : "No",
      connectionType,
      hardwareConcurrency: navigator.hardwareConcurrency || 0,
      deviceMemory: (navigator as any).deviceMemory || 0,
      platform: navigator.platform,
      onlineStatus: navigator.onLine,
      pixelRatio: window.devicePixelRatio,
      touchSupport,
      webglSupported,
      localStorageEnabled,
      sessionStorageEnabled,
      indexedDBEnabled,
      geolocationEnabled,
      notificationsEnabled,
    }))
  }

  const detectPerformanceMetrics = () => {
    // Performance metrics
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming
    const paint = performance.getEntriesByType("paint")

    const loadTime = navigation?.loadEventEnd - navigation?.navigationStart || 0
    const domContentLoaded = navigation?.domContentLoadedEventEnd - navigation?.navigationStart || 0
    const firstPaint = paint.find((entry) => entry.name === "first-paint")?.startTime || 0
    const firstContentfulPaint = paint.find((entry) => entry.name === "first-contentful-paint")?.startTime || 0

    // Connection metrics
    const connection = (navigator as any).connection
    const connectionRTT = connection?.rtt || 0
    const connectionDownlink = connection?.downlink || 0
    const effectiveType = connection?.effectiveType || "Unknown"

    setPerformanceData({
      loadTime: Math.round(loadTime),
      domContentLoaded: Math.round(domContentLoaded),
      firstPaint: Math.round(firstPaint),
      firstContentfulPaint: Math.round(firstContentfulPaint),
      connectionRTT,
      connectionDownlink,
      effectiveType,
    })
  }

  const fetchIPInfo = async () => {
    try {
      // Fetch IP info from multiple sources for better accuracy
      const [ipapiResponse, ipinfoResponse] = await Promise.allSettled([
        fetch("https://ipapi.co/json/"),
        fetch("https://ipinfo.io/json"),
      ])

      let data: any = {}

      if (ipapiResponse.status === "fulfilled") {
        const ipapiData = await ipapiResponse.value.json()
        data = { ...data, ...ipapiData }
      }

      if (ipinfoResponse.status === "fulfilled") {
        const ipinfoData = await ipinfoResponse.value.json()
        data = { ...data, ...ipinfoData }
      }

      // Calculate scores
      calculateScores(data)

      setIpData((prev) => ({
        ...prev,
        ip: data.ip || "Unable to detect",
        location: `${data.city || "Unknown"} / ${data.country_name || data.country || "Unknown"}`,
        country: data.country_name || data.country || "Unknown",
        countryCode: data.country_code || data.country || "",
        isp: data.org || data.isp || "Unknown ISP",
        hostname: data.hostname || "N/A",
        dns: "Auto-detected",
        proxy: data.proxy ? "Yes" : "No",
        anonymizer: data.vpn ? "Yes" : "No",
        blacklist: data.threat ? "Yes" : "No",
        vpn: data.vpn || false,
        tor: data.tor || false,
        hosting: data.hosting || false,
        mobile: data.mobile || false,
        threat: data.threat || false,
      }))

      setLoading(false)
    } catch (error) {
      console.error("Error fetching IP info:", error)
      setIpData((prev) => ({
        ...prev,
        ip: "Unable to detect",
        location: "Unable to detect location",
      }))
      setLoading(false)
    }
  }

  const calculateScores = (data: any) => {
    let security = 100
    let privacy = 100
    let fingerprint = 0

    // Security score factors
    if (data.proxy || data.vpn) security += 10 // VPN is good for security
    if (data.tor) security += 5
    if (data.threat) security -= 30
    if (data.hosting) security -= 10
    if (ipData.cookiesEnabled === "Yes") security -= 5
    if (ipData.doNotTrack === "No") security -= 10
    if (ipData.webrtcEnabled === "Yes") security -= 5

    // Privacy score factors
    if (!data.proxy && !data.vpn) privacy -= 20 // No VPN/proxy = less privacy
    if (ipData.cookiesEnabled === "Yes") privacy -= 15
    if (ipData.doNotTrack === "No") privacy -= 15
    if (ipData.webrtcEnabled === "Yes") privacy -= 10
    if (ipData.javaEnabled === "Yes") privacy -= 10
    if (ipData.geolocationEnabled) privacy -= 5
    if (ipData.notificationsEnabled) privacy -= 5

    // Fingerprint score (higher = more unique/trackable)
    fingerprint += ipData.languages.length * 5
    fingerprint += ipData.hardwareConcurrency * 2
    fingerprint += ipData.deviceMemory * 3
    if (ipData.touchSupport) fingerprint += 10
    if (ipData.webglSupported) fingerprint += 15
    fingerprint += Math.floor(ipData.pixelRatio * 10)
    fingerprint += ipData.colorDepth === "32 bit" ? 5 : 0

    setSecurityScore(Math.max(Math.min(security, 100), 0))
    setPrivacyScore(Math.max(Math.min(privacy, 100), 0))
    setFingerprintScore(Math.min(fingerprint, 100))
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(ipData.ip)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-400"
    if (score >= 60) return "text-yellow-400"
    if (score >= 40) return "text-orange-400"
    return "text-red-400"
  }

  // Country flag component
  const CountryFlag = ({ countryCode }: { countryCode: string }) => {
    if (!countryCode) return null

    const flagUrl = `https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`

    return (
      <img
        src={flagUrl || "/placeholder.svg"}
        alt={`${countryCode} flag`}
        className="w-8 h-6 rounded shadow-sm border border-white/20"
        onError={(e) => {
          // Fallback to text if flag image fails to load
          e.currentTarget.style.display = "none"
          e.currentTarget.nextElementSibling?.classList.remove("hidden")
        }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />
      {/* Main Content */}
      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="space-y-8">
            {/* IP Display */}
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center space-x-3">
                {ipData.countryCode && (
                  <div className="flex items-center space-x-2">
                    <CountryFlag countryCode={ipData.countryCode} />
                    <div className="hidden w-12 h-8 bg-gray-300 rounded flex items-center justify-center text-xs font-bold">
                      {ipData.countryCode}
                    </div>
                  </div>
                )}
                <div className="text-white">
                  <span className="text-xl">My IP: </span>
                  <span className="text-2xl font-bold">{ipData.ip}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={copyToClipboard}
                    className="ml-2 text-white/70 hover:text-white"
                    disabled={ipData.ip === "Loading..." || ipData.ip === "Unable to detect"}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  {copied && <span className="ml-2 text-green-300 text-sm">Copied!</span>}
                </div>
              </div>
              <div className="text-white/90 text-lg">{ipData.location}</div>
            </div>

            {/* Security Scores */}
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardContent className="p-6 text-center">
                  <div className="space-y-4">
                    <div className="flex items-center justify-center space-x-2">
                      <Shield className="w-6 h-6 text-blue-400" />
                      <h3 className="text-white text-lg font-semibold">Security</h3>
                    </div>
                    <div className={`text-3xl font-bold ${getScoreColor(securityScore)}`}>{securityScore}/100</div>
                    <Progress value={securityScore} className="w-full" />
                    <div className="text-white/70 text-sm">
                      {securityScore >= 80
                        ? "Excellent"
                        : securityScore >= 60
                          ? "Good"
                          : securityScore >= 40
                            ? "Fair"
                            : "Poor"}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardContent className="p-6 text-center">
                  <div className="space-y-4">
                    <div className="flex items-center justify-center space-x-2">
                      <Eye className="w-6 h-6 text-purple-400" />
                      <h3 className="text-white text-lg font-semibold">Privacy</h3>
                    </div>
                    <div className={`text-3xl font-bold ${getScoreColor(privacyScore)}`}>{privacyScore}/100</div>
                    <Progress value={privacyScore} className="w-full" />
                    <div className="text-white/70 text-sm">
                      {privacyScore >= 80
                        ? "Excellent"
                        : privacyScore >= 60
                          ? "Good"
                          : privacyScore >= 40
                            ? "Fair"
                            : "Poor"}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-teal-900/30 border-teal-600/30">
                <CardContent className="p-6 text-center">
                  <div className="space-y-4">
                    <div className="flex items-center justify-center space-x-2">
                      <Monitor className="w-6 h-6 text-orange-400" />
                      <h3 className="text-white text-lg font-semibold">Fingerprint</h3>
                    </div>
                    <div className={`text-3xl font-bold ${getScoreColor(100 - fingerprintScore)}`}>
                      {fingerprintScore}/100
                    </div>
                    <Progress value={fingerprintScore} className="w-full" />
                    <div className="text-white/70 text-sm">
                      {fingerprintScore <= 20
                        ? "Low"
                        : fingerprintScore <= 40
                          ? "Medium"
                          : fingerprintScore <= 60
                            ? "High"
                            : "Very High"}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Connection test */}
            <div className="space-y-6">
              <h2 className="text-white text-2xl font-semibold">Connection Analysis</h2>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Network Information */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardContent className="p-4 space-y-3">
                    <h3 className="text-white font-semibold mb-3">Network Information</h3>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">ISP:</span>
                      <div className="flex items-center space-x-2">
                        <Globe className="w-4 h-4 text-blue-400" />
                        <span className="text-right max-w-[150px] truncate">{ipData.isp}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Hostname:</span>
                      <div className="flex items-center space-x-2">
                        <Server className="w-4 h-4 text-blue-400" />
                        <span className="text-right max-w-[150px] truncate">{ipData.hostname}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">DNS:</span>
                      <div className="flex items-center space-x-2">
                        <Wifi className="w-4 h-4 text-blue-400" />
                        <span className="text-right max-w-[150px] truncate">{ipData.dns}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Timezone:</span>
                      <span className="text-right max-w-[150px] truncate">{ipData.timezone}</span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Connection:</span>
                      <span className="text-right max-w-[150px] truncate">{performanceData.effectiveType}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* System Information */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardContent className="p-4 space-y-3">
                    <h3 className="text-white font-semibold mb-3">System Information</h3>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Browser:</span>
                      <div className="flex items-center space-x-2">
                        <Monitor className="w-4 h-4 text-blue-400" />
                        <span className="text-right max-w-[150px] truncate">{ipData.browser}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">OS:</span>
                      <div className="flex items-center space-x-2">
                        <Smartphone className="w-4 h-4 text-blue-400" />
                        <span className="text-right max-w-[150px] truncate">{ipData.os}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Language:</span>
                      <span className="text-right max-w-[150px] truncate">{ipData.language}</span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Screen:</span>
                      <span className="text-right max-w-[150px] truncate">{ipData.screenResolution}</span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">CPU Cores:</span>
                      <span className="text-right max-w-[150px] truncate">
                        {ipData.hardwareConcurrency || "Unknown"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Security Information */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardContent className="p-4 space-y-3">
                    <h3 className="text-white font-semibold mb-3">Security Information</h3>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Proxy:</span>
                      <div className="flex items-center space-x-2">
                        <Eye className={`w-4 h-4 ${ipData.proxy === "No" ? "text-green-400" : "text-red-400"}`} />
                        <span className={ipData.proxy === "No" ? "text-green-400" : "text-red-400"}>
                          {ipData.proxy}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">VPN:</span>
                      <div className="flex items-center space-x-2">
                        <Shield className={`w-4 h-4 ${ipData.vpn ? "text-orange-400" : "text-green-400"}`} />
                        <span className={ipData.vpn ? "text-orange-400" : "text-green-400"}>
                          {ipData.vpn ? "Yes" : "No"}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Tor:</span>
                      <div className="flex items-center space-x-2">
                        <EyeOff className={`w-4 h-4 ${ipData.tor ? "text-red-400" : "text-green-400"}`} />
                        <span className={ipData.tor ? "text-red-400" : "text-green-400"}>
                          {ipData.tor ? "Yes" : "No"}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Threat:</span>
                      <div className="flex items-center space-x-2">
                        <Shield className={`w-4 h-4 ${ipData.threat ? "text-red-400" : "text-green-400"}`} />
                        <span className={ipData.threat ? "text-red-400" : "text-green-400"}>
                          {ipData.threat ? "High" : "Low"}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Cookies:</span>
                      <span className={`${ipData.cookiesEnabled === "Yes" ? "text-orange-400" : "text-green-400"}`}>
                        {ipData.cookiesEnabled}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Performance Metrics */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardContent className="p-4 space-y-3">
                    <h3 className="text-white font-semibold mb-3">Performance Metrics</h3>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Page Load:</span>
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-blue-400" />
                        <span>{performanceData.loadTime}ms</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">DOM Ready:</span>
                      <span>{performanceData.domContentLoaded}ms</span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">First Paint:</span>
                      <span>{performanceData.firstPaint}ms</span>
                    </div>

                    {performanceData.connectionRTT > 0 && (
                      <div className="flex justify-between items-center text-white text-sm">
                        <span className="text-white/70">RTT:</span>
                        <span>{performanceData.connectionRTT}ms</span>
                      </div>
                    )}

                    {performanceData.connectionDownlink > 0 && (
                      <div className="flex justify-between items-center text-white text-sm">
                        <span className="text-white/70">Downlink:</span>
                        <span>{performanceData.connectionDownlink} Mbps</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Browser Features */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardContent className="p-4 space-y-3">
                    <h3 className="text-white font-semibold mb-3">Browser Features</h3>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">WebRTC:</span>
                      <span className={ipData.webrtcEnabled === "Yes" ? "text-orange-400" : "text-green-400"}>
                        {ipData.webrtcEnabled}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">WebGL:</span>
                      <span className={ipData.webglSupported ? "text-blue-400" : "text-gray-400"}>
                        {ipData.webglSupported ? "Yes" : "No"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Touch:</span>
                      <span className={ipData.touchSupport ? "text-blue-400" : "text-gray-400"}>
                        {ipData.touchSupport ? "Yes" : "No"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Do Not Track:</span>
                      <span className={ipData.doNotTrack === "Yes" ? "text-green-400" : "text-orange-400"}>
                        {ipData.doNotTrack}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Online:</span>
                      <span className={ipData.onlineStatus ? "text-green-400" : "text-red-400"}>
                        {ipData.onlineStatus ? "Yes" : "No"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Storage & APIs */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardContent className="p-4 space-y-3">
                    <h3 className="text-white font-semibold mb-3">Storage & APIs</h3>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Local Storage:</span>
                      <span className={ipData.localStorageEnabled ? "text-orange-400" : "text-green-400"}>
                        {ipData.localStorageEnabled ? "Yes" : "No"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Session Storage:</span>
                      <span className={ipData.sessionStorageEnabled ? "text-orange-400" : "text-green-400"}>
                        {ipData.sessionStorageEnabled ? "Yes" : "No"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">IndexedDB:</span>
                      <span className={ipData.indexedDBEnabled ? "text-orange-400" : "text-green-400"}>
                        {ipData.indexedDBEnabled ? "Yes" : "No"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Geolocation:</span>
                      <span className={ipData.geolocationEnabled ? "text-orange-400" : "text-green-400"}>
                        {ipData.geolocationEnabled ? "Yes" : "No"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm">
                      <span className="text-white/70">Notifications:</span>
                      <span className={ipData.notificationsEnabled ? "text-orange-400" : "text-green-400"}>
                        {ipData.notificationsEnabled ? "Yes" : "No"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Disguise Score */}
            </div>

            {/* Additional Information */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardContent className="p-6">
                <h3 className="text-white text-lg font-semibold mb-4">Detailed Information</h3>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Color Depth:</span>
                      <span>{ipData.colorDepth}</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Pixel Ratio:</span>
                      <span>{ipData.pixelRatio}x</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Languages:</span>
                      <span>{ipData.languages.length} detected</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Platform:</span>
                      <span>{ipData.platform}</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span className="text-white/70">Device Memory:</span>
                      <span>{ipData.deviceMemory ? `${ipData.deviceMemory} GB` : "Unknown"}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-white">
                      <span className="text-white/70">User Agent:</span>
                      <div className="text-xs mt-1 p-2 bg-black/20 rounded break-all">
                        {ipData.userAgent || "Detecting..."}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* DNS Lookup Call to Action */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardContent className="p-6 text-center">
                <h3 className="text-white text-xl font-semibold mb-4">Need More Information?</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <Link href="/whois">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                      <Search className="w-4 h-4 mr-2" />
                      Whois Lookup
                    </Button>
                  </Link>
                  <Link href="/dns-lookup">
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                      <Globe className="w-4 h-4 mr-2" />
                      DNS Lookup
                    </Button>
                  </Link>
                </div>
                <p className="text-white/70 text-sm mt-4">Get detailed domain information and DNS records</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
