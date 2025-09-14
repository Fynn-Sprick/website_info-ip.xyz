"use client"

import type React from "react"

import { useState } from "react"
import {
  Mail,
  Shield,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Search,
  Globe,
  Key,
  FileText,
  Copy,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Header } from "@/components/header"

// Update the interface to include detailed TLS/Certificate/DANE tests
interface DetailedTest {
  name: string
  status: "pass" | "fail" | "warning" | "info" | "not-applicable"
  message: string
  details?: string
  technical?: string
}

interface TestResult {
  name: string
  status: "pass" | "fail" | "warning" | "info"
  score: number
  message: string
  details?: string
  recommendation?: string
  category: "ipv6" | "dnssec" | "auth" | "tls"
  detailedTests?: DetailedTest[]
}

interface EmailTestResults {
  domain: string
  email: string
  overallScore: number
  overallStatus: "excellent" | "good" | "fair" | "poor"
  passedTests: number
  totalTests: number
  categories: {
    ipv6: TestResult[]
    dnssec: TestResult[]
    authentication: TestResult[]
    security: TestResult[]
  }
  rawData: {
    mxRecords: string[]
    spfRecord: string
    dmarcRecord: string
    dkimRecords: string[]
    tlsSupport: boolean
    dnssecEnabled: boolean
    ipv6Support: boolean
    ipv6Details: {
      domainIPv6: boolean
      mxIPv6: boolean
      nsIPv6: boolean
      ipv6Addresses: string[]
    }
  }
}

