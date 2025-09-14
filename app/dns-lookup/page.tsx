"use client"

import type React from "react"

import { useState } from "react"
import { Search, Globe, Server, Mail, Shield, FileText, Key, MessageSquare, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Header } from "@/components/header"

interface DNSRecord {
  name: string
  type: number
  TTL: number
  data: string
}

interface DNSResult {
  Status: number
  TC: boolean
  RD: boolean
  RA: boolean
  AD: boolean
  CD: boolean
  Question: Array<{ name: string; type: number }>
  Answer?: DNSRecord[]
  Authority?: DNSRecord[]
  Additional?: DNSRecord[]
}

interface SpecialRecord {
  subdomain: string
  description: string
  category: string
  icon: any
}

export default function DNSLookupPage() {
  const [domain, setDomain] = useState("")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<{ [key: string]: DNSResult }>({})
  const [specialResults, setSpecialResults] = useState<{ [key: string]: DNSResult }>({})
  const [error, setError] = useState("")

  const recordTypes = [
    { type: "A", code: 1, description: "IPv4 Address", icon: Globe },
    { type: "AAAA", code: 28, description: "IPv6 Address", icon: Globe },
    { type: "CNAME", code: 5, description: "Canonical Name", icon: Server },
    { type: "MX", code: 15, description: "Mail Exchange", icon: Mail },
    { type: "TXT", code: 16, description: "Text Record", icon: FileText },
    { type: "NS", code: 2, description: "Name Server", icon: Server },
    { type: "SOA", code: 6, description: "Start of Authority", icon: Shield },
    { type: "PTR", code: 12, description: "Pointer Record", icon: Server },
    { type: "SRV", code: 33, description: "Service Record", icon: Server },
    { type: "CAA", code: 257, description: "Certificate Authority", icon: Shield },
    { type: "TLSA", code: 52, description: "TLSA Record", icon: Shield },
  ]

  const specialSubdomains: SpecialRecord[] = [
    // Email Security - DMARC
    { subdomain: "_dmarc", description: "DMARC Policy", category: "Email Security", icon: Shield },

    // DKIM Keys - Common selectors
    { subdomain: "default._domainkey", description: "DKIM Key (default)", category: "DKIM Keys", icon: Key },
    { subdomain: "selector1._domainkey", description: "DKIM Key (selector1)", category: "DKIM Keys", icon: Key },
    { subdomain: "selector2._domainkey", description: "DKIM Key (selector2)", category: "DKIM Keys", icon: Key },
    { subdomain: "google._domainkey", description: "Google DKIM Key", category: "DKIM Keys", icon: Key },
    { subdomain: "k1._domainkey", description: "DKIM Key (k1)", category: "DKIM Keys", icon: Key },
    { subdomain: "k2._domainkey", description: "DKIM Key (k2)", category: "DKIM Keys", icon: Key },
    { subdomain: "mail._domainkey", description: "DKIM Key (mail)", category: "DKIM Keys", icon: Key },
    { subdomain: "dkim._domainkey", description: "DKIM Key (dkim)", category: "DKIM Keys", icon: Key },
    { subdomain: "key1._domainkey", description: "DKIM Key (key1)", category: "DKIM Keys", icon: Key },
    { subdomain: "key2._domainkey", description: "DKIM Key (key2)", category: "DKIM Keys", icon: Key },
    { subdomain: "s1._domainkey", description: "DKIM Key (s1)", category: "DKIM Keys", icon: Key },
    { subdomain: "s2._domainkey", description: "DKIM Key (s2)", category: "DKIM Keys", icon: Key },
    { subdomain: "s1024._domainkey", description: "DKIM Key (s1024)", category: "DKIM Keys", icon: Key },
    { subdomain: "s2048._domainkey", description: "DKIM Key (s2048)", category: "DKIM Keys", icon: Key },
    { subdomain: "mta._domainkey", description: "DKIM Key (mta)", category: "DKIM Keys", icon: Key },
    { subdomain: "smtp._domainkey", description: "DKIM Key (smtp)", category: "DKIM Keys", icon: Key },
    { subdomain: "email._domainkey", description: "DKIM Key (email)", category: "DKIM Keys", icon: Key },
    { subdomain: "mailgun._domainkey", description: "Mailgun DKIM Key", category: "DKIM Keys", icon: Key },
    { subdomain: "mandrill._domainkey", description: "Mandrill DKIM Key", category: "DKIM Keys", icon: Key },
    { subdomain: "sendgrid._domainkey", description: "SendGrid DKIM Key", category: "DKIM Keys", icon: Key },
    { subdomain: "amazonses._domainkey", description: "Amazon SES DKIM Key", category: "DKIM Keys", icon: Key },
    { subdomain: "protonmail._domainkey", description: "ProtonMail DKIM Key", category: "DKIM Keys", icon: Key },
    { subdomain: "zoho._domainkey", description: "Zoho DKIM Key", category: "DKIM Keys", icon: Key },

    // Service Verification
    {
      subdomain: "_discord",
      description: "Discord Verification",
      category: "Service Verification",
      icon: MessageSquare,
    },
    {
      subdomain: "_github-challenge",
      description: "GitHub Verification",
      category: "Service Verification",
      icon: Server,
    },
    { subdomain: "_amazonses", description: "Amazon SES Verification", category: "Service Verification", icon: Mail },

    // Microsoft Services
    { subdomain: "autodiscover", description: "Exchange Autodiscover", category: "Microsoft Services", icon: Mail },
    { subdomain: "_msv", description: "Microsoft Verification", category: "Microsoft Services", icon: Shield },
    { subdomain: "lyncdiscover", description: "Skype for Business", category: "Microsoft Services", icon: Server },
    { subdomain: "_sip._tls", description: "SIP over TLS", category: "Microsoft Services", icon: Server },
    {
      subdomain: "_sipfederationtls._tcp",
      description: "SIP Federation",
      category: "Microsoft Services",
      icon: Server,
    },

    // Google Services
    { subdomain: "_acme-challenge", description: "ACME Challenge", category: "SSL/TLS", icon: Shield },
    { subdomain: "mail", description: "Mail Server", category: "Email Services", icon: Mail },
    { subdomain: "webmail", description: "Webmail Interface", category: "Email Services", icon: Mail },
    { subdomain: "smtp", description: "SMTP Server", category: "Email Services", icon: Mail },
    { subdomain: "pop", description: "POP3 Server", category: "Email Services", icon: Mail },
    { subdomain: "imap", description: "IMAP Server", category: "Email Services", icon: Mail },

    // CDN and Performance
    { subdomain: "cdn", description: "Content Delivery Network", category: "CDN/Performance", icon: Zap },
    { subdomain: "www", description: "World Wide Web", category: "Web Services", icon: Globe },
    { subdomain: "ftp", description: "File Transfer Protocol", category: "File Services", icon: Server },

    // Security
    { subdomain: "_pki-validation", description: "PKI Validation", category: "SSL/TLS", icon: Shield },
    { subdomain: "_domainconnect", description: "Domain Connect", category: "Domain Management", icon: Server },

    // SRV Records - Common services
    { subdomain: "_sip._tcp", description: "SIP Service", category: "SRV Records", icon: Server },
    { subdomain: "_sips._tcp", description: "SIP over TLS", category: "SRV Records", icon: Server },
    { subdomain: "_xmpp-server._tcp", description: "XMPP Server", category: "SRV Records", icon: Server },
    { subdomain: "_xmpp-client._tcp", description: "XMPP Client", category: "SRV Records", icon: Server },
    { subdomain: "_minecraft._tcp", description: "Minecraft Server", category: "SRV Records", icon: Server },
    { subdomain: "_teamspeak._tcp", description: "TeamSpeak Server", category: "SRV Records", icon: Server },
    { subdomain: "_discord._tcp", description: "Discord Server", category: "SRV Records", icon: Server },
    { subdomain: "_http._tcp", description: "HTTP Service", category: "SRV Records", icon: Server },
    { subdomain: "_https._tcp", description: "HTTPS Service", category: "SRV Records", icon: Server },
    { subdomain: "_ftp._tcp", description: "FTP Service", category: "SRV Records", icon: Server },
    { subdomain: "_ssh._tcp", description: "SSH Service", category: "SRV Records", icon: Server },
    { subdomain: "_telnet._tcp", description: "Telnet Service", category: "SRV Records", icon: Server },
    { subdomain: "_pop3._tcp", description: "POP3 Service", category: "SRV Records", icon: Mail },
    { subdomain: "_imap._tcp", description: "IMAP Service", category: "SRV Records", icon: Mail },
    { subdomain: "_smtp._tcp", description: "SMTP Service", category: "SRV Records", icon: Mail },
    { subdomain: "_submission._tcp", description: "Mail Submission", category: "SRV Records", icon: Mail },
    { subdomain: "_imaps._tcp", description: "IMAP over SSL", category: "SRV Records", icon: Mail },
    { subdomain: "_pop3s._tcp", description: "POP3 over SSL", category: "SRV Records", icon: Mail },
    { subdomain: "_caldav._tcp", description: "CalDAV Service", category: "SRV Records", icon: Server },
    { subdomain: "_carddav._tcp", description: "CardDAV Service", category: "SRV Records", icon: Server },
  ]

  const performDNSLookup = async () => {
    if (!domain.trim()) return

    setLoading(true)
    setError("")
    setResults({})
    setSpecialResults({})

    try {
      // Standard DNS record lookup
      const lookupPromises = recordTypes.map(async (recordType) => {
        try {
          const response = await fetch(
            `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${recordType.code}`,
          )
          const data: DNSResult = await response.json()
          return { type: recordType.type, data }
        } catch (err) {
          console.error(`Error fetching ${recordType.type} records:`, err)
          return { type: recordType.type, data: null }
        }
      })

      // Special subdomain lookup
      const specialPromises = specialSubdomains.map(async (special) => {
        try {
          const fullDomain = `${special.subdomain}.${domain}`
          const [txtResponse, aResponse, cnameResponse] = await Promise.allSettled([
            fetch(`https://dns.google/resolve?name=${encodeURIComponent(fullDomain)}&type=16`), // TXT
            fetch(`https://dns.google/resolve?name=${encodeURIComponent(fullDomain)}&type=1`), // A
            fetch(`https://dns.google/resolve?name=${encodeURIComponent(fullDomain)}&type=5`), // CNAME
          ])

          let hasRecords = false
          const combinedResult: DNSResult = {
            Status: 0,
            TC: false,
            RD: true,
            RA: true,
            AD: false,
            CD: false,
            Question: [{ name: fullDomain, type: 16 }],
            Answer: [],
          }

          // Check TXT records
          if (txtResponse.status === "fulfilled") {
            const txtData = await txtResponse.value.json()
            if (txtData.Status === 0 && txtData.Answer) {
              combinedResult.Answer = [...(combinedResult.Answer || []), ...txtData.Answer]
              hasRecords = true
            }
          }

          // Check A records
          if (aResponse.status === "fulfilled") {
            const aData = await aResponse.value.json()
            if (aData.Status === 0 && aData.Answer) {
              combinedResult.Answer = [...(combinedResult.Answer || []), ...aData.Answer]
              hasRecords = true
            }
          }

          // Check CNAME records
          if (cnameResponse.status === "fulfilled") {
            const cnameData = await cnameResponse.value.json()
            if (cnameData.Status === 0 && cnameData.Answer) {
              combinedResult.Answer = [...(combinedResult.Answer || []), ...cnameData.Answer]
              hasRecords = true
            }
          }

          return {
            subdomain: special.subdomain,
            data: hasRecords ? combinedResult : null,
            info: special,
          }
        } catch (err) {
          return { subdomain: special.subdomain, data: null, info: special }
        }
      })

      const [allResults, allSpecialResults] = await Promise.all([
        Promise.all(lookupPromises),
        Promise.all(specialPromises),
      ])

      // Process standard results
      const resultsMap: { [key: string]: DNSResult } = {}
      allResults.forEach(({ type, data }) => {
        if (data && data.Status === 0) {
          resultsMap[type] = data
        }
      })

      // Process special results
      const specialResultsMap: { [key: string]: any } = {}
      allSpecialResults.forEach(({ subdomain, data, info }) => {
        if (data && data.Answer && data.Answer.length > 0) {
          specialResultsMap[subdomain] = { data, info }
        }
      })

      if (Object.keys(resultsMap).length === 0 && Object.keys(specialResultsMap).length === 0) {
        setError("No DNS records found for this domain")
      } else {
        setResults(resultsMap)
        setSpecialResults(specialResultsMap)
      }
    } catch (err) {
      setError("DNS lookup failed. Please check the domain and try again.")
      console.error("DNS lookup error:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    performDNSLookup()
  }

  const getRecordTypeInfo = (type: string) => {
    return recordTypes.find((rt) => rt.type === type)
  }

  const formatTTL = (ttl: number) => {
    if (ttl >= 86400) return `${Math.floor(ttl / 86400)}d`
    if (ttl >= 3600) return `${Math.floor(ttl / 3600)}h`
    if (ttl >= 60) return `${Math.floor(ttl / 60)}m`
    return `${ttl}s`
  }

  const formatMXRecord = (data: string) => {
    const parts = data.split(" ")
    if (parts.length >= 2) {
      return `Priority: ${parts[0]}, Server: ${parts.slice(1).join(" ")}`
    }
    return data
  }

  const formatSOARecord = (data: string) => {
    const parts = data.split(" ")
    if (parts.length >= 7) {
      return {
        primaryNS: parts[0],
        adminEmail: parts[1],
        serial: parts[2],
        refresh: parts[3],
        retry: parts[4],
        expire: parts[5],
        minimum: parts[6],
      }
    }
    return { raw: data }
  }

  const getRecordTypeFromCode = (code: number): string => {
    const typeMap: { [key: number]: string } = {
      1: "A",
      28: "AAAA",
      5: "CNAME",
      15: "MX",
      16: "TXT",
      2: "NS",
      6: "SOA",
      12: "PTR",
      33: "SRV",
      257: "CAA",
      52: "TLSA",
    }
    return typeMap[code] || `TYPE${code}`
  }

  const categorizeSpecialResults = () => {
    const categories: { [key: string]: any[] } = {}

    Object.entries(specialResults).forEach(([subdomain, result]) => {
      const category = result.info.category
      if (!categories[category]) {
        categories[category] = []
      }
      categories[category].push({ subdomain, ...result })
    })

    return categories
  }

  const formatDKIMKey = (data: string) => {
    // Parse DKIM key data
    const parts = data.split(";").map((part) => part.trim())
    const dkimData: { [key: string]: string } = {}

    parts.forEach((part) => {
      const [key, value] = part.split("=").map((s) => s.trim())
      if (key && value) {
        dkimData[key] = value
      }
    })

    return dkimData
  }

  const formatSRVRecord = (data: string) => {
    const parts = data.split(" ")
    if (parts.length >= 4) {
      return {
        priority: parts[0],
        weight: parts[1],
        port: parts[2],
        target: parts.slice(3).join(" "),
      }
    }
    return { raw: data }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">DNS Lookup Tool</h1>
            <p className="text-white/80 text-lg">
              Comprehensive DNS record lookup - View all DNS records including DKIM keys, email security, service
              verification, and special subdomains
            </p>
          </div>

          {/* Search Form */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex space-x-4">
                  <Input
                    type="text"
                    placeholder="Enter domain name (e.g., google.com)"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/50"
                  />
                  <Button
                    type="submit"
                    disabled={loading || !domain.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8"
                  >
                    {loading ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Looking up...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Search className="w-4 h-4" />
                        <span>Lookup DNS</span>
                      </div>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Error Message */}
          {error && (
            <Card className="bg-red-900/30 border-red-600/30">
              <CardContent className="p-4">
                <p className="text-red-300">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {(Object.keys(results).length > 0 || Object.keys(specialResults).length > 0) && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-white text-2xl font-bold mb-2">DNS Records for {domain}</h2>
                <div className="flex justify-center flex-wrap gap-2 mb-4">
                  {Object.keys(results).map((type) => (
                    <Badge key={type} variant="secondary" className="bg-blue-600 text-white">
                      {type}
                    </Badge>
                  ))}
                  {Object.keys(specialResults).length > 0 && (
                    <Badge variant="secondary" className="bg-purple-600 text-white">
                      +{Object.keys(specialResults).length} Special
                    </Badge>
                  )}
                </div>
              </div>

              {/* Standard DNS Records */}
              {Object.keys(results).length > 0 && (
                <div className="space-y-6">
                  <h3 className="text-white text-xl font-bold">Standard DNS Records</h3>
                  <div className="grid gap-6">
                    {Object.entries(results).map(([type, result]) => {
                      const typeInfo = getRecordTypeInfo(type)
                      const IconComponent = typeInfo?.icon || Server

                      return (
                        <Card key={type} className="bg-teal-900/30 border-teal-600/30">
                          <CardHeader>
                            <CardTitle className="text-white flex items-center">
                              <IconComponent className="w-5 h-5 mr-2 text-blue-400" />
                              {type} Records
                              <Badge variant="outline" className="ml-2 border-white/30 text-white/70">
                                {typeInfo?.description}
                              </Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            {result.Answer && result.Answer.length > 0 ? (
                              <div className="space-y-3">
                                {result.Answer.map((record, index) => (
                                  <div key={index} className="bg-black/20 p-4 rounded-lg">
                                    <div className="grid md:grid-cols-4 gap-4">
                                      <div>
                                        <span className="text-white/70 text-sm">Name:</span>
                                        <div className="text-white font-mono text-sm break-all">{record.name}</div>
                                      </div>
                                      <div>
                                        <span className="text-white/70 text-sm">TTL:</span>
                                        <div className="text-white">{formatTTL(record.TTL)}</div>
                                      </div>
                                      <div className="md:col-span-2">
                                        <span className="text-white/70 text-sm">Value:</span>
                                        <div className="text-white font-mono text-sm break-all">
                                          {type === "MX" ? (
                                            <div>{formatMXRecord(record.data)}</div>
                                          ) : type === "SOA" ? (
                                            <div className="space-y-1">
                                              {(() => {
                                                const soa = formatSOARecord(record.data)
                                                if ("raw" in soa) {
                                                  return <div>{soa.raw}</div>
                                                }
                                                return (
                                                  <>
                                                    <div>Primary NS: {soa.primaryNS}</div>
                                                    <div>Admin Email: {soa.adminEmail}</div>
                                                    <div>Serial: {soa.serial}</div>
                                                    <div>
                                                      Refresh: {soa.refresh}s, Retry: {soa.retry}s, Expire: {soa.expire}
                                                      s
                                                    </div>
                                                  </>
                                                )
                                              })()}
                                            </div>
                                          ) : type === "TXT" ? (
                                            <div className="whitespace-pre-wrap">{record.data}</div>
                                          ) : (
                                            record.data
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-white/70">No {type} records found</p>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Special Subdomain Records */}
              {Object.keys(specialResults).length > 0 && (
                <div className="space-y-6">
                  <h3 className="text-white text-xl font-bold">Special DNS Records & Subdomains</h3>

                  {Object.entries(categorizeSpecialResults()).map(([category, records]) => (
                    <div key={category} className="space-y-4">
                      <h4 className="text-white text-lg font-semibold flex items-center">
                        <Badge
                          variant="outline"
                          className={`mr-2 ${category === "DKIM Keys" ? "border-yellow-400 text-yellow-300" : "border-purple-400 text-purple-300"}`}
                        >
                          {category}
                        </Badge>
                        {records.length} found
                      </h4>

                      <div className="grid gap-4">
                        {records.map((record) => {
                          const IconComponent = record.info.icon
                          const isDKIM = category === "DKIM Keys"
                          return (
                            <Card
                              key={record.subdomain}
                              className={`${isDKIM ? "bg-yellow-900/30 border-yellow-600/30" : "bg-purple-900/30 border-purple-600/30"}`}
                            >
                              <CardHeader>
                                <CardTitle className="text-white flex items-center">
                                  <IconComponent
                                    className={`w-5 h-5 mr-2 ${isDKIM ? "text-yellow-400" : "text-purple-400"}`}
                                  />
                                  {record.subdomain}.{domain}
                                  <Badge variant="outline" className="ml-2 border-white/30 text-white/70">
                                    {record.info.description}
                                  </Badge>
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-3">
                                  {record.data.Answer.map((dnsRecord: DNSRecord, index: number) => (
                                    <div key={index} className="bg-black/20 p-4 rounded-lg">
                                      <div className="grid md:grid-cols-4 gap-4">
                                        <div>
                                          <span className="text-white/70 text-sm">Type:</span>
                                          <div className="text-white font-semibold">
                                            {getRecordTypeFromCode(dnsRecord.type)}
                                          </div>
                                        </div>
                                        <div>
                                          <span className="text-white/70 text-sm">TTL:</span>
                                          <div className="text-white">{formatTTL(dnsRecord.TTL)}</div>
                                        </div>
                                        <div className="md:col-span-2">
                                          <span className="text-white/70 text-sm">Value:</span>
                                          <div className="text-white font-mono text-sm break-all">
                                            {dnsRecord.type === 33 ? ( // SRV record
                                              <div className="space-y-2">
                                                <div className="whitespace-pre-wrap">{dnsRecord.data}</div>
                                                {(() => {
                                                  const srvData = formatSRVRecord(dnsRecord.data)
                                                  return "raw" in srvData ? null : (
                                                    <div className="mt-2 p-2 bg-black/30 rounded text-xs">
                                                      <div className="text-blue-300 font-semibold mb-1">
                                                        Parsed SRV:
                                                      </div>
                                                      <div className="grid grid-cols-2 gap-2">
                                                        <div className="flex justify-between">
                                                          <span className="text-white/70">Priority:</span>
                                                          <span className="text-white">{srvData.priority}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                          <span className="text-white/70">Weight:</span>
                                                          <span className="text-white">{srvData.weight}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                          <span className="text-white/70">Port:</span>
                                                          <span className="text-white">{srvData.port}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                          <span className="text-white/70">Target:</span>
                                                          <span className="text-white max-w-[150px] truncate">
                                                            {srvData.target}
                                                          </span>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  )
                                                })()}
                                              </div>
                                            ) : dnsRecord.type === 16 && isDKIM ? ( // TXT record for DKIM
                                              <div className="space-y-2">
                                                <div className="whitespace-pre-wrap">{dnsRecord.data}</div>
                                                {(() => {
                                                  const dkimData = formatDKIMKey(dnsRecord.data)
                                                  return (
                                                    Object.keys(dkimData).length > 0 && (
                                                      <div className="mt-2 p-2 bg-black/30 rounded text-xs">
                                                        <div className="text-yellow-300 font-semibold mb-1">
                                                          Parsed DKIM:
                                                        </div>
                                                        {Object.entries(dkimData).map(([key, value]) => (
                                                          <div key={key} className="flex justify-between">
                                                            <span className="text-white/70">{key}:</span>
                                                            <span className="text-white max-w-[200px] truncate">
                                                              {value}
                                                            </span>
                                                          </div>
                                                        ))}
                                                      </div>
                                                    )
                                                  )
                                                })()}
                                              </div>
                                            ) : dnsRecord.type === 16 ? ( // Regular TXT record
                                              <div className="whitespace-pre-wrap">{dnsRecord.data}</div>
                                            ) : (
                                              dnsRecord.data
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
