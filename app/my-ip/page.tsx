"use client"

import { useState, useEffect } from "react"
import { Copy, Globe, MapPin, Shield, Monitor, Wifi, Eye, Server } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Header } from "@/components/header"

export default function MyIPPage() {
  const [ipData, setIpData] = useState({
    ip: "Loading...",
    city: "Loading...",
    region: "Loading...",
    country: "Loading...",
    countryCode: "",
    isp: "Loading...",
    org: "Loading...",
    timezone: "Loading...",
    latitude: 0,
    longitude: 0,
    postal: "Loading...",
    asn: "Loading...",
    mobile: false,
    proxy: false,
    hosting: false,
    vpn: false,
    tor: false,
    threat: false,
    currency: "Loading...",
    languages: "Loading...",
  })

  const [browserData, setBrowserData] = useState({
    userAgent: "",
    language: "",
    languages: [] as string[],
    platform: "",
    cookieEnabled: false,
    doNotTrack: "",
    javaEnabled: false,
    onlineStatus: false,
    screenWidth: 0,
    screenHeight: 0,
    colorDepth: 0,
    pixelRatio: 0,
    timezone: "",
    hardwareConcurrency: 0,
    deviceMemory: 0,
    connection: null as any,
  })

  const [networkData, setNetworkData] = useState({
    ipv6Supported: false,
    ipv6Address: "",
    dnsServers: [] as string[],
    webrtcIPs: [] as string[],
    connectionType: "Unknown",
    downlink: 0,
    rtt: 0,
    effectiveType: "Unknown",
  })

  const [securityScore, setSecurityScore] = useState(0)
  const [privacyScore, setPrivacyScore] = useState(0)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    detectBrowserInfo()
    detectNetworkInfo()
    fetchDetailedIPInfo()
  }, [])

  const detectBrowserInfo = () => {
    const ua = navigator.userAgent
    const languages = navigator.languages || [navigator.language]

    setBrowserData({
      userAgent: ua,
      language: navigator.language,
      languages: Array.from(languages),
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled,
      doNotTrack: navigator.doNotTrack || "Not set",
      javaEnabled: false, // Java is deprecated
      onlineStatus: navigator.onLine,
      screenWidth: screen.width,
      screenHeight: screen.height,
      colorDepth: screen.colorDepth,
      pixelRatio: window.devicePixelRatio,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      hardwareConcurrency: navigator.hardwareConcurrency || 0,
      deviceMemory: (navigator as any).deviceMemory || 0,
      connection: (navigator as any).connection || null,
    })
  }

  const detectNetworkInfo = async () => {
    // Test IPv6 support
    let ipv6Supported = false
    let ipv6Address = ""

    try {
      const ipv6Response = await fetch("https://ipv6.icanhazip.com/", {
        signal: AbortSignal.timeout(3000),
      })
      if (ipv6Response.ok) {
        ipv6Address = (await ipv6Response.text()).trim()
        ipv6Supported = true
      }
    } catch (e) {
      // IPv6 not supported or blocked
    }

    // Detect WebRTC IPs
    const webrtcIPs: string[] = []
    try {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      })

      pc.createDataChannel("test")
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      await new Promise((resolve) => {
        pc.onicecandidate = (event) => {
          if (event.candidate) {
            const candidate = event.candidate.candidate
            const ipMatch = candidate.match(/(\d+\.\d+\.\d+\.\d+)/)
            if (ipMatch && !webrtcIPs.includes(ipMatch[1])) {
              webrtcIPs.push(ipMatch[1])
            }
          }
        }
        setTimeout(resolve, 2000)
      })

      pc.close()
    } catch (e) {
      console.log("WebRTC detection failed")
    }

    // Get DNS servers (limited in browser)
    const dnsServers = ["8.8.8.8", "1.1.1.1"] // Common DNS servers

    // Connection info
    const connection = (navigator as any).connection
    const connectionType = connection?.type || "Unknown"
    const downlink = connection?.downlink || 0
    const rtt = connection?.rtt || 0
    const effectiveType = connection?.effectiveType || "Unknown"

    setNetworkData({
      ipv6Supported,
      ipv6Address,
      dnsServers,
      webrtcIPs,
      connectionType,
      downlink,
      rtt,
      effectiveType,
    })
  }

  const fetchDetailedIPInfo = async () => {
    try {
      // Fetch from multiple sources for comprehensive data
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

      setIpData({
        ip: data.ip || "Unable to detect",
        city: data.city || "Unknown",
        region: data.region || data.region_name || "Unknown",
        country: data.country_name || data.country || "Unknown",
        countryCode: data.country_code || data.country || "",
        isp: data.org || data.isp || "Unknown ISP",
        org: data.org || "Unknown",
        timezone: data.timezone || "Unknown",
        latitude: data.latitude || data.lat || 0,
        longitude: data.longitude || data.lng || 0,
        postal: data.postal || "Unknown",
        asn: data.asn || "Unknown",
        mobile: data.mobile || false,
        proxy: data.proxy || false,
        hosting: data.hosting || false,
        vpn: data.vpn || false,
        tor: data.tor || false,
        threat: data.threat || false,
        currency: data.currency || "Unknown",
        languages: data.languages || "Unknown",
      })

      // Calculate security and privacy scores
      calculateScores(data)
      setLoading(false)
    } catch (error) {
      console.error("Error fetching IP info:", error)
      setLoading(false)
    }
  }

  const calculateScores = (data: any) => {
    let security = 100
    let privacy = 100

    // Security score factors
    if (data.proxy || data.vpn) security -= 10 // VPN can be good for security
    if (data.tor) security -= 20
    if (data.threat) security -= 30
    if (data.hosting) security -= 15
    if (browserData.cookieEnabled) security -= 5
    if (!browserData.doNotTrack || browserData.doNotTrack === "Not set") security -= 10

    // Privacy score factors
    if (!data.proxy && !data.vpn) privacy -= 20 // No VPN/proxy = less privacy
    if (browserData.cookieEnabled) privacy -= 15
    if (!browserData.doNotTrack || browserData.doNotTrack === "Not set") privacy -= 10
    if (networkData.webrtcIPs.length > 1) privacy -= 15 // WebRTC leak
    if (browserData.javaEnabled) privacy -= 10
    if (browserData.languages.length > 1) privacy -= 5 // Language fingerprinting

    setSecurityScore(Math.max(security, 0))
    setPrivacyScore(Math.max(privacy, 0))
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

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-900/30 border-green-600/30"
    if (score >= 60) return "bg-yellow-900/30 border-yellow-600/30"
    if (score >= 40) return "bg-orange-900/30 border-orange-600/30"
    return "bg-red-900/30 border-red-600/30"
  }

  // Country flag component
  const CountryFlag = ({ countryCode }: { countryCode: string }) => {
    if (!countryCode) return null

    const flagUrl = `https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`

    return (
      <img
        src={flagUrl || "/placeholder.svg"}
        alt={`${countryCode} flag`}
        className="w-12 h-8 rounded shadow-sm border border-white/20"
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

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">My IP Address</h1>
            <p className="text-white/80 text-lg">Comprehensive analysis of your internet connection and privacy</p>
          </div>

          {/* IP Display */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-8 text-center">
              <div className="space-y-4">
                <div className="text-white">
                  <span className="text-2xl">Your IP Address: </span>
                  <span className="text-3xl font-bold">{ipData.ip}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={copyToClipboard}
                    className="ml-3 text-white/70 hover:text-white"
                  >
                    <Copy className="w-5 h-5" />
                  </Button>
                  {copied && <span className="ml-2 text-green-300">Copied!</span>}
                </div>
                <div className="text-white/90 text-xl">
                  {ipData.city}, {ipData.region}, {ipData.country}
                </div>
                {ipData.countryCode && (
                  <div className="flex justify-center">
                    <CountryFlag countryCode={ipData.countryCode} />
                    <div className="hidden w-16 h-12 bg-gray-300 rounded flex items-center justify-center text-sm font-bold">
                      {ipData.countryCode}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Security & Privacy Scores */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className={getScoreBg(securityScore)}>
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Shield className="w-5 h-5 mr-2" />
                  Security Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`text-4xl font-bold ${getScoreColor(securityScore)}`}>{securityScore}/100</span>
                    <div className="text-right">
                      <div className="text-white/70 text-sm">Security Level</div>
                      <div className={`font-semibold ${getScoreColor(securityScore)}`}>
                        {securityScore >= 80
                          ? "Excellent"
                          : securityScore >= 60
                            ? "Good"
                            : securityScore >= 40
                              ? "Fair"
                              : "Poor"}
                      </div>
                    </div>
                  </div>
                  <Progress value={securityScore} className="w-full" />
                </div>
              </CardContent>
            </Card>

            <Card className={getScoreBg(privacyScore)}>
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Eye className="w-5 h-5 mr-2" />
                  Privacy Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`text-4xl font-bold ${getScoreColor(privacyScore)}`}>{privacyScore}/100</span>
                    <div className="text-right">
                      <div className="text-white/70 text-sm">Privacy Level</div>
                      <div className={`font-semibold ${getScoreColor(privacyScore)}`}>
                        {privacyScore >= 80
                          ? "Excellent"
                          : privacyScore >= 60
                            ? "Good"
                            : privacyScore >= 40
                              ? "Fair"
                              : "Poor"}
                      </div>
                    </div>
                  </div>
                  <Progress value={privacyScore} className="w-full" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Information */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Location Information */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <MapPin className="w-5 h-5 mr-2 text-blue-400" />
                  Location Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Country:</span>
                  <span>{ipData.country}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Region:</span>
                  <span>{ipData.region}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">City:</span>
                  <span>{ipData.city}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Postal Code:</span>
                  <span>{ipData.postal}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Coordinates:</span>
                  <span className="font-mono text-sm">
                    {ipData.latitude.toFixed(4)}, {ipData.longitude.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Timezone:</span>
                  <span>{ipData.timezone}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Currency:</span>
                  <span>{ipData.currency}</span>
                </div>
              </CardContent>
            </Card>

            {/* Network Information */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Globe className="w-5 h-5 mr-2 text-green-400" />
                  Network Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">ISP:</span>
                  <span className="text-right max-w-[150px] truncate">{ipData.isp}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Organization:</span>
                  <span className="text-right max-w-[150px] truncate">{ipData.org}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">ASN:</span>
                  <span>{ipData.asn}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">IPv6 Support:</span>
                  <span className={networkData.ipv6Supported ? "text-green-400" : "text-red-400"}>
                    {networkData.ipv6Supported ? "Yes" : "No"}
                  </span>
                </div>
                {networkData.ipv6Address && (
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">IPv6 Address:</span>
                    <span className="font-mono text-xs">{networkData.ipv6Address}</span>
                  </div>
                )}
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Connection Type:</span>
                  <span>{networkData.effectiveType}</span>
                </div>
                {networkData.downlink > 0 && (
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">Downlink:</span>
                    <span>{networkData.downlink} Mbps</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Security Assessment */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Shield className="w-5 h-5 mr-2 text-red-400" />
                  Security Assessment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Proxy/VPN:</span>
                  <span className={ipData.proxy || ipData.vpn ? "text-orange-400" : "text-green-400"}>
                    {ipData.proxy || ipData.vpn ? "Detected" : "Not Detected"}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Tor Network:</span>
                  <span className={ipData.tor ? "text-red-400" : "text-green-400"}>{ipData.tor ? "Yes" : "No"}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Threat Level:</span>
                  <span className={ipData.threat ? "text-red-400" : "text-green-400"}>
                    {ipData.threat ? "High" : "Low"}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Hosting Provider:</span>
                  <span className={ipData.hosting ? "text-orange-400" : "text-green-400"}>
                    {ipData.hosting ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Mobile Network:</span>
                  <span className={ipData.mobile ? "text-blue-400" : "text-gray-400"}>
                    {ipData.mobile ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">WebRTC Leak:</span>
                  <span className={networkData.webrtcIPs.length > 1 ? "text-red-400" : "text-green-400"}>
                    {networkData.webrtcIPs.length > 1 ? "Detected" : "None"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Browser Information */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Monitor className="w-5 h-5 mr-2 text-purple-400" />
                  Browser Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Platform:</span>
                  <span>{browserData.platform}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Language:</span>
                  <span>{browserData.language}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Languages:</span>
                  <span>{browserData.languages.length}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Cookies:</span>
                  <span className={browserData.cookieEnabled ? "text-orange-400" : "text-green-400"}>
                    {browserData.cookieEnabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Do Not Track:</span>
                  <span className={browserData.doNotTrack === "1" ? "text-green-400" : "text-orange-400"}>
                    {browserData.doNotTrack === "1" ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Online Status:</span>
                  <span className={browserData.onlineStatus ? "text-green-400" : "text-red-400"}>
                    {browserData.onlineStatus ? "Online" : "Offline"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* System Information */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Server className="w-5 h-5 mr-2 text-cyan-400" />
                  System Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Screen Resolution:</span>
                  <span>
                    {browserData.screenWidth}x{browserData.screenHeight}
                  </span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Color Depth:</span>
                  <span>{browserData.colorDepth} bit</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Pixel Ratio:</span>
                  <span>{browserData.pixelRatio}x</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">CPU Cores:</span>
                  <span>{browserData.hardwareConcurrency || "Unknown"}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Device Memory:</span>
                  <span>{browserData.deviceMemory ? `${browserData.deviceMemory} GB` : "Unknown"}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Browser Timezone:</span>
                  <span className="text-right max-w-[150px] truncate">{browserData.timezone}</span>
                </div>
              </CardContent>
            </Card>

            {/* Connection Quality */}
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Wifi className="w-5 h-5 mr-2 text-yellow-400" />
                  Connection Quality
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Connection Type:</span>
                  <span>{networkData.connectionType}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">Effective Type:</span>
                  <span>{networkData.effectiveType}</span>
                </div>
                {networkData.downlink > 0 && (
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">Downlink Speed:</span>
                    <span>{networkData.downlink} Mbps</span>
                  </div>
                )}
                {networkData.rtt > 0 && (
                  <div className="flex justify-between text-white">
                    <span className="text-white/70">Round Trip Time:</span>
                    <span>{networkData.rtt} ms</span>
                  </div>
                )}
                <div className="flex justify-between text-white">
                  <span className="text-white/70">WebRTC IPs:</span>
                  <span>{networkData.webrtcIPs.length}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span className="text-white/70">DNS Servers:</span>
                  <span>{networkData.dnsServers.length}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* WebRTC IP Details */}
          {networkData.webrtcIPs.length > 0 && (
            <Card className="bg-orange-900/30 border-orange-600/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Eye className="w-5 h-5 mr-2" />
                  WebRTC IP Addresses
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {networkData.webrtcIPs.map((ip, index) => (
                    <div key={index} className="flex justify-between items-center bg-black/20 p-3 rounded">
                      <span className="text-white font-mono">{ip}</span>
                      <span
                        className={`text-sm px-2 py-1 rounded ${
                          ip === ipData.ip
                            ? "bg-blue-600 text-white"
                            : ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")
                              ? "bg-gray-600 text-white"
                              : "bg-red-600 text-white"
                        }`}
                      >
                        {ip === ipData.ip
                          ? "Public"
                          : ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")
                            ? "Local"
                            : "Leaked"}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* User Agent Details */}
          <Card className="bg-gray-900/30 border-gray-600/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Monitor className="w-5 h-5 mr-2" />
                User Agent String
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-white/80 text-sm bg-black/20 p-4 rounded font-mono break-all">
                {browserData.userAgent}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