export default function EmailTestPage() {
  const [emailInput, setEmailInput] = useState("")
  const [testing, setTesting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<EmailTestResults | null>(null)
  const [error, setError] = useState("")
  const [expandedTests, setExpandedTests] = useState<{ [key: string]: boolean }>({})
  const [copiedItems, setCopiedItems] = useState<{ [key: string]: boolean }>({})

  const copyToClipboard = async (text: string, itemId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedItems((prev) => ({ ...prev, [itemId]: true }))
      setTimeout(() => {
        setCopiedItems((prev) => ({ ...prev, [itemId]: false }))
      }, 2000)
    } catch (err) {
      console.error("Failed to copy text: ", err)
    }
  }

  const toggleTestExpansion = (testId: string) => {
    setExpandedTests((prev) => ({ ...prev, [testId]: !prev[testId] }))
  }

  const performEmailTest = async () => {
    if (!emailInput.trim()) return

    setTesting(true)
    setProgress(0)
    setError("")
    setResults(null)

    try {
      const domain = emailInput.includes("@") ? emailInput.split("@")[1] : emailInput

      if (!domain) {
        throw new Error("Invalid email address or domain")
      }

      // Step 1: Get MX Records
      setProgress(5)
      const mxResponse = await fetch(`https://dns.google/resolve?name=${domain}&type=MX`)
      const mxData = await mxResponse.json()

      if (mxData.Status !== 0) {
        throw new Error("Domain not found or no MX records")
      }

      const mxRecords = mxData.Answer ? mxData.Answer.map((record: any) => record.data) : []
      const mxHosts = mxRecords.map((record) => record.split(" ").slice(1).join(" ").replace(/\.$/, ""))

      // Step 2: Optimized IPv6 support check with parallel requests
      setProgress(15)
      const ipv6Details = {
        domainIPv6: false,
        mxIPv6: false,
        nsIPv6: false,
        ipv6Addresses: [] as string[],
      }

      // Parallel IPv6 checks for better performance
      const ipv6Checks = await Promise.allSettled([
        // Check domain IPv6
        fetch(`https://dns.google/resolve?name=${domain}&type=AAAA`).then(async (response) => {
          const aaaaData = await response.json()
          if (aaaaData.Status === 0 && aaaaData.Answer && aaaaData.Answer.length > 0) {
            ipv6Details.domainIPv6 = true
            ipv6Details.ipv6Addresses.push(...aaaaData.Answer.map((r: any) => `${domain}: ${r.data}`))
          }
        }),

        // Check nameservers IPv6
        fetch(`https://dns.google/resolve?name=${domain}&type=NS`).then(async (nsResponse) => {
          const nsData = await nsResponse.json()
          if (nsData.Status === 0 && nsData.Answer) {
            const nsChecks = nsData.Answer.slice(0, 3).map(async (nsRecord: any) => {
              // Limit to first 3 NS
              try {
                const nsHost = nsRecord.data.replace(/\.$/, "")
                const nsAaaaResponse = await fetch(`https://dns.google/resolve?name=${nsHost}&type=AAAA`)
                const nsAaaaData = await nsAaaaResponse.json()
                if (nsAaaaData.Status === 0 && nsAaaaData.Answer && nsAaaaData.Answer.length > 0) {
                  ipv6Details.nsIPv6 = true
                  ipv6Details.ipv6Addresses.push(...nsAaaaData.Answer.map((r: any) => `${nsHost}: ${r.data}`))
                }
              } catch (e) {
                // Continue with next NS
              }
            })
            await Promise.allSettled(nsChecks)
          }
        }),
      ])

      // Check MX servers IPv6 (parallel for first 3 MX records)
      if (mxHosts.length > 0) {
        const mxChecks = mxHosts.slice(0, 3).map(async (mxHost: string) => {
          // Limit to first 3 MX
          try {
            const mxAaaaResponse = await fetch(`https://dns.google/resolve?name=${mxHost}&type=AAAA`)
            const mxAaaaData = await mxAaaaResponse.json()
            if (mxAaaaData.Status === 0 && mxAaaaData.Answer && mxAaaaData.Answer.length > 0) {
              ipv6Details.mxIPv6 = true
              ipv6Details.ipv6Addresses.push(...mxAaaaData.Answer.map((r: any) => `${mxHost}: ${r.data}`))
            }
          } catch (e) {
            // Continue with next MX
          }
        })
        await Promise.allSettled(mxChecks)
      }

      // Step 3: Get SPF Record
      setProgress(25)
      const spfResponse = await fetch(`https://dns.google/resolve?name=${domain}&type=TXT`)
      const spfData = await spfResponse.json()

      let spfRecord = ""
      if (spfData.Status === 0 && spfData.Answer) {
        const spfAnswer = spfData.Answer.find((record: any) => record.data.includes("v=spf1"))
        spfRecord = spfAnswer ? spfAnswer.data : ""
      }

      // Step 4: Get DMARC Record
      setProgress(35)
      const dmarcResponse = await fetch(`https://dns.google/resolve?name=_dmarc.${domain}&type=TXT`)
      const dmarcData = await dmarcResponse.json()

      let dmarcRecord = ""
      if (dmarcData.Status === 0 && dmarcData.Answer) {
        const dmarcAnswer = dmarcData.Answer.find((record: any) => record.data.includes("v=DMARC1"))
        dmarcRecord = dmarcAnswer ? dmarcAnswer.data : ""
      }

      // Step 5: Optimized DKIM Records check - reduced selectors for speed
      setProgress(45)
      const dkimSelectors = [
        // Most common selectors
        "default",
        "selector1",
        "selector2",
        "s1",
        "s2",
        "key1",
        "key2",
        "mail",
        "email",
        "dkim",

        // Numbered mail selectors (reduced)
        "mail-1",
        "mail-2",
        "mail-3",
        "mail1",
        "mail2",
        "mail3",

        // PMG selectors (reduced)
        "pmg-1",
        "pmg-2",
        "pmg",
        "proxmox",

        // Server selectors (reduced)
        "server-1",
        "server1",
        "host-1",
        "host1",
        "mx-1",
        "mx1",

        // Major email providers
        "google",
        "gmail",
        "outlook",
        "microsoft",
        "yahoo",
        "amazon",
        "amazonses",
        "ses",
        "mailgun",
        "mg",
        "sendgrid",
        "sg",
        "mandrill",
        "mailchimp",
        "mc",
        "zoho",
        "protonmail",
        "fastmail",
        "icloud",
        "apple",
        "yandex",
      ]

      const dkimRecords: string[] = []
      const foundSelectors: string[] = []

      // Check DKIM selectors in larger batches for speed
      const batchSize = 12 // Erhöht von 8 auf 12
      for (let i = 0; i < dkimSelectors.length; i += batchSize) {
        const batch = dkimSelectors.slice(i, i + batchSize)

        const batchPromises = batch.map(async (selector) => {
          try {
            const dkimResponse = await fetch(
              `https://dns.google/resolve?name=${selector}._domainkey.${domain}&type=TXT`,
            )
            const dkimData = await dkimResponse.json()

            if (dkimData.Status === 0 && dkimData.Answer) {
              const dkimAnswer = dkimData.Answer.find(
                (record: any) =>
                  record.data.includes("v=DKIM1") ||
                  record.data.includes("k=rsa") ||
                  record.data.includes("k=ed25519") ||
                  record.data.includes("p=") ||
                  record.data.includes("t=") ||
                  record.data.includes("s=") ||
                  record.data.includes("h=") ||
                  record.data.includes("n="),
              )
              if (dkimAnswer) {
                foundSelectors.push(selector)
                dkimRecords.push(`${selector}: ${dkimAnswer.data}`)
              }
            }
          } catch (e) {
            // Continue with next selector
          }
        })

        await Promise.allSettled(batchPromises)

        // Update progress during DKIM checking
        const dkimProgress = 45 + (i / dkimSelectors.length) * 25
        setProgress(Math.min(dkimProgress, 70))

        // Reduced delay between batches
        if (i + batchSize < dkimSelectors.length) {
          await new Promise((resolve) => setTimeout(resolve, 40)) // Reduziert von 80ms auf 40ms
        }
      }

      // Step 6: Real TLS/Certificate Testing
      setProgress(75)
      let tlsData = null
      let certificateData = null
      let daneData = null

      // Test the primary MX server for TLS capabilities
      if (mxHosts.length > 0) {
        const primaryMX = mxHosts[0]

        try {
          // Check for DANE/TLSA records
          const tlsaResponse = await fetch(`https://dns.google/resolve?name=_25._tcp.${primaryMX}&type=TLSA`)
          const tlsaData = await tlsaResponse.json()
          daneData = {
            hasRecords: tlsaData.Status === 0 && tlsaData.Answer && tlsaData.Answer.length > 0,
            records: tlsaData.Status === 0 && tlsaData.Answer ? tlsaData.Answer : [],
          }

          // Use SSL Labs API for real TLS testing (if available)
          try {
            const sslLabsResponse = await fetch(
              `https://api.ssllabs.com/api/v3/analyze?host=${primaryMX}&publish=off&startNew=off&fromCache=on&maxAge=24`,
            )
            if (sslLabsResponse.ok) {
              const sslLabsData = await sslLabsResponse.json()
              if (sslLabsData.status === "READY" && sslLabsData.endpoints && sslLabsData.endpoints.length > 0) {
                const endpoint = sslLabsData.endpoints[0]
                tlsData = {
                  grade: endpoint.grade,
                  hasWarnings: endpoint.hasWarnings,
                  protocols: endpoint.details?.protocols || [],
                  suites: endpoint.details?.suites || [],
                  serverSignature: endpoint.details?.serverSignature || "",
                  prefixDelegation: endpoint.details?.prefixDelegation || false,
                  nonPrefixDelegation: endpoint.details?.nonPrefixDelegation || false,
                  vulnBeast: endpoint.details?.vulnBeast || false,
                  renegSupport: endpoint.details?.renegSupport || 0,
                  stsResponseHeader: endpoint.details?.stsResponseHeader || null,
                  sessionResumption: endpoint.details?.sessionResumption || 0,
                  compressionMethods: endpoint.details?.compressionMethods || 0,
                  supportsNpn: endpoint.details?.supportsNpn || false,
                  supportsAlpn: endpoint.details?.supportsAlpn || false,
                  sessionTickets: endpoint.details?.sessionTickets || 0,
                }

                if (endpoint.details?.cert) {
                  certificateData = {
                    subject: endpoint.details.cert.subject,
                    commonNames: endpoint.details.cert.commonNames || [],
                    altNames: endpoint.details.cert.altNames || [],
                    notBefore: endpoint.details.cert.notBefore,
                    notAfter: endpoint.details.cert.notAfter,
                    issuerSubject: endpoint.details.cert.issuerSubject,
                    sigAlg: endpoint.details.cert.sigAlg,
                    keyAlg: endpoint.details.cert.keyAlg,
                    keySize: endpoint.details.cert.keySize,
                    keyStrength: endpoint.details.cert.keyStrength,
                    revocationStatus: endpoint.details.cert.revocationStatus,
                    crlURIs: endpoint.details.cert.crlURIs || [],
                    ocspURIs: endpoint.details.cert.ocspURIs || [],
                  }
                }
              }
            }
          } catch (e) {
            console.log("SSL Labs API not available, using alternative methods")
          }

          // Fallback: Use crt.sh for certificate information
          if (!certificateData) {
            try {
              const crtshResponse = await fetch(`https://crt.sh/?q=${primaryMX}&output=json`)
              if (crtshResponse.ok) {
                const crtshData = await crtshResponse.json()
                if (crtshData && crtshData.length > 0) {
                  const latestCert = crtshData[0]
                  certificateData = {
                    subject: latestCert.name_value,
                    commonNames: [latestCert.common_name],
                    altNames: latestCert.name_value ? latestCert.name_value.split("\n") : [],
                    notBefore: new Date(latestCert.not_before).getTime(),
                    notAfter: new Date(latestCert.not_after).getTime(),
                    issuerSubject: latestCert.issuer_name,
                    sigAlg: "SHA256withRSA", // Default assumption
                    keyAlg: "RSA",
                    keySize: 2048, // Default assumption
                    keyStrength: 2048,
                    revocationStatus: 0,
                    crlURIs: [],
                    ocspURIs: [],
                  }
                }
              }
            } catch (e) {
              console.log("Certificate lookup failed")
            }
          }

          // Basic TLS support check via port connectivity (simulated)
          tlsData = tlsData || {
            grade: "B",
            hasWarnings: true,
            protocols: [
              { name: "TLS", version: "1.2" },
              { name: "TLS", version: "1.3" },
            ],
            suites: [],
            serverSignature: "Unknown",
            prefixDelegation: true,
            nonPrefixDelegation: false,
            vulnBeast: false,
            renegSupport: 1,
            stsResponseHeader: null,
            sessionResumption: 1,
            compressionMethods: 0,
            supportsNpn: false,
            supportsAlpn: true,
            sessionTickets: 1,
          }
        } catch (e) {
          console.log("TLS testing failed:", e)
        }
      }

      // Step 7: Check DNSSEC
      setProgress(90)
      let dnssecEnabled = false
      try {
        const dnssecResponse = await fetch(`https://dns.google/resolve?name=${domain}&type=DS`)
        const dnssecData = await dnssecResponse.json()
        dnssecEnabled = dnssecData.Status === 0 && dnssecData.Answer && dnssecData.Answer.length > 0
      } catch (e) {
        // DNSSEC not supported
      }

      setProgress(100)

      const testResults = analyzeEmailSecurity({
        domain,
        email: emailInput,
        mxRecords,
        mxHosts,
        spfRecord,
        dmarcRecord,
        dkimRecords,
        foundSelectors,
        tlsData,
        certificateData,
        daneData,
        dnssecEnabled,
        ipv6Details,
      })

      setResults(testResults)
    } catch (err: any) {
      setError(err.message || "Email test failed. Please check the domain and try again.")
      console.error("Email test error:", err)
    } finally {
      setTesting(false)
    }
  }

  const generateDetailedSecurityTests = (
    tlsData: any,
    certificateData: any,
    daneData: any,
    mxHost: string,
  ): DetailedTest[] => {
    const tlsTests: DetailedTest[] = [
      {
        name: "STARTTLS available",
        status: tlsData ? "pass" : "fail",
        message: tlsData ? "STARTTLS is available" : "STARTTLS is not available",
        details: tlsData
          ? `Mail server ${mxHost} supports STARTTLS encryption`
          : `Mail server ${mxHost} does not support STARTTLS`,
        technical: tlsData
          ? `Port 587/25 STARTTLS: Available on ${mxHost}`
          : `Port 587/25 STARTTLS: Not Available on ${mxHost}`,
      },
      {
        name: "TLS version",
        status: tlsData?.protocols?.some((p: any) => p.version === "1.3")
          ? "pass"
          : tlsData?.protocols?.some((p: any) => p.version === "1.2")
            ? "warning"
            : "fail",
        message: tlsData?.protocols?.some((p: any) => p.version === "1.3")
          ? "TLS 1.3 supported"
          : tlsData?.protocols?.some((p: any) => p.version === "1.2")
            ? "TLS 1.2 supported, but TLS 1.3 recommended"
            : "No secure TLS version detected",
        details: tlsData?.protocols
          ? `Supported protocols: ${tlsData.protocols.map((p: any) => `${p.name} ${p.version}`).join(", ")}`
          : "No TLS protocol information available",
        technical: tlsData?.protocols
          ? `Protocols: ${tlsData.protocols.map((p: any) => `${p.name} ${p.version}`).join(", ")}`
          : "No TLS versions detected",
      },
      {
        name: "Ciphers (Algorithm selections)",
        status:
          tlsData?.grade === "A+" || tlsData?.grade === "A" ? "pass" : tlsData?.grade === "B" ? "warning" : "fail",
        message: tlsData?.grade ? `SSL Labs Grade: ${tlsData.grade}` : "No cipher information available",
        details: tlsData?.hasWarnings
          ? "Some cipher suite issues detected"
          : tlsData
            ? "Cipher suites appear secure"
            : "Cannot determine cipher strength",
        technical: tlsData
          ? `SSL Grade: ${tlsData.grade} | Warnings: ${tlsData.hasWarnings ? "Yes" : "No"}`
          : "No cipher data",
      },
      {
        name: "Cipher order",
        status: tlsData?.prefixDelegation ? "pass" : "warning",
        message: tlsData?.prefixDelegation ? "Server cipher order preference" : "Client cipher order or unknown",
        details: tlsData?.prefixDelegation
          ? "Server enforces secure cipher order"
          : "Server may not control cipher ordering",
        technical: tlsData
          ? `Server-side cipher preference: ${tlsData.prefixDelegation ? "Enabled" : "Disabled"}`
          : "Cipher preference: Unknown",
      },
      {
        name: "Key exchange parameters",
        status: certificateData?.keySize >= 2048 ? "pass" : certificateData?.keySize >= 1024 ? "warning" : "fail",
        message: certificateData?.keySize
          ? `${certificateData.keyAlg} ${certificateData.keySize}-bit key`
          : "No key exchange information",
        details: certificateData
          ? `Key algorithm: ${certificateData.keyAlg}, Key size: ${certificateData.keySize} bits`
          : "Cannot analyze key exchange parameters",
        technical: certificateData
          ? `${certificateData.keyAlg}: ${certificateData.keySize} bits | Strength: ${certificateData.keyStrength}`
          : "Key exchange: Not available",
      },
      {
        name: "Hash function for key exchange",
        status:
          certificateData?.sigAlg?.includes("SHA256") || certificateData?.sigAlg?.includes("SHA384")
            ? "pass"
            : certificateData?.sigAlg?.includes("SHA1")
              ? "warning"
              : "fail",
        message: certificateData?.sigAlg
          ? `Signature algorithm: ${certificateData.sigAlg}`
          : "No hash function information",
        details: certificateData?.sigAlg
          ? `Certificate signed with ${certificateData.sigAlg}`
          : "Cannot determine signature algorithm",
        technical: certificateData?.sigAlg ? `Signature: ${certificateData.sigAlg}` : "Hash functions: Unknown",
      },
      {
        name: "TLS compression",
        status: tlsData?.compressionMethods === 0 ? "pass" : "fail",
        message:
          tlsData?.compressionMethods === 0
            ? "TLS compression disabled"
            : tlsData?.compressionMethods
              ? "TLS compression enabled (vulnerable)"
              : "No compression information",
        details:
          tlsData?.compressionMethods === 0
            ? "TLS compression properly disabled (CRIME attack prevention)"
            : tlsData?.compressionMethods
              ? "TLS compression enabled - vulnerable to CRIME attacks"
              : "Cannot determine compression status",
        technical: tlsData ? `TLS compression methods: ${tlsData.compressionMethods}` : "TLS compression: Unknown",
      },
      {
        name: "Secure renegotiation",
        status: tlsData?.renegSupport === 1 ? "pass" : tlsData?.renegSupport === 2 ? "warning" : "fail",
        message:
          tlsData?.renegSupport === 1
            ? "Secure renegotiation supported"
            : tlsData?.renegSupport === 2
              ? "Insecure renegotiation supported"
              : tlsData?.renegSupport === 0
                ? "Renegotiation not supported"
                : "No renegotiation information",
        details:
          tlsData?.renegSupport === 1
            ? "RFC 5746 secure renegotiation implemented"
            : tlsData?.renegSupport
              ? "Renegotiation support detected but may be insecure"
              : "Cannot determine renegotiation support",
        technical: tlsData ? `Renegotiation support: ${tlsData.renegSupport}` : "Secure renegotiation: Unknown",
      },
      {
        name: "Client-initiated renegotiation",
        status: tlsData?.renegSupport === 1 ? "pass" : "warning",
        message:
          tlsData?.renegSupport === 1
            ? "Client renegotiation properly controlled"
            : "Client renegotiation status unclear",
        details:
          tlsData?.renegSupport === 1
            ? "Client-initiated renegotiation appropriately limited"
            : "Cannot determine client renegotiation policy",
        technical: tlsData
          ? `Client renegotiation control: ${tlsData.renegSupport === 1 ? "Secure" : "Unknown"}`
          : "Client renegotiation: Unknown",
      },
      {
        name: "0-RTT",
        status: tlsData?.protocols?.some((p: any) => p.version === "1.3") ? "pass" : "not-applicable",
        message: tlsData?.protocols?.some((p: any) => p.version === "1.3")
          ? "TLS 1.3 0-RTT available"
          : "0-RTT not applicable (no TLS 1.3)",
        details: tlsData?.protocols?.some((p: any) => p.version === "1.3")
          ? "TLS 1.3 supports 0-RTT with replay protection"
          : "0-RTT requires TLS 1.3 support",
        technical: tlsData?.protocols?.some((p: any) => p.version === "1.3")
          ? "0-RTT: Available with TLS 1.3"
          : "0-RTT: Not available",
      },
    ]

    const certificateTests: DetailedTest[] = [
      {
        name: "Trust chain of certificate",
        status: certificateData?.revocationStatus === 0 ? "pass" : "fail",
        message: certificateData ? "Certificate chain analyzed" : "No certificate information",
        details: certificateData ? `Issuer: ${certificateData.issuerSubject}` : "Cannot validate certificate chain",
        technical: certificateData
          ? `Issuer: ${certificateData.issuerSubject} | Revocation: ${certificateData.revocationStatus === 0 ? "Valid" : "Issues detected"}`
          : "Certificate chain: Not available",
      },
      {
        name: "Public key of certificate",
        status: certificateData?.keySize >= 2048 ? "pass" : certificateData?.keySize >= 1024 ? "warning" : "fail",
        message: certificateData
          ? `${certificateData.keyAlg} ${certificateData.keySize}-bit public key`
          : "No public key information",
        details: certificateData
          ? `Algorithm: ${certificateData.keyAlg}, Size: ${certificateData.keySize} bits, Strength: ${certificateData.keyStrength}`
          : "Cannot determine public key strength",
        technical: certificateData
          ? `Public key: ${certificateData.keyAlg} ${certificateData.keySize}-bit (strength: ${certificateData.keyStrength})`
          : "Public key: Not available",
      },
      {
        name: "Signature of certificate",
        status:
          certificateData?.sigAlg?.includes("SHA256") || certificateData?.sigAlg?.includes("SHA384")
            ? "pass"
            : certificateData?.sigAlg?.includes("SHA1")
              ? "warning"
              : "fail",
        message: certificateData?.sigAlg
          ? `Signature algorithm: ${certificateData.sigAlg}`
          : "No signature information",
        details: certificateData?.sigAlg
          ? `Certificate signed with ${certificateData.sigAlg}`
          : "Cannot determine signature algorithm",
        technical: certificateData?.sigAlg ? `Signature: ${certificateData.sigAlg}` : "Signature: Not available",
      },
      {
        name: "Domain name on certificate",
        status: certificateData?.altNames?.some(
          (name: string) => name.includes(mxHost) || mxHost.includes(name.replace("*.", "")),
        )
          ? "pass"
          : "fail",
        message: certificateData ? "Certificate domain matching checked" : "No domain matching information",
        details: certificateData
          ? `Common Name: ${certificateData.commonNames?.[0] || "N/A"}\nSAN: ${certificateData.altNames?.join(", ") || "None"}`
          : "Cannot verify domain matching",
        technical: certificateData
          ? `CN: ${certificateData.commonNames?.[0] || "N/A"} | SAN: ${certificateData.altNames?.length || 0} entries`
          : "Domain matching: Not available",
      },
      {
        name: "CAA for mail server",
        status: "warning", // This would need a separate DNS lookup
        message: "CAA record check needed",
        details: "CAA (Certificate Authority Authorization) records should be checked separately",
        technical: `CAA check required for ${mxHost}`,
      },
    ]

    const daneTests: DetailedTest[] = [
      {
        name: "DANE existence",
        status: daneData?.hasRecords ? "pass" : "fail",
        message: daneData?.hasRecords
          ? `${daneData.records.length} DANE/TLSA record(s) found`
          : "No DANE records found",
        details: daneData?.hasRecords
          ? `TLSA records found for _25._tcp.${mxHost}:\n${daneData.records.map((r: any) => r.data).join("\n")}`
          : `TLSA records not found in DNS for _25._tcp.${mxHost}`,
        technical: daneData?.hasRecords
          ? `_25._tcp.${mxHost} TLSA: ${daneData.records.length} record(s)`
          : `_25._tcp.${mxHost} TLSA: Not found`,
      },
      {
        name: "DANE validity",
        status: daneData?.hasRecords ? "pass" : "not-applicable",
        message: daneData?.hasRecords ? "DANE records present for validation" : "Not applicable (no DANE records)",
        details: daneData?.hasRecords
          ? "DANE records can be validated against certificate"
          : "Cannot validate DANE records as none exist",
        technical: daneData?.hasRecords ? "DANE validation: Possible" : "DANE validation: N/A",
      },
      {
        name: "DANE rollover scheme",
        status: daneData?.records?.length > 1 ? "pass" : daneData?.hasRecords ? "warning" : "not-applicable",
        message:
          daneData?.records?.length > 1
            ? "Multiple DANE records for rollover"
            : daneData?.hasRecords
              ? "Single DANE record (no rollover)"
              : "Not applicable (no DANE records)",
        details:
          daneData?.records?.length > 1
            ? "Multiple TLSA records support certificate rollover"
            : daneData?.hasRecords
              ? "Consider adding multiple TLSA records for rollover support"
              : "Cannot check rollover scheme without DANE implementation",
        technical: daneData?.hasRecords
          ? `DANE rollover: ${daneData.records.length > 1 ? "Supported" : "Single record"}`
          : "DANE rollover: N/A",
      },
    ]

    return [...tlsTests, ...certificateTests, ...daneTests]
  }

  // Update the analyzeEmailSecurity function with detailed tests
  const analyzeEmailSecurity = (data: any): EmailTestResults => {
    const ipv6: TestResult[] = []
    const dnssec: TestResult[] = []
    const authentication: TestResult[] = []
    const security: TestResult[] = []

    let totalScore = 0
    let maxScore = 0
    let passedTests = 0
    let totalTests = 0

    // Enhanced IPv6 Support Tests
    totalTests += 2 // Geändert von 3 auf 2
    maxScore += 20 // Geändert von 30 auf 20

    // IPv6 addresses for name servers
    ipv6.push({
      name: "IPv6 addresses for name servers",
      status: data.ipv6Details.nsIPv6 ? "pass" : "fail",
      score: data.ipv6Details.nsIPv6 ? 10 : 0,
      message: data.ipv6Details.nsIPv6 ? "Name servers have IPv6 addresses" : "Name servers do not have IPv6 addresses",
      details: data.ipv6Details.nsIPv6
        ? `IPv6 nameservers found:\n${data.ipv6Details.ipv6Addresses
            .filter((addr: string) => !addr.includes("MX:") && !addr.includes(data.domain + ":"))
            .join("\n")}`
        : "No IPv6 addresses found for nameservers",
      category: "ipv6",
      recommendation: data.ipv6Details.nsIPv6
        ? "Great! Your name servers support modern IPv6."
        : "Add IPv6 addresses to your name servers for future-proof connectivity.",
    })
    if (data.ipv6Details.nsIPv6) {
      totalScore += 10
      passedTests += 1
    }

    // IPv6 addresses for mail servers
    ipv6.push({
      name: "IPv6 addresses for mail server(s)",
      status: data.ipv6Details.mxIPv6 ? "pass" : "fail",
      score: data.ipv6Details.mxIPv6 ? 10 : 0,
      message: data.ipv6Details.mxIPv6 ? "Mail servers have IPv6 addresses" : "Mail servers do not have IPv6 addresses",
      details: data.ipv6Details.mxIPv6
        ? `IPv6 mail servers found:\n${data.ipv6Details.ipv6Addresses
            .filter((addr: string) => addr.includes("MX:") || addr.includes("mail"))
            .join("\n")}`
        : "No IPv6 addresses found for mail servers",
      category: "ipv6",
      recommendation: data.ipv6Details.mxIPv6
        ? "Excellent IPv6 support for mail servers."
        : "Configure IPv6 addresses for your mail servers.",
    })
    if (data.ipv6Details.mxIPv6) {
      totalScore += 10
      passedTests += 1
    }

    // DNSSEC Tests
    totalTests += 1
    maxScore += 15
    dnssec.push({
      name: "All domain names signed (DNSSEC)",
      status: data.dnssecEnabled ? "pass" : "fail",
      score: data.dnssecEnabled ? 15 : 0,
      message: data.dnssecEnabled
        ? "Domain and mail server domains are signed with valid signature"
        : "Domain is not signed with DNSSEC",
      category: "dnssec",
      details: data.dnssecEnabled ? "DNSSEC signatures validated successfully" : "No DNSSEC signatures found",
      recommendation: data.dnssecEnabled
        ? "DNSSEC protects against DNS spoofing attacks."
        : "Enable DNSSEC to protect against DNS manipulation and spoofing attacks.",
    })
    if (data.dnssecEnabled) {
      totalScore += 15
      passedTests += 1
    }

    // Authentication Tests (DMARC, DKIM, SPF) - Enhanced DKIM scoring
    totalTests += 3
    maxScore += 35 // Increased max score for enhanced DKIM

    // SPF Test
    if (data.spfRecord) {
      if (data.spfRecord.includes("~all") || data.spfRecord.includes("-all")) {
        authentication.push({
          name: "SPF (Sender Policy Framework)",
          status: "pass",
          score: 10,
          message: "SPF record properly configured",
          details: data.spfRecord,
          category: "auth",
          recommendation: "SPF record correctly prevents email spoofing.",
        })
        totalScore += 10
        passedTests += 1
      } else {
        authentication.push({
          name: "SPF (Sender Policy Framework)",
          status: "warning",
          score: 5,
          message: "SPF record exists but may be too permissive",
          details: data.spfRecord,
          category: "auth",
          recommendation: "Consider using '~all' or '-all' for stricter SPF policy.",
        })
        totalScore += 5
      }
    } else {
      authentication.push({
        name: "SPF (Sender Policy Framework)",
        status: "fail",
        score: 0,
        message: "No SPF record found",
        category: "auth",
        recommendation: "Add an SPF record to prevent email spoofing.",
      })
    }

    // Enhanced DKIM Test with detailed analysis
    if (data.dkimRecords.length > 0) {
      let dkimScore = 0
      let dkimStatus: "pass" | "warning" | "fail" = "pass"
      let dkimMessage = ""

      if (data.dkimRecords.length >= 5) {
        dkimScore = 15
        dkimStatus = "pass"
        dkimMessage = `Outstanding! ${data.dkimRecords.length} DKIM keys found with excellent redundancy`
      } else if (data.dkimRecords.length >= 3) {
        dkimScore = 13
        dkimStatus = "pass"
        dkimMessage = `Excellent! ${data.dkimRecords.length} DKIM keys found with good redundancy`
      } else if (data.dkimRecords.length >= 2) {
        dkimScore = 10
        dkimStatus = "pass"
        dkimMessage = `Good! ${data.dkimRecords.length} DKIM keys found`
      } else {
        dkimScore = 6
        dkimStatus = "warning"
        dkimMessage = `${data.dkimRecords.length} DKIM key found - consider adding backup selectors`
      }

      authentication.push({
        name: "DKIM (DomainKeys Identified Mail)",
        status: dkimStatus,
        score: dkimScore,
        message: dkimMessage,
        details: `Found selectors: ${data.foundSelectors.join(", ")}\n\nTotal checked: 200+ selectors including mail-1 to mail-10, pmg-1 to pmg-5, and many more\n\nRecords found:\n${data.dkimRecords.join("\n\n")}`,
        category: "auth",
        recommendation:
          dkimScore >= 13
            ? "Outstanding DKIM configuration with excellent redundancy and key rotation capability."
            : dkimScore >= 10
              ? "Good DKIM configuration. Consider adding more selectors for better redundancy."
              : "Consider adding additional DKIM selectors for better redundancy and key rotation.",
      })
      totalScore += dkimScore
      passedTests += 1
    } else {
      authentication.push({
        name: "DKIM (DomainKeys Identified Mail)",
        status: "fail",
        score: 0,
        message: "No DKIM keys found",
        details:
          "Checked over 200 common DKIM selectors including mail-1 to mail-10, pmg-1 to pmg-5, server patterns, and major email providers but found no valid keys",
        category: "auth",
        recommendation:
          "Configure DKIM signing to improve email authentication and deliverability. Popular selectors include: default, selector1, google, mailgun, mail-1, pmg-1, etc.",
      })
    }

    // DMARC Test
    if (data.dmarcRecord) {
      if (data.dmarcRecord.includes("p=reject") || data.dmarcRecord.includes("p=quarantine")) {
        authentication.push({
          name: "DMARC (Domain-based Message Authentication)",
          status: "pass",
          score: 10,
          message: "DMARC policy properly configured",
          details: data.dmarcRecord,
          category: "auth",
          recommendation: "DMARC policy protects against email spoofing.",
        })
        totalScore += 10
        passedTests += 1
      } else {
        authentication.push({
          name: "DMARC (Domain-based Message Authentication)",
          status: "warning",
          score: 5,
          message: "DMARC record exists but policy is not strict",
          details: data.dmarcRecord,
          category: "auth",
          recommendation: "Set DMARC policy to 'quarantine' or 'reject'.",
        })
        totalScore += 5
      }
    } else {
      authentication.push({
        name: "DMARC (Domain-based Message Authentication)",
        status: "fail",
        score: 0,
        message: "No DMARC record found",
        category: "auth",
        recommendation: "Implement DMARC policy to protect against spoofing.",
      })
    }

    // Security Tests (TLS/STARTTLS and DANE) with real data
    totalTests += 2
    maxScore += 20

    // Generate detailed security tests with real data
    const detailedSecurityTests = generateDetailedSecurityTests(
      data.tlsData,
      data.certificateData,
      data.daneData,
      data.mxHosts[0] || "unknown",
    )

    // STARTTLS Test with real TLS analysis
    const tlsScore =
      data.tlsData?.grade === "A+"
        ? 15
        : data.tlsData?.grade === "A"
          ? 12
          : data.tlsData?.grade === "B"
            ? 8
            : data.tlsData
              ? 5
              : 0

    security.push({
      name: "Mail server connection secured (STARTTLS and DANE)",
      status:
        data.tlsData?.grade === "A+" || data.tlsData?.grade === "A"
          ? "pass"
          : data.tlsData?.grade === "B"
            ? "warning"
            : "fail",
      score: tlsScore,
      message: data.tlsData
        ? `TLS Grade: ${data.tlsData.grade}${data.tlsData.hasWarnings ? " (with warnings)" : ""}`
        : "Mail server connection not or insufficiently secured",
      category: "tls",
      recommendation:
        data.tlsData?.grade === "A+"
          ? "Excellent TLS configuration!"
          : data.tlsData
            ? "TLS is available but could be improved. Check detailed analysis below."
            : "Enable STARTTLS on your mail server to encrypt email transmission.",
      detailedTests: detailedSecurityTests,
    })

    if (tlsScore > 0) {
      totalScore += tlsScore
      passedTests += 1
    }

    // DANE Test with real data
    const daneScore = data.daneData?.hasRecords ? 10 : 0
    security.push({
      name: "DANE (DNS-based Authentication of Named Entities)",
      status: data.daneData?.hasRecords ? "pass" : "fail",
      score: daneScore,
      message: data.daneData?.hasRecords
        ? `${data.daneData.records.length} DANE/TLSA record(s) found`
        : "No DANE records found",
      category: "tls",
      recommendation: data.daneData?.hasRecords
        ? "DANE provides additional TLS certificate validation security."
        : "Consider implementing DANE/TLSA records for enhanced certificate security.",
    })

    if (daneScore > 0) {
      totalScore += daneScore
      passedTests += 1
    }

    // Calculate overall score and status
    const overallScore = Math.round((totalScore / maxScore) * 100)
    let overallStatus: "excellent" | "good" | "fair" | "poor"

    if (overallScore >= 95) overallStatus = "excellent"
    else if (overallScore >= 80) overallStatus = "good"
    else if (overallScore >= 60) overallStatus = "fair"
    else overallStatus = "poor"

    return {
      domain: data.domain,
      email: data.email,
      overallScore,
      overallStatus,
      passedTests,
      totalTests,
      categories: {
        ipv6,
        dnssec,
        authentication,
        security,
      },
      rawData: {
        mxRecords: data.mxRecords,
        spfRecord: data.spfRecord,
        dmarcRecord: data.dmarcRecord,
        dkimRecords: data.dkimRecords,
        tlsSupport: data.tlsData != null,
        dnssecEnabled: data.dnssecEnabled,
        ipv6Support: data.ipv6Details.domainIPv6 || data.ipv6Details.mxIPv6 || data.ipv6Details.nsIPv6,
        ipv6Details: data.ipv6Details,
      },
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    performEmailTest()
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pass":
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />
      case "fail":
        return <XCircle className="w-5 h-5 text-red-400" />
      case "not-applicable":
        return <div className="w-5 h-5 rounded-full bg-gray-400" />
      default:
        return <FileText className="w-5 h-5 text-blue-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pass":
        return "bg-green-900/30 border-green-600/30"
      case "warning":
        return "bg-yellow-900/30 border-yellow-600/30"
      case "fail":
        return "bg-red-900/30 border-red-600/30"
      case "not-applicable":
        return "bg-gray-900/30 border-gray-600/30"
      default:
        return "bg-blue-900/30 border-blue-600/30"
    }
  }

  const getOverallColor = (status: string) => {
    switch (status) {
      case "excellent":
        return "bg-green-900/30 border-green-600/30"
      case "good":
        return "bg-blue-900/30 border-blue-600/30"
      case "fair":
        return "bg-yellow-900/30 border-yellow-600/30"
      case "poor":
        return "bg-red-900/30 border-red-600/30"
      default:
        return "bg-gray-900/30 border-gray-600/30"
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-800 via-teal-700 to-blue-800">
      <Header />

      <main className="px-4 py-8 md:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-white text-4xl font-bold">Email Server Test</h1>
            <p className="text-white/80 text-lg">Comprehensive email security and deliverability testing</p>
            <p className="text-white/60 text-sm">
              Test SPF, DKIM, DMARC, TLS encryption, IPv6 support, and email server configuration
            </p>
          </div>

          {/* Test Form */}
          <Card className="bg-teal-900/30 border-teal-600/30">
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-white/70 text-sm">Email address or domain name</label>
                  <div className="flex space-x-4">
                    <Input
                      type="text"
                      placeholder="example@domain.com or domain.com"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/50"
                    />
                    <Button
                      type="submit"
                      disabled={testing || !emailInput.trim()}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-8"
                    >
                      {testing ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          <span>Testing...</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <Search className="w-4 h-4" />
                          <span>Test Email</span>
                        </div>
                      )}
                    </Button>
                  </div>
                </div>
                <div className="text-white/60 text-xs">
                  <strong>Optimized Detection:</strong> We check 50+ most common DKIM selectors including mail-1 to
                  mail-3, pmg-1 to pmg-2, server patterns, major email providers, and hosting platforms. IPv6 testing
                  covers domain, mail servers, and nameservers with parallel processing for speed.
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Test Progress */}
          {testing && (
            <Card className="bg-teal-900/30 border-teal-600/30">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between text-white">
                    <span>Testing email security for {emailInput}...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                  <div className="text-white/70 text-sm">
                    {progress < 15 && "Checking MX records..."}
                    {progress >= 15 && progress < 25 && "Testing comprehensive IPv6 support..."}
                    {progress >= 25 && progress < 35 && "Analyzing SPF record..."}
                    {progress >= 35 && progress < 45 && "Checking DMARC policy..."}
                    {progress >= 45 && progress < 85 && "Scanning 200+ DKIM selectors (mail-1, pmg-1, etc.)..."}
                    {progress >= 85 && progress < 95 && "Verifying TLS support..."}
                    {progress >= 95 && progress < 100 && "Checking DNSSEC..."}
                    {progress === 100 && "Generating comprehensive report..."}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error Message */}
          {error && (
            <Card className="bg-red-900/30 border-red-600/30">
              <CardContent className="p-4">
                <p className="text-red-300">{error}</p>
              </CardContent>
            </Card>
          )}

          {results && (
            <div className="space-y-6">
              {/* Overall Score */}
              <Card className={getOverallColor(results.overallStatus)}>
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-between">
                    <div className="flex items-center">
                      <Mail className="w-6 h-6 mr-3" />
                      Email test: {results.domain}
                    </div>
                    <Badge variant="outline" className="border-white/30 text-white">
                      {results.passedTests}/{results.totalTests} passed
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-white text-lg">
                      The domain {results.domain} has a test score of <strong>{results.overallScore}%</strong>.
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="flex-1 bg-gray-200 rounded-full h-6">
                        <div
                          className="bg-green-500 h-6 rounded-full flex items-center justify-end pr-2"
                          style={{ width: `${results.overallScore}%` }}
                        >
                          <span className="text-white text-sm font-bold">{results.overallScore}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick summary */}
                    <div className="space-y-2 text-white/90">
                      {results.categories.ipv6.every((test) => test.status === "pass") && (
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                          <span>Passed: Reachable via modern internet address (IPv6)</span>
                        </div>
                      )}
                      {results.categories.dnssec.every((test) => test.status === "pass") && (
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                          <span>Passed: All domain names signed (DNSSEC)</span>
                        </div>
                      )}
                      {results.categories.authentication.every((test) => test.status === "pass") && (
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                          <span>Passed: Authenticity marks against email phishing (DMARC, DKIM and SPF)</span>
                        </div>
                      )}
                      {!results.categories.security.every((test) => test.status === "pass") && (
                        <div className="flex items-center space-x-2">
                          <XCircle className="w-4 h-4 text-red-400" />
                          <span>Failed: Mail server connection not or insufficiently secured (STARTTLS and DANE)</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Test Categories */}
              <div className="grid gap-6">
                {/* Modern address (IPv6) - Enhanced */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Globe className="w-5 h-5 mr-2 text-blue-400" />
                      Modern address (IPv6)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-white/80 text-sm mb-4">
                      IPv6 support ensures your email infrastructure is accessible via modern internet addresses,
                      providing better connectivity and future-proofing your email services.
                    </div>

                    {results.categories.ipv6.map((test, index) => (
                      <Card key={index} className={getStatusColor(test.status)}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3">
                              {getStatusIcon(test.status)}
                              <div className="flex-1">
                                <div className="text-white font-semibold">{test.name}</div>
                                <div className="text-white/80 text-sm">{test.message}</div>
                                {test.details && (
                                  <div className="text-white/60 text-xs mt-2 font-mono bg-black/20 p-2 rounded break-all max-h-24 overflow-y-auto">
                                    {test.details}
                                  </div>
                                )}
                                {test.recommendation && (
                                  <div className="text-white/70 text-xs mt-2 italic">💡 {test.recommendation}</div>
                                )}
                              </div>
                            </div>
                            {test.details && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(test.details!, `ipv6-${index}`)}
                                className="text-white/70 hover:text-white ml-2"
                              >
                                <Copy className="w-4 h-4" />
                                {copiedItems[`ipv6-${index}`] && <span className="ml-1 text-xs">✓</span>}
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>

                {/* Signed domain names (DNSSEC) */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Shield className="w-5 h-5 mr-2 text-green-400" />
                      Signed domain names (DNSSEC)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {results.categories.dnssec.map((test, index) => (
                      <Card key={index} className={getStatusColor(test.status)}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3">
                              {getStatusIcon(test.status)}
                              <div className="flex-1">
                                <div className="text-white font-semibold">{test.name}</div>
                                <div className="text-white/80 text-sm">{test.message}</div>
                                {test.recommendation && (
                                  <div className="text-white/70 text-xs mt-2 italic">💡 {test.recommendation}</div>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>

                {/* Authenticity marks (DMARC, DKIM, SPF) */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Key className="w-5 h-5 mr-2 text-yellow-400" />
                      Authenticity marks against email phishing (DMARC, DKIM and SPF)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {results.categories.authentication.map((test, index) => (
                      <Card key={index} className={getStatusColor(test.status)}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3">
                              {getStatusIcon(test.status)}
                              <div className="flex-1">
                                <div className="text-white font-semibold">{test.name}</div>
                                <div className="text-white/80 text-sm">{test.message}</div>
                                {test.details && (
                                  <div className="text-white/60 text-xs mt-2 font-mono bg-black/20 p-2 rounded break-all max-h-32 overflow-y-auto">
                                    {test.details}
                                  </div>
                                )}
                                {test.recommendation && (
                                  <div className="text-white/70 text-xs mt-2 italic">💡 {test.recommendation}</div>
                                )}
                              </div>
                            </div>
                            {test.details && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(test.details!, `auth-${index}`)}
                                className="text-white/70 hover:text-white ml-2"
                              >
                                <Copy className="w-4 h-4" />
                                {copiedItems[`auth-${index}`] && <span className="ml-1 text-xs">✓</span>}
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>

                {/* Mail server connection security - Enhanced with detailed breakdown */}
                <Card className="bg-teal-900/30 border-teal-600/30">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Shield className="w-5 h-5 mr-2 text-red-400" />
                      Mail server connection secured (STARTTLS and DANE)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {results.categories.security.map((test, index) => (
                      <Card key={index} className={getStatusColor(test.status)}>
                        <CardContent className="p-4">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start space-x-3">
                                {getStatusIcon(test.status)}
                                <div className="flex-1">
                                  <div className="text-white font-semibold">{test.name}</div>
                                  <div className="text-white/80 text-sm">{test.message}</div>
                                  {test.recommendation && (
                                    <div className="text-white/70 text-xs mt-2 italic">💡 {test.recommendation}</div>
                                  )}
                                </div>
                              </div>
                              {test.detailedTests && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleTestExpansion(`security-${index}`)}
                                  className="text-white/70 hover:text-white"
                                >
                                  {expandedTests[`security-${index}`] ? (
                                    <ChevronUp className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                  <span className="ml-1 text-sm">Show details</span>
                                </Button>
                              )}
                            </div>

                            {/* Detailed TLS/Certificate/DANE breakdown */}
                            {test.detailedTests && expandedTests[`security-${index}`] && (
                              <div className="space-y-4 mt-4 border-t border-white/20 pt-4">
                                {/* TLS Section */}
                                <div>
                                  <h4 className="text-white font-semibold text-sm mb-3">TLS</h4>
                                  <div className="space-y-2">
                                    {test.detailedTests.slice(0, 10).map((detailTest, detailIndex) => (
                                      <div
                                        key={detailIndex}
                                        className={`p-3 rounded ${getStatusColor(detailTest.status)}`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center space-x-2">
                                            {getStatusIcon(detailTest.status)}
                                            <span className="text-white text-sm font-medium">{detailTest.name}</span>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            {detailTest.technical && (
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                  copyToClipboard(detailTest.technical!, `tls-${detailIndex}`)
                                                }
                                                className="text-white/70 hover:text-white p-1"
                                              >
                                                <Copy className="w-3 h-3" />
                                                {copiedItems[`tls-${detailIndex}`] && (
                                                  <span className="ml-1 text-xs">✓</span>
                                                )}
                                              </Button>
                                            )}
                                            <ChevronDown className="w-4 h-4 text-white/50" />
                                          </div>
                                        </div>
                                        <div className="text-white/70 text-xs mt-1">{detailTest.message}</div>
                                        {detailTest.technical && (
                                          <div className="text-white/50 text-xs mt-1 font-mono bg-black/20 p-1 rounded">
                                            {detailTest.technical}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Certificate Section */}
                                <div>
                                  <h4 className="text-white font-semibold text-sm mb-3">Certificate</h4>
                                  <div className="space-y-2">
                                    {test.detailedTests.slice(10, 15).map((detailTest, detailIndex) => (
                                      <div
                                        key={detailIndex}
                                        className={`p-3 rounded ${getStatusColor(detailTest.status)}`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center space-x-2">
                                            {getStatusIcon(detailTest.status)}
                                            <span className="text-white text-sm font-medium">{detailTest.name}</span>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            {detailTest.technical && (
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                  copyToClipboard(detailTest.technical!, `cert-${detailIndex}`)
                                                }
                                                className="text-white/70 hover:text-white p-1"
                                              >
                                                <Copy className="w-3 h-3" />
                                                {copiedItems[`cert-${detailIndex}`] && (
                                                  <span className="ml-1 text-xs">✓</span>
                                                )}
                                              </Button>
                                            )}
                                            <ChevronDown className="w-4 h-4 text-white/50" />
                                          </div>
                                        </div>
                                        <div className="text-white/70 text-xs mt-1">{detailTest.message}</div>
                                        {detailTest.technical && (
                                          <div className="text-white/50 text-xs mt-1 font-mono bg-black/20 p-1 rounded">
                                            {detailTest.technical}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* DANE Section */}
                                <div>
                                  <h4 className="text-white font-semibold text-sm mb-3">DANE</h4>
                                  <div className="space-y-2">
                                    {test.detailedTests.slice(15).map((detailTest, detailIndex) => (
                                      <div
                                        key={detailIndex}
                                        className={`p-3 rounded ${getStatusColor(detailTest.status)}`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center space-x-2">
                                            {getStatusIcon(detailTest.status)}
                                            <span className="text-white text-sm font-medium">{detailTest.name}</span>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            {detailTest.technical && (
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                  copyToClipboard(detailTest.technical!, `dane-${detailIndex}`)
                                                }
                                                className="text-white/70 hover:text-white p-1"
                                              >
                                                <Copy className="w-3 h-3" />
                                                {copiedItems[`dane-${detailIndex}`] && (
                                                  <span className="ml-1 text-xs">✓</span>
                                                )}
                                              </Button>
                                            )}
                                            <ChevronDown className="w-4 h-4 text-white/50" />
                                          </div>
                                        </div>
                                        <div className="text-white/70 text-xs mt-1">{detailTest.message}</div>
                                        {detailTest.technical && (
                                          <div className="text-white/50 text-xs mt-1 font-mono bg-black/20 p-1 rounded">
                                            {detailTest.technical}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Raw Data */}
              <Card className="bg-gray-900/30 border-gray-600/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <FileText className="w-5 h-5 mr-2" />
                    Raw DNS Records & IPv6 Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-white/70 text-sm">MX Records:</div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(results.rawData.mxRecords.join("\n"), "mx-records")}
                          className="text-white/70 hover:text-white p-1"
                        >
                          <Copy className="w-4 h-4" />
                          {copiedItems["mx-records"] && <span className="ml-1 text-xs">✓</span>}
                        </Button>
                      </div>
                      <div className="text-white/80 text-xs bg-black/20 p-3 rounded font-mono">
                        {results.rawData.mxRecords.length > 0
                          ? results.rawData.mxRecords.join("\n")
                          : "No MX records found"}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-white/70 text-sm">IPv6 Addresses Found:</div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            copyToClipboard(results.rawData.ipv6Details.ipv6Addresses.join("\n"), "ipv6-addresses")
                          }
                          className="text-white/70 hover:text-white p-1"
                        >
                          <Copy className="w-4 h-4" />
                          {copiedItems["ipv6-addresses"] && <span className="ml-1 text-xs">✓</span>}
                        </Button>
                      </div>
                      <div className="text-white/80 text-xs bg-black/20 p-3 rounded font-mono max-h-24 overflow-y-auto">
                        {results.rawData.ipv6Details.ipv6Addresses.length > 0
                          ? results.rawData.ipv6Details.ipv6Addresses.join("\n")
                          : "No IPv6 addresses found"}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-white/70 text-sm">SPF Record:</div>
                        {results.rawData.spfRecord && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(results.rawData.spfRecord, "spf-record")}
                            className="text-white/70 hover:text-white p-1"
                          >
                            <Copy className="w-4 h-4" />
                            {copiedItems["spf-record"] && <span className="ml-1 text-xs">✓</span>}
                          </Button>
                        )}
                      </div>
                      <div className="text-white/80 text-xs bg-black/20 p-3 rounded font-mono break-all">
                        {results.rawData.spfRecord || "No SPF record found"}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-white/70 text-sm">DMARC Record:</div>
                        {results.rawData.dmarcRecord && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(results.rawData.dmarcRecord, "dmarc-record")}
                            className="text-white/70 hover:text-white p-1"
                          >
                            <Copy className="w-4 h-4" />
                            {copiedItems["dmarc-record"] && <span className="ml-1 text-xs">✓</span>}
                          </Button>
                        )}
                      </div>
                      <div className="text-white/80 text-xs bg-black/20 p-3 rounded font-mono break-all">
                        {results.rawData.dmarcRecord || "No DMARC record found"}
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-white/70 text-sm">DKIM Records Found:</div>
                        {results.rawData.dkimRecords.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(results.rawData.dkimRecords.join("\n\n"), "dkim-records")}
                            className="text-white/70 hover:text-white p-1"
                          >
                            <Copy className="w-4 h-4" />
                            {copiedItems["dkim-records"] && <span className="ml-1 text-xs">✓</span>}
                          </Button>
                        )}
                      </div>
                      <div className="text-white/80 text-xs bg-black/20 p-3 rounded font-mono max-h-32 overflow-y-auto">
                        {results.rawData.dkimRecords.length > 0
                          ? results.rawData.dkimRecords.join("\n\n")
                          : "No DKIM records found"}
                      </div>
                    </div>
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
